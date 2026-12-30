import type { Scope } from './goals'

export type Picture = { id: string, width: number, height: number, bytes: number, mime: string }
export type Upload = { picture: Picture, blob: Blob }
export const papers=['','#fff3cc','#ffe2d1','#fce0e8','#ede3ff','#ddeeff','#d9f3e5','#e4ebd8','#e8e8e8','#142d38']
export const fonts=['Segoe UI','Georgia','Verdana','Trebuchet MS','Courier New']
export const sizes=[16,24,36,52]
export const aligns=['left','center','right']
export const kinds = ['image','quote','note','goalCard','freeText'] as const
export type VisionItem = {
  positionLocked?:boolean,designLocked?:boolean,showQuotes?:boolean,locked?:boolean,boardTitle?:boolean
  paper?:string,ink?:string,font?:string,size?:number,align?:'left'|'center'|'right',bold?:boolean,italic?:boolean
  id: string, kind: typeof kinds[number], title: string, body: string, description: string,
  category: string, goalId: string, picture?: Picture, alt: string
}
export function displayBody(item:VisionItem){
  return item.kind==='quote'&&item.showQuotes!==false&&item.body?'“'+item.body+'”':item.body
}

export type Box = { x:number, y:number, width:number, height:number, angle:number }
export type Tone='soft'|'deep'|'blend'|'deepBlend'
export const designFlags=['autoFit','positions','resize','rotate','overlap','keepText','matchBackground','recolor'] as const
export type Background={kind:'solid',color:string,auto?:'soft'|'deep'}|{kind:'gradient',color:string,end:string,auto?:'blend'|'deepBlend'}|{kind:'image',picture:Picture}
export type Output={preset:'printA4'|'desktop'|'phone'|'custom',width:number,height:number}
export function validOutput(o:Output){
  return !!o&&['printA4','desktop','phone','custom'].includes(o.preset)&&
    [o.width,o.height].every(n=>Number.isInteger(n)&&n>=64&&n<=8192)&&o.width*o.height<=16000000
}
export type Board = {
  designPrefs?:Partial<Record<typeof designFlags[number],boolean>>
  paletteKind?:'randomColors'|'customColors'
  followPalette?:boolean,cardPalette?:boolean,toolPalette?:boolean
  guide?:{output:Output,margin:number}
  palette?:string[]
  background?:Background
  scope: Scope, revision: number, items: VisionItem[],
  freeform: { order:string[], boxes:Record<string,Box>,output?:Output }
}

export function emptyBoard(scope:Scope): Board {
  return {scope,revision:0,items:[],freeform:{order:[],boxes:{}}}
}

export const clamp = (n:number,min:number,max:number) => Math.min(max,Math.max(min,n))
export function bound(box:Box): Box {
  return {
    x:Math.round(clamp(box.x,-10000,10000)), y:Math.round(clamp(box.y,-10000,10000)),
    width:Math.round(clamp(box.width,160,1600)),height:Math.round(clamp(box.height,120,1600)),
    angle:Math.round(clamp(box.angle,-180,180)),
  }
}

// Choose the nearest available edge when the viewport center is occupied.
export function availableBox(center:Box,occupied:Box[]) {
  function available(b:Box) {
    return occupied.every(o=>b.x+b.width+16<=o.x || b.x>=o.x+o.width+16 ||
      b.y+b.height+16<=o.y || b.y>=o.y+o.height+16)
  }
  if (available(center)) return center
  const candidates=occupied.flatMap(o=>[
    {...center,x:o.x+o.width+20,y:o.y},{...center,x:o.x,y:o.y+o.height+20},
    {...center,x:o.x-center.width-20,y:o.y},{...center,x:o.x,y:o.y-center.height-20},
  ]).map(bound)
  const distance=(b:Box)=>Math.hypot(center.x-b.x,center.y-b.y)
  return candidates.sort((a,b)=>distance(a)-distance(b)).find(available) ?? center
}

export function place(board:Board,id:string,box:Box): Board {
  const {order,boxes} = board.freeform
  return {...board,freeform:{...board.freeform,order:order.includes(id) ? order : [...order,id],boxes:{...boxes,[id]:bound(box)}}}
}

