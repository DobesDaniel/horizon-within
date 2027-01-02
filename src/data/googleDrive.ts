import type {WorkspaceStorage} from '../application/workspaceSync'
import type {GoogleSession} from './googleAuth'

const files='drive/v3/files'
const name='workspace.hws'
type Entry={id:string,description:string,version:string,createdTime:string,size:string}
function key(item:Entry){return item.id+':'+item.version}
function revision(items:Entry[]){return items.map(key).sort().join(',')||null}

// Drive names are not unique. Each upload creates an immutable child. Concurrent
// children remain discoverable even if a listing temporarily misses one of them.
export function googleDrive(session:GoogleSession){
  const {request}=session
  let cache:{id:string,file:Blob}|undefined
  let used=0
  async function list(){
    const items:Entry[]=[]
    const query=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name = '"+name+"'",
      fields:'nextPageToken,incompleteSearch,files(id,description,version,createdTime,size)',pageSize:'100'})
    for(;;){
      const result=await (await request(files+'?'+query)).json()
      if(result.incompleteSearch||!Array.isArray(result.files))throw Error('listing')
      items.push(...result.files)
      if(!result.nextPageToken)break
      query.set('pageToken',result.nextPageToken)
    }
    const parents=new Set<string>()
    for(const entry of items){
      if(!/^[\w-]+$/.test(entry.id)||!entry.version||!entry.description?.startsWith('hw2:')||!(Number(entry.size)>0))throw Error('listing')
      for(const id of entry.description.slice(4).split(','))parents.add(id)
    }
    const heads=items.filter(item=>!parents.has(key(item)))
    if(items.length&&!heads.length)throw Error('listing')
    used=items.reduce((sum,row)=>sum+Number(row.size),0)
    return {heads,used}
  }

  async function fetchFile(item:Entry){
    if(cache?.id===key(item))return cache.file
    const file=await (await request(files+'/'+item.id+'?alt=media')).blob()
    if(file.size!==Number(item.size))throw Error('incomplete')
    cache={id:key(item),file}
    return file
  }

  async function create(file:Blob,parent:string|null){
    const url='upload/'+files+'?fields=id,version&uploadType='
    const metadata=JSON.stringify({name,parents:['appDataFolder'],description:'hw2:'+(parent??'')})
    const mime='application/octet-stream'
    if(file.size>5_000_000){
      const start=await request(url+'resumable',{method:'POST',body:metadata,headers:{
        'Content-Type':'application/json','X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(file.size),
      }})
      const location=new URL(start.headers.get('Location')??'')
      if(location.origin!=='https://www.googleapis.com'||location.pathname!=='/upload/'+files)throw Error('session')
      return request(location.pathname.slice(1)+location.search,{method:'PUT',body:file,headers:{'Content-Type':mime}})
    }
    const boundary=crypto.randomUUID()
    const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',metadata,
      '\r\n--'+boundary+'\r\nContent-Type: '+mime+'\r\n\r\n',file,'\r\n--'+boundary+'--\r\n'])
    return request(url+'multipart',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})
  }

  function adapter(selected?:string):WorkspaceStorage {
    return {
      provider:'google',account:session.account,workspace:'home',
      async read(){
        const {heads}=await list()
        if(!heads.length)return null
        const item=selected?heads.find(row=>key(row)===selected):heads.length===1?heads[0]:undefined
        if(!item)throw Error('Remote changed')
        return {revision:revision(heads)!,file:await fetchFile(item)}
      },
      async write(file,expected){
        const {heads}=await list()
        if(revision(heads)!==expected)throw Error('Remote changed')
        const response=await create(file,expected)
        const saved=await response.json()
        const latest=await list()
        if(!saved.id||revision(latest.heads)!==key(saved))throw Error('Remote changed')
        cache={id:key(saved),file}
        return key(saved)
      },
    }
  }
  return {list,adapter,fetchFile,key,revision,get used(){return used}}
}
