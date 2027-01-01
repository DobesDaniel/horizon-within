import {resolveLayout} from './dashboard'
import {previousWidgets,originalWidgets} from './workspace'
import {test,expect,vi} from 'vitest'
import {blankSnapshot,decodeBackup,encodeBackup,validateData,encodeWorkspace,decodeWorkspace} from './backup'
import {emptyBoard,place} from './vision'
import type {Goal} from './goals'
import type {Challenge} from './challenges'

const goal:Goal={title:'Read',target:1,type:'completion',priority:'',id:'g',scope:2024,revision:1,
  state:'active',category:'book',description:'',motivation:'',deadline:'',entries:[{id:'e',note:'',amount:1,date:'2024-01-01'}]}
const challenge:Challenge={title:'Walk',id:'c',target:1,type:'dailyCompletion',category:'',goalId:'g',
  revision:1,description:'',motivation:'',percent:100,start:'2024-01-01',end:'2024-01-02',unit:'',cancelled:false,
  logs:[{value:true,note:'',date:'2024-01-01'}]}
function sample(){
  const data=blankSnapshot()
  data.goals=[structuredClone(goal),{...structuredClone(goal),id:'parent',scope:'longTerm'}]
  data.goals[0].longTermId='parent'
  data.challenges=[structuredClone(challenge)]
  for(const scope of [2024,2025,'longTerm'] as const){
    const board=emptyBoard(scope)
    board.revision=2
    board.items.push({id:'i',kind:'quote',title:'',body:'Příběh',description:'',alt:'',category:'book',goalId:'g'})
    data.boards.push(place(board,'i',{x:-10,y:15,width:260,height:200,angle:12}))
  }
  return data
}

test('M11.2.2 preserves linked records and checks image bytes before decoding',async()=>{
  const data=sample()
  const blob=new Blob([Uint8Array.of(255,216,255,217)],{type:'image/jpeg'})
  data.goals[0].cover={id:'photo',width:1,height:1,mime:'image/jpeg',bytes:blob.size}
  data.images.set('photo',blob)
  const {file}=await encodeWorkspace(data)
  const close=vi.fn()
  vi.stubGlobal('createImageBitmap',async()=>({width:1,height:1,close}))
  try {
    const restored=await decodeWorkspace(file,data.preferences)
    expect(restored.goals).toEqual(data.goals)
    expect(restored.challenges).toEqual(data.challenges)
    expect(restored.boards).toEqual(data.boards)
    expect(await restored.images.get('photo')?.arrayBuffer()).toEqual(await blob.arrayBuffer())
    const damaged=new Blob([file.slice(0,-1),'x'])
    await expect(decodeWorkspace(damaged,data.preferences)).rejects.toThrow()
    expect(close).toHaveBeenCalledOnce()
  } finally {vi.unstubAllGlobals()}
})

test('round trip preserves Unicode, multiple periods, references and complete preferences',async()=>{
  const data=sample()
  Object.assign(data.boards[0].items[0],{kind:'freeText',font:'Georgia',ink:'#144477',size:36,bold:true,align:'center'})
  Object.assign(data.boards[1].items[0],{showQuotes:false,paper:'#63ae94',ink:'#120518'})
  data.boards[0].palette=['#123456','#abcdef']
  data.boards[0].background={kind:'gradient',color:'#112233',end:'#aabbcc'}
  data.boards[0].freeform.output={preset:'phone',width:1440,height:2560}
  data.boards[0].items[0].boardTitle=true
  data.boards[0].items[0].locked=true
  data.preferences.layout='custom'
  data.preferences.widths={todayList:'wide',week:'compact'}
  data.preferences.appBackground='balanced'
  data.preferences.greetingName='Alex'
  data.preferences.goalCards={style:'tinted',color:'category'}
  data.preferences.challengeCards={style:'colored',color:'module'}
  data.preferences.goalView='table'
  data.preferences.hidden=['recentActivity']
  data.preferences.weekStart=0
  data.preferences.language='cs'
  expect(await decodeBackup(await encodeBackup(data))).toEqual(data)
})
test('invalid tracker styles and color sources cannot enter through a backup',()=>{
  const data=sample()
  Object.assign(data.preferences.goalCards,{style:'unknown'})
  expect(()=>validateData(data)).toThrow()
  Object.assign(data.preferences.goalCards,{style:'accent',color:'unknown'})
  expect(()=>validateData(data)).toThrow()
})
test('legacy tracker settings are optional and invalid view names are rejected',()=>{
  const data=sample()
  Reflect.deleteProperty(data.preferences,'goalCards')
  Reflect.deleteProperty(data.preferences,'challengeCards')
  Reflect.deleteProperty(data.preferences,'goalView')
  Reflect.deleteProperty(data.preferences,'challengeView')
  expect(()=>validateData(data)).not.toThrow()
  Object.assign(data.preferences,{goalView:'unknown'})
  expect(()=>validateData(data)).toThrow()
})

