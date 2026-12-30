import {fitCard,type TextMetricsForCard} from './cardText'
import {composition,generator} from './composition'
import {derivedBackground} from './boardColors'
import {distribute} from './palettes'
import {bound,clamp,fonts,type Board,type Box,type VisionItem} from './vision'

export const layouts=['balanced','collage','focusLayout','bento','editorial'] as const
export type Design={
  layout:typeof layouts[number],ratio:number,variant:number,focus:string,
  autoFit?:boolean,metrics?:TextMetricsForCard,onOverflow?:()=>void
  arrangement?:'structured'|'natural'|'playful',positions?:boolean,recolor?:boolean
  resize:boolean,rotate:boolean,overlap:boolean,palette?:string[],matchBackground?:boolean,keepText:boolean
}
export const initialDesign:Design={layout:'balanced',ratio:1,variant:0,focus:'',resize:true,
  rotate:false,overlap:false,keepText:true}

function area(b:Box){
  const angle=b.angle*Math.PI/180
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
  const w=(b.width*c+b.height*s)/2,h=(b.height*c+b.width*s)/2
  return {x:b.x+b.width/2,y:b.y+b.height/2,w,h}
}

// Use stable integer permutations so that applying a preview never rerolls it.
export function design(board:Board,o:Design):Board|null{
  const {boxes}=board.freeform
  const result={...boxes}
  const styled=board.items.map((item,i)=>item.locked||item.designLocked||o.keepText?item:{...item,
    font:fonts[(i+o.variant)%fonts.length],size:item.kind==='freeText'?36:16,
    bold:!!item.boardTitle,italic:item.kind==='quote',align:'center' as const})
  const sized=new Map<string,number>()
  function fit(item:VisionItem,width:number,height:number,grow:boolean){
    if(!o.metrics)return height
    const auto=!!o.autoFit&&!item.designLocked&&!item.locked
    const fitted=fitCard(item,width,height,o.metrics,generator(o.variant+item.id.length+Math.round(width))(),grow,auto)
    if(fitted.overflow)o.onOverflow?.()
    if(auto&&fitted.size)sized.set(item.id,fitted.size)
    return fitted.height
  }
  const movable=styled.filter(i=>!i.locked&&!i.positionLocked&&!i.boardTitle)
  const title=styled.find(i=>i.boardTitle)
  const focus=(o.layout==='focusLayout'||o.layout==='editorial')?(movable.find(i=>i.id===o.focus)??movable.find(i=>i.picture)??movable[0]):undefined
  const remaining=movable.filter(i=>i!==focus)
  const random=generator(o.variant)
  const {slots,lead}=composition(o,remaining.length,random)
  if(o.variant)for(let i=remaining.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[remaining[i],remaining[j]]=[remaining[j],remaining[i]]
  }
  const ratio=clamp(o.ratio,.15,6)
  const used=board.items.filter(i=>i.locked||i.positionLocked).map(i=>({area:area(boxes[i.id]),image:false}))
  let failed=false
  function put(item:VisionItem,cx:number,cy:number,w:number,h:number){
    const old=boxes[item.id]
    const image=item.kind==='image'&&!item.title&&!item.description&&!item.category&&!item.goalId
    const free=item.kind==='freeText'
    if(o.positions===false){
      result[item.id]=bound({...old,width:o.resize?w:old.width,height:o.resize?h:old.height,angle:o.rotate?Math.round(random()*12-6):old.angle})
      return
    }
    const angle=o.rotate&&!item.boardTitle?Math.round(random()*12-6):0
    if(!o.resize){w=old.width;h=old.height}
    else if(image&&item.picture&&o.layout!=='balanced'){
      const aspect=item.picture.width/item.picture.height
      w=Math.min(w,h*aspect);h=w/aspect
      const scale=Math.max(1,160/w,120/h)
      w*=scale;h*=scale
    }else if(!o.metrics){
      const font=o.keepText||item.designLocked?item.size??(item.kind==='quote'?24:16):free?36:16
      const lines=[item.title,item.body,item.description].filter(Boolean).join('\n').split('\n')
      const count=lines.reduce((sum,line)=>sum+Math.max(1,Math.ceil(line.length*font*.63/Math.max(1,w-32))),0)
      h=Math.max(h,40+count*font*1.5+(item.goalId?80:0)+(item.category?26:0),item.kind==='image'?old.height:0)
    }
    if(o.resize&&item!==focus&&!item.boardTitle&&!image&&o.layout!=='balanced'){
      const length=item.title.length+item.body.length+item.description.length+(item.goalId?40:0)
      if(length<85){
        w=Math.min(w,405)
        h=Math.min(h,305)
      }
    }
    const base=bound({x:0,y:0,width:w,height:h,angle})
    base.height=fit(item,base.width,base.height,o.resize)
    const candidates=[{x:cx,y:cy}]
    const half=area(base)
    for(const {area:a} of used){
      candidates.push({x:a.x+a.w+half.w+18,y:cy},{x:a.x-a.w-half.w-18,y:cy},
        {x:cx,y:a.y+a.h+half.h+18},{x:cx,y:a.y-a.h-half.h-18})
    }
    const distance=(p:typeof candidates[number])=>Math.abs(p.x-cx)/ratio+Math.abs(p.y-cy)
    for(const p of candidates.sort((a,b)=>distance(a)-distance(b))){
      const box=bound({...base,x:p.x-base.width/2,y:p.y-base.height/2})
      const b=area(box)
      if(used.some(({area:a,image:photo})=>{
        const gap=o.overlap&&image&&photo?-Math.min(a.w,b.w,a.h,b.h)*.28:6
        return Math.abs(a.x-b.x)<a.w+b.w+gap&&Math.abs(a.y-b.y)<a.h+b.h+gap
      }))continue
      result[item.id]=box
      used.push({area:b,image})
      return
    }
    failed=true
  }
  for(const item of styled){
    if(item.locked||item.positionLocked||o.positions===false)fit(item,boxes[item.id].width,boxes[item.id].height,false)
  }
  if(focus&&lead)put(focus,lead.x,lead.y,lead.w,lead.h)
  remaining.forEach((item,i)=>{
    const {x,y,w,h}=slots[i]
    put(item,x,y,w,h)
  })
  if(title&&!title.locked&&!title.positionLocked){
    const left=Math.min(0,...used.map(({area:a})=>a.x-a.w))
    const right=Math.max(0,...used.map(({area:a})=>a.x+a.w))
    const top=Math.min(0,...used.map(({area:a})=>a.y-a.h))
    const h=o.resize?156:boxes[title.id].height
    put(title,(left+right)/2,top-h/2-50,clamp(right-left,420,1500),h)
  }
  if(failed)return null
  const items=styled.map(item=>sized.has(item.id)?{...item,size:sized.get(item.id)}:item)
  const next={...board,items,freeform:{...board.freeform,boxes:result}}
  if(!o.palette?.length)return next
  const palette=o.palette
  next.palette=[...palette]
  if(o.recolor!==false)next.items=distribute(items,result,palette,o.variant)
  if(o.matchBackground){
    const roll=generator(o.variant+79)()
    const tone=roll<.4?'soft':roll<.7?'blend':roll<.9?'deep':'deepBlend'
    next.background=derivedBackground(palette,tone)
  }
  return next
}
