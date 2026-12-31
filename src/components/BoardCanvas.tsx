import {moved} from '../domain/cardGroup'
import {fittedView,selectionInset} from '../domain/boardGeometry'
import {Keyboard,Lock} from 'lucide-react'
import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react'
import {useTranslation} from 'react-i18next'
import {bound,clamp,type Box} from '../domain/vision'

type Point={x:number,y:number}
type View=Point & {z:number}
type Drag={marquee?:boolean,view:View,start:Point,id:string,rotate:boolean,resize:boolean,distance:number,box?:Box}
function gesture(points:Map<number,Point>) {
  const [a,b]=points.values()
  return b ? {start:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
    : {start:a,distance:1}
}
function zoom(v:View,a:Point,b:Point,factor:number) {
  const z=clamp(v.z*factor,.005,4)
  return {x:b.x-(a.x-v.x)*z/v.z,y:b.y-(a.y-v.y)*z/v.z,z}
}

export function useCanvas() {
  const viewport=useRef<HTMLDivElement>(null)
  const [view,setView]=useState<View>({x:0,y:0,z:1})
  function center() {
    return {x:(viewport.current?.clientWidth ?? 0)/2,y:(viewport.current?.clientHeight ?? 0)/2}
  }
  function fit(boxes:Box[],inset?:number) {
    const mid=center()
    setView(fittedView(boxes,2*mid.x,2*mid.y,inset))
  }
  function initialBox() {
    const mid=center()
    return bound({x:(mid.x-view.x)/view.z-128,y:(mid.y-view.y)/view.z-104,width:256,height:208,angle:0})
  }
  return {viewport,view,setView,center,fit,initialBox}
}

type Props={
  exportControl:ReactNode
  group:string[],multi:boolean,pick:(ids:string[])=>void,saveGroup:(boxes:Record<string,Box>)=>void,backdrop:ReactNode,locked:(id:string)=>boolean,canvas:ReturnType<typeof useCanvas>,ids:string[],boxes:Record<string,Box>,selected:string,busy:boolean,
  edit:(id:string)=>void,menu:(id:string,x:number,y:number)=>void,select:(id:string)=>void,save:(id:string,box:Box)=>void,render:(id:string,box:Box)=>ReactNode,empty:string
}
export function BoardCanvas({exportControl,group,multi,pick,saveGroup,backdrop,locked,edit,menu,canvas,ids,boxes,selected,busy,select,save,render,empty}:Props) {
  const {t}=useTranslation()
  const {viewport,view,setView,fit,center}=canvas
  const points=useRef(new Map<number,Point>())
  const drag=useRef<Drag|undefined>(undefined)
  const [preview,setPreview]=useState<{id:string,box:Box}>()
  const [rect,mark]=useState<{left:number,top:number,width:number,height:number}>()
  const toggle=(id:string)=>pick(group.includes(id)?group.filter(v=>v!==id):[...group,id])
  const movable=group.filter(id=>!locked(id))
  const shifted=(id:string,b:Box)=>moved(boxes,movable,b.x-boxes[id].x,b.y-boxes[id].y)
  const previewBoxes=preview&&group.length>1&&group.includes(preview.id)?shifted(preview.id,preview.box):boxes
  function track(e:PointerEvent<HTMLDivElement>) {
    const rect=e.currentTarget.getBoundingClientRect()
    points.current.set(e.pointerId,{x:e.clientX-rect.left,y:e.clientY-rect.top})
    return gesture(points.current)
  }
  const hold=useRef<number|undefined>(undefined)
  const lastTap=useRef({key:'',time:0})
  function cancelHold(){window.clearTimeout(hold.current)}
  useEffect(()=>{
    // Touch gestures are handled by pointer events. A synthesized click could hit
    // Save or a menu action underneath the finger when a dialog has just opened.
    const element=viewport.current
    const suppressClick=(event:TouchEvent)=>{if(event.cancelable)event.preventDefault()}
    element?.addEventListener('touchend',suppressClick,{passive:false})
    return ()=>{
      cancelHold()
      element?.removeEventListener('touchend',suppressClick)
    }
  },[viewport])
  function openMenu(id:string,x:number,y:number){
    cancelHold()
    points.current.clear()
    drag.current=undefined
    setPreview(undefined)
    lastTap.current.key=''
    menu(id,x,y)
  }
  function start(e:PointerEvent<HTMLDivElement>) {
    if (busy || e.button!==0 || points.current.size>=2) return
    cancelHold()
    const target=e.target as HTMLElement
    const id=points.current.size ? '' : target.closest<HTMLElement>('[data-item]')?.dataset.item ?? ''
    if(id&&(e.ctrlKey||e.metaKey||e.shiftKey||multi&&!group.includes(id))){toggle(id);return}
    e.currentTarget.setPointerCapture(e.pointerId)
    setPreview(undefined)
    mark(undefined)
    drag.current={marquee:!id&&(e.shiftKey||multi)&&!points.current.size,view,id,rotate:target.hasAttribute('data-rotate'),resize:target.hasAttribute('data-resize'),...track(e)}
    if(points.current.size===1&&!drag.current.marquee&&!group.includes(id))select(id)
    if(id&&!multi&&group.length<2&&e.pointerType==='touch'&&!drag.current.resize&&!drag.current.rotate){
      const {clientX,clientY}=e
      hold.current=window.setTimeout(()=>openMenu(id,clientX,clientY),500)
    }
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const d=drag.current
    if (!d || !points.current.has(e.pointerId)) return
    const {start:a,distance}=track(e)
    if(d.marquee){
      mark({left:Math.min(d.start.x,a.x),top:Math.min(d.start.y,a.y),width:Math.abs(d.start.x-a.x),height:Math.abs(d.start.y-a.y)})
      return
    }
    if (!d.id) return setView(zoom(d.view,d.start,a,distance/d.distance))
    const dx=(a.x-d.start.x)/d.view.z,dy=(a.y-d.start.y)/d.view.z
    if(locked(d.id)){if(Math.hypot(dx,dy)*d.view.z>3){cancelHold();drag.current=undefined}return}
    const box=boxes[d.id]
    if (!box || (!d.box && Math.hypot(dx,dy)*d.view.z<3)) return
    cancelHold()
    if(d.rotate){
      const theta=(p:Point)=>Math.atan2(p.y-d.view.y-(box.y+box.height/2)*d.view.z,p.x-d.view.x-(box.x+box.width/2)*d.view.z)
      const angle=box.angle+(theta(a)-theta(d.start))*180/Math.PI
      const step=e.shiftKey?15:1
      d.box={...box,angle:(Math.round(angle/step)*step+540)%360-180}
      setPreview({id:d.id,box:d.box})
      return
    }
    const r=box.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r)
    const width=clamp(box.width+dx*c+dy*s,160,1600)
    const height=clamp(box.height+dy*c-dx*s,120,1600)
    const dw=width-box.width,dh=height-box.height
    d.box=bound(d.resize ? {...box,width,height,x:box.x+(dw*(c-1)-dh*s)/2,y:box.y+(dh*(c-1)+dw*s)/2}
      : {...box,x:box.x+dx,y:box.y+dy})
    setPreview({id:d.id,box:d.box})
  }
  function finish(e:PointerEvent<HTMLDivElement>) {
    cancelHold()
    if (!points.current.delete(e.pointerId)) return
    const d=drag.current
    drag.current=undefined
    setPreview(undefined)
    mark(undefined)
    if(d?.marquee&&e.type==='pointerup'){
      if(rect)pick(ids.filter(id=>{
        const b=boxes[id],x=view.x+b.x*view.z,y=view.y+b.y*view.z
        return x<rect.left+rect.width&&x+b.width*view.z>rect.left&&y<rect.top+rect.height&&y+b.height*view.z>rect.top
      }))
      else pick([])
      return
    }
    if(d?.id&&!d.box&&e.type==='pointerup'&&(multi||group.length>1)){
      if(multi)toggle(d.id)
      else select(d.id)
      return
    }
    if(d?.id&&!d.resize&&!d.box&&e.type==='pointerup'){
      const key=(d.rotate?'angle:':'card:')+d.id
      if(lastTap.current.key===key&&e.timeStamp-lastTap.current.time<400){
        if(d.rotate)save(d.id,{...boxes[d.id],angle:0})
        else edit(d.id)
        lastTap.current.key=''
      }else lastTap.current={key,time:e.timeStamp}
    }else lastTap.current.key=''
    if (d?.box && e.type==='pointerup'){
      if(group.length>1&&group.includes(d.id))saveGroup(shifted(d.id,d.box))
      else save(d.id,d.box)
    }
  }
  return <>
    <div className="vision-window" ref={viewport} onPointerDown={start} onPointerMove={move}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
      {backdrop}
      {rect&&<div className="card-marquee" style={rect}/>}
      {!ids.length && <p>{empty}</p>}
      <div className="vision-plane" style={{transform:'translate('+view.x+'px,'+view.y+'px) scale('+view.z+')'}}>
        {ids.map(id=>{
          const box=previewBoxes!==boxes?previewBoxes[id]:preview?.id===id ? preview.box : boxes[id]
          return <button type="button" className="vision-card" data-item={id} key={id} aria-pressed={group.includes(id)}
            style={{left:box.x,top:box.y,width:box.width,height:box.height,transform:'rotate('+box.angle+'deg)'}}
            onContextMenu={e=>{
              e.preventDefault()
              if(!busy&&!points.current.size)openMenu(id,e.clientX,e.clientY)
            }}
            onFocus={e=>{if(e.currentTarget.matches(':focus-visible')) fit([boxes[id]],selectionInset)}}
            onClick={e=>{if(!e.detail){if(multi||e.ctrlKey||e.metaKey)toggle(id);else select(id)}}}
            onKeyDown={e=>{
              if(!busy&&e.key==='F10'&&e.shiftKey){
                e.preventDefault()
                const rect=e.currentTarget.getBoundingClientRect()
                openMenu(id,rect.left,rect.top)
                return
              }

            }}>
            {render(id,box)}
            {locked(id)&&<span className="card-lock" title={t('locked')}><Lock size={16}/></span>}
            {!multi&&group.length<2&&selected===id&&!locked(id)&&<span data-rotate="" aria-hidden="true" title={t('angle')} style={{transform:'translateX(-50%) scale('+clamp(1/view.z,.5,3)+')'}}>↻</span>}
            {!multi&&group.length<2&&selected===id && !locked(id) && <span data-resize="" aria-hidden="true" style={{transform:'scale('+clamp(1/view.z,.5,3)+')'}}>↘</span>}
          </button>
        })}
      </div>
    </div>
    <div className="vision-tools board-footer">
      <button className="period" aria-label={t('zoomOut')} onClick={()=>setView(zoom(view,center(),center(),.8))}>−</button>
      <select className="period zoom-level" aria-label={t('zoomLevel')} value="" onChange={e=>{if(e.target.value)setView(zoom(view,center(),center(),Number(e.target.value)/100/view.z))}}>
        <option value="">{Math.round(view.z*100)}%</option>
        {[25,50,75,100,125,150,200].map(n=><option key={n} value={n}>{n}%</option>)}
      </select>
      <button className="period" aria-label={t('zoomIn')} onClick={()=>setView(zoom(view,center(),center(),1.25))}>+</button>
      <button className="period" onClick={()=>setView(zoom(view,center(),center(),1/view.z))}>100%</button>
      {group.length>0&&<button className="period" onClick={()=>fit(group.map(id=>boxes[id]),selectionInset)}>{t('fitSelection')}</button>}
      <button className="period" onClick={()=>fit(ids.map(id=>boxes[id]))}>{t('fitBoard')}</button>
      <ShortcutHelp/>
      {exportControl}
    </div>
    <small>{t('boardHelp')} {t('zoomHelp')}</small>
  </>
}

