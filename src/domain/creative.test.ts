import {presets,luminance,contrastInk,generatePalette,palettePaper} from './palettes'
import {branding} from '../config/branding'
import {test,expect} from 'vitest'
import {design,layouts,initialDesign} from './design'
import {quotes,drawQuote,quoteCard,topics,randomQuoteStyle} from './inspiration'
import {displayBody,emptyBoard,place,validateBoard,boardPictures,type Board} from './vision'
import {demoBoardStorage} from '../data/boards'
import {historyFor,saveStep} from '../application/boardHistory'

function fixture(){
  let board=emptyBoard(2028)
  for(let i=0;i<12;i++){
    const item=quoteCard('Content '+i,randomQuoteStyle(undefined,()=>0.5),String(i))
    if(i===7){item.kind='freeText';item.boardTitle=true}
    if(i===4)item.locked=true
    board.items.push(item)
    board=place(board,item.id,{x:300*i,y:100,width:260,height:200,angle:0})
  }
  return board
}
test('all layout styles keep content, layer order, fixed cards and the title',()=>{
  const board=fixture()
  for(const layout of layouts)for(const ratio of [9/16,16/9,210/297,1]){
    const options={...initialDesign,layout,ratio,variant:2,focus:'2'}
    const draft=design(board,options)!
    expect(validateBoard(draft)).toBe(true)
    expect(draft.items).toEqual(board.items)
    expect(draft.freeform.order).toEqual(board.freeform.order)
    expect(draft.freeform.boxes['4']).toEqual(board.freeform.boxes['4'])
    expect(draft.freeform.boxes['7'].y).toBeLessThan(draft.freeform.boxes['2'].y)
    expect(design(board,options)).toEqual(draft)
    const boxes=Object.values(draft.freeform.boxes)
    for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){
      expect(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y).toBe(true)
    }
  }
})
test('quote catalog is bilingual, unique and avoids recent repetitions',()=>{
  expect(quotes.length).toBeGreaterThanOrEqual(150)
  for(const language of [0,1]){
    expect(new Set(quotes.map(q=>q.text[language])).size).toBe(quotes.length)
    expect(quotes.every(q=>!!q.text[language]?.trim())).toBe(true)
  }
  for(const topic of topics){
    const ids=Array.from({length:11},()=>drawQuote(topic))
    expect(new Set(ids).size).toBe(11)
    expect(ids.every(id=>quotes[id].topic===topic)).toBe(true)
  }
})
test('random quote styles stay readable, diverse and valid for storage',()=>{
  let seed=42
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const board=fixture()
  const colors=new Set<string>()
  function brightness(hex:string){
    const [r,g,b]=hex.slice(1).match(/../g)!.map(pair=>{
      const c=parseInt(pair,16)/255
      return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4
    })
    return 0.05+0.2126*r+0.7152*g+0.0722*b
  }
  for(let i=0;i<1000;i++){
    const style=randomQuoteStyle(board.items[0].paper,random)
    const ratio=brightness(style.paper)/brightness(style.ink)
    expect(Math.max(ratio,1/ratio)).toBeGreaterThanOrEqual(4.5)
    expect(style.paper).not.toBe(board.items[0].paper)
    colors.add(style.paper)
    board.items[0]=quoteCard('New',style,'0')
    expect(validateBoard(board)).toBe(true)
  }
  expect(colors.size).toBeGreaterThan(990)
  expect(randomQuoteStyle('#000000',()=>0).paper).toBe('#ffffff')
})
test('invalid backgrounds, multiple titles and forged flags are rejected',()=>{
  const b=fixture()
  expect(validateBoard({...b,background:{kind:'solid',color:'url(a)'}})).toBe(false)
  b.items[0]={...b.items[0],kind:'freeText',boardTitle:true}
  expect(validateBoard(b)).toBe(false)
  Object.assign(b.items[0],{boardTitle:false,locked:1})
  expect(validateBoard(b)).toBe(false)
})
test('history caps changes, isolates scopes, drops redo branches and retains failed steps',async()=>{
  const {store}=demoBoardStorage(new Map(),new Map())
  let b=fixture()
  for(let i=0;i<54;i++)b=await saveStep(store,b,place(b,'0',{...b.freeform.boxes['0'],x:i}))
  const h=historyFor(store,b)
  expect(h.undo).toHaveLength(50)
  expect(historyFor(store,emptyBoard('longTerm')).undo).toHaveLength(0)
  b=await saveStep(store,b,b,undefined,'undo')
  expect(b.freeform.boxes['0'].x).toBe(52)
  expect(h.redo).toHaveLength(1)
  await expect(saveStep(store,b,{...b,revision:0})).rejects.toThrow()
  expect(h.redo).toHaveLength(1)
  b=await saveStep(store,b,{...b,background:{kind:'solid',color:'#112233'}})
  expect(b.background?.kind).toBe('solid')
  expect(h.redo).toHaveLength(0)
})
test('undo and redo restore and release displaced image blobs',async()=>{
  const {store,images}=demoBoardStorage(new Map(),new Map())
  let b:Board=emptyBoard(2026)
  for(const id of ['one','two']){
    const blob=new Blob([id])
    const picture={id,mime:'image/png',width:10,height:10,bytes:blob.size}
    b=await saveStep(store,b,{...b,background:{kind:'image',picture}},{picture,blob})
  }
  expect([...images.keys()]).toEqual(['two'])
  b=await saveStep(store,b,b,undefined,'undo')
  expect(boardPictures(b)[0].id).toBe('one')
  expect([...images.keys()]).toEqual(['one'])
  b=await saveStep(store,b,b,undefined,'redo')
  expect(boardPictures(b)[0].id).toBe('two')
  expect([...images.keys()]).toEqual(['two'])
})

