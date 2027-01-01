import {defaultCategories,icons,type Category} from './categories'
import {validChallenge,type Challenge} from './challenges'
import {validGoal,localDay,type Goal,type Scope} from './goals'
import {validateBoard,type Board,type Picture} from './vision'
import {previousWidgets,originalWidgets,accents,defaults,readPreferences,validYear,type Preferences} from './workspace'

export type Snapshot={
  preferences:Preferences,categories:Category[],goals:Goal[],challenges:Challenge[],boards:Board[],
  images:Map<string,Blob>
}
export function blankSnapshot():Snapshot {
  return {preferences:defaults(),categories:defaultCategories(),goals:[],challenges:[],boards:[],images:new Map()}
}
export function summary(data:Snapshot) {
  return {goals:data.goals.length,challenges:data.challenges.length,boards:data.boards.length,
    categories:data.categories.length,images:data.images.size,
    bytes:[...data.images.values()].reduce((sum,b)=>sum+b.size,0)}
}
function check(condition:unknown):asserts condition {
  if(!condition)throw Error('Invalid backup')
}
const text=(s:unknown)=>typeof s==='string'
const id=(s:string)=>text(s) && /^[a-zA-Z0-9_-]+$/.test(s) && !Object.hasOwn(Object.prototype,s)
const scope=(s:Scope)=>s==='longTerm'||validYear(s)
function ids(rows:{id:string}[]) {
  check(Array.isArray(rows) && rows.every(r=>id(r.id)))
  const set=new Set(rows.map(r=>r.id))
  check(set.size===rows.length)
  return set
}
function revision(n:number) {
  check(Number.isSafeInteger(n) && n>0 && n<Number.MAX_SAFE_INTEGER-1)
}

