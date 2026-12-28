import {test,expect,type Page} from '@playwright/test'

async function save(page:Page) {
  const d=page.getByRole('dialog')
  await d.getByText('Save',{exact:true}).click()
  await expect(d).toBeHidden()
}
async function home(page:Page) {
  await page.locator('nav a').first().click()
  await expect(page.locator('.dash-grid')).toBeVisible()
}
async function local(page:Page) {
  await page.goto('./#/settings')
  await page.getByText('Switch to Local').click()
  await expect(page.locator('header .badge')).toHaveText('Local')
}

test('layout persists in Local, explicit links override startup and Demo is separate',async({page})=>{
  await local(page)
  await page.locator('.startup summary').click()
  await page.getByRole('radio',{name:'Goal Tracker'}).check()
  await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
  await page.goto('./')
  await expect(page.locator('h1')).toHaveText('Goal Tracker')
  await home(page)
  const tiles=page.locator('[data-widget]')
  await expect(tiles).toHaveCount(11)
  const options=page.locator('.dash-options')
  await expect(options).toHaveCount(0)
  await page.locator('header .badge').click()
  await options.locator('summary').click()
  await options.getByLabel('Move up Quick actions').click()
  await options.getByRole('checkbox',{name:'Recent activity'}).uncheck()
  await expect(options.locator('fieldset')).toBeEnabled()
  await page.reload()
  await home(page)
  await expect(tiles).toHaveCount(10)
  await expect(tiles.first()).toHaveAttribute('data-widget','quickActions')
  await page.locator('header .badge').click()
  await page.getByText('Switch to Demo').click()
  await home(page)
  await expect(tiles).toHaveCount(11)
  await expect(tiles.first()).toHaveAttribute('data-widget','overview')
  await page.locator('.period-switch > button').first().click()
  await expect(page.getByText('Long-term overview',{exact:true})).toBeVisible()
  await expect(tiles).toHaveCount(10)
  await expect(page.locator('[data-widget=yearProgress]')).toHaveCount(0)
})

test('dashboard opens the goal editor once and derives results from saved progress',async({page})=>{
  await local(page)
  await home(page)
  const d=page.getByRole('dialog')
  await page.getByRole('link',{name:'+ Add goal'}).click()
  await d.getByLabel('Name').fill('Read')
  if(await d.locator('.more:not([open])').count())await d.locator('.more:not([open]) summary').last().click()
  await d.getByLabel('Priority').selectOption('high')
  await d.getByLabel('Deadline').fill('2030-07-12')
  await save(page)
  await page.reload()
  await expect(page.locator('article')).toContainText('Read')
  await expect(d).toBeHidden()
  await home(page)
  await expect(page.locator('[data-widget=priorityGoals]')).toContainText('Read')
  await expect(page.locator('[data-widget=deadlines]')).toContainText('Read')
  const actions=page.locator('.dash-actions')
  await actions.getByText('Log progress').click()
  await actions.getByText('Read',{exact:true}).click()
  await save(page)
  await home(page)
  await expect(page.locator('[data-widget=overview]')).toContainText('1 / 1')
  await expect(page.locator('[data-widget=recentActivity]')).toContainText('Read')
  await expect(page.locator('[data-widget=priorityGoals]')).not.toContainText('Read')
})

test('idea, challenge check-in and board creation use their existing dialogs',async({page})=>{
  await page.goto('./#/settings')
  await page.getByText('Switch to Local').click()
  await expect(page.locator('header .badge')).toHaveText('Local')
  await home(page)
  const actions=page.locator('.dash-actions')
  const d=page.getByRole('dialog')
  await actions.getByText('+ Add idea').click()
  await d.getByLabel('Name').fill('Idea')
  await save(page)
  await home(page)
  await actions.getByText('+ New challenge').click()
  await d.getByLabel('Name').fill('Walk')
  await save(page)
  await home(page)
  const today=page.locator('[data-widget=todayList]')
  await expect(today).toContainText('No entry')
  await today.getByText('Walk').click()
  await save(page)
  await home(page)
  await expect(today).toContainText('Completed')
  await actions.getByText('Add vision item').click()
  await actions.getByText('Quote',{exact:true}).click()
  await d.getByLabel('Text',{exact:true}).fill('Look ahead')
  await save(page)
  await home(page)
  await expect(page.locator('[data-widget=boardPreview]')).toContainText('Look ahead')
  await page.screenshot({path:'test-results/dashboard-data.png',fullPage:true})
})

test('Czech mobile layout, hiding everything and restoring defaults',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  await page.goto('./#/settings')
  await page.getByRole('combobox').selectOption('cs')
  await page.getByRole('radio',{name:'Tmavý'}).check()
  const options=page.locator('.dash-options')
  await options.locator('summary').click()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
  for(const input of await options.getByRole('checkbox').all()) await input.uncheck()
  await page.locator('nav a').first().click()
  await expect(page.locator('.dash > a')).toBeVisible()
  await expect(page.locator('[data-widget]')).toHaveCount(0)
  await page.locator('.dash > a').click()
  await options.getByText('Obnovit výchozí rozložení').click()
  await home(page)
  await expect(page.locator('[data-widget]')).toHaveCount(11)
  await page.screenshot({path:'test-results/dashboard-cs.png',fullPage:true})
})

test('settings customization rolls back a failed write and shares layout with the dashboard',async({page})=>{
  await local(page)
  const options=page.locator('.dash-options')
  await options.locator('summary').click()
  const toggle=options.getByRole('checkbox',{name:'Year progress'})
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(){
      IDBObjectStore.prototype.put=put
      throw new DOMException('Full','QuotaExceededError')
    }
  })
  await toggle.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  await expect(options.locator('fieldset')).toBeEnabled()
  await home(page)
  await expect(page.locator('[data-widget=yearProgress]')).toHaveCount(0)
})

test('read failure offers a working retry',async({page})=>{
  await local(page)
  await page.evaluate(()=>{
    const get=IDBObjectStore.prototype.get
    IDBObjectStore.prototype.get=function(key) {
      if(this.name==='boards') {
        IDBObjectStore.prototype.get=get
        throw new DOMException('Unavailable','UnknownError')
      }
      return get.call(this,key)
    }
  })
  await page.locator('nav a').first().click()
  await page.getByText('Reload dashboard').click({timeout:5000})
  await expect(page.locator('[data-widget]')).toHaveCount(11)
})
