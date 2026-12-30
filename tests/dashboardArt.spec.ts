import {test,expect} from '@playwright/test'

test('A+ artwork preserves the sun, glow and two waves across dashboard sizes',async({page})=>{
  await page.setViewportSize({width:1280,height:840})
  await page.goto('./#/dashboard')
  for(const widget of ['overview','welcome']){
    if(widget==='welcome')await page.locator('header').getByRole('button',{name:'Focus',exact:true}).click()
    const card=page.locator('[data-widget='+widget+']')
    const art=card.locator('.horizon-art')
    await expect(art).toHaveAttribute('aria-hidden','true')
    await expect(art.locator('path')).toHaveCount(2)
    await expect(art.locator('i span')).toHaveCSS('opacity','0.55')
    for(const width of [1280,768,390,320]){
      await page.setViewportSize({width,height:840})
      const sun=(await art.locator('i').boundingBox())!
      const waves=(await art.locator('svg').boundingBox())!
      expect(Math.abs(sun.width-sun.height)).toBeLessThan(1)
      const waterline=waves.y+waves.height*15/80
      expect(waterline).toBeGreaterThan(sun.y+sun.height/2)
      expect(waterline).toBeLessThan(sun.y+sun.height)
      for(const node of await card.locator('h2,.dash-ring,.year-meter,.dash-motto').all()){
        const rect=(await node.boundingBox())!
        expect(rect.x+rect.width<=sun.x||rect.y+rect.height<=sun.y).toBe(true)
      }
      expect(await card.evaluate(el=>el.clientWidth>=el.scrollWidth)).toBe(true)
      await card.screenshot({path:'test-results/art-'+widget+'-'+width+'.png'})
    }
    await page.setViewportSize({width:1280,height:840})
  }
})