export function reorder(board:Board,id:string,position:number): Board {
  const order = board.freeform.order.filter(key => key !== id)
  order.splice(clamp(position,0,order.length),0,id)
  return {...board,freeform:{...board.freeform,order}}
}

export function withoutItem(board:Board,id:string): Board {
  const boxes = {...board.freeform.boxes}
  delete boxes[id]
  return {...board,items:board.items.filter(item => item.id !== id),
    freeform:{...board.freeform,order:board.freeform.order.filter(key => key !== id),boxes}}
}

export function boardPictures(board?:Board):Picture[]{
  if(!board)return []
  const list=board.items.flatMap(item=>item.picture?[item.picture]:[])
  if(board.background?.kind==='image')list.push(board.background.picture)
  return list
}

const isColor=(s:unknown)=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)
export function validateBoard(board:Board) {
  const {order,boxes} = board.freeform
  if(board.freeform.output!==undefined&&!validOutput(board.freeform.output))return false
  if(board.paletteKind!==undefined&&(!board.palette||!['randomColors','customColors'].includes(board.paletteKind)))return false
  if([board.followPalette,board.cardPalette,board.toolPalette].some(v=>v!==undefined&&typeof v!=='boolean'))return false
  if(board.guide!==undefined&&(!board.guide||!validOutput(board.guide.output)||!Number.isFinite(board.guide.margin)||board.guide.margin<0||board.guide.margin>40))return false
  if(board.palette!==undefined&&(!Array.isArray(board.palette)||board.palette.length<1||
    board.palette.length>5||!Array.from(board.palette).every(isColor)))return false
  const prefs=board.designPrefs
  if(prefs!==undefined&&(!prefs||typeof prefs!=='object'||Array.isArray(prefs)||Object.entries(prefs).some(([k,v])=>!designFlags.some(flag=>flag===k)||typeof v!=='boolean')))return false
  const bg=board.background
  if(bg!==undefined){
    if(!bg||!['solid','gradient','image'].includes(bg.kind))return false
    if('auto' in bg&&bg.auto!==undefined&&!(bg.kind==='solid'&&(bg.auto==='soft'||bg.auto==='deep')||bg.kind==='gradient'&&(bg.auto==='blend'||bg.auto==='deepBlend')))return false
    if(bg.kind==='image'?!bg.picture:!isColor(bg.color)||('picture' in bg)||(bg.kind==='gradient'&&!isColor(bg.end)))return false
  }
  if(board.items.filter(i=>i.boardTitle).length>1)return false
  if (new Set(order).size !== order.length || order.length !== board.items.length ||
    new Set(board.items.map(i => i.id)).size !== order.length || Object.keys(boxes).length !== order.length) return false
  return board.items.every(item => {
    if((item.boardTitle&&item.kind!=='freeText')||(item.paper!==undefined&&item.paper!==''&&item.paper!=='transparent'&&!isColor(item.paper))||
      (item.ink!==undefined&&(typeof item.ink!=='string'||!/^#[0-9a-f]{6}$/i.test(item.ink)))||
      (item.font!==undefined&&!fonts.includes(item.font))||(item.size!==undefined&&(!Number.isInteger(item.size)||item.size<14||item.size>52))||
      (item.align!==undefined&&!aligns.includes(item.align))||
      [item.positionLocked,item.designLocked,item.bold,item.italic,item.locked,item.boardTitle,item.showQuotes].some(value=>value!==undefined&&typeof value!=='boolean'))return false
    const box = boxes[item.id]
    if (!box || !order.includes(item.id) || !kinds.includes(item.kind)) return false
    const normalized = bound(box)
    if (!(Object.keys(normalized) as (keyof Box)[]).every(k => Number.isFinite(box[k]) && normalized[k] === box[k])) return false
    if (item.kind === 'image') return !!item.picture && !!item.alt.trim()
    if (item.picture) return false
    return item.kind === 'goalCard' ? !!(item.goalId || item.title.trim()) : !!item.body.trim()
  })
}