test('all rule types survive a backup without recalculating schedules',async()=>{
  const data=sample()
  const schedule={start:'2024-01-01',end:'2024-01-07',weekStart:0 as const,successPercent:75}
  data.goals.push(
    {...goal,id:'count',type:'count',target:5},
    {...goal,id:'number',type:'numeric',unit:'km',baseline:0,comparison:'>='},
    {...goal,id:'limit',type:'threshold',comparison:'<'},
    {...goal,id:'steps',type:'milestone',steps:[{id:'one',title:'Step'}],entries:[{...goal.entries[0],stepId:'one'}]},
    {...goal,id:'weekly',type:'consistency',schedule})
  const log=challenge.logs[0]
  data.challenges.push(
    {...challenge,id:'numeric',type:'dailyNumeric',logs:[{...log,value:2}]},
    {...challenge,id:'frequency',type:'frequency',weekStart:0,logs:[{...log,id:'one'}]},
    {...challenge,id:'total',type:'cumulative',logs:[{...log,id:'two',value:1.5}]},
    {...challenge,id:'threshold',type:'threshold',readingType:'time',comparison:'<',target:500,logs:[{...log,value:480}]},
    {...challenge,id:'avoid',type:'avoidance'},
    {...challenge,id:'idea',start:'',end:'',logs:[]})
  expect(await decodeBackup(await encodeBackup(data))).toEqual(data)
})

test('unsupported versions are rejected even with a matching checksum',async()=>{
  const json=JSON.stringify({...blankSnapshot(),images:[],hashes:[],format:'horizon-within',version:2,exportedAt:new Date().toISOString()})
  const bytes=new TextEncoder().encode(json)
  const header=new DataView(new ArrayBuffer(4))
  header.setUint32(0,bytes.length)
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  await expect(decodeBackup(new Blob([header.buffer,bytes,hash]))).rejects.toThrow()
})

test('M7.4 backups without module colors and last year keep the chosen accent',async()=>{
  const data=sample()
  const preferences={...data.preferences,accent:'rose',period:2024,palette:undefined,custom:undefined,lastYear:undefined}
  const manifest={...data,preferences,images:[],hashes:[],format:'horizon-within',version:1,exportedAt:new Date().toISOString()}
  const bytes=new TextEncoder().encode(JSON.stringify(manifest))
  const header=new DataView(new ArrayBuffer(4))
  header.setUint32(0,bytes.length)
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  const restored=await decodeBackup(new Blob([header.buffer,bytes,hash]))
  expect(restored.preferences.palette).toBe('custom')
  expect(restored.preferences.custom.goals).toBe('rose')
  expect(restored.preferences.lastYear).toBe(2024)
})

