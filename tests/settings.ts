import {expect,type Page} from '@playwright/test'

export async function section(page:Page,id:'general'|'categories'|'data'|'widgets'|'appearance'|'goals'|'challenges'|'about'){
  const menu=page.locator('.settings-menu')
  await expect(menu).toBeAttached()
  await expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
  if(!await menu.isVisible())await page.locator('.settings-back').click()
  await menu.locator('[data-section="'+id+'"]').click()
  await expect(page.locator('.settings-layout')).toHaveAttribute('data-detail','true')
  if(id==='widgets')await expect(page.locator('.dash-options')).toBeVisible()
  await expect(menu.locator('[aria-current]')).toHaveAttribute('data-section',id)
}