function ShortcutHelp(){
  const {t}=useTranslation()
  const ref=useRef<HTMLDialogElement>(null)
  const rows=[
    ['Ctrl + C','boardCopy'],['Ctrl + X','boardCut'],['Ctrl + V','boardPaste'],
    ['Ctrl + A','selectCards'],['Ctrl + D','duplicate'],['Delete','remove'],
    ['Esc','boardClear'],['Ctrl + Z','historyUndo'],['Ctrl + Y / Ctrl + Shift + Z','redo'],
    ['← ↑ ↓ →','nudgeCard'],['Shift + ← ↑ ↓ →','nudgeFar'],
  ] as const
  return <>
    <button className="period" aria-label={t('boardKeys')} title={t('boardKeys')} onClick={()=>ref.current?.showModal()}><Keyboard/></button>
    <dialog ref={ref} className="editor board-keys" aria-label={t('boardKeys')}>
      <h2>{t('boardKeys')}</h2>
      <p>{t('keyHint')}</p>
      <dl>{rows.map(([keys,label])=><div key={keys}><dt>{t(label)}</dt><dd><kbd>{keys}</kbd></dd></div>)}</dl>
      <button className="period" onClick={()=>ref.current?.close()}>{t('close')}</button>
    </dialog>
  </>
}
