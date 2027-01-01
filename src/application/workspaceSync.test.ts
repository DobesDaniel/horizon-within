import {expect,test} from 'vitest'
import {blankSnapshot,decodeBackup,decodeWorkspace,encodeBackup,encodeWorkspace,type Snapshot} from '../domain/backup'
import {previewSync,type LocalWorkspace,type WorkspaceStorage} from './workspaceSync'

function device(name:string) {
  const data=blankSnapshot()
  data.preferences.greetingName=name
  const local:LocalWorkspace={
    async snapshot(){return structuredClone(data)},
    async replace(before,next){
      if(JSON.stringify(data)!==JSON.stringify(before))throw Error('Local changed')
      Object.assign(data,structuredClone(next))
      return structuredClone(data)
    },
  }
  return {data,local}
}

function store(provider='test') {
  let version=0
  let row:Awaited<ReturnType<WorkspaceStorage['read']>>=null
  return {
    provider,account:'user',workspace:'home',
    async read(){return row},
    async write(file:Blob,expected:string|null){
      if((row?.revision??null)!==expected)throw Error('Remote changed')
      const revision=String(++version)
      row={file,revision}
      return revision
    },
    remove(){row=null},
  }
}

async function connect() {
  const a=device('Alex'),b=device('Sam'),storage=store()
  const first=await previewSync(a.local,storage)
  if(first.action!=='upload')throw Error('Expected initial transfer')
  expect(await storage.read()).toBeNull()
  const base=await first.upload()
  return {a,b,storage,base}
}

test('M11.2.1 explicit transfer and remote refresh preserve device choices',async()=>{
  const {a,b,storage,base}=await connect()
  b.data.preferences.period='longTerm'
  b.data.preferences.lastYear=2020
  const review=await previewSync(b.local,storage)
  if(review.action!=='review')throw Error('Review required')
  expect(b.data.preferences.greetingName).toBe('Sam')
  const other=await review.download()
  expect(b.data.preferences).toMatchObject({period:'longTerm',lastYear:2020,greetingName:'Alex'})
  expect((await previewSync(b.local,storage,other)).action).toBe('current')
  a.data.preferences.language='cs'
  const update=await previewSync(a.local,storage,base)
  if(update.action!=='upload')throw Error('Expected update')
  await update.upload()
  const refresh=await previewSync(b.local,storage,other)
  if(refresh.action!=='download')throw Error('Expected download')
  await refresh.download()
  expect(b.data.preferences.language).toBe('cs')
})

test('M11.2.3 legacy backups migrate without carrying device state',async()=>{
  const {data}=device('Alex')
  data.preferences.period=2024
  data.preferences.lastYear=2024
  const archive=await encodeBackup(data)
  const local=blankSnapshot()
  const restored=await decodeWorkspace(archive,local.preferences)
  expect(restored.preferences).toMatchObject({period:'current',greetingName:'Alex'})
  expect(await decodeBackup(archive)).toEqual(data)
  const {file}=await encodeWorkspace(restored)
  await expect(decodeBackup(file)).rejects.toThrow()
  expect(await decodeWorkspace(file,local.preferences)).toEqual(restored)
})

test('M11.2.4 concurrent writers, missing data and lost acknowledgement',async()=>{
  const {a,b,storage,base}=await connect()
  a.data.preferences.language='cs'
  const left=await previewSync(a.local,storage,base)
  const right=await previewSync(b.local,storage,base)
  if(left.action!=='upload'||right.action!=='upload')throw Error('Expected concurrent edits')
  await left.upload()
  await expect(right.upload()).rejects.toThrow('Remote changed')
  expect((await previewSync(b.local,storage,base)).action).toBe('conflict')
  expect(b.data.preferences.greetingName).toBe('Sam')
  const retry=await previewSync(a.local,storage,base)
  if(retry.action!=='matched')throw Error('Expected recovery')
  expect(retry.checkpoint.revision).toBe('2')
  storage.remove()
  expect((await previewSync(a.local,storage,retry.checkpoint)).action).toBe('missing')
})

test('M11.2.4 stale previews cannot replace newer edits on either side',async()=>{
  const {a,b,storage,base}=await connect()
  const pull=await previewSync(b.local,storage)
  if(pull.action!=='review')throw Error('Expected review')
  b.data.preferences.language='cs'
  await expect(pull.download()).rejects.toThrow('Local changed')
  a.data.preferences.language='cs'
  const push=await previewSync(a.local,storage,base)
  if(push.action!=='upload')throw Error('Expected upload')
  a.data.preferences.greetingName='Changed'
  await expect(push.upload()).rejects.toThrow('Local changed')
  storage.remove()
  await expect(pull.download()).rejects.toThrow('Remote changed')
})

test.each(['provider','account','workspace'] as const)('M11.2.4 reject changed %s',async key=>{
  const {a,storage,base}=await connect()
  a.data.preferences.language='cs'
  const pending=await previewSync(a.local,storage,base)
  if(pending.action!=='upload')throw Error('Expected upload')
  storage[key]='other'
  await expect(pending.upload()).rejects.toThrow('Storage changed')
  await expect(previewSync(a.local,storage,base)).rejects.toThrow('Storage changed')
})

test('M11.2.5 period changes and connection metadata never enter sync',async()=>{
  const {a,storage,base}=await connect()
  Object.assign(a.data.preferences,{period:'longTerm',lastYear:2021,accessToken:'test-only'})
  Object.assign(a.data,{checkpoint:base})
  const archive=await encodeWorkspace(a.data)
  expect(archive.hash).toBe(base.localHash)
  expect(await archive.file.text()).not.toMatch(/lastYear|"period"|test-only|checkpoint/)
  expect((await previewSync(a.local,storage,base)).action).toBe('current')
})

// Model a later client adding a module without changing the storage adapter.
async function futureFile(data:Snapshot,version:number) {
  const {file}=await encodeWorkspace(data)
  const length=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
  const manifest=JSON.parse(await file.slice(4,4+length).text())
  const bytes=new TextEncoder().encode(JSON.stringify({...manifest,version,calendarEvents:[{id:'sample'}]}))
  const header=new DataView(new ArrayBuffer(4))
  header.setUint32(0,bytes.length)
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  return new Blob([header.buffer,bytes,Buffer.from(digest).toString('hex')])
}

test.each([2,3])('M11.2.6 unknown modules in version %i block writes',async version=>{
  const {a,storage,base}=await connect()
  const file=await futureFile(a.data,version)
  await storage.write(file,base.revision)
  a.data.preferences.language='cs'
  await expect(previewSync(a.local,storage,base)).rejects.toThrow(version===3?'Update required':'Invalid backup')
  expect((await storage.read())?.file).toBe(file)
  expect(a.data.preferences.language).toBe('cs')
})

test('M11.2.2 damaged or unavailable storage cannot trigger a new upload',async()=>{
  const {a,storage,base}=await connect()
  await storage.write(new Blob(['invalid']),base.revision)
  await expect(previewSync(a.local,storage)).rejects.toThrow()
  storage.read=async()=>{throw Error('Offline')}
  await expect(previewSync(a.local,storage)).rejects.toThrow('Offline')
})