export function validateData(data:Omit<Snapshot,'images'>) {
  const {preferences,categories,goals,challenges,boards}=data
  const prefs=readPreferences(preferences)
  for(const key of Object.keys(prefs) as (keyof Preferences)[]) {
    if(preferences.layout!==undefined && Array.isArray(preferences.order) &&
      preferences.order.length===previousWidgets.length && !preferences.order.includes('welcome') &&
      (key==='order'||key==='hidden')){
      check(JSON.stringify(prefs[key].filter(id=>id!=='welcome'))===JSON.stringify(preferences[key]))
      continue
    }
    if(preferences.layout===undefined && (key==='order'||key==='hidden')){
      check(JSON.stringify(prefs[key].filter(id=>originalWidgets.some(old=>old===id)))===JSON.stringify(preferences[key]))
      continue
    }
    if(['appBackground','appearance','views','disabledViews','layout','widths','greetingName','goalCards','challengeCards','goalView','challengeView','lastYear','palette','custom'].includes(key)&&preferences[key]===undefined)continue
    if(key==='custom'&&preferences.custom&&preferences.custom.settings===undefined){
      check(JSON.stringify(prefs.custom)===JSON.stringify({...preferences.custom,settings:prefs.custom.dashboard}))
      continue
    }
    check(JSON.stringify(prefs[key])===JSON.stringify(preferences[key]))
  }
  const today=localDay()
  const labels=ids(categories),targets=ids(goals)
  ids(challenges)
  const category=(s:string)=>s===''||labels.has(s)
  const pictures=new Map<string,Picture>()
  function picture(p:Picture) {
    check(id(p.id) && !pictures.has(p.id) && ['image/webp','image/png','image/jpeg'].includes(p.mime))
    check([p.width,p.height].every(n=>Number.isInteger(n)&&n>0&&n<=1600))
    check(Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=20*1024*1024)
    pictures.set(p.id,p)
  }
  for(const c of categories) {
    check(icons.includes(c.icon) && accents.includes(c.color))
    check(c.name===null?icons.some(i=>i===c.id):text(c.name)&&c.name.trim())
  }
  const parents=new Set(goals.filter(g=>g.scope==='longTerm').map(g=>g.id))
  for(const g of goals) {
    revision(g.revision)
    check(g.criteria===undefined||text(g.criteria))
    check(scope(g.scope)&&category(g.category)&&[g.title,g.description,g.motivation,g.deadline].every(text))
    check(['active','paused','cancelled'].includes(g.state)&&['','high','medium','low'].includes(g.priority))
    check(['completion','count','numeric','threshold','milestone','consistency'].includes(g.type))
    check(g.longTermId===undefined || (g.scope!=='longTerm' && parents.has(g.longTermId)))
    check(g.type==='numeric'||g.type==='threshold'||(g.baseline===undefined&&g.comparison===undefined))
    check(g.unit===undefined || text(g.unit))
    check((g.type==='consistency')===(g.schedule!==undefined))
    if(g.schedule)check(text(g.schedule.start)&&text(g.schedule.end))
    check((g.type==='milestone')===(g.steps!==undefined))
    if(g.steps){ids(g.steps);check(g.steps.every(s=>text(s.title)))}
    ids(g.entries)
    check(g.entries.every(e=>text(e.note)&&text(e.date)&&(g.type==='milestone'||e.stepId===undefined)))
    check(validGoal(g,today))
    if(g.cover!==undefined)picture(g.cover)
  }
  for(const c of challenges) {
    revision(c.revision)
    check(category(c.category)&&(c.goalId===undefined||targets.has(c.goalId)))
    check([c.title,c.description,c.motivation,c.start,c.end,c.unit].every(text)&&typeof c.cancelled==='boolean')
    check(['dailyCompletion','dailyNumeric','frequency','cumulative','threshold','avoidance'].includes(c.type))
    check(c.type==='threshold'?c.readingType==='number'||c.readingType==='time':c.readingType===undefined)
    check(c.type==='frequency'||c.weekStart===undefined)
    if(c.type==='avoidance'||c.type==='dailyCompletion')check(c.target===1)
    check(Number.isFinite(c.target)&&Array.isArray(c.logs)&&c.logs.every(l=>text(l.note)&&text(l.date)&&(l.id===undefined||id(l.id))))
    check(validChallenge(c,today))
  }
  check(Array.isArray(boards)&&new Set(boards.map(b=>b.scope)).size===boards.length)
  for(const b of boards) {
    revision(b.revision)
    ids(b.items)
    check(scope(b.scope)&&Array.isArray(b.freeform.order)&&!Array.isArray(b.freeform.boxes)&&validateBoard(b))
    if(b.background?.kind==='image')picture(b.background.picture)
    for(const i of b.items) {
      check([i.title,i.body,i.description,i.alt].every(text)&&category(i.category)&&(i.goalId===''||targets.has(i.goalId)))
      if(i.picture!==undefined)picture(i.picture)
    }
  }
  return pictures
}

async function checksum(blob:Blob) {
  const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}
const limit=32*1024*1024
export function encodeBackup(data:Snapshot) {
  return encodeArchive(data,false).then(result=>result.file)
}

export function encodeWorkspace(data:Snapshot) {
  return encodeArchive(data,true)
}

// Keep the binary framing and image validation shared with manual backups.
// The sync manifest has no timestamp so its checksum identifies local content.
async function encodeArchive(data:Snapshot,sync:boolean) {
  const {images,...records}=data
  const pictures=validateData(records)
  check(images.size===pictures.size)
  const blobs:Blob[]=[]
  const hashes:string[]=[]
  for(const [key,p] of pictures) {
    const blob=images.get(key)
    check(blob && blob.size===p.bytes && blob.type===p.mime)
    hashes.push(await checksum(blob))
    blobs.push(blob)
  }
  const headerFields=sync
    ? {format:'horizon-within-sync',version:2}
    : {format:'horizon-within',version:1,exportedAt:new Date().toISOString()}
  const preferences=sync?sharedPreferences(records.preferences):records.preferences
  const {categories,goals,challenges,boards}=records
  const json=JSON.stringify({...headerFields,preferences,categories,goals,challenges,boards,images:[...pictures.keys()],hashes})
  const bytes=new TextEncoder().encode(json)
  check(bytes.length<=limit)
  const header=new DataView(new ArrayBuffer(4))
  header.setUint32(0,bytes.length)
  const hash=await checksum(new Blob([bytes]))
  return {file:new Blob([header.buffer,bytes,hash,...blobs],{type:'application/octet-stream'}),hash}
}

