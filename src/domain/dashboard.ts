import {progress,type Goal,type Scope} from './goals'
import {challengeProgress,inScope,type Challenge} from './challenges'

export function calendarProgress(year:number,today:string) {
  const start=Date.parse(String(year).padStart(4,'0')+'-01-01')
  const days=year%4===0 && (year%100!==0 || year%400===0) ? 366 : 365
  const elapsed=Math.max(0,Math.min(days,1+(Date.parse(today)-start)/86400000))
  return {elapsed,days}
}

export function canRecord(goal:Goal,today:string) {
  return goal.state==='active' && (!goal.schedule || goal.schedule.start<=today)
    && (goal.type!=='completion' || !goal.entries.length)
}

export function dashboardData(goals:Goal[],challenges:Challenge[],scope:Scope,today:string) {
  const year=scope==='longTerm'?'':String(scope).padStart(4,'0')
  const scoped=goals.filter(g=>g.scope===scope)
  const life=goals.filter(g=>g.scope==='longTerm')
  const tracked=challenges.filter(c=>c.start && inScope(c,scope))
  const status=new Map(tracked.map(c=>[c.id,challengeProgress(c,today).status]))
  const active=tracked.filter(c=>status.get(c.id)==='active').sort((a,b)=>a.end.localeCompare(b.end))
  const upcoming=tracked.filter(c=>status.get(c.id)==='upcoming').sort((a,b)=>a.start.localeCompare(b.start))
  const checkins=today.startsWith(year)?active:[]
  const results=scoped.map(goal=>({goal,...progress(goal,today)}))
  const pending=results.filter(r=>r.goal.state==='active' && r.status!=='completed' && r.status!=='endedBelowTarget')
  const priority=pending.filter(r=>r.goal.priority==='high')
  const deadlines=[
    ...pending.filter(r=>r.goal.deadline).map(({goal:g})=>({title:g.title,date:g.deadline,path:'/goals'})),
    ...[...active,...upcoming].map(c=>({title:c.title,date:c.end,path:'/challenges'})),
  ].sort((a,b)=>a.date.localeCompare(b.date))
  const recent=[
    ...scoped.flatMap(g=>g.entries.map(e=>({title:g.title,date:e.date,path:'/goals'}))),
    ...tracked.flatMap(c=>c.logs.map(l=>({title:c.title,date:l.date,path:'/challenges'}))),
  ].filter(e=>e.date.startsWith(year)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)
  return {scoped,life,active,upcoming,priority,deadlines,recent,checkins,
    completed:results.filter(r=>r.status==='completed').length,
    successful:tracked.filter(c=>status.get(c.id)==='successful').length,tracked}
}
