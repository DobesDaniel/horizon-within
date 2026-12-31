import {openLocalSettings} from './workspace'
import { expect, test } from '@playwright/test'

test('Czech local threshold keeps best result until corrected', async ({page}) => {
  await page.setViewportSize({width:320,height:800})
  await openLocalSettings(page)
  await page.getByRole('combobox').selectOption('cs')
  await expect(page.locator('h1')).toHaveText('Nastavení')
  await page.locator('nav a').nth(3).click()
  await page.getByText('Přidat cíl').click()
  const d = page.locator('.goal-editor')
  const save = async () => {
    await d.getByText('Uložit').click()
    await expect(d).toBeHidden()
  }
  await d.getByLabel('Název').fill('Test')
  await d.getByLabel('Typ cíle').selectOption('threshold')
  await d.getByLabel('Porovnání').selectOption('<')
  await d.getByLabel('Cílová hodnota').fill('90')
  await d.getByLabel('Jednotka').fill('kg')
  await d.getByLabel('Výchozí hodnota').fill('95,6')
  await save()
  const status = page.locator('article .badge')
  for (const value of ['90','89,9','91.2']) {
    await page.getByText('Přidat měření').click()
    await d.getByLabel(/Naměřená hodnota/).fill(value)
    await save()
    await expect(status).toHaveText(value === '90' ? 'Probíhá' : 'Splněno')
  }
  await page.reload()
  await page.locator('.track-heading button').nth(1).click()
  await page.locator('.detail-title').click()
  await expect(status).toHaveText('Splněno')
  await expect(page.locator('dd')).toHaveText(['< 90 kg','95,6 kg','91,2 kg','89,9 kg','1,2 kg'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.keyboard.press('Escape')
  await page.locator('.history-open').click()
  await page.getByLabel('Upravit záznam').nth(1).click()
  await d.getByLabel(/Naměřená hodnota/).fill('90,1')
  await save()
  await expect(status).toHaveText('Probíhá')
})

test('numeric performance in Local is never cumulative', async ({page}) => {
  await openLocalSettings(page)
  await page.locator('nav a[href$="/goals"]').click()
  await page.getByText('Add goal').click()
  const d = page.locator('.goal-editor')
  await d.getByLabel('Name').fill('Run')
  await d.getByLabel('Goal type').selectOption('numeric')
  await d.getByLabel('Target value').fill('10')
  await d.getByText('Save').click()
  for (const value of ['6','5','10']) {
    await page.getByText('Add measurement').click()
    await d.getByLabel('Measurement').fill(value)
    await d.getByText('Save').click()
    await expect(page.locator('article .badge')).toHaveText(value === '10' ? 'Completed' : 'In progress')
  }
})
