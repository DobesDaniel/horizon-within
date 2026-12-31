import {section} from './settings'
import { test, expect } from '@playwright/test'

test('local preferences survive reload, mode changes and demo reset', async ({page}) => {
  await page.goto('./#/settings#general')
  const shell = page.locator('.shell')
  await section(page,'appearance')
  await page.getByRole('radio', {name:'Ocean'}).check()
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  await section(page,'general')
  await page.locator('header .badge').click()
  await page.getByText('Switch to Local').click()
  await expect(shell).toHaveAttribute('data-accent','horizon')
  await section(page,'appearance')
  await page.getByRole('radio', {name:'Sunset'}).check()
  await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
  await page.getByRole('radio', {name:'Dark'}).check()
  await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
  await section(page,'general')
  await page.getByRole('combobox').selectOption('cs')
  await expect(page.locator('h1')).toHaveText('Nastavení')
  await page.reload()
  await expect(shell).toHaveAttribute('data-theme','dark')
  await expect(shell).toHaveAttribute('data-accent','sunset')
  await page.locator('header .badge').click()
  await page.getByText('Přejít do dema').click()
  await section(page,'appearance')
  await page.getByRole('radio', {name:'Ocean'}).check()
  await section(page,'general')
  await page.locator('header .badge').click()
  await page.getByText('Reset Demo').click()
  await page.locator('.confirm .accept').click()
  await expect(shell).toHaveAttribute('data-accent','ocean')
  await page.reload()
  await page.locator('header .badge').click()
  await page.getByText('Switch to Local').click()
  await expect(page.locator('h1')).toHaveText('Nastavení')
  await expect(shell).toHaveAttribute('data-accent','sunset')
})

test('settings wait for a pending Local database upgrade before accepting edits', async ({page}) => {
  await page.goto('./#/settings#general')
  const blocker=await page.evaluateHandle(()=>new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open('horizon-within-local',10)
    request.onupgradeneeded=()=>request.result.createObjectStore('preferences')
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  }))
  const settings=page.locator('.preferences')
  try{
    await page.locator('header .badge').click()
    await page.getByText('Switch to Local').click()
    await expect(settings).toHaveAttribute('aria-busy','true')
    await expect(settings).toHaveJSProperty('inert',true)
  }finally{
    await blocker.evaluate(db=>db.close())
  }
  await expect(settings).toHaveJSProperty('inert',false)
  await expect(page.locator('header .badge')).toHaveText('Local')
  await section(page,'appearance')
  await page.getByRole('radio',{name:'Dark'}).check()
  await expect(settings).toHaveAttribute('aria-busy','false')
  await page.reload()
  await expect(page.locator('.shell')).toHaveAttribute('data-theme','dark')
})

test('a failed write restores the previous accent', async ({page}) => {
  await page.goto('./#/settings#general')
  await page.locator('header .badge').click()
  await page.getByText('Switch to Local').click()
  await expect(page.locator('.badge')).toHaveText('Local')
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => { throw new DOMException('Full', 'QuotaExceededError') }
  })
  await section(page,'appearance')
  await page.getByRole('radio', {name:'Sunset'}).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('radio', {name:'Horizon',exact:true})).toBeChecked()
})

test('blocked IndexedDB leaves demo usable', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', {value: undefined}))
  await page.goto('./#/settings#general')
  await page.locator('header .badge').click()
  await page.getByText('Switch to Local').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await section(page,'appearance')
  await page.getByRole('radio', {name:'Ocean'}).check()
  await expect(page.locator('.badge')).toHaveText('Demo')
})

for (const width of [320, 768, 1366]) {
  test('navigation, settings and reload at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./#/dashboard')
    const links = page.locator('nav a')
    await expect(links).toHaveCount(6)
    const headings = ['Dashboard', 'Calendar', 'Challenge Tracker', 'Goal Tracker', 'Vision Board', 'Settings']
    for (const [index, link] of (await links.all()).entries()) {
      await link.click()
      await expect(link).toHaveAttribute('aria-current', 'page')
      await expect(page.locator('h1')).toHaveText(headings[index])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await section(page,'general')
    await page.getByRole('combobox').selectOption('cs')
    await expect(page.locator('h1')).toHaveText('Nastavení')
    await page.emulateMedia({ colorScheme: 'dark' })
    const shell = page.locator('.shell')
    await expect(shell).toHaveCSS('color-scheme', 'dark')
    await section(page,'appearance')
    await page.getByRole('radio', { name: 'Horizon',exact:true }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio',{name:'Horizon Extended'})).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: 'Ocean' })).toBeFocused()
    await expect(page.getByRole('radio', { name: 'Ocean' })).toBeChecked()
    await expect(shell).toHaveAttribute('data-accent', 'ocean')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({path: 'test-results/settings-' + width + '.png', fullPage: true})
    await page.getByText('Světlý').click()
    await expect(shell).toHaveCSS('color-scheme', 'light')
    await page.getByText('Tmavý').click()
    await expect(shell).toHaveCSS('color-scheme', 'dark')
    await links.nth(4).click()
    await page.reload()
    await expect(page.locator('h1')).toHaveText('Vision Board')
    await expect(shell).toHaveAttribute('data-accent', 'horizon')
    await links.first().click()
    await page.screenshot({path: 'test-results/home-' + width + '.png', fullPage: true})
  })
}

test('all palette labels meet 4.5:1 on the active background', async ({page}) => {
  await page.goto('./#/settings#general')
  await section(page,'appearance')
  const options = page.locator('input[name=palette]')
  await expect(options).toHaveCount(11)
  for (const theme of ['Light', 'Dark']) {
    await page.getByRole('radio', {name: theme}).check()
    for (const option of await options.all()) {
      await option.check()
      const ratio = await page.locator('nav .active').evaluate(element => {
        const ctx = document.createElement('canvas').getContext('2d')!
        function luminance(color: string) {
          ctx.fillStyle = color
          ctx.fillRect(0, 0, 1, 1)
          const [r,g,b] = Array.from(ctx.getImageData(0,0,1,1).data, byte => {
            const v = byte / 255
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
          })
          return 0.2126*r + 0.7152*g + 0.0722*b
        }
        const style = getComputedStyle(element)
        const a = luminance(style.color), b = luminance(style.backgroundColor)
        return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)
      })
      expect(ratio).toBeGreaterThanOrEqual(4.5)
    }
  }
})
