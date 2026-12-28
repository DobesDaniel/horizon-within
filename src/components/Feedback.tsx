import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'

type Prompt={message:string,action:string,resolve:(answer:boolean)=>void}
export function ask(message:string,action='remove') {
  return new Promise<boolean>(resolve=>window.dispatchEvent(new CustomEvent('hw-confirm',{detail:{message,action,resolve}})))
}
export function notify(label='boardSaved') {
  window.dispatchEvent(new CustomEvent('hw-toast',{detail:label}))
}
export function useDismiss(dialog:{current:HTMLDialogElement|null},busy:boolean){
  const dirty=useRef(false)
  const {t}=useTranslation()
  useEffect(()=>{
    const el=dialog.current
    if(!el)return
    const reset=()=>{dirty.current=false}
    const mark=()=>{dirty.current=true}
    const click=(e:MouseEvent)=>{
      const button=(e.target as Element).closest('button')
      if(button?.type==='button'&&!button.classList.contains('dismiss')&&
        (button.hasAttribute('aria-pressed')||button.closest('fieldset'))) mark()
    }
    el.addEventListener('click',click)
    el.addEventListener('close',reset)
    el.addEventListener('input',mark)
    el.addEventListener('change',mark)
    return ()=>{el.removeEventListener('click',click);el.removeEventListener('close',reset);el.removeEventListener('input',mark);el.removeEventListener('change',mark)}
  },[dialog])
  async function dismiss(){
    if(!busy&&(!dirty.current||await ask(t('discardHint'),'discard')))dialog.current?.close()
  }
  return {dismiss,cancel:(e:{preventDefault:()=>void})=>{e.preventDefault();void dismiss()},
    button:<button type="button" className="dismiss" aria-label={t('closeWindow')} onClick={dismiss}>×</button>}
}
export function Feedback(){
  const {t}=useTranslation()
  const ref=useRef<HTMLDialogElement>(null)
  const [prompt,setPrompt]=useState<Prompt>()
  const [toast,setToast]=useState('')
  useEffect(()=>{
    let timer:number
    function request(e:Event){setPrompt((e as CustomEvent<Prompt>).detail)}
    function show(e:Event){
      setToast((e as CustomEvent<string>).detail)
      clearTimeout(timer)
      timer=window.setTimeout(()=>setToast(''),2600)
    }
    window.addEventListener('hw-confirm',request)
    window.addEventListener('hw-toast',show)
    return ()=>{clearTimeout(timer);window.removeEventListener('hw-confirm',request);window.removeEventListener('hw-toast',show)}
  },[])
  useEffect(()=>{if(prompt)ref.current?.showModal()},[prompt])
  function answer(ok:boolean){ref.current?.close();prompt?.resolve(ok);setPrompt(undefined)}
  return <>
    <dialog className="editor confirm" ref={ref} aria-labelledby="confirm-title" onCancel={()=>answer(false)}>
      {prompt&&<><h2 id="confirm-title">{t(prompt.action)}</h2><p>{prompt.message}</p>
        <div className="flex flex-wrap gap-2"><button onClick={()=>answer(false)}>{t('goBack')}</button>
        <button className="accept" onClick={()=>answer(true)}>{t(prompt.action)}</button></div></>}
    </dialog>
    {toast&&<div className="toast" role="status">✓ {t(toast)}</div>}
  </>
}
