import {test,expect,type Page} from '@playwright/test'

async function mock(page:Page){
  const files:{id:string,description:string,version:string,size:string,createdTime:string,bytes:Buffer}[]=[]
  const state={files,account:'A',deny:false,status:200}
  await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({
    contentType:'text/javascript',
    body:`window.google={accounts:{oauth2:{initTokenClient:config=>({requestAccessToken(){
      if(config.scope!=='https://www.googleapis.com/auth/drive.appdata'||config.include_granted_scopes)throw Error('scope')
      ${state.deny?'config.error_callback()':"config.callback({access_token:'fake-only',expires_in:3600,scope:config.scope})"}
    }})}}}`,
  }))
  await page.route('https://www.googleapis.com/**',async route=>{
    const req=route.request()
    const url=new URL(req.url())
    expect(req.headers().authorization).toBe('Bearer fake-only')
    if(state.status!==200)return route.fulfill({status:state.status,json:{}})
    if(url.pathname.endsWith('/about'))return route.fulfill({json:{user:{permissionId:state.account,displayName:'Sample'}}})
    if(req.method()==='POST'){
      const input=req.postDataBuffer()!
      const boundary=req.headers()['content-type'].split('boundary=')[1]
      const parts=input.toString('latin1').split('--'+boundary)
      const meta=JSON.parse(parts[1].split('\r\n\r\n')[1])
      expect(meta.parents).toEqual(['appDataFolder'])
      const bytes=Buffer.from(parts[2].slice(parts[2].indexOf('\r\n\r\n')+4,-2),'latin1')
      expect(bytes.includes('fake-only')).toBe(false)
      const row={...meta,bytes,size:String(bytes.length),version:'1',id:'file'+files.length,createdTime:new Date().toISOString()}
      files.push(row)
      return route.fulfill({json:{id:row.id,version:row.version}})
    }
    if(url.searchParams.get('alt')==='media')return route.fulfill({body:files.find(f=>url.pathname.endsWith('/'+f.id))!.bytes})
    expect(url.searchParams.get('spaces')).toBe('appDataFolder')
    return route.fulfill({json:{files:files.map(row=>({...row,bytes:undefined}))}})
  })
  return state
}
async function connect(page:Page){
  await page.getByRole('button',{name:'Connect Google Drive',exact:true}).click()
  await page.getByRole('button',{name:'Choose Google account'}).click()
}
async function confirm(page:Page,name:string){
  await page.getByRole('button',{name,exact:true}).click()
  await page.getByRole('dialog').getByRole('button',{name,exact:true}).click()
}
test('Drive opt-in, explicit transfer, second device and account isolation',async({page,context})=>{
  const remote=await mock(page)
  await page.goto('./')
  await page.screenshot({path:'test-results-groups/drive-entry.png',fullPage:true})
  await connect(page)
  const panel=page.locator('.drive-panel')
  await expect(panel).toContainText('Review transfer')
  await page.screenshot({path:'test-results-groups/drive-settings.png',fullPage:true})
  expect(remote.files).toHaveLength(0)
  await confirm(page,'Use local copy')
  await expect(panel).toContainText('Synced')
  expect(remote.files).toHaveLength(1)
  await page.reload()
  remote.account='B'
  await connect(page)
  await expect(panel).toContainText('Different account')
  expect(remote.files).toHaveLength(1)
  const other=await context.browser()!.newPage({viewport:{width:375,height:812}})
  try{
    const second=await mock(other)
    second.files.push(...remote.files)
    await other.goto(page.url().split('#')[0])
    await other.getByRole('button',{name:'Čeština'}).click()
    await other.screenshot({path:'test-results-groups/drive-mobile.png',fullPage:true})
    await other.getByRole('button',{name:'Připojit Google Drive'}).click()
    await other.getByRole('button',{name:'Vybrat účet Google'}).click()
    await expect(other.locator('.drive-panel')).toContainText('Zkontrolovat přenos')
    expect(await other.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    await other.screenshot({path:'test-results-groups/drive-mobile-settings.png',fullPage:true})
    await confirm(other,'Použít kopii z Disku')
    await expect(other.locator('.drive-panel')).toContainText('Synced')
    await confirm(other,'Disconnect')
    await expect(other.locator('.drive-panel')).toContainText('Connect Google Drive')
    expect(second.files).toHaveLength(1)
  }finally{await other.close()}
})
test('A new goal invalidates an older upload review and resumes automatic upload',async({page})=>{
  const remote=await mock(page)
  await page.goto('./')
  await connect(page)
  await confirm(page,'Use local copy')
  const panel=page.locator('.drive-panel')
  await expect(panel).toContainText('Synced')
  await panel.getByRole('checkbox',{name:/Automatically upload/}).check()
  async function add(name:string){
    await page.locator('nav a').nth(3).click()
    await page.getByText('Add goal').click()
    const dialog=page.locator('.goal-editor')
    await dialog.getByLabel('Name').fill(name)
    await dialog.getByText('Save').click()
    await expect(dialog).toBeHidden()
    await page.locator('.drive-status').click()
  }
  await add('First test goal')
  await panel.getByRole('button',{name:'Sync now'}).click()
  await expect(panel).toContainText('Use local copy')
  await add('Second test goal')
  await expect(panel).toContainText('Synced',{timeout:12000})
  expect(remote.files).toHaveLength(2)
  expect(remote.files[1].bytes.includes('Second test goal')).toBe(true)
  const other=await page.context().browser()!.newPage()
  try{
    const second=await mock(other)
    second.files.push(...remote.files)
    await other.goto('./')
    await connect(other)
    const goals=other.locator('.backup-area .storage-counts dd').first()
    await expect(goals).toHaveText('0')
    await confirm(other,'Use Drive copy')
    await expect(other.locator('.drive-panel')).toContainText('Synced')
    await expect(goals).toHaveText('2')
    await confirm(other,'Disconnect')
    await connect(other)
    await expect(other.locator('.drive-panel')).toContainText('Synced')
    expect(second.files).toHaveLength(2)
  }finally{await other.close()}
})

test('Drive cancellation and expired access do not upload',async({page})=>{
  const remote=await mock(page)
  remote.deny=true
  await page.goto('./')
  await connect(page)
  await expect(page.locator('.drive-panel')).toContainText('cancelled')
  remote.deny=false
  await page.reload()
  await connect(page)
  await expect(page.locator('.drive-panel')).toContainText('Use local copy')
  remote.status=401
  await page.getByRole('button',{name:'Sync now'}).click()
  await expect(page.locator('.drive-panel')).toContainText('expired')
  await expect(page.locator('.drive-status')).toHaveText('Reconnect Google Drive')
  expect(remote.files).toHaveLength(0)
})

test('Drive automatically uploads edits, pauses offline and stops on conflicting versions',async({page,context})=>{
  const remote=await mock(page)
  await page.goto('./')
  await connect(page)
  await confirm(page,'Use local copy')
  const panel=page.locator('.drive-panel')
  await expect(panel).toContainText('Synced')
  await panel.getByRole('checkbox',{name:/Automatically upload/}).check()
  await page.locator('.settings-menu a[href$="#general"]').click()
  await page.getByLabel('Language').selectOption('cs')
  await expect.poll(()=>remote.files.length,{timeout:15000}).toBe(2)
  await page.locator('.settings-menu a[href$="#data"]').click()
  await expect(panel).toContainText('Synchronizováno')
  await context.setOffline(true)
  await expect(panel).toContainText('Bez připojení')
  remote.files.push({...remote.files[1],id:'fork'})
  await context.setOffline(false)
  await expect(panel).toContainText('Verze se liší')
  await panel.getByRole('button',{name:/Verze 1/}).click()
  await confirm(page,'Vybrat tuto verzi na Disku')
  await expect(panel).toContainText('Synchronizováno')
  expect(remote.files).toHaveLength(4)
  expect(remote.files[3].description).toContain('fork:1')
  expect(remote.files[3].description).toContain('file1:1')
})

test('Drive rejected writes stay retryable and Demo never loads Google',async({page})=>{
  let googleCalls=0
  page.on('request',req=>{if(req.url().includes('google.com/'))googleCalls++})
  const remote=await mock(page)
  await page.goto('./')
  await page.getByRole('button',{name:'Try Demo'}).click()
  await expect(page.locator('h1')).toHaveText('Dashboard')
  expect(googleCalls).toBe(0)
  await page.goto('./')
  await connect(page)
  const panel=page.locator('.drive-panel')
  await expect(panel).toContainText('Review transfer')
  remote.status=429
  await confirm(page,'Use local copy')
  await expect(panel).toContainText('limit reached')
  remote.status=200
  await panel.getByRole('button',{name:'Sync now'}).click()
  await confirm(page,'Use local copy')
  await expect(panel).toContainText('Synced')
  expect(remote.files).toHaveLength(1)
  remote.files.length=0
  await panel.getByRole('button',{name:'Sync now'}).click()
  await expect(panel).toContainText('missing')
  expect(remote.files).toHaveLength(0)
})