test('invalid layouts, duplicated identities, histories and missing references are rejected',()=>{
  for(const mutate of [
    (s:ReturnType<typeof sample>)=>s.boards[0].freeform.order.push('i'),
    (s:ReturnType<typeof sample>)=>s.boards.push(s.boards[0]),
    (s:ReturnType<typeof sample>)=>s.goals.pop(),
    (s:ReturnType<typeof sample>)=>s.goals[0].entries.push(s.goals[0].entries[0]),
    (s:ReturnType<typeof sample>)=>s.challenges[0].logs.push(s.challenges[0].logs[0]),
    (s:ReturnType<typeof sample>)=>s.preferences.order.pop(),
    (s:ReturnType<typeof sample>)=>s.categories.splice(2,1),
    (s:ReturnType<typeof sample>)=>s.challenges[0].goalId='unknown',
    (s:ReturnType<typeof sample>)=>s.boards[0].items[0].goalId='unknown',
    (s:ReturnType<typeof sample>)=>s.goals[0].id='__proto__',
  ]){
    const data=sample()
    mutate(data)
    expect(()=>validateData(data)).toThrow()
  }
})
test('missing and unowned images cannot produce a backup',async()=>{
  const data=sample()
  data.goals[0].cover={id:'a',width:1,height:1,mime:'image/webp',bytes:3}
  await expect(encodeBackup(data)).rejects.toThrow()
  data.images.set('a',new Blob(['abc'],{type:'image/webp'}))
  data.images.set('b',new Blob(['abc'],{type:'image/webp'}))
  await expect(encodeBackup(data)).rejects.toThrow()
})
test('truncation, modified manifest, modified image and trailing bytes are rejected',async()=>{
  const data=sample()
  data.goals[0].cover={id:'a',width:1,height:1,mime:'image/webp',bytes:3}
  data.images.set('a',new Blob(['abc'],{type:'image/webp'}))
  const file=await encodeBackup(data)
  for(const bad of [file.slice(0,2),file.slice(0,-1),new Blob([file,'x']),
    new Blob([file.slice(0,-1),'d']),new Blob([file.slice(0,12),'x',file.slice(13)])]){
    await expect(decodeBackup(bad)).rejects.toThrow()
  }
})

test('legacy five-module preferences inherit Dashboard for Settings and preserve custom choices',async()=>{
  const data=sample()
  const custom={dashboard:'rose',calendar:'blue',challenges:'amber',goals:'cyan','vision-board':'violet'}
  Object.assign(data.preferences,{palette:'custom',custom})
  const restored=await decodeBackup(await encodeBackup(data))
  expect(restored.preferences.custom).toEqual({...custom,settings:'rose'})
  restored.preferences.custom.settings='orange'
  expect((await decodeBackup(await encodeBackup(restored))).preferences.custom.settings).toBe('orange')
})

test('legacy dashboard backups retain hidden widgets and reject duplicate order',async()=>{
  const data=sample()
  for(const key of ['layout','widths','greetingName'])Reflect.deleteProperty(data.preferences,key)
  data.preferences.order=[...originalWidgets]
  data.preferences.hidden=['recentActivity']
  const restored=await decodeBackup(await encodeBackup(data))
  expect(restored.preferences.layout).toBe('custom')
  expect(restored.preferences.hidden).toEqual(expect.arrayContaining(['recentActivity','heatmap']))
  data.preferences.order.push('overview')
  expect(()=>validateData(data)).toThrow()
})

test('pre-Welcome layouts restore without adding a visible card',async()=>{
  const data=sample()
  data.preferences.order=[...previousWidgets].reverse()
  data.preferences.layout='custom'
  const restored=await decodeBackup(await encodeBackup(data))
  expect(restored.preferences.hidden).toEqual(['welcome'])
  expect(restored.preferences.order).toEqual([...data.preferences.order,'welcome'])
})

test('dashboard views round trip independently and reject unknown chart options',async()=>{
  const data=sample()
  const p=data.preferences
  p.views.focus=resolveLayout(p,'focus')
  p.views.focus.settings.welcomeStyle='themed'
  p.views.insights=resolveLayout(p,'insights')
  p.views.insights.settings.range=7
  p.disabledViews=['custom']
  const restored=await decodeBackup(await encodeBackup(data))
  expect(restored.preferences).toEqual(p)
  Object.assign(p.views.focus.settings,{yearChart:'invalid'})
  expect(()=>validateData(data)).toThrow()
})

test('per-widget palette, fixed color and independent periods survive import',async()=>{
  const data=sample()
  data.preferences.appearance={defaults:{palette:'app'},insights:{heatmap:{weeks:12,palette:'ocean'},trend:{weeks:4,color:'fixed',fixed:'#837abb'}}}
  expect((await decodeBackup(await encodeBackup(data))).preferences.appearance).toEqual(data.preferences.appearance)
  Object.assign(data.preferences.appearance.insights!.trend!,{fixed:'invalid'})
  expect(()=>validateData(data)).toThrow()
})

test('M10.14 preserves older backups and rejects unknown backgrounds',async()=>{
  const data=sample()
  Reflect.deleteProperty(data.preferences,'appBackground')
  expect((await decodeBackup(await encodeBackup(data))).preferences.appBackground).toBe('vivid')
  Object.assign(data.preferences,{appBackground:'unknown'})
  expect(()=>validateData(data)).toThrow()
})