function sharedPreferences(value:Preferences) {
  const shared:Partial<Preferences>=readPreferences(value)
  delete shared.period
  delete shared.lastYear
  return shared
}

export function decodeBackup(file:Blob) {
  return decodeArchive(file)
}

export function decodeWorkspace(file:Blob,device:Preferences) {
  return decodeArchive(file,device)
}

async function decodeArchive(file:Blob,device?:Preferences):Promise<Snapshot> {
  const length=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
  check(length<=limit && length+68<=file.size)
  const source=file.slice(4,4+length)
  check(await checksum(source)===await file.slice(4+length,68+length).text())
  const json=new TextDecoder('utf-8',{fatal:true}).decode(await source.arrayBuffer())
  const manifest=JSON.parse(json,(key,value)=>{
    check(!['__proto__','constructor','prototype'].includes(key))
    return value
  })
  const legacy=manifest.format==='horizon-within'&&manifest.version===1
  if(legacy) {
    check(text(manifest.exportedAt)&&Number.isFinite(Date.parse(manifest.exportedAt)))
  } else {
    check(device && manifest.format==='horizon-within-sync')
    if(manifest.version>2)throw Error('Update required')
    check(manifest.version===2)
    const shared=sharedPreferences(defaults())
    check(Object.keys(shared).every(key=>Object.hasOwn(manifest.preferences,key)))
    check(Object.keys(manifest.preferences).every(key=>Object.hasOwn(shared,key)))
    manifest.preferences={...manifest.preferences,period:device.period,lastYear:device.lastYear}
  }
  if(device) {
    const fields=['format','version','preferences','categories','goals','challenges','boards','images','hashes']
    if(legacy)fields.push('exportedAt')
    check(Object.keys(manifest).every(key=>fields.includes(key)))
  }
  const {preferences,categories,goals,challenges,boards}=manifest
  const data={preferences,categories,goals,challenges,boards}
  const pictures=validateData(data)
  check(Array.isArray(manifest.images)&&manifest.images.length===pictures.size)
  check(Array.isArray(manifest.hashes)&&manifest.hashes.length===pictures.size)
  let offset=68+length
  const images=new Map<string,Blob>()
  for(const key of manifest.images) {
    const p=pictures.get(key)
    check(p && !images.has(key) && offset+p.bytes<=file.size)
    const blob=file.slice(offset,offset+p.bytes,p.mime)
    check(await checksum(blob)===manifest.hashes[images.size])
    const prefix=new Uint8Array(await blob.slice(0,12).arrayBuffer())
    const signature=String.fromCharCode(...prefix)
    check(p.mime==='image/webp'?signature.startsWith('RIFF')&&signature.endsWith('WEBP'):
      p.mime==='image/png'?signature.startsWith('\x89PNG\r\n\x1a\n'):prefix[0]===255&&prefix[1]===216)
    const bitmap=await createImageBitmap(blob)
    try {check(bitmap.width===p.width&&bitmap.height===p.height)}
    finally {bitmap.close()}
    offset+=p.bytes
    images.set(key,blob)
  }
  check(offset===file.size)
  const normalized=readPreferences(preferences)
  // Import v1 through its original validators before applying device defaults.
  if(device)Object.assign(normalized,{period:device.period,lastYear:device.lastYear})
  return {...data,preferences:normalized,images}
}