test('all palette families produce readable ink and usable quote colors',()=>{
  const families=[...Object.values(presets),branding.palette,...[0,0.3,0.55,0.99].map(n=>generatePalette(()=>n))]
  expect(families).toHaveLength(13)
  for(const colors of families){
    expect(new Set(colors).size).toBe(5)
    expect(palettePaper(colors,colors[0]).paper).not.toBe(colors[0])
    for(const paper of colors){
      expect(paper).toMatch(/^#[0-9a-f]{6}$/)
      const ink=contrastInk(paper)
      const brightness=(color:string)=>luminance(parseInt(color.slice(1),16))+0.05
      const ratio=brightness(ink)/brightness(paper)
      expect(Math.max(ratio,1/ratio)).toBeGreaterThanOrEqual(4.5)
    }
  }
})
test('palette application balances cards, protects photos and locks, and matches the heading',()=>{
  const board=fixture()
  board.items[0].kind='image'
  const palette=presets.ocean
  const draft=design(board,{...initialDesign,palette,matchBackground:true})!
  expect(draft.palette).toEqual(palette)
  expect(draft.background).toEqual({kind:'solid',color:palette[4]})
  expect(draft.items[7].ink).toBe(contrastInk(palette[4]))
  for(const i of [0,4])expect(draft.items[i]).toEqual(board.items[i])
  const counts=palette.map(color=>draft.items.filter(item=>item.paper===color).length)
  expect(counts.reduce((a,b)=>a+b)).toBe(9)
  expect(Math.max(...counts)-Math.min(...counts)).toBeLessThanOrEqual(1)
  expect(board.palette).toBeUndefined()
  expect(design(draft,initialDesign)?.items).toEqual(draft.items)
})
test('palette validation accepts legacy boards and rejects unsafe or oversized values',()=>{
  const board=fixture()
  expect(validateBoard(board)).toBe(true)
  expect(validateBoard({...board,palette:['#ABC123']})).toBe(true)
  for(const palette of [[],['url(a)'],['#123'],Array(6).fill('#000000'),null,'red']){
    expect(validateBoard({...board,palette} as Board)).toBe(false)
  }
})

test('quotation marks default on for legacy quotes and only accept boolean overrides',()=>{
  const board=fixture()
  const item=board.items[0]
  expect(displayBody(item)).toBe('“Content 0”')
  expect(displayBody({...item,showQuotes:false})).toBe('Content 0')
  expect(displayBody({...item,kind:'note'})).toBe('Content 0')
  Object.assign(item,{showQuotes:'false'})
  expect(validateBoard(board)).toBe(false)
})
