import {expect,type Page} from '@playwright/test'

export async function openLocalSettings(page:Page){
  await page.goto('./')
  await page.getByRole('button',{name:'Use locally'}).click()
  await expect(page.locator('.workspace-trigger,.workspace-indicator')).toHaveText('Local')
  await page.goto('./#/settings#general')
  await expect(page.locator('.preferences')).toBeVisible()
}

export async function exitTo(page:Page,target:'Demo'|'Local'){
  await page.locator('nav a').last().click()
  await page.locator('.workspace-card').getByRole('button',{name:/^(Exit workspace|Exit Demo|Opustit prostor|Ukončit demo)$/}).click()
  await page.getByRole('button',{name:'English',exact:true}).click()
  await page.getByRole('button',{name:target==='Demo'?'Try Demo':'Use locally'}).click()
  await expect(page.locator('.workspace-trigger,.workspace-indicator')).toHaveText(target==='Demo'?'Demo':/^(Local|Místní)$/)
}
