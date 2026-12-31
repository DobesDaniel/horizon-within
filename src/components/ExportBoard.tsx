import {boardInset} from '../domain/boardGeometry'
import {Download} from 'lucide-react'
import type {Board,Background,Output} from '../domain/vision'
import {useEffect,useRef,useState,type RefObject} from 'react'
import {createPortal} from 'react-dom'
import {useTranslation} from 'react-i18next'
import {bounds,guide,pdf,render,signatures,type Signature,type Card} from '../application/boardExport'
import type {BoardStore} from '../application/BoardStore'
import {branding} from '../config/branding'

export function ExportBoard({cards,store,viewport,view,background,output,pinned,pin}:{pinned?:Board['guide'],pin:(guide?:Board['guide'])=>void,output?:Output,background?:Background,cards:Card[],store:BoardStore,
  viewport:RefObject<HTMLDivElement|null>,view:{x:number,y:number,z:number}}) {
  const {t}=useTranslation()
  const modal=useRef<HTMLDialogElement>(null)
  const [preset,setPreset]=useState<string>(output?.preset??'printA4')
  const [marks,setMarks]=useState<Record<string,Signature>>({
    printA4:'signature',desktop:'symbol',phone:'symbol',custom:'signature',
  })
  const [wide,setWide]=useState(!!output&&output.width>output.height&&output.preset==='printA4')
  const [custom,setCustom]=useState(output?.preset==='custom'?[output.width,output.height]:[1920,1080])
  const [margin,setMargin]=useState(pinned?.margin??10)
  const [asPdf,setPdf]=useState(!output||output.preset==='printA4')
  const [transparent,setTransparent]=useState(false)
  const [useBg,setUseBg]=useState(true)
  const [paper,setPaper]=useState('#ffffff')
  const [show,setShow]=useState(true)
  const [frame,setFrame]=useState(!!pinned)
  const [preview,setPreview]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [size,resize]=useState([0,0])
  const a4=preset==='printA4'
  const [width,height]=a4?(wide?[3508,2480]:[2480,3508]):preset==='desktop'?[3840,2160]:preset==='phone'?[1440,2560]:custom
  const pad=a4?Math.round(margin*2480/210):0
  useEffect(()=>{
    const el=viewport.current
    if(!el)return
    const observer=new ResizeObserver(()=>resize([el.clientWidth,el.clientHeight]))
    observer.observe(el)
    return ()=>observer.disconnect()
  },[viewport])
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
  const valid=[width,height].every(n=>Number.isInteger(n)&&n>=64&&n<=8192)&&width*height<=16000000&&margin>=0&&margin<=40
  const rect=guide(size[0],size[1],valid?width/height:1)
  const inset=rect.width*pad/width
  async function generate(){
    if(!valid||!cards.length)return
    setBusy(true);setError(false)
    try{
      const area=frame?{x:(rect.x+inset-view.x)/view.z,y:(rect.y+inset-view.y)/view.z,
        width:(rect.width-2*inset)/view.z,height:(rect.height-2*inset)/view.z}:bounds(cards)
      const canvas=await render(cards,store,width,height,pad,area,!asPdf&&transparent?'':paper,show,t,useBg&&(asPdf||!transparent)?background:undefined,marks[preset],frame||a4?0:boardInset)
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,asPdf?'image/jpeg':'image/png',.95))
      if(!blob)throw Error()
      setPreview(URL.createObjectURL(blob))
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  async function download(){
    const a=document.createElement('a')
    a.download=branding.name+'-'+preset+(asPdf?'.pdf':'.png')
    a.href=preview
    if(asPdf){
      const jpeg=await (await fetch(preview)).blob()
      a.href=URL.createObjectURL(pdf(jpeg,width,height,a4))
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }
    a.click()
  }
  return <>
    {frame&&<button className="period" onClick={()=>setFrame(false)}>{t('hideFrame')}</button>}
    <button className="period board-export" disabled={!cards.length} onClick={()=>modal.current?.showModal()}><Download aria-hidden="true"/>{t('exportBoard')}</button>
    {frame&&valid&&viewport.current&&createPortal(<div className="guide" style={{left:rect.x,top:rect.y,width:rect.width,height:rect.height}}>
      {pad>0&&<div style={{position:'absolute',inset}}/>}
    </div>,viewport.current)}
    {frame&&<small className="frame-help">{t('frameHelp')}</small>}
    <dialog ref={modal} className="editor goal-editor export" aria-labelledby="export-title"
      onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>{setPreview('');setError(false)}}>
      <form onSubmit={e=>{e.preventDefault();void generate()}}>
        <h2 id="export-title">{t('exportBoard')}</h2>
        {preview?<><img src={preview} alt={t('preview')}/>
          <button type="button" className="primary" onClick={download}>{t('download')} · {asPdf?'PDF':'PNG'}</button>
          <button type="button" onClick={()=>setPreview('')}>{t('goBack')}</button></>:
          <fieldset disabled={busy}>
            <div className="formats">{['printA4','desktop','phone','custom'].map(key=><button type="button" key={key} aria-pressed={preset===key}
              onClick={()=>{setPreset(key);setPdf(key==='printA4')}}>{t(key)}</button>)}</div>
            {a4&&<><label><input type="checkbox" checked={wide} onChange={e=>setWide(e.target.checked)}/>{t('landscape')}</label>
              <label>{t('margin')}<input type="number" min="0" max="40" required value={margin} onChange={e=>setMargin(Number(e.target.value))}/></label></>}
            {preset==='custom'&&<><div className="horizon-row">{custom.map((n,i)=><label key={i}>{t(i?'heightBox':'widthBox')}
              <input required type="number" min="64" max="8192" value={n||''} onChange={e=>setCustom(custom.map((v,j)=>i===j?Number(e.target.value):v))}/></label>)}</div>
              <small>{t('limitSize')}</small><label><input type="checkbox" checked={asPdf} onChange={e=>setPdf(e.target.checked)}/>PDF</label></>}
            <label>{t('exportMark')}
              <select value={marks[preset]} onChange={event=>{
                const mark=signatures.find(id=>id===event.target.value)
                if(mark)setMarks({...marks,[preset]:mark})
              }}>
                {signatures.map(id=><option key={id} value={id}>{t('mark_'+id)}</option>)}
              </select>
            </label>
            <label><input type="checkbox" checked={show} onChange={e=>setShow(e.target.checked)}/>{t('showResults')}</label>
            {!asPdf&&<label><input type="checkbox" checked={transparent} onChange={e=>setTransparent(e.target.checked)}/>{t('transparent')}</label>}
            {background&&(asPdf||!transparent)&&<label><input type="checkbox" checked={useBg} onChange={e=>setUseBg(e.target.checked)}/>{t('useBg')}</label>}
            {(asPdf||!transparent)&&(!background||!useBg||a4)&&<label>{t('paper')}<input type="color" value={paper} onChange={e=>setPaper(e.target.value)}/></label>}
            <button type="button" disabled={!valid} onClick={()=>{
              pin({output:{preset:preset as Output['preset'],width,height},margin});setFrame(true);modal.current?.close()
            }}>{t('pinFrame')}</button>
            {pinned&&<button type="button" onClick={()=>{pin();setFrame(false);modal.current?.close()}}>{t('clearFrame')}</button>}
            <button type="button" disabled={!valid} aria-pressed={frame} onClick={()=>{setFrame(!frame);if(!frame)modal.current?.close()}}>{t('frame')}</button>
            <button className="primary" disabled={!valid||!cards.length}>{busy?'…':t('preview')} · {width} × {height}</button>
          </fieldset>}
        {error&&<p role="alert">{t('exportFailed')}</p>}
        <button type="button" disabled={busy} onClick={()=>modal.current?.close()}>{t('closeWindow')}</button>
      </form>
    </dialog>
  </>
}
