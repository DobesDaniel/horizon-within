import {section} from './settings'
import {test,expect} from '@playwright/test'

test('appearance reset preserves language and board content across palettes',async({page})=>{
  await page.goto('./#/settings#general')
  const shell=page.locator('.shell')
  const radio=(name:string)=>page.getByRole('radio',{name,exact:true})
  await section(page,'appearance')
  await radio('Dark').check()
  await radio('Horizon Extended').check()
  await expect(shell).toHaveAttribute('data-accent','horizonExtended')
  await page.locator('nav a').nth(4).click()
  await page.getByRole('button',{name:'Board background'}).click()
  const d=page.getByRole('dialog')
  await d.getByRole('combobox',{name:'Color palette'}).click()
  await d.getByRole('option',{name:'App palette'}).click()
  const swatches=d.locator('.palette-strip')
  const saved=await swatches.getAttribute('title')
  expect(saved).toContain('#e47761')
  await d.getByRole('button',{name:'Save',exact:true}).click()
  await expect(d).toBeHidden()
  await page.locator('nav a').last().click()
  await page.getByRole('combobox',{name:'Language'}).selectOption('cs')
  await section(page,'appearance')
  await page.getByRole('button',{name:'Obnovit výchozí vzhled'}).click()
  await expect(shell).toHaveAttribute('data-theme','system')
  await expect(radio('Horizon')).toBeChecked()
  await expect(page.locator('h1')).toHaveText('Nastavení')
  await section(page,'general')
  await page.getByRole('combobox',{name:'Jazyk'}).selectOption('en')
  await page.locator('nav a').nth(4).click()
  await page.getByRole('button',{name:'Board background'}).click()
  await expect(swatches).not.toHaveAttribute('title',saved!)
  await expect(swatches).toHaveAttribute('title',/#034f45/)
})

test('signature themes render the same demo at desktop and mobile widths',async({page})=>{
  test.setTimeout(90000)
  await page.goto('./#/settings#general')
  for(const [palette,theme,width] of [
    ['Horizon','Light',1440],['Horizon Extended','Light',1440],
    ['Horizon','Dark',1440],['Horizon Extended','Dark',1440],
    ['Horizon','Light',390],['Horizon Extended','Dark',390]
  ] as const){
    await page.setViewportSize({width,height:width===390?844:1024})
    await section(page,'appearance')
    await page.getByRole('radio',{name:palette,exact:true}).check()
    await page.getByRole('radio',{name:theme,exact:true}).check()
    await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
    if(width===1440){
      await page.locator('.palettes').screenshot({path:'test-results/settings-'+theme+'-'+palette.replace(' ','')+'.png'})
    }
    await page.locator('nav a').first().click()
    await expect(page.locator('[data-widget=overview]')).toBeVisible()
    await expect(page.locator('.brand img')).toHaveJSProperty('complete',true)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({path:'test-results/'+palette.replace(' ','')+'-'+theme+'-'+width+'.png'})
    await page.locator('nav a').last().click()
  }
})

test('all themes support Czech mobile Settings and independent Local module colors',async({page})=>{
  test.setTimeout(90000)
  await page.setViewportSize({width:320,height:820})
  await page.goto('./#/settings#general')
  await page.locator('header .badge').click()
  await page.getByText('Switch to Local').click()
  await expect(page.locator('header .badge')).toHaveText('Local')
  await page.getByRole('combobox',{name:'Language'}).selectOption('cs')
  await section(page,'appearance')
  await expect(page.locator('h1')).toHaveText('Nastavení')
  for(const scheme of ['light','dark'] as const){
    await page.emulateMedia({colorScheme:scheme})
    await expect(page.locator('.shell')).toHaveCSS('color-scheme',scheme)
    for(const choice of await page.locator('.palettes input').all()){
      await choice.check()
      await expect(choice).toBeChecked()
      await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
    }
  }
  await page.locator('.palettes summary').last().click()
  await page.locator('.palettes details[open] button').last().click()
  await expect(page.locator('.shell')).toHaveAttribute('data-accent','crimson')
  await page.reload()
  await expect(page.locator('.shell')).toHaveAttribute('data-accent','crimson')
  await page.locator('nav a').first().click()
  await expect(page.locator('.shell')).toHaveAttribute('data-accent','teal')
})
