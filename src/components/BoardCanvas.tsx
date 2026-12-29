import {Lock} from 'lucide-react'
import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react'
import {useTranslation} from 'react-i18next'
import {bound,clamp,type Box} from '../domain/vision'

type Point={x:number,y:number}
type View=Point & {z:number}
type Drag={view:View,start:Point,id:string,rotate:boolean,resize:boolean,distance:number,box?:Box}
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
  function fit(boxes:Box[]) {
    const mid=center()
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    for (const {x,y,width,height,angle} of boxes) {
      const c=Math.abs(Math.cos(angle*Math.PI/180)),s=Math.abs(Math.sin(angle*Math.PI/180))
      const w=(width*c+height*s)/2,h=(height*c+width*s)/2
      left=Math.min(left,x+width/2-w)
      right=Math.max(right,x+width/2+w)
      top=Math.min(top,y+height/2-h)
      bottom=Math.max(bottom,y+height/2+h)
    }
    const z=Math.min(1,(2*mid.x-36)/(right-left),(2*mid.y-36)/(bottom-top))
    setView(boxes.length ? {x:mid.x-z*(left+right)/2,y:mid.y-z*(top+bottom)/2,z} : {x:0,y:0,z:1})
  }
  function initialBox() {
    const mid=center()
    return bound({x:(mid.x-view.x)/view.z-128,y:(mid.y-view.y)/view.z-104,width:256,height:208,angle:0})
  }
  return {viewport,view,setView,center,fit,initialBox}
}

type Props={
  backdrop:ReactNode,locked:(id:string)=>boolean,canvas:ReturnType<typeof useCanvas>,ids:string[],boxes:Record<string,Box>,selected:string,busy:boolean,
  edit:(id:string)=>void,menu:(id:string,x:number,y:number)=>void,select:(id:string)=>void,save:(id:string,box:Box)=>void,render:(id:string)=>ReactNode,empty:string
}
export function BoardCanvas({backdrop,locked,edit,menu,canvas,ids,boxes,selected,busy,select,save,render,empty}:Props) {
  const {t}=useTranslation()
  const {viewport,view,setView,fit,center}=canvas
  const points=useRef(new Map<number,Point>())
  const drag=useRef<Drag|undefined>(undefined)
  const [preview,setPreview]=useState<{id:string,box:Box}>()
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
    e.currentTarget.setPointerCapture(e.pointerId)
    setPreview(undefined)
    drag.current={view,id,rotate:target.hasAttribute('data-rotate'),resize:target.hasAttribute('data-resize'),...track(e)}
    if (points.current.size===1) select(id)
    if(id&&e.pointerType==='touch'&&!drag.current.resize&&!drag.current.rotate){
      const {clientX,clientY}=e
      hold.current=window.setTimeout(()=>openMenu(id,clientX,clientY),500)
    }
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const d=drag.current
    if (!d || !points.current.has(e.pointerId)) return
    const {start:a,distance}=track(e)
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
    if(d?.id&&!d.resize&&!d.box&&e.type==='pointerup'){
      const key=(d.rotate?'angle:':'card:')+d.id
      if(lastTap.current.key===key&&e.timeStamp-lastTap.current.time<400){
        if(d.rotate)save(d.id,{...boxes[d.id],angle:0})
        else edit(d.id)
        lastTap.current.key=''
      }else lastTap.current={key,time:e.timeStamp}
    }else lastTap.current.key=''
    if (d?.box && e.type==='pointerup') save(d.id,d.box)
  }
  return <>
    <div className="vision-window" ref={viewport} onPointerDown={start} onPointerMove={move}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
      {backdrop}
      {!ids.length && <p>{empty}</p>}
      <div className="vision-plane" style={{transform:'translate('+view.x+'px,'+view.y+'px) scale('+view.z+')'}}>
        {ids.map(id=>{
          const box=preview?.id===id ? preview.box : boxes[id]
          return <button type="button" className="vision-card" data-item={id} key={id} aria-pressed={selected===id}
            style={{left:box.x,top:box.y,width:box.width,height:box.height,transform:'rotate('+box.angle+'deg)'}}
            onContextMenu={e=>{
              e.preventDefault()
              if(!busy&&!points.current.size)openMenu(id,e.clientX,e.clientY)
            }}
            onFocus={e=>{if(e.currentTarget.matches(':focus-visible')) fit([boxes[id]])}}
            onClick={e=>{if (!e.detail) select(id)}}
            onKeyDown={e=>{
              if(!busy&&e.key==='F10'&&e.shiftKey){
                e.preventDefault()
                const rect=e.currentTarget.getBoundingClientRect()
                openMenu(id,rect.left,rect.top)
                return
              }
              const delta:Record<string,number[]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
              if (!delta[e.key] || busy || locked(id)) return
              e.preventDefault()
              const [x,y]=delta[e.key],step=e.shiftKey?10:1
              select(id)
              save(id,bound({...box,x:box.x+x*step,y:box.y+y*step}))
            }}>
            {render(id)}
            {locked(id)&&<span className="card-lock" title={t('locked')}><Lock size={16}/></span>}
            {selected===id&&!locked(id)&&<span data-rotate="" aria-hidden="true" title={t('angle')} style={{transform:'translateX(-50%) scale('+clamp(1/view.z,.5,3)+')'}}>↻</span>}
            {selected===id && !locked(id) && <span data-resize="" aria-hidden="true" style={{transform:'scale('+clamp(1/view.z,.5,3)+')'}}>↘</span>}
          </button>
        })}
      </div>
    </div>
    <div className="vision-tools">
      <button className="period" aria-label={t('zoomOut')} onClick={()=>setView(zoom(view,center(),center(),.8))}>−</button>
      <span>{Math.round(view.z*100)}%</span>
      <button className="period" aria-label={t('zoomIn')} onClick={()=>setView(zoom(view,center(),center(),1.25))}>+</button>
      <button className="period" onClick={()=>fit(ids.map(id=>boxes[id]))}>{t('fitBoard')}</button>
    </div>
    <small>{t('boardHelp')}</small>
  </>
}
