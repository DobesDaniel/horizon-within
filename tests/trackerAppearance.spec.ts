import {test,expect} from '@playwright/test'

test('grid styles follow module or category independently and reset together',async({page})=>{
  await page.goto('./#/settings')
  const field=(name:string)=>page.locator('select[name="'+name+'"]')
  for(const key of ['goalCards','challengeCards']){
    await expect(field(key+'Style')).toHaveValue('accent')
    await expect(field(key+'Color')).toHaveValue('module')
  }
  for(const [goal,challenge] of [['colored','tinted'],['simple','accent']]){
    await page.goto('./#/settings')
    await page.locator('.tracker-appearance summary').click()
    await field('goalCardsStyle').selectOption(goal)
    await field('challengeCardsStyle').selectOption(challenge)
    await field('goalCardsColor').selectOption('category')
    await field('challengeCardsColor').selectOption('category')
    for(const [route,style] of [['goals',goal],['challenges',challenge]]){
      await page.goto('./#/'+route)
      const cards=page.locator('.track-grid article.goal')
      await expect(cards.first()).toHaveAttribute('data-card-style',style)
      for(const card of await cards.all()){
        const matches=await card.evaluate(el=>{
          const target=el.querySelector('.category-label')??el.closest('.shell')!
          return getComputedStyle(el).getPropertyValue('--accent')===getComputedStyle(target).getPropertyValue('--accent')
        })
        expect(matches).toBe(true)
      }
      if(style==='colored'||style==='tinted'){
        await page.setViewportSize({width:390,height:840})
        await expect(cards.first()).toBeVisible()
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
        await cards.first().screenshot({path:'test-results/tracker-'+style+'.png'})
        await page.setViewportSize({width:1280,height:840})
      }
    }
  }
  await page.goto('./#/settings')
  await page.getByRole('button',{name:'Reset appearance'}).click()
  await expect(field('goalCardsStyle')).toHaveValue('accent')
  await expect(field('challengeCardsColor')).toHaveValue('module')
})

test('local card preferences survive reload on a narrow dark screen',async({page})=>{
  await page.setViewportSize({width:320,height:800})
  await page.goto('./#/settings')
  await page.getByText('Switch to Local').click()
  await page.getByRole('radio',{name:'Dark'}).check()
  const ready=()=>expect(page.locator('.preferences')).toHaveAttribute('aria-busy','false')
  await ready()
  await page.locator('.tracker-appearance summary').click()
  const style=page.locator('[name=challengeCardsStyle]')
  await style.selectOption('colored')
  await ready()
  await page.locator('[name=goalCardsColor]').selectOption('category')
  await ready()
  await page.reload()
  await page.locator('.tracker-appearance summary').click()
  await expect(style).toHaveValue('colored')
  await expect(page.locator('[name=goalCardsColor]')).toHaveValue('category')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})
