import Dexie from 'dexie'
import {localWorkspace,snapshot,replaceLocal} from '../data/backup'
import {blankSnapshot,decodeWorkspace} from '../domain/backup'
import {authorize,prepareGoogle,type GoogleSession} from '../data/googleAuth'
import {googleDrive} from '../data/googleDrive'
import {previewSync,type Checkpoint} from './workspaceSync'

const savedKey='horizon-within:drive-v1'
type Link={base:Checkpoint,automatic:boolean}
type Preview=Awaited<ReturnType<typeof previewSync>>&{
  upload?:()=>Promise<Checkpoint>,download?:()=>Promise<Checkpoint>
}
type Drive=ReturnType<typeof googleDrive>
type State={
  status:string,busy:boolean,label?:string,preview?:Preview,automatic:boolean,
  branches?:{id:string,time:string}[],used?:number,selected?:string
}
const initial:State={status:'driveOff',busy:false,automatic:false}
export function createDriveSync(){
  let state=initial
  const listeners=new Set<()=>void>()
  function set(update:Partial<State>){
    state={...state,...update}
    listeners.forEach(fn=>fn())
  }
  let session:GoogleSession|undefined,drive:Drive|undefined,link:Link|undefined
  let generation=0,dirty=false
  let timer:number,expiry:number

  function close(){
    generation++
    clearTimeout(timer)
    clearTimeout(expiry)
    session?.disconnect()
    session=undefined
    drive=undefined
    link=undefined
    dirty=false
    state=initial
    set({})
  }
  function guard(id:number){
    if(id!==generation)throw Error('expired')
  }
  async function run(task:(id:number)=>Promise<void>){
    if(state.busy)return
    const id=generation
    set({busy:true,status:'driveBusy'})
    try{await task(id)}
    catch(e){
      if(id!==generation)return
      const code=e instanceof Error?e.message:''
      if(code==='expired'||code==='drive-401'){
        close()
        set({status:'driveExpired'})
      }else{
        const errors:Record<string,string>={sdk:'driveSdk',cancelled:'driveCancelled','drive-403':'driveDenied',
          'drive-429':'driveLimit','Update required':'driveUpgrade','Storage changed':'driveAccount',
          'Local changed':'driveChanged',changed:'driveChanged','Remote changed':'driveChanged',
          'Invalid backup':'driveInvalid',quota:'driveLimit',identity:'driveAccount'}
        set({status:!navigator.onLine?'driveOffline':errors[code]??'driveFailure',preview:undefined})
      }
    }finally{
      if(id===generation){
        set({busy:false})
        if(dirty&&state.preview){
          refreshPreview()
        }else if(dirty&&(state.status==='driveCurrent'||state.status==='driveChanged')){
          if(state.automatic)schedule()
          else set({status:'drivePending'})
        }
      }
    }
  }
  function save(base:Checkpoint,automatic=state.automatic){
    const value={base,automatic}
    localStorage.setItem(savedKey,JSON.stringify(value))
    link=value
    set({status:'driveCurrent',used:drive?.used,preview:undefined,branches:undefined,selected:undefined,automatic})
  }
  async function review(id:number,auto=false,selected?:string){
    const storage=drive
    if(!storage)return
    dirty=false
    set({preview:undefined,branches:undefined,selected})
    if(!navigator.onLine)throw Error('offline')
    const {heads,used}=await storage.list()
    guard(id)
    set({used})
    const fork=heads.length>1
    if(fork){
      // A newer client may own a sibling. Validate all before offering resolution.
      const device=(await snapshot()).preferences
      for(const row of heads)await decodeWorkspace(await storage.fetchFile(row),device)
      guard(id)
      set({branches:heads.map(row=>({id:storage.key(row),time:row.createdTime}))})
      if(!selected){set({status:'driveConflict'});return}
    }
    const adapter=storage.adapter(selected)
    const preview=await previewSync(localWorkspace,adapter,link?.base)
    guard(id)
    if(fork){
      if(preview.action==='missing'||preview.action==='upload')throw Error('Remote changed')
      set({preview,status:'driveConflict'})
      return
    }
    if(preview.action==='matched'){save(preview.checkpoint);return}
    if(preview.action==='current'){set({status:'driveCurrent'});return}
    if(auto&&link?.automatic&&preview.action==='upload'&&!dirty){
      const base=await preview.upload()
      guard(id)
      save(base)
      return
    }
    set({preview,status:preview.action==='missing'?'driveMissing':preview.action==='conflict'?'driveConflict':'driveReview'})
  }
  function check(selected?:string){
    clearTimeout(timer)
    return run(id=>review(id,false,selected))
  }
  // Counts and confirmation callbacks belong to one local snapshot.
  function refreshPreview(){
    const automatic=!!link?.automatic&&state.preview?.action==='upload'&&!state.branches
    clearTimeout(timer)
    set({preview:undefined,selected:undefined,status:'drivePending'})
    if(automatic)schedule()
    else timer=window.setTimeout(()=>void check(),300)
  }
  function schedule(){
    clearTimeout(timer)
    if(!drive||!link?.automatic||state.busy||state.preview||state.branches)return
    if(!navigator.onLine){set({status:'driveOffline'});return}
    set({status:'drivePending'})
    timer=window.setTimeout(()=>{
      if(!state.preview&&!state.branches&&state.automatic)void run(id=>review(id,true))
    },4000)
  }
  function watch(){
    function changed(parts:Record<string,unknown>){
      if(!drive||!Object.keys(parts).some(k=>k.startsWith('idb://horizon-within-local/')))return
      dirty=true
      if(!state.busy&&state.preview){refreshPreview();return}
      if(!state.busy&&!state.automatic&&!state.preview)set({status:'drivePending'})
      schedule()
    }
    function resume(){
      if(!drive||state.busy)return
      if(state.status==='driveOffline'||(!state.preview&&!state.branches)){
        clearTimeout(timer)
        void run(id=>review(id,dirty))
      }
    }
    function offline(){if(drive)set({status:'driveOffline'})}
    function storageChange(event:StorageEvent){
      if(session&&(event.key===savedKey||event.key===null||event.key==='horizon-within:mode'))close()
    }
    Dexie.on('storagemutated',changed)
    window.addEventListener('focus',resume)
    window.addEventListener('online',resume)
    window.addEventListener('offline',offline)
    window.addEventListener('storage',storageChange)
    return ()=>{
      Dexie.on('storagemutated').unsubscribe(changed)
      window.removeEventListener('focus',resume)
      window.removeEventListener('online',resume)
      window.removeEventListener('offline',offline)
      window.removeEventListener('storage',storageChange)
    }
  }
  function connect(ready:()=>void|Promise<void>){
    const prepared=state.status==='driveReady'
    return run(async id=>{
      if(!prepared&&!session){
        await prepareGoogle()
        guard(id)
        set({status:'driveReady'})
        return
      }
      const result=await authorize()
      if(id!==generation){result.disconnect();return}
      session=result
      expiry=window.setTimeout(()=>{close();set({status:'driveExpired'})},Math.max(0,result.expiry-Date.now()))
      set({label:result.label})
      await ready()
      guard(id)
      const stored=localStorage.getItem(savedKey)
      const saved:Link|undefined=stored?JSON.parse(stored):undefined
      if(saved&&saved.base?.target!==JSON.stringify(['google',result.account,'home']))throw Error('Storage changed')
      drive=googleDrive(result)
      link=saved
      set({automatic:link?.automatic??false})
      await review(id)
    })
  }
  function apply(direction:'upload'|'download',refresh:()=>Promise<void>){
    const {preview,selected}=state
    const storage=drive
    if(!preview||!storage)return
    return run(async id=>{
      if(selected){
        const {heads}=await storage.list()
        const row=heads.find(item=>storage.key(item)===selected)
        if(!row||storage.revision(heads)!==state.branches?.map(item=>item.id).sort().join(','))throw Error('Remote changed')
        await storage.adapter().write(await storage.fetchFile(row),storage.revision(heads))
        guard(id)
        await review(id)
        return
      }
      if(direction==='upload'&&preview.upload){
        const base=await preview.upload()
        guard(id)
        save(base)
      }else if(direction==='download'&&preview.download){
        const base=await preview.download()
        guard(id)
        dirty=false
        try{save(base)}finally{await refresh()}
      }
    })
  }
  function forget(){
    close()
    if(localStorage.getItem(savedKey)!==null)localStorage.removeItem(savedKey)
  }
  function disconnect(erase:boolean){
    return run(async id=>{
      if(erase){
        const before=await snapshot()
        guard(id)
        await replaceLocal(before,blankSnapshot())
      }
      forget()
      if(erase)location.reload()
    })
  }
  function toggle(){
    if(!link)return
    const next={...link,automatic:!link.automatic}
    try{localStorage.setItem(savedKey,JSON.stringify(next))}
    catch{set({status:'driveFailure'});return}
    link=next
    set({automatic:next.automatic})
    if(next.automatic)schedule()
    else {clearTimeout(timer);void check()}
  }
  return {watch,close,forget,check,apply,connect,disconnect,toggle,
    get:()=>state,subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}},
    linked:()=>!!link}
}
export const driveSync=createDriveSync()
