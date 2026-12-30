import {expect,test} from 'vitest'
import {monthlyProgress,agenda,welcomeMessage,resolveLayout,dailyReport,calendarProgress,canRecord,dashboardData} from './dashboard'
import {originalWidgets,defaults,readPreferences,widgets} from './workspace'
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

test('legacy changes migrate without exposing new widgets and presets preserve Custom',()=>{
  const {layout,...prefs}=defaults()
  expect(layout).toBe('balanced')
  const old={...prefs,order:[...originalWidgets]}
  expect(readPreferences(old).layout).toBe('balanced')
  const custom=readPreferences({...old,hidden:['quickActions']})
  expect(custom.layout).toBe('custom')
  expect(resolveLayout(custom).hidden).toContain('trend')
  expect(resolveLayout(custom).hidden).toContain('welcome')
  expect(resolveLayout({...custom,layout:'insights'}).hidden).not.toContain('trend')
  expect(resolveLayout(custom).hidden).toContain('quickActions')
})
test('daily metrics exclude flexible challenges, future dates and cancelled records',()=>{
  const logs=[{date:'2024-02-28',value:true,note:''}]
  const report=dailyReport([{...daily,logs},{...daily,type:'frequency'},{...daily,type:'cumulative'},{...daily,cancelled:true}],day,2024,0)
  expect(report.current).toMatchObject({total:1,done:0})
  expect(report.streaks[0].n).toBe(1)
  expect(report.weeks[7][0].date).toBe('2024-02-25')
  expect(report.days.at(-1)?.total).toBe(0)
  expect(report.rates[7]).toBe(20)
  expect(dailyReport([daily],day,2023,1).current.total).toBe(0)
  expect(dailyReport([daily],day,2024,1).streaks).toEqual([])
})

test('welcome distinguishes rest days and progress without rounding to completion',()=>{
  expect([0,1,2,4].map(n=>welcomeMessage(n,4))).toEqual(['welcomeStart','welcomeProgress','welcomeClose','welcomeDone'])
  expect(welcomeMessage(0,0)).toBe('welcomeFree')
  expect(welcomeMessage(999,1000)).toBe('welcomeClose')
})

test('views have independent defaults and Agenda excludes challenge dates unless enabled',()=>{
  const p=defaults()
  const balanced=resolveLayout(p)
  expect(balanced.order.filter(id=>!balanced.hidden.includes(id))).toEqual(['overview','stats','quickActions','week','deadlines','recentActivity'])
  expect(resolveLayout(p,'focus').settings.checkIn).toBe(false)
  expect(resolveLayout(p,'insights').settings.yearChart).toBe('months')
  const rows=dashboardData([goal,{...goal,id:'old',deadline:'2024-01-01'}],[daily],2024,day).deadlines
  expect(agenda(rows,day,balanced.settings).map(r=>r.path)).toEqual(['/goals','/goals'])
  expect(agenda(rows,day,{...balanced.settings,endDates:true,lateDates:false,range:1})).toHaveLength(1)
  expect(agenda(rows,day,{...balanced.settings,endDates:true,range:7})).toHaveLength(3)
  expect(monthlyProgress(2024,day)[1]).toMatchObject({days:29,elapsed:29})
  expect(monthlyProgress(2025,day).every(m=>!m.elapsed)).toBe(true)
})

test('chart ranges keep the same current day and week boundary',()=>{
  for(const n of [4,8,12]){
    const report=dailyReport([daily],day,2024,1,n)
    expect(report.current.date).toBe(day)
    expect(report.weeks).toHaveLength(n)
    expect(report.weeks.at(-1)?.[0].date).toBe('2024-02-26')
  }
})
