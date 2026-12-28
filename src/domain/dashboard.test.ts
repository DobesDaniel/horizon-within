import {expect,test} from 'vitest'
import {calendarProgress,canRecord,dashboardData} from './dashboard'
import {defaults,readPreferences,widgets} from './workspace'
import {createDemoStore} from '../data/preferences'
import type {Goal} from './goals'
import type {Challenge} from './challenges'

const day='2024-02-29'
const goal:Goal={id:'a',title:'Trip',scope:2024,deadline:day,type:'completion',state:'active',entries:[],
  revision:1,category:'',description:'',motivation:'',priority:'high',target:1}
const daily:Challenge={id:'b',title:'Walk',start:'2023-12-30',end:'2024-03-01',type:'dailyCompletion',
  revision:1,category:'',description:'',motivation:'',target:1,unit:'',percent:100,cancelled:false,
  logs:[{date:'2023-12-31',note:'',value:true},{date:day,note:'',value:false}]}

test('calendar progress includes today and respects leap years, centuries and limits',()=>{
  expect(calendarProgress(2024,day)).toEqual({elapsed:60,days:366})
  expect(calendarProgress(1900,day)).toEqual({elapsed:365,days:365})
  expect(calendarProgress(2000,day)).toEqual({elapsed:366,days:366})
  expect(calendarProgress(9999,day)).toEqual({elapsed:0,days:365})
})
test('completed and paused goals leave priorities and deadlines',()=>{
  const done={...goal,id:'done',entries:[{date:day,id:'e',amount:1,note:''}]}
  const data=dashboardData([goal,done,{...goal,id:'paused',state:'paused'},{...goal,id:'life',scope:'longTerm'}],[],2024,day)
  expect(data.completed).toBe(1)
  expect(data.priority.map(i=>i.goal.id)).toEqual(['a'])
  expect(data.deadlines).toHaveLength(1)
  expect(data.life).toHaveLength(1)
  expect(canRecord(done,day)).toBe(false)
  expect(canRecord({...goal,state:'paused'},day)).toBe(false)
})
test('cross-year challenges only offer check-ins for the current year or long-term',()=>{
  const challenges=[daily,{...daily,id:'idea',start:'',end:'',logs:[]},{...daily,id:'cancel',cancelled:true,logs:[]},
    {...daily,id:'later',start:'2024-03-01',logs:[]}]
  const data=dashboardData([],challenges,2024,day)
  expect(data.active).toEqual([daily])
  expect(data.upcoming.map(c=>c.id)).toEqual(['later'])
  expect(data.recent.map(r=>r.date)).toEqual([day])
  expect(data.checkins).toEqual([daily])
  expect(dashboardData([],challenges,2023,day).checkins).toHaveLength(0)
  expect(dashboardData([],challenges,'longTerm',day).recent).toHaveLength(2)
})
test('older preferences migrate and layout normalization keeps each known widget once',async()=>{
  expect(readPreferences({period:'current',theme:'system',accent:'teal',language:'en'})).toEqual(defaults())
  const repaired=readPreferences({...defaults(),startup:'//invalid',order:['lifeGoals','lifeGoals','old'],hidden:['old','overview']})
  expect(repaired.startup).toBe('dashboard')
  expect(repaired.order[0]).toBe('lifeGoals')
  expect(repaired.order).toHaveLength(widgets.length)
  expect(repaired.hidden).toEqual(['overview'])
  const store=createDemoStore()
  const snapshot=await store.update(repaired)
  snapshot.order.pop()
  expect(await store.load()).toEqual(repaired)
})
