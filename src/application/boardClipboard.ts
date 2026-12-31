import {moved} from '../domain/cardGroup'
import {place,type Board,type Box,type Upload,type VisionItem} from '../domain/vision'
import type {BoardStore} from './BoardStore'

export type CardClip={items:VisionItem[],boxes:Record<string,Box>,images:Map<string,Blob>,cut:boolean}

export async function captureCards(board:Board,selection:string[],store:BoardStore,cut=false):Promise<CardClip>{
  const selected=new Set(selection)
  const byId=new Map(board.items.map(item=>[item.id,item]))
  const items=board.freeform.order.filter(id=>selected.has(id)).map(id=>byId.get(id)!)
  const images=new Map<string,Blob>()
  const boxes:Record<string,Box>={}
  for(const item of items){
    boxes[item.id]=board.freeform.boxes[item.id]
    if(item.picture){
      const blob=await store.image(item.picture.id)
      if(!blob)throw Error('Missing image')
      images.set(item.picture.id,blob)
    }
  }
  return {items,boxes,images,cut}
}

export function pasteCards(board:Board,clip:CardClip,offset:number){
  const ids=clip.items.map(item=>item.id)
  const shifted=moved(clip.boxes,ids,offset,offset)
  const copies:string[]=[],files:Upload[]=[]
  let next=board
  for(const item of clip.items){
    const copy={...item,id:crypto.randomUUID(),boardTitle:clip.cut&&!!item.boardTitle&&!next.items.some(i=>i.boardTitle),
      locked:false,positionLocked:false,designLocked:false}
    if(item.picture){
      copy.picture={...item.picture,id:crypto.randomUUID()}
      files.push({blob:clip.images.get(item.picture.id)!,picture:copy.picture})
    }
    copies.push(copy.id)
    next=place({...next,items:[...next.items,copy]},copy.id,shifted[item.id])
  }
  return {next,copies,files}
}
