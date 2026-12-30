import {composition,generator} from './composition'
import {fitCard} from './cardText'
import {derivedBackground,backdropColor,cardInk,resolveBackground} from './boardColors'
import {arrange,batchStyle,moved} from './cardGroup'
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
    const title=draft.freeform.boxes['7']
    const neighbors=draft.items.filter(i=>!i.locked&&!i.boardTitle).map(i=>draft.freeform.boxes[i.id])
    expect(neighbors.every(b=>b.y>=title.y+title.height)).toBe(true)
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
  expect(draft.background).toMatchObject({auto:expect.any(String)})
  expect(draft.items[7].ink).toBe(board.items[7].ink)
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

test('group changes preserve independent fields and respect separate locks',()=>{
  const board=fixture()
  board.items[0].designLocked=true
  board.items[1].positionLocked=true
  const ids=['0','1','4']
  const next=batchStyle(board,ids,{bold:!board.items[1].bold})
  expect(next.items[1]).toEqual({...board.items[1],bold:!board.items[1].bold})
  for(const i of [0,2,4])expect(next.items[i]).toEqual(board.items[i])
  for(const arrangement of ['structured','natural','playful'] as const){
    const changed=design(board,{...initialDesign,layout:'collage',arrangement,keepText:false,palette:['#abcdef']})!
    expect(changed.items[0]).toEqual(board.items[0])
    expect(changed.freeform.boxes['1']).toEqual(board.freeform.boxes['1'])
    expect(validateBoard(changed)).toBeTruthy()
  }
})
test('group movement clamps shared deltas and distribution preserves the outside edges',()=>{
  const boxes=fixture().freeform.boxes
  const ids=['0','2','3']
  const result=moved(boxes,ids,10000,-10)
  expect(result['3'].x-result['0'].x).toBe(900)
  expect(result['1']).toEqual(boxes['1'])
  expect(arrange(boxes,ids,'spreadX')['2'].x).toBe(450)
  expect(arrange(boxes,ids,'scale',1.1)['2'].width).toBe(286)
})

test('multi-image delete and undo restore both assets together',async()=>{
  const {store,images}=demoBoardStorage(new Map(),new Map())
  const before=fixture()
  const uploads=['one','two'].map((id,index)=>{
    const blob=new Blob([id])
    const picture={id,mime:'image/png',width:10,height:10,bytes:blob.size}
    before.items[index]={...before.items[index],kind:'image',alt:id,picture}
    return {picture,blob}
  })
  await expect(store.save(before,uploads.slice(1))).rejects.toThrow()
  expect(images.size).toBe(0)
  const saved=await store.save(before,uploads)
  const empty=await saveStep(store,saved,{...emptyBoard(saved.scope),revision:saved.revision})
  expect(images.size).toBe(0)
  const restored=await saveStep(store,empty,empty,undefined,'undo')
  expect(boardPictures(restored)).toHaveLength(2)
  expect([...images.keys()]).toEqual(['one','two'])
  await saveStep(store,restored,restored,undefined,'redo')
  expect(images.size).toBe(0)
})

test('adaptive tones stay distinct and manual colors stay fixed',()=>{
  for(const palette of Object.values(presets)){
    for(const tone of ['soft','deep','blend','deepBlend'] as const){
      const bg=derivedBackground(palette,tone)
      expect(validateBoard({...fixture(),background:bg})).toBe(true)
      if(bg.kind!=='image')expect(palette).not.toContain(bg.color)
      expect(resolveBackground(bg,presets.ocean)).toEqual(derivedBackground(presets.ocean,tone))
    }
  }
  expect(resolveBackground({kind:'solid',color:'#003344'},presets.ocean)).toEqual({kind:'solid',color:'#003344'})
  expect(validateBoard({...fixture(),designPrefs:{rotate:'false'} as never})).toBe(false)
})
test('transparent cards sample their local gradient and respect explicit ink',()=>{
  const item={...fixture().items[0],paper:'transparent',ink:undefined}
  const gradient={kind:'gradient',color:'#000000',end:'#ffffff'} as const
  expect(cardInk(item,backdropColor(gradient,.1,.1,2))).toBe('#ffffff')
  expect(cardInk(item,backdropColor(gradient,.9,.9,2))).toBe('#142d38')
  expect(cardInk({...item,ink:'#123456'},'#000000')).toBe('#123456')
})

test('all five layouts shuffle geometry independently of content, palette and rotation',()=>{
  const board=fixture()
  for(const layout of layouts){
    const options={...initialDesign,layout,focus:'2',ratio:1.35}
    let current=design(board,options)!
    for(let i=0;i<10;i++){
      options.variant++
      const next=design(board,options)!
      expect(Object.values(next.freeform.boxes)).not.toEqual(Object.values(current.freeform.boxes))
      expect(validateBoard(next)).toBe(true)
      expect(next.items).toEqual(board.items)
      expect(next.freeform.boxes['4']).toEqual(board.freeform.boxes['4'])
      current=next
    }
  }
})
test('Focus preserves its lead across ring shapes and respects fixed sizes',()=>{
  const board=fixture()
  board.items[4].locked=false
  for(let variant=0;variant<10;variant++){
    const draft=design(board,{...initialDesign,layout:'focusLayout',focus:'2',variant,resize:false})!
    const lead=draft.freeform.boxes['2']
    expect(lead.x+lead.width/2).toBe(0)
    expect(lead.y+lead.height/2).toBe(0)
    for(const box of Object.values(draft.freeform.boxes)){
      expect(box.width).toBe(260)
      expect(box.height).toBe(200)
    }
  }
})

test('short last rows are redistributed and Focus uses multiple layers',()=>{
  for(let variant=0;variant<24;variant++){
    for(const count of [5,11,12,28]){
      const {slots}=composition({...initialDesign,ratio:1.75,variant},count,generator(variant))
      const rows=new Map<number,number>()
      for(const slot of slots)rows.set(slot.y,(rows.get(slot.y)??0)+1)
      expect(Math.min(...rows.values())).toBeGreaterThanOrEqual(2)
      expect(Math.max(...slots.map(s=>s.w))).toBeLessThan(400)
    }
    const {lead,slots}=composition({...initialDesign,layout:'focusLayout',variant},27,generator(variant))
    expect(slots).toHaveLength(27)
    expect(lead!.w/250).toBeGreaterThanOrEqual(1.25)
    expect(lead!.w/250).toBeLessThanOrEqual(3)
  }
})
test('text measurement fits short copy, grows long cards and reports fixed overflow',()=>{
  const item={...fixture().items[0],body:'Dream big.'}
  const metrics={details:{},measure:(text:string,font:string)=>text.length*Number(font.match(/(\d+)px/)![1])*.6}
  const small=fitCard(item,200,140,metrics,.3,true,true)
  const big=fitCard(item,440,340,metrics,.3,true,true)
  expect(big.size!).toBeGreaterThan(small.size!)
  const long={...item,body:'More words '.repeat(30)}
  expect(fitCard(long,200,140,metrics,.3,true,true).height).toBeGreaterThan(140)
  expect(fitCard(long,200,140,metrics,.3,false,true).overflow).toBe(true)
  expect(fitCard(long,200,140,metrics,.3,true,false).size).toBe(item.size)
})
