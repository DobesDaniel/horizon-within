import { expect, test } from 'vitest'
import { challengeProgress, clockText, dayResult, inScope, parseClock, validChallenge, type Challenge } from './challenges'
import { createDemoContent } from '../data/preferences'

const item: Challenge = {
  id:'c',revision:0,title:'Test',description:'',motivation:'',category:'book',cancelled:false,
  start:'2024-01-01',end:'2024-01-31',type:'dailyCompletion',target:1,unit:'',percent:80,logs:[],
}
const log = (date:string,value:boolean|number=true) => ({date,value,note:''})

test('Demo verifies goal ownership and detaches links without changing activity logs', async () => {
  const {goals,challenges} = createDemoContent()
  const linked = {...item,goalId:'g',logs:[log(item.start)]}
  await expect(challenges.save(linked)).rejects.toThrow()
  await goals.save({id:'g',revision:0,scope:'longTerm',title:'Read',type:'completion',
    state:'active',category:'',deadline:'',description:'',motivation:'',priority:'',target:1,entries:[]})
  await challenges.save(linked)
  const [before] = await challenges.list()
  const [goal] = await goals.all()
  expect(goal.entries).toEqual([])
  await goals.remove(goal)
  const [after] = await challenges.list()
  expect(after.goalId).toBeUndefined()
  expect(after.logs).toEqual(linked.logs)
  await expect(challenges.save({...before,goalId:undefined})).rejects.toThrow()
})

test('clock readings preserve midnight and reject invalid times', () => {
  for (const text of ['00:00','06:59','07:00','23:59']) expect(clockText(parseClock(text))).toBe(text)
  for (const text of ['24:00','12:60','7:00','','00:00:01']) expect(parseClock(text)).toBeNaN()
  const clock: Challenge = {...item,type:'threshold',readingType:'time',comparison:'<',target:420}
  expect(validChallenge({...clock,logs:[log(item.start,0)]},item.end)).toBe(true)
  for (const value of [-1,0.5,1440,true]) {
    expect(validChallenge({...clock,logs:[log(item.start,value)]},item.end)).toBe(false)
  }
  expect(dayResult(clock,log(item.start,0))).toBe('completed')
  expect(dayResult(clock,log(item.start,false))).toBe('missed')
})

test('numeric and time thresholds use the exact comparison for each reading', () => {
  for (const readingType of ['time','number'] as const) {
    const target = readingType === 'time' ? 420 : -2.5
    for (const comparison of ['<','<=','>','>='] as const) {
      const rule: Challenge = {...item,type:'threshold',readingType,comparison,target}
      expect(validChallenge(rule,item.end)).toBe(true)
      expect(dayResult(rule,log(item.start,target))).toBe(comparison.includes('=') ? 'completed' : 'missed')
      expect(dayResult(rule,log(item.start,target-1))).toBe(comparison.startsWith('<') ? 'completed' : 'missed')
      expect(dayResult(rule,log(item.start,target+1))).toBe(comparison.startsWith('>') ? 'completed' : 'missed')
      expect(dayResult(rule)).toBe('noEntry')
    }
  }
})

test('avoidance requires an explicit confirmation for every successful day', () => {
  const rule: Challenge = {...item,type:'avoidance',end:'2024-01-03',percent:66,
    logs:[log(item.start,true),log('2024-01-02',false)]}
  expect(challengeProgress(rule,item.end)).toMatchObject({status:'unsuccessful',required:2,successes:1,missed:1,missing:1})
  expect(validChallenge({...rule,logs:[log(item.start,1)]},item.end)).toBe(false)
  rule.logs.push(log(rule.end,true))
  expect(challengeProgress(rule,item.end).status).toBe('successful')
  rule.logs.pop()
  expect(challengeProgress(rule,item.end).status).toBe('unsuccessful')
})

test('frequency counts same-day activities, partial weeks and missing weeks across years', () => {
  const frequency: Challenge = {...item,type:'frequency',weekStart:1,target:3,percent:50,
    start:'2023-12-30',end:'2024-01-03',logs:['a','b'].map(id => ({id,...log('2024-01-03')}))}
  expect(validChallenge(frequency,'2024-01-03')).toBe(true)
  expect(challengeProgress(frequency,'2024-01-03')).toMatchObject({
    status:'active',weekly:{closed:1,successful:0,current:{count:2,required:2}},
  })
  expect(challengeProgress(frequency,'2024-01-04')).toMatchObject({status:'successful',weekly:{closed:2,successful:1}})
  expect(challengeProgress({...frequency,percent:51},'2024-01-04').status).toBe('unsuccessful')
  expect(validChallenge({...frequency,target:1.5},'2024-01-04')).toBe(false)
  expect(validChallenge({...frequency,logs:[frequency.logs[0],frequency.logs[0]]},'2024-01-04')).toBe(false)
})

