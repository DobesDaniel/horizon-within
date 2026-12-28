import {useEffect,useRef} from 'react'
import {useLocation,useNavigate} from 'react-router'

// Consume once after the destination has loaded its own current records.
export function useQuickAction(ready:boolean,open:(action:string,id:string)=>void) {
  const {state,pathname,key}=useLocation()
  const navigate=useNavigate()
  const consumed=useRef('')
  useEffect(()=>{
    if (!ready || typeof state?.action!=='string' || consumed.current===key) return
    consumed.current=key
    open(state.action,state.id)
    void navigate(pathname,{replace:true,state:null})
  },[ready,state,key,pathname,navigate,open])
}
