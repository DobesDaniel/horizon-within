const scope='https://www.googleapis.com/auth/drive.appdata'
export const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID as string|undefined

type Token={access_token:string,expires_in:number,scope:string,error?:string}
type OAuth={initTokenClient(options:{
  client_id:string,scope:string,include_granted_scopes:boolean,prompt:string,
  callback:(token:Token)=>void,error_callback:()=>void
}):{requestAccessToken:()=>void}}
function api(){
  return (window as Window & {google?:{accounts:{oauth2:OAuth}}}).google?.accounts.oauth2
}
let loading:Promise<void>|undefined
export function prepareGoogle(){
  if(api())return Promise.resolve()
  return loading??=new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    const fail=()=>{clearTimeout(timer);loading=undefined;script.remove();reject(Error('sdk'))}
    const timer=setTimeout(fail,15000)
    script.onload=()=>{clearTimeout(timer);if(api())resolve();else fail()}
    script.onerror=fail
    document.head.append(script)
  })
}

export async function authorize(){
  const token=await new Promise<Token>((resolve,reject)=>{
    const sdk=api()
    if(!clientId||!sdk)return reject(Error('sdk'))
    const timer=setTimeout(()=>reject(Error('cancelled')),180000)
    const fail=()=>{clearTimeout(timer);reject(Error('cancelled'))}
    sdk.initTokenClient({client_id:clientId,scope,include_granted_scopes:false,prompt:'select_account',
      callback:t=>{
        clearTimeout(timer)
        if(t.error||!t.access_token||!t.scope?.split(' ').includes(scope)||!(t.expires_in>0))fail()
        else resolve(t)
      },error_callback:fail}).requestAccessToken()
  })
  const expiry=Date.now()+Number(token.expires_in)*1000-30000
  const stop=new AbortController()
  async function request(path:string,options:RequestInit={}){
    if(Date.now()>=expiry||stop.signal.aborted)throw Error('expired')
    const result=await fetch('https://www.googleapis.com/'+path,{...options,signal:stop.signal,
      redirect:'error',cache:'no-store',credentials:'omit',
      headers:{...options.headers,Authorization:'Bearer '+token.access_token}})
    if(!result.ok)throw Error('drive-'+result.status)
    return result
  }
  const {user}=await (await request('drive/v3/about?fields=user(permissionId,displayName,emailAddress)')).json()
  if(!user?.permissionId)throw Error('identity')
  return {request,expiry,disconnect:()=>stop.abort(),account:String(user.permissionId),
    label:String(user.emailAddress||user.displayName||user.permissionId)}
}
export type GoogleSession=Awaited<ReturnType<typeof authorize>>