test('cumulative increments use fixed precision, preserve excess and recalculate after deletion', () => {
  const total: Challenge = {...item,type:'cumulative',target:0.3,logs:[
    {id:'a',...log(item.start,0.1)},{id:'b',...log(item.start,0.2)},
  ]}
  expect(validChallenge(total,item.end)).toBe(true)
  expect(challengeProgress(total,item.end)).toMatchObject({status:'active',cumulative:{total:0.3,remaining:0}})
  expect(challengeProgress(total,'2024-02-01').status).toBe('successful')
  expect(challengeProgress({...total,target:0.25},'2024-02-01').cumulative).toMatchObject({total:0.3,remaining:0})
  expect(challengeProgress({...total,logs:total.logs.slice(1)},'2024-02-01')).toMatchObject({
    status:'unsuccessful',cumulative:{total:0.2,remaining:0.1},
  })
  for (const value of [false,0,-1,Infinity,0.0000001]) {
    expect(validChallenge({...total,logs:[{id:'a',...log(item.start,value)}]},item.end)).toBe(false)
  }
})

test('inclusive calendar dates, percentage ceiling and final evaluation', () => {
  const logs = Array.from({length:25},(_,i) => log('2024-01-'+String(i+1).padStart(2,'0')))
  const full = {...item,logs}
  expect(challengeProgress(full,'2024-01-31')).toMatchObject({days:31,required:25,status:'active',missing:5})
  expect(challengeProgress(full,'2024-02-01')).toMatchObject({status:'successful',missing:6})
  expect(challengeProgress({...item,logs:logs.slice(1)},'2024-02-01').status).toBe('unsuccessful')
  expect(challengeProgress({...item,start:'2024-02-01',end:'2024-02-29'},'2024-03-01').days).toBe(29)
})

test('numeric equality succeeds, missing and missed stay distinct', () => {
  const numeric: Challenge = {...item,type:'dailyNumeric',target:2.5}
  expect(dayResult(numeric)).toBe('noEntry')
  expect(dayResult(numeric,log(item.start,2.5))).toBe('completed')
  for (const value of [false,0,2.49]) expect(dayResult(numeric,log(item.start,value))).toBe('missed')
  expect(challengeProgress({...numeric,logs:[log(item.start,false)]},'2024-01-03'))
    .toMatchObject({missing:1,missed:1,successes:0})
})

test('ideas, overlapping scopes, cancellation and single-day boundaries', () => {
  const cross = {...item,start:'2023-12-31'}
  expect([2022,2023,2024,2025].filter(year => inScope(cross,year))).toEqual([2023,2024])
  expect(challengeProgress({...item,start:'',end:''},item.start).status).toBe('idea')
  expect(challengeProgress(item,'2023-12-31').status).toBe('upcoming')
  expect(challengeProgress({...item,cancelled:true},item.start).status).toBe('cancelled')
  expect(challengeProgress({...item,end:item.start},item.start)).toMatchObject({days:1,missing:0,status:'active'})
})

test('reject invalid dates, future or duplicate logs and invalid percentages', () => {
  for (const changes of [{start:'2024-02-30'},{end:''},{start:item.end,end:item.start},{percent:0},{percent:101},
    {logs:[log(item.end)]},{logs:[log(item.start),log(item.start)]},{logs:[log('2023-12-31')]}]) {
    expect(validChallenge({...item,...changes},item.start)).toBe(false)
  }
})

test('demo detaches category and rejects stale challenge writes', async () => {
  const {categories,challenges} = createDemoContent()
  await challenges.save({...item,logs:[log(item.start)]})
  const [old] = await challenges.list()
  await categories.remove('book')
  await expect(challenges.save({...old,category:''})).rejects.toThrow()
  expect(await challenges.list()).toMatchObject([{category:'',logs:[log(item.start)]}])
})
