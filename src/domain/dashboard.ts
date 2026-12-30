import {choices,type Settings,type ViewConfig,widgets,type Widget,type Preferences} from './workspace'
import {dayResult,individualLogs} from './challenges'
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
    ...pending.filter(r=>r.goal.deadline).map(({goal:g})=>({title:g.title,date:g.deadline,path:'/goals',event:'deadline'})),
    ...[...active,...upcoming].map(c=>({title:c.title,date:c.end,path:'/challenges',event:'challengeEnd'})),
    ...upcoming.map(c=>({title:c.title,date:c.start,path:'/challenges',event:'startsOn'})),
  ].sort((a,b)=>a.date.localeCompare(b.date))
  const recent=[
    ...scoped.flatMap(g=>g.entries.map(e=>({title:g.title,date:e.date,path:'/goals'}))),
    ...tracked.flatMap(c=>c.logs.map(l=>({title:c.title,date:l.date,path:'/challenges'}))),
  ].filter(e=>e.date.startsWith(year)).sort((a,b)=>b.date.localeCompare(a.date))
  return {scoped,life,active,upcoming,priority,deadlines,recent,checkins,
    completed:results.filter(r=>r.status==='completed').length,
    successful:tracked.filter(c=>status.get(c.id)==='successful').length,tracked}
}

const presets={
  balanced:['overview','stats','quickActions','week','deadlines','recentActivity'],
  focus:['welcome','todayList','activeList','streaks','quickActions'],
  insights:['stats','trend','heatmap','ring','streaks','yearProgress','quickActions'],
} satisfies Record<string,Widget[]>

export function resolveLayout(p:Preferences,view=p.layout):ViewConfig{
  const saved=p.views[view]
  if(saved)return saved
  const settings=Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v[0]])) as Settings
  settings.recentActivity=5
  settings.activeList=0
  settings.upcomingList=0
  settings.lifeGoals=0
  settings.streaks=0
  if(view==='custom')return {order:p.order,hidden:p.hidden,widths:p.widths,settings}
  const selected:Widget[]=presets[view]
  const hidden=widgets.filter(id=>!selected.includes(id))
  const widths:ViewConfig['widths']={welcome:'wide',overview:'wide',stats:'wide',quickActions:'wide',yearProgress:'wide',recentActivity:'wide'}
  if(view==='focus'){
    widths.quickActions='standard'
    settings.checkIn=false
  }
  if(view==='insights'){
    settings.yearChart='months'
    settings.streakChart='bars'
  }
  return {order:[...selected,...hidden],hidden,widths,settings}
}

export function agenda(rows:ReturnType<typeof dashboardData>['deadlines'],today:string,s:Settings){
  return rows.filter(r=>{
    if(r.date<today)return r.event==='deadline'&&s.lateDates
    if(s.range&&Date.parse(r.date)-Date.parse(today)>=s.range*86400000)return false
    return r.event==='deadline'?s.goalDates:r.event==='startsOn'?s.startDates:s.endDates
  })
}

export function monthlyProgress(year:number,today:string){
  let remaining=calendarProgress(year,today).elapsed
  return Array.from({length:12},(_,i)=>{
    const date=String(year).padStart(4,'0')+'-'+String(i+1).padStart(2,'0')+'-01'
    const end=new Date(date)
    end.setUTCMonth(i+1,0)
    const days=end.getUTCDate(),elapsed=Math.min(days,remaining)
    remaining-=elapsed
    return {date,days,elapsed}
  })
}

export function dailyReport(tracked:Challenge[],today:string,scope:Scope,start:0|1,count=8){
  const shift=(n:number)=>new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10)
  const inside=(date:string)=>scope==='longTerm'||date.startsWith(String(scope).padStart(4,'0'))
  const daily=tracked.filter(c=>!c.cancelled&&!individualLogs(c)&&c.start).map(c=>({
    c,logs:new Map(c.logs.map(l=>[l.date,dayResult(c,l)]))
  }))
  const offset=(new Date(today).getUTCDay()+7-start)%7
  const days=Array.from({length:7*count},(_,i)=>{
    const date=shift(i-7*(count-1)-offset)
    const due=date>today||!inside(date)?[]:daily.filter(({c})=>c.start<=date&&date<=c.end)
    const done=due.filter(({logs})=>logs.get(date)==='completed').length
    return {date,done,total:due.length}
  })
  const weeks=Array.from({length:count},(_,i)=>days.slice(i*7,i*7+7))
  const rates=weeks.map(week=>{
    const total=week.reduce((n,d)=>n+d.total,0)
    return total?Math.round(100*week.reduce((n,d)=>n+d.done,0)/total):null
  })
  const streaks=daily.filter(({c})=>inside(today)&&c.start<=today&&today<=c.end).map(({c,logs})=>{
    let n=0
    const skip=logs.has(today)?0:1
    while(inside(shift(-n-skip))&&logs.get(shift(-n-skip))==='completed')n++
    return {id:c.id,title:c.title,n}
  }).filter(s=>s.n).sort((a,b)=>b.n-a.n)
  return {days,weeks,rates,streaks,current:days[7*(count-1)+offset]}
}

export function welcomeMessage(done:number,total:number){
  if(!total)return 'welcomeFree'
  if(!done)return 'welcomeStart'
  if(done===total)return 'welcomeDone'
  return done*2<total?'welcomeProgress':'welcomeClose'
}
