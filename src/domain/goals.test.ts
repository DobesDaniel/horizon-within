import { expect, test } from 'vitest'
import { decimal, measurements, progress, validGoal, type Goal } from './goals'
import { createDemoContent } from '../data/preferences'
import { goalList, initialFilters } from './goalList'

const today = '2028-03-01'
const entry = { id:'1', date:'2024-02-29', amount:1, note:'' }
const goal: Goal = {
  id:'g', scope:2024, title:'Test', revision:0, state:'active', category:'book',
  description:'', motivation:'', priority:'', deadline:'2028-02-29',
  type:'count', target:3, entries:[entry],
}

test('combined search, filters and ordering respect accents and missing dates', () => {
  const rows: Goal[] = [{...goal,title:'Čtení',priority:'high',deadline:''},{...goal,title:'Běh'}]
  const list = (change: Partial<typeof initialFilters>) => goalList(rows,{...initialFilters,...change},today,'cs').map(row => row.item.title)
  expect(list({search:'CTENI',priority:'high',category:'book',status:'inProgress',type:'count'})).toEqual(['Čtení'])
  expect(list({search:'CTENI',status:'overdue'})).toEqual([])
  expect(list({})).toEqual(['Běh','Čtení'])
  expect(list({sort:'deadline'})).toEqual(['Běh','Čtení'])
  expect(list({sort:'priority'})).toEqual(['Čtení','Běh'])
  expect(list({type:'threshold'})).toEqual([])
})

test('only annual goals can link to existing long-term goals and deletion preserves history', async () => {
  const {goals} = createDemoContent()
  const child = {...goal,longTermId:'parent'}
  await expect(goals.save(child)).rejects.toThrow()
  await goals.save({...goal,id:'parent',scope:'longTerm'})
  await expect(goals.save({...child,scope:'longTerm'})).rejects.toThrow()
  await goals.save(child)
  expect(await goals.linkedAnnual()).toHaveLength(1)
  await goals.remove((await goals.list('longTerm'))[0])
  expect(await goals.linkedAnnual()).toHaveLength(0)
  expect(await goals.list(goal.scope)).toMatchObject([{entries:goal.entries,revision:2}])
})

test('numeric results use best performance, not sums or baseline', () => {
  const run: Goal = {...goal,type:'numeric',comparison:'>=',target:10,baseline:11,entries:[]}
  expect(progress(run,today).status).toBe('active')
  run.entries = [{...entry,amount:6.5},{...entry,amount:5.5}]
  expect(progress(run,today).status).toBe('inProgress')
  run.entries.push({...entry,date:'2024-01-01',amount:10})
  expect(measurements(run)).toMatchObject({best:10,current:5.5,gap:4.5,achieved:true})
  expect(progress({...run,comparison:'<=',target:5.5},today).status).toBe('completed')
})

test('all four threshold comparisons handle equality and history corrections', () => {
  for (const comparison of ['<','>','<=','>='] as const) {
    const boundary: Goal = {...goal,type:'threshold',comparison,target:1}
    expect(measurements(boundary).achieved).toBe(comparison.includes('='))
    boundary.entries.push({...entry,amount:comparison.startsWith('<') ? 0.9 : 1.1})
    expect(progress(boundary,today).status).toBe('completed')
    expect(measurements(boundary).gap).toBe(0.1)
    boundary.entries.pop()
    expect(measurements(boundary).achieved).toBe(comparison.includes('='))
  }
})

test('decimal inputs support both locales, zero and negative readings', () => {
  expect(decimal('0,05')).toBe(0.05)
  expect(decimal('-.5')).toBe(-0.5)
  for (const value of ['','1e3','1.2,3','3.0000001','Infinity']) expect(decimal(value)).toBeNaN()
  const cold: Goal = {...goal,type:'threshold',comparison:'<',target:0,baseline:0,entries:[{...entry,amount:-1.5}]}
  expect(validGoal(cold,today)).toBe(true)
  expect(validGoal({...cold,target:Infinity},today)).toBe(false)
  expect(validGoal({...cold,type:'numeric'},today)).toBe(false)
})

test('count is derived from history and overdue excludes completed and cancelled goals', () => {
  expect(progress(goal,today)).toEqual({status:'inProgress',total:1,overdue:true})
  expect(progress(goal,goal.deadline).overdue).toBe(false)
  expect(progress({...goal,entries:[]},today).status).toBe('active')
  expect(progress({...goal,entries:[entry,{...entry,id:'2',amount:3}]},today))
    .toEqual({status:'completed',total:4,overdue:false})
  expect(progress({...goal,state:'cancelled'},today).overdue).toBe(false)
  expect(progress({...goal,state:'paused'},today).status).toBe('paused')
})

test('completion has one dated entry and invalid counts or dates are rejected', () => {
  const completed: Goal = {...goal,type:'completion',target:1}
  expect(validGoal(completed,today)).toBe(true)
  expect(validGoal({...completed,entries:[entry,entry]},today)).toBe(false)
  for (const change of [{amount:0},{amount:-1},{amount:1.5},{date:'2027-02-29'},{date:'2028-03-02'}]) {
    expect(validGoal({...goal,entries:[{...entry,...change}]},today)).toBe(false)
  }
})

test('category removal detaches goals and rejects stale updates', async () => {
  const {categories,goals} = createDemoContent()
  await goals.save(goal)
  const [snapshot] = await goals.list(goal.scope)
  await categories.remove('book')
  expect(await goals.list(goal.scope)).toMatchObject([{category:'',entries:[entry]}])
  await expect(goals.save({...snapshot, category:''})).rejects.toThrow()
  expect(await goals.list('longTerm')).toEqual([])
})

test('undated completion goals are immediately active and overdue is independent',()=>{
  const single:Goal={...goal,type:'completion',target:1,deadline:'',entries:[]}
  expect(progress(single,today)).toMatchObject({status:'active',overdue:false})
  expect(progress({...single,deadline:'2028-02-28'},today)).toMatchObject({status:'active',overdue:true})
})
