import { expect, test } from 'vitest'
import { weeklyProgress, type Schedule } from './consistency'
import { progress, validGoal, type Goal } from './goals'

const rule: Schedule = {start:'2023-12-30',end:'2024-01-03',weekStart:1,successPercent:100}
const log = (date: string) => ({id:date,date,note:'',amount:1})
const entries = ['2023-12-31','2024-01-01','2024-01-03'].map(log)
const goal: Goal = {id:'g',revision:0,scope:'longTerm',title:'Test',description:'',motivation:'',
  category:'',priority:'',deadline:'',state:'active',type:'consistency',schedule:rule,target:3,entries}

test('partial weeks round up across years and the final day remains open', () => {
  const weeks = weeklyProgress(rule,3,entries.slice(1),'2024-01-03')
  expect(weeks.weekAt(0)).toEqual({from:'2023-12-30',to:'2023-12-31',count:0,target:1,result:'missedWeek'})
  expect(weeks.weekAt(1)).toMatchObject({from:'2024-01-01',to:'2024-01-03',count:2,target:2,result:'openWeek'})
  expect(weeklyProgress(rule,3,entries,'2023-12-30').current).toEqual({count:0,required:1})
  expect(weeklyProgress(rule,3,entries,'2024-01-03')).toMatchObject({
    closed:1,successful:1,current:{count:2,required:2},achieved:false,
  })
  expect(progress(goal,'2024-01-04').status).toBe('completed')
  expect(progress({...goal,entries:entries.slice(1)},'2024-01-04').status).toBe('endedBelowTarget')
})

test('missing weeks count, thresholds use exact fractions and ongoing goals never finish', () => {
  const half = {...rule,successPercent:50}
  expect(weeklyProgress(half,3,entries.slice(1),'2024-01-04').achieved).toBe(true)
  expect(weeklyProgress({...half,successPercent:51},3,entries.slice(1),'2024-01-04').achieved).toBe(false)
  expect(weeklyProgress({...half,end:''},3,entries,'2024-01-15')).toMatchObject({closed:3,successful:1,achieved:false})
  expect(weeklyProgress({...rule,weekStart:0},3,entries,'2023-12-31').closed).toBe(1)
  expect(weeklyProgress(rule,3,[],'2023-12-01').current).toBeUndefined()
})

test('reject invalid schedules and out-of-range activities', () => {
  expect(validGoal(goal,'2024-01-04')).toBe(true)
  for (const change of [{start:'2024-01-01'},{end:'2023-12-29'},{successPercent:101}]) {
    expect(validGoal({...goal,schedule:{...rule,...change}},'2024-01-04')).toBe(false)
  }
})

test('each step accepts at most one matching completion', () => {
  const item: Goal = {...goal,type:'milestone',schedule:undefined,steps:[{id:'one',title:'First'}],
    target:1,entries:[{...entries[0],stepId:'one'}]}
  expect(validGoal(item,'2024-01-04')).toBe(true)
  expect(progress(item,'2024-01-04').status).toBe('completed')
  expect(validGoal({...item,entries:[...item.entries,...item.entries]},'2024-01-04')).toBe(false)
  expect(validGoal({...item,steps:[]},'2024-01-04')).toBe(false)
})

test('future schedules activate on the start date and respect manual states',()=>{
  const planned={...goal,entries:[]}
  expect(progress(planned,'2023-12-29').status).toBe('upcoming')
  expect(progress(planned,rule.start).status).toBe('active')
  expect(progress({...planned,state:'paused'},'2023-12-29').status).toBe('paused')
  expect(progress({...planned,state:'cancelled'},rule.start).status).toBe('cancelled')
})
