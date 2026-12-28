import {expect,test} from 'vitest'
import {availableBox,emptyBoard,place,reorder,validateBoard,withoutItem,type VisionItem} from './vision'
import {demoBoardStorage,detachItemLinks} from '../data/boards'

const note:VisionItem={id:'a',kind:'note',title:'',body:'Read',alt:'',category:'',description:'',goalId:''}
const box={x:2,y:4,width:200,height:200,angle:0}
const board=place({...emptyBoard(2026),items:[note]},note.id,box)
test('only allow preset styles and validated text colors on standalone text',()=>{
  const heading:VisionItem={...note,kind:'freeText',font:'Georgia',size:24,ink:'#123aBc'}
  expect(validateBoard({...board,items:[heading]})).toBe(true)
  for(const change of [{body:' '},{font:'other'},{ink:'red'},{size:99},{paper:'url(example)'}]){
    expect(validateBoard({...board,items:[{...heading,...change}]})).toBe(false)
  }
})

test('new cards avoid covering an existing card',()=>{
  expect(availableBox(box,[])).toEqual(box)
  const next=availableBox(box,[box])
  expect(Math.max(Math.abs(next.x-box.x),Math.abs(next.y-box.y))).toBeGreaterThan(200)
})
test('layout stays independent, bounded and consistent',()=>{
  const two=place({...board,items:[note,{...note,id:'b'}]},'b',{...box,x:-20000,angle:240})
  expect(two.freeform.boxes.b).toMatchObject({x:-10000,angle:180})
  expect(reorder(two,'b',0).freeform.order).toEqual(['b','a'])
  expect(reorder(two,'b',0).items).toBe(two.items)
  expect(withoutItem(two,'b')).toEqual(board)
  expect(validateBoard(place(board,'a',{...box,x:NaN}))).toBe(false)
  expect(validateBoard({...two,items:[note,note]})).toBe(false)
})
test('demo rejects stale writes and missing links without cross-period changes',async()=>{
  const {store}=demoBoardStorage(new Map(),new Map())
  await store.save(board)
  await expect(store.save(board)).rejects.toThrow()
  const copy=await store.load(2026)
  copy.items[0].category='gone'
  await expect(store.save(copy)).rejects.toThrow()
  expect((await store.load(2026)).items).toEqual([note])
  expect(await store.load('longTerm')).toEqual(emptyBoard('longTerm'))
})
test('goal deletion preserves card and invalidates previous revisions',()=>{
  const linked={...board,items:[{...note,kind:'goalCard' as const,goalId:'g'}]}
  detachItemLinks(linked,'goalId','g','Read')
  expect(linked.items[0]).toMatchObject({title:'Read',goalId:''})
  expect(linked.revision).toBe(1)
  expect(validateBoard(linked)).toBe(true)
})
test('image replacement and card deletion release only owned assets',async()=>{
  const {store,images}=demoBoardStorage(new Map(),new Map())
  const blob=new Blob(['abc'],{type:'image/webp'})
  const picture={id:'p',bytes:3,width:1,height:1,mime:blob.type}
  const item={...note,kind:'image' as const,picture,alt:'test'}
  const saved=await store.save({...board,items:[item]},{picture,blob})
  const next={...picture,id:'q'}
  await expect(store.save({...saved,items:[{...item,picture:next}]})).rejects.toThrow()
  expect(images.has('p')).toBe(true)
  const updated=await store.save({...saved,items:[{...item,picture:next}]},{picture:next,blob})
  expect([...images.keys()]).toEqual(['q'])
  await store.save(withoutItem(updated,'a'))
  expect(images.size).toBe(0)
})
