import {section} from './settings'
import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

const {version}=JSON.parse(readFileSync('package.json','utf8'))

test('Alpha loads under the Pages project path without external requests',async({page,baseURL})=>{
  const site=new URL(baseURL!)
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url())})
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.protocol.startsWith('http')&&(url.origin!==site.origin||!url.pathname.startsWith('/horizon-within/'))){
      errors.push(url.href)
      return route.abort()
    }
    await route.continue()
  })
  for(const name of ['dashboard','goals','challenges','vision-board','calendar','settings']){
    await page.goto('./#/'+name)
    await page.reload()
    await expect(page.locator('h1')).not.toBeEmpty()
    await expect(page.locator('nav a[aria-current=page]')).toHaveAttribute('href','#/'+name)
    await expect(page.locator('main article,main section,main .vision').first()).toBeVisible()
  }
  await section(page,'about')
  const about=page.locator('.release-info')
  await expect(about).toContainText('v'+version)
  await expect(about).toContainText('Alpha')
  await expect(about).toContainText('Daniel Dobeš')
  await expect(about.locator('a')).toHaveCount(4)
  const notices=await page.request.get('./notices.txt')
  expect(notices.ok()).toBe(true)
  expect(await notices.text()).toContain('Dexie.js')
  await page.setViewportSize({width:320,height:760})
  await section(page,'general')
  await page.getByRole('combobox').selectOption('cs')
  await section(page,'about')
  await expect(about).toContainText('Nahlásit problém')
  await expect(about).toContainText('Přehled změn')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect(errors).toEqual([])
})
