import {test,expect} from '@playwright/test'

test('demo board tiles fit English and Czech content in both workspaces',async({page})=>{
  await page.setViewportSize({width:1440,height:940})
  for(const locale of ['en','cs']){
    if(locale==='cs'){
      await page.goto('./#/settings#general')
      await page.getByRole('combobox').selectOption('cs')
      await expect(page.locator('h1')).toHaveText('Nastavení')
    }
    await page.goto('./#/vision-board')
    for(const annual of [true,false]){
      await page.locator('.period-switch > button').nth(annual?1:0).click()
      const cards=page.locator('.vision-card .vision-content')
      await expect(cards).toHaveCount(annual?12:6)
      await expect(cards.locator('img')).toHaveCount(annual?2:1)
      await expect(page.locator('.vision-content.freeText')).toHaveCount(annual?1:0)
      await expect(page.locator('.vision-card img').first()).toHaveJSProperty('naturalWidth',720)
      await page.locator('.vision-window').screenshot({path:'test-results/demo-'+locale+(annual?'-year':'-long')+'.png'})
      expect(await cards.evaluateAll(list=>list.filter(el=>el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1).map(el=>el.textContent))).toEqual([])
    }
  }
})
