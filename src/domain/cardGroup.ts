import {bound,clamp,sizes,type Board,type Box,type VisionItem} from './vision'

export const arrangements=['left','center','right','top','middle','bottom','spreadX','spreadY'] as const
type Move=typeof arrangements[number]|'scale'
export function arrange(boxes:Record<string,Box>,ids:string[],op:Move,factor=1){
  if(!ids.length)return boxes
  const next={...boxes}
  const vertical=['top','middle','bottom','spreadY'].includes(op)
  const pos=vertical?'y':'x',dim=vertical?'height':'width'
  const sorted=[...ids].sort((a,b)=>boxes[a][pos]-boxes[b][pos])
  const start=boxes[sorted[0]][pos]
  const end=Math.max(...ids.map(id=>boxes[id][pos]+boxes[id][dim]))
  const gap=(end-start-ids.reduce((n,id)=>n+boxes[id][dim],0))/Math.max(1,ids.length-1)
  const top=Math.min(...ids.map(id=>boxes[id].y))
  let cursor=start
  for(const id of sorted){
    const b=boxes[id]
    if(op==='scale')next[id]=bound({...b,x:start+(b.x-start)*factor,y:top+(b.y-top)*factor,width:b.width*factor,height:b.height*factor})
    else{
      const value=op.startsWith('spread')?cursor:['left','top'].includes(op)?start:['bottom','right'].includes(op)?end-b[dim]:(start+end-b[dim])/2
      next[id]=bound({...b,[pos]:value})
    }
    cursor+=b[dim]+gap
  }
  return next
}
export function batchStyle(board:Board,ids:string[],patch:Partial<Pick<VisionItem,'paper'|'ink'|'align'|'font'|'bold'|'italic'|'size'>>,step=0){
  return {...board,items:board.items.map(i=>{
    if(!ids.includes(i.id)||i.locked||i.designLocked||i.kind==='freeText'&&patch.paper!==undefined)return i
    const current=i.size??(i.kind==='quote'?24:i.kind==='freeText'?36:16)
    const size=step>0?sizes.find(s=>s>current):[...sizes].reverse().find(s=>s<current)
    return {...i,...patch,...(step&&size?{size}:{})}
  })}
}
export function moved(boxes:Record<string,Box>,ids:string[],dx:number,dy:number){
  const next={...boxes}
  const delta=(key:'x'|'y',n:number)=>clamp(n,Math.max(...ids.map(id=>-10000-boxes[id][key])),Math.min(...ids.map(id=>10000-boxes[id][key])))
  const x=delta('x',dx),y=delta('y',dy)
  for(const id of ids)next[id]=bound({...boxes[id],x:boxes[id].x+x,y:boxes[id].y+y})
  return next
}
