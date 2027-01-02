import {expect,test} from 'vitest'
import {googleDrive} from './googleDrive'
import type {GoogleSession} from './googleAuth'

function drive(request:GoogleSession['request']){
  return googleDrive({request,account:'A',label:'Example',expiry:0,disconnect(){}})
}
const row={id:'a',version:'1',description:'hw2:',size:'3'}
test('Drive reads every page and does not mistake incomplete results for an empty account',async()=>{
  const storage=drive(async path=>{
    if(path.endsWith('alt=media'))return new Response('abc')
    const params=new URLSearchParams(path.split('?')[1])
    expect(params.get('spaces')).toBe('appDataFolder')
    return params.has('pageToken')
      ? Response.json({files:[{...row,id:'b',description:'hw2:a:1'}]})
      : Response.json({files:[row],nextPageToken:'next'})
  })
  const head=await storage.adapter().read()
  expect(head?.revision).toBe('b:1')
  expect(await head?.file.text()).toBe('abc')
  const broken=drive(async()=>Response.json({incompleteSearch:true,files:[]}))
  await expect(broken.adapter().read()).rejects.toThrow('listing')
})
test('Drive detects a sibling even when the preflight missed another writer',async()=>{
  let written=false
  const storage=drive(async(_,options)=>{
    if(options?.method==='POST'){
      written=true
      return Response.json({id:'b',version:'1'})
    }
    return Response.json({files:written?[row,{...row,id:'b'}]:[]})
  })
  await expect(storage.adapter().write(new Blob(['abc']),null)).rejects.toThrow('Remote changed')
  expect((await storage.list()).heads).toHaveLength(2)
  await expect(storage.adapter().read()).rejects.toThrow('Remote changed')
})
test('Drive large payloads only go to a Google upload session',async()=>{
  const payload=new Blob([new Uint8Array(5000001)])
  let sent=false,host='invalid.example'
  const storage=drive(async(path,options)=>{
    if(options?.method==='POST'){
      expect(path).toContain('uploadType=resumable')
      return new Response(null,{headers:{Location:'https://'+host+'/upload/drive/v3/files?upload_id=test'}})
    }
    if(options?.method==='PUT'){
      expect(path).toBe('upload/drive/v3/files?upload_id=test')
      expect(options.body).toBe(payload)
      sent=true
      return Response.json(row)
    }
    return Response.json({files:sent?[{...row,size:String(payload.size)}]:[]})
  })
  await expect(storage.adapter().write(payload,null)).rejects.toThrow('session')
  expect(sent).toBe(false)
  host='www.googleapis.com'
  expect(await storage.adapter().write(payload,null)).toBe('a:1')
  expect(sent).toBe(true)
})
