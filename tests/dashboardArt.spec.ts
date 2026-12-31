import {test,expect} from '@playwright/test'

test('M10.13 B+ artwork preserves the sun, glow and three waves across dashboard sizes',async({page})=>{
  await page.setViewportSize({width:1280,height:840})
  await page.goto('./#/dashboard')
  for(const widget of ['overview','welcome']){
    if(widget==='welcome')await page.locator('header').getByRole('button',{name:'Focus',exact:true}).click()
    const card=page.locator('[data-widget='+widget+']')
    const art=card.locator('.horizon-art')
    await expect(art).toHaveAttribute('aria-hidden','true')
    await expect(art.locator('path')).toHaveCount(3)
    await expect(art.locator('span')).toHaveCSS('opacity','0.55')
    for(const width of [1280,768,390,320]){
      await page.setViewportSize({width,height:840})
      const sun=(await art.locator('i').boundingBox())!
      const waves=(await art.locator('svg').boundingBox())!
      expect(Math.abs(sun.width-sun.height)).toBeLessThan(1)
      expect(Math.abs(sun.x+sun.width/2-waves.x-waves.width*.8)).toBeLessThan(1)
      const waterline=await art.locator('path').first().evaluate(path=>{
        if(!(path instanceof SVGPathElement))throw Error('Missing wave path')
        const matrix=path.getScreenCTM()!
        let lo=0,hi=path.getTotalLength()/2
        for(let i=0;i<20;i++){
          const mid=(lo+hi)/2
          if(path.getPointAtLength(mid).x<800)lo=mid
          else hi=mid
        }
        return path.getPointAtLength(lo).matrixTransform(matrix).y
      })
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
