import {test,expect} from '@playwright/test'

test('export marks use local assets and leave transparent pixels outside the signature',async({page})=>{
  await page.setViewportSize({width:390,height:840})
  await page.goto('./#/vision-board')
  await page.locator('.board-export').click()
  const d=page.locator('dialog.export')
  await d.getByText('Custom',{exact:true}).click()
  await d.getByLabel('Width').fill('720')
  await d.getByLabel('Height').fill('960')
  await d.getByLabel('Transparent').check()
  const select=d.getByLabel('Branding')
  for(const mark of ['none','symbol','signature','tagline']){
    await select.selectOption(mark)
    await d.getByText(/Preview ·/).click()
    const preview=d.locator('img')
    await expect(preview).toHaveJSProperty('naturalWidth',720)
    const result=await preview.evaluate(img=>{
      const c=document.createElement('canvas')
      c.width=720;c.height=960
      const ctx=c.getContext('2d')!
      ctx.drawImage(img as HTMLImageElement,0,0)
      function count(x:number,y:number,w:number,h:number){
        const data=ctx.getImageData(x,y,w,h).data
        return data.filter((a,i)=>i%4===3&&a>0).length
      }
      return [count(450,887,255,58),count(450,887,195,58),count(0,950,720,10)]
    })
    expect(result[2]).toBe(0)
    expect(result[0]>0).toBe(mark!=='none')
    expect(result[1]>0).toBe(mark==='signature'||mark==='tagline')
    await d.getByText('Go back').click()
    await expect(select).toHaveValue(mark)
  }
  await d.getByLabel('Transparent').uncheck()
  const bg=d.locator('input[type=color]')
  if(!await bg.count())await d.locator('label:has(input[type=checkbox])').last().click()
  await bg.fill('#102f34')
  const dark=page.waitForRequest(/tagline-dark[.]svg/)
  await d.getByText(/Preview ·/).click()
  await dark
  await expect(d.locator('img')).toHaveJSProperty('naturalWidth',720)
  await d.locator('img').screenshot({path:'test-results/signature-dark.png'})
})
