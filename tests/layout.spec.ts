import {test,expect} from '@playwright/test'

test('status row ends at the grid edge and neighboring card titles align',async({page})=>{
  for(const path of ['goals','challenges']){
    await page.goto('./#/'+path)
    const grid=page.locator('.track-grid').first()
    const toggle=page.locator('.view-switch')
    const bounds=async()=>[(await grid.boundingBox())!, (await toggle.boundingBox())!]
    await expect(grid).toBeVisible()
    for(const width of [1366,768,320]){
      await page.setViewportSize({width,height:820})
      const [cards,controls]=await bounds()
      expect(Math.abs(cards.x+cards.width-controls.x-controls.width)).toBeLessThan(2)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
      if(width===1366){
        const y=await grid.locator('.detail-title').evaluateAll(nodes=>nodes.slice(0,3).map(n=>n.getBoundingClientRect().top))
        expect(new Set(y).size).toBe(1)
        expect(Math.abs(controls.y-(await page.locator('.view-row .track-heading').boundingBox())!.y)).toBeLessThan(2)
      }
    }
    await page.getByLabel('Table view').click()
    await page.setViewportSize({width:1366,height:820})
    const meta=page.locator('.track-table .track-meta').first()
    await expect(meta).toBeVisible()
    expect(await meta.evaluate(el=>el.children[1].getBoundingClientRect().top>=el.children[0].getBoundingClientRect().bottom)).toBe(true)
  }
})

test('double click, contextual duplication, keyboard menu and layer changes',async({page})=>{
  await page.goto('./#/settings')
  await page.getByText('Switch to Local').click()
  await expect(page.locator('header .badge')).toHaveText('Local')
  await page.locator('nav a').nth(4).click()
  await page.getByText('Note',{exact:true}).click()
  const d=page.locator('dialog[aria-labelledby=card-heading]')
  await d.getByLabel('Text',{exact:true}).fill('First')
  await d.getByText('Save',{exact:true}).click()
  const cards=page.locator('.vision-card')
  await cards.dblclick()
  await d.getByLabel('Name',{exact:true}).fill('Title')
  await d.locator('.typography summary').click()
  await d.getByLabel('Italic').check()
  await d.getByLabel('Center',{exact:true}).check()
  await d.getByText('Save',{exact:true}).click()
  await expect(cards).toContainText('Title')
  await cards.click({button:'right'})
  const menu=page.locator('.card-menu')
  await menu.getByText('Duplicate').click()
  await expect(cards).toHaveCount(2)
  const copy=await cards.last().getAttribute('data-item')
  await cards.last().press('Shift+F10')
  await menu.getByText('Move backward').click()
  await expect(cards.first()).toHaveAttribute('data-item',copy!)
  await page.reload()
  await expect(cards).toHaveCount(2)
  await expect(cards.first().locator('.vision-content')).toHaveCSS('text-align','center')
  await expect(cards.first().locator('.vision-content')).toHaveCSS('font-style','italic')
})

test.describe('touch shortcuts',()=>{
  test.use({hasTouch:true,viewport:{width:360,height:800}})
  test('double tap edits and stationary hold opens the menu',async({page})=>{
    await page.goto('./#/settings')
    await page.getByText('Switch to Local').click()
    await expect(page.locator('header .badge')).toHaveText('Local')
    await page.locator('nav a').nth(4).tap()
    await page.getByText('Note',{exact:true}).tap()
    await page.getByLabel('Text',{exact:true}).fill('Touch')
    await page.getByText('Save',{exact:true}).tap()
    const card=page.locator('.vision-card')
    await card.scrollIntoViewIfNeeded()
    const pos=(await card.boundingBox())!
    const x=pos.x+pos.width/2,y=pos.y+pos.height/2
    await page.touchscreen.tap(x,y)
    await page.touchscreen.tap(x,y)
    await expect(page.locator('dialog[aria-labelledby=card-heading]')).toBeVisible()
    await page.keyboard.press('Escape')
    await card.scrollIntoViewIfNeeded()
    const box=(await card.boundingBox())!
    const client=await page.context().newCDPSession(page)
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]})
    await expect(page.locator('.card-menu')).toBeVisible()
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await page.locator('.card-menu').getByText('Duplicate').tap()
    await expect(card).toHaveCount(2)
  })
})
