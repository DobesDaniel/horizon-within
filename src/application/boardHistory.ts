import type {BoardStore} from './BoardStore'
import {boardPictures,type Board,type Upload} from '../domain/vision'
type Step={board:Board,upload?:Upload,bytes:number}
export type Direction='undo'|'redo'
type History={undo:Step[],redo:Step[],revision:number}
const sessions=new WeakMap<BoardStore,Map<Board['scope'],History>>()
export function clearHistory(store:BoardStore){sessions.delete(store)}

export function historyFor(store:BoardStore,board:Board){
  let scopes=sessions.get(store)
  if(!scopes){scopes=new Map();sessions.set(store,scopes)}
  let h=scopes.get(board.scope)
  if(!h||h.revision!==board.revision){
    h={undo:[],redo:[],revision:board.revision}
    scopes.set(board.scope,h)
  }
  return h
}

// One edit can replace or remove at most one owned image. Keep only the
// displaced blob, and advance the stacks only after a successful transaction.
export async function saveStep(store:BoardStore,before:Board,next:Board,upload?:Upload,direction?:Direction){
  const h=historyFor(store,before)
  if(direction){
    const step=h[direction].at(-1)
    if(!step)return before
    next={...step.board,revision:before.revision}
    upload=step.upload
  }
  const retained=new Set(boardPictures(next).map(p=>p.id))
  const picture=boardPictures(before).find(p=>!retained.has(p.id))
  const blob=picture&&await store.image(picture.id)
  if(picture&&!blob)throw Error('Missing image')
  const result=await store.save(next,upload)
  const stack=direction==='undo'?h.redo:h.undo
  if(direction)h[direction].pop()
  else h.redo=[]
  stack.push({board:before,upload:picture&&blob?{picture,blob}:undefined,
    bytes:JSON.stringify(before).length*2+(blob?.size??0)})
  h.revision=result.revision
  let bytes=[...h.undo,...h.redo].reduce((n,s)=>n+s.bytes,0)
  while(h.undo.length+h.redo.length>50||bytes>32*1024*1024){
    const oldest=(h.undo.length>=h.redo.length?h.undo:h.redo).shift()!
    bytes-=oldest.bytes
  }
  return result
}
