import {test,expect} from '@playwright/test'
import {openLocalSettings} from './workspace'
import {section} from './settings'

test('M10.14 background previews, Local persistence and appearance reset',async({page})=>{
  await openLocalSettings(page)
  await section(page,'appearance')
  const waves=page.locator('.app-waves')
  const radio=(name:string)=>page.getByRole('radio',{name,exact:true})
  await expect(radio('Vivid')).toBeChecked()
  await expect(page.locator('.wave-preview')).toHaveCount(4)
  for(const width of [1440,320]){
    await page.setViewportSize({width,height:840})
    for(const preview of await page.locator('.wave-preview').all()){
      await expect(preview).toBeVisible()
      expect((await preview.boundingBox())!.width).toBeGreaterThan(80)
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
  }
  await page.setViewportSize({width:1440,height:840})
  await radio('Plain').check()
  await expect(waves).toHaveCount(0)
  await radio('Subtle').check()
  await expect(waves).toHaveAttribute('data-background','subtle')
  await radio('Balanced').check()
  await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
  await page.reload()
  await expect(waves).toHaveAttribute('data-background','balanced')
  await page.getByRole('button',{name:'Reset appearance'}).click()
  await expect(waves).toHaveAttribute('data-background','vivid')
})

test('M10.14 responsive module waves use the active accent',async({page})=>{
  await page.goto('./#/dashboard')
  const waves=page.locator('.app-waves')
  const path=waves.locator('path').first()
  await expect(waves.locator('path')).toHaveCount(4)
  expect(Number(await path.getAttribute('opacity'))).toBeCloseTo(.16*.78)
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({colorScheme:'dark'})
  const colors=new Set<string>()
  for(const id of ['goals','challenges']){
    const link=page.locator('nav a[href$="/'+id+'"]').first()
    await link.click()
    await expect(link).toHaveAttribute('aria-current','page')
    const accent=await link.locator('svg').evaluate(e=>getComputedStyle(e).color)
    await expect(path).toHaveCSS('fill',accent)
    await expect(path).toHaveAttribute('opacity','0.16')
    colors.add(await path.evaluate(e=>getComputedStyle(e).fill))
    await expect(waves).toHaveCSS('position','fixed')
    const box=(await waves.boundingBox())!
    expect(Math.abs(box.y+box.height-(await page.locator('nav').first().boundingBox())!.y)).toBeLessThan(12)
    await page.screenshot({path:'test-results/background-'+id+'.png'})
  }
  expect(colors.size).toBe(2)
})
