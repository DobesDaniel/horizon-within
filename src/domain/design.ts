import {distribute,contrastInk} from './palettes'
import {bound,clamp,fonts,type Board,type Box,type VisionItem} from './vision'

export const layouts=['balanced','collage','focusLayout','masonry'] as const
export type Design={
  layout:typeof layouts[number],ratio:number,variant:number,focus:string,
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
  const movable=board.items.filter(i=>!i.locked&&!i.boardTitle)
  const title=board.items.find(i=>i.boardTitle)
  const focus=o.layout==='focusLayout'?(movable.find(i=>i.id===o.focus)??movable.find(i=>i.picture)??movable[0]):undefined
  const remaining=movable.filter(i=>i!==focus)
  let seed=o.variant+1
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  if(o.variant)for(let i=remaining.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[remaining[i],remaining[j]]=[remaining[j],remaining[i]]
  }
  const ratio=clamp(o.ratio,.15,6)
  const n=Math.max(1,movable.length+(focus?2:0))
  const cols=clamp(Math.round(Math.sqrt(n*ratio*.78)),1,n)
  const rows=Math.ceil(n/cols)
  // Vary spacing even when there are too few cards for multiple permutations.
  const spacing=[1,1.08,.96,1.14,1.04][o.variant%5]
  const width=Math.max(cols*306,rows*240*ratio)*spacing
  const cell=width/cols
  const height=Math.max(220,width/ratio/rows)
  const top=title?180:0
  const originX=-width/2,originY=-(height*rows+top)/2
  const used=board.items.filter(i=>i.locked).map(i=>({area:area(boxes[i.id]),image:false}))
  let failed=false
  function put(item:VisionItem,cx:number,cy:number,w:number,h:number){
    const old=boxes[item.id]
    const image=item.kind==='image'&&!item.title&&!item.description&&!item.category&&!item.goalId
    const free=item.kind==='freeText'
    const angle=o.rotate&&!item.boardTitle?Math.round(random()*12-6):0
    if(!o.resize){w=old.width;h=old.height}
    else if(image&&item.picture){
      const aspect=item.picture.width/item.picture.height
      w=Math.min(w,h*aspect);h=w/aspect
      const scale=Math.max(1,160/w,120/h)
      w*=scale;h*=scale
    }else{
      const font=o.keepText?item.size??(item.kind==='quote'?24:16):free?36:16
      const lines=[item.title,item.body,item.description].filter(Boolean).join('\n').split('\n')
      const count=lines.reduce((sum,line)=>sum+Math.max(1,Math.ceil(line.length*font*.63/Math.max(1,w-32))),0)
      h=Math.max(h,40+count*font*1.5+(item.goalId?80:0)+(item.category?26:0),item.kind==='image'?old.height:0)
    }
    const base=bound({x:0,y:0,width:w,height:h,angle})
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
  if(title&&!title.locked)put(title,0,originY+top/2,Math.min(width-20,1500),top-24)
  const y=originY+top
  if(focus)put(focus,0,y+height*rows/2,cell*1.65,height*1.65)
  const levels=Array<number>(cols).fill(y)
  const slots=Array.from({length:cols*rows},(_,i)=>({x:originX+cell*(i%cols+.5),y:y+height*(Math.floor(i/cols)+.5)}))
  if(focus)slots.sort((a,b)=>Math.hypot(b.x,b.y-top/2)-Math.hypot(a.x,a.y-top/2))
  remaining.forEach((item,index)=>{
    const slot=slots[index]
    if(o.layout==='masonry'){
      const col=levels.indexOf(Math.min(...levels))
      const h=height*(.73+random()*.56)
      put(item,originX+(col+.5)*cell,levels[col]+h/2,cell-24,h-20)
      levels[col]+=result[item.id].height+20
    }else if(o.layout==='collage'){
      put(item,slot.x+(random()-.5)*34,slot.y+(random()-.5)*30,cell*(.8+random()*.21),height*(.79+random()*.22))
    }else put(item,slot.x,slot.y,cell-24,height-24)
  })
  if(failed)return null
  const items=board.items.map((item,i)=>{
    if(item.locked)return item
    const next={...item}

    if(!o.keepText)Object.assign(next,{font:fonts[(i+o.variant)%fonts.length],size:item.kind==='freeText'?36:16,
      bold:!!item.boardTitle,italic:item.kind==='quote',align:'center'})
    return next
  })
  const next={...board,items,freeform:{...board.freeform,boxes:result}}
  if(!o.palette?.length)return next
  const palette=o.palette
  next.palette=[...palette]
  next.items=distribute(items,result,palette,o.variant)
  if(o.matchBackground){
    const color=palette[palette.length-1]
    next.background={kind:'solid',color}
    next.items=next.items.map(item=>item.kind==='freeText'&&!item.locked?{...item,ink:contrastInk(color)}:item)
  }
  return next
}
