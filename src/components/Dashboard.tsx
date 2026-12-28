import {useEffect,useState} from 'react'
import {Link} from 'react-router'
import {useTranslation} from 'react-i18next'
import {ArrowDown,ArrowUp,CalendarDays,CheckCircle2,Clock,Flag,History,Images,LayoutGrid,SlidersHorizontal,Sunrise,Target,Zap} from 'lucide-react'
import type {useWorkspace} from '../application/useWorkspace'
import {calendarProgress,canRecord,dashboardData} from '../domain/dashboard'
import {progress,type Goal,type Scope} from '../domain/goals'
import {dayResult,individualLogs,type Challenge} from '../domain/challenges'
import {kinds,type Board} from '../domain/vision'
import {widgets,type Widget} from '../domain/workspace'
import {branding} from '../config/branding'
import {PictureView} from './PictureView'
import './dashboard.css'

const icons={overview:LayoutGrid,quickActions:Zap,todayList:CheckCircle2,priorityGoals:Target,activeList:Flag,
  upcomingList:CalendarDays,boardPreview:Images,recentActivity:History,deadlines:Clock,yearProgress:CalendarDays,lifeGoals:Sunrise}
type Props=ReturnType<typeof useWorkspace> & {scope:Scope,today:string}
type Snapshot={goals:Goal[],challenges:Challenge[],board:Board}

export function Options({preferences,update,busy}:Pick<Props,'preferences'|'update'|'busy'>) {
  const {t}=useTranslation()
  const {order,hidden}=preferences
  function move(i:number,step:number) {
    const next=[...order]
    next.splice(i+step,0,...next.splice(i,1))
    void update({order:next})
  }
  return <details className="dash-options">
    <summary className="period"><SlidersHorizontal size={17}/>{t('customize')}</summary>
    <fieldset disabled={busy} className="panel">
      {order.map((id,i)=><div key={id}>
        <label><input type="checkbox" checked={!hidden.includes(id)} onChange={e=>void update({
          hidden:e.target.checked?hidden.filter(x=>x!==id):[...hidden,id]})}/>{t(id)}</label>
        <button className="period" aria-label={t('moveUp')+' '+t(id)} disabled={!i} onClick={()=>move(i,-1)}><ArrowUp size={17}/></button>
        <button className="period" aria-label={t('moveDown')+' '+t(id)} disabled={i===order.length-1} onClick={()=>move(i,1)}><ArrowDown size={17}/></button>
      </div>)}
      <button className="period" onClick={()=>void update({order:[...widgets],hidden:[]})}>{t('defaultLayout')}</button>
    </fieldset>
  </details>
}

export default function Dashboard(props:Props) {
  const {goals,challenges,boards,scope,preferences,update,busy}=props
  const {t,i18n}=useTranslation()
  const [snapshot,setSnapshot]=useState<Snapshot>()
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  const today=props.today
  useEffect(()=>{
    const refresh=()=>setRetry(n=>n+1)
    window.addEventListener('focus',refresh)
    return ()=>{window.removeEventListener('focus',refresh)}
  },[])
  useEffect(()=>{
    let active=true
    Promise.all([goals.all(),challenges.list(),boards.load(scope)]).then(([goals,challenges,board])=>{
      if(active){setSnapshot({goals,challenges,board});setFailed(false)}
    }).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[goals,challenges,boards,scope,retry])
  if(failed)return <div role="alert" className="panel">{t('dashError')} <button className="period" onClick={()=>{setFailed(false);setRetry(n=>n+1)}}>{t('reloadDash')}</button></div>
  if(!snapshot)return <p role="status">{t('dashLoading')}</p>
  const data=dashboardData(snapshot.goals,snapshot.challenges,scope,today)
  const {board,goals:allGoals}=snapshot
  const date=(day:string)=>new Date(day+'T12:00:00').toLocaleDateString(i18n.language)
  const visible=preferences.order.filter(id=>!preferences.hidden.includes(id) && !(scope==='longTerm' && id==='yearProgress'))
  const empty=(label:string,path:string)=><Link className="dash-empty" to={path}>{t(label)} ↗</Link>
  const check=(c:Challenge)=>{
    const logs=c.logs.filter(l=>l.date===today)
    return <Link key={c.id} className="dash-line" to="/challenges" state={{action:'checkIn',id:c.id}}>
      <b>{c.title}</b><span>{individualLogs(c)?t('recorded')+' · '+logs.length:t(dayResult(c,logs[0]))} · {t('checkIn')}</span>
    </Link>
  }
  const record=(g:Goal)=><Link key={g.id} className="dash-line" to="/goals" state={{action:'record',id:g.id}}>
    <b>{g.title}</b><span>{t(progress(g,today).status)} ↗</span>
  </Link>
  const eligible=data.scoped.filter(g=>canRecord(g,today))
  function content(id:Widget) {
    switch(id) {
      case 'overview':return <>
        <p className="dash-motto">{branding.tagline}</p>
        <div className="dash-counts">{[
          ['goals',data.completed+' / '+data.scoped.length,'completed'],
          ['challenges',data.successful+' / '+data.tracked.length,'successful'],
          ['vision-board',board.items.length,'cardCount']
        ].map(([path,value,label])=><Link key={path} to={'/'+path}><strong>{value}</strong>{t(String(path))}<small>{t(String(label))}</small></Link>)}</div>
      </>
      case 'quickActions':return <div className="dash-actions">
        {['addGoal','newChallenge','newIdea'].map(action=><Link className="period" key={action} to={action==='addGoal'?'/goals':'/challenges'} state={{action}}>+ {t(action)}</Link>)}
        <details><summary className="period">+ {t('newVision')}</summary>
          {kinds.map(action=><Link className="dash-line" key={action} to="/vision-board" state={{action}}>{t(action)}</Link>)}
        </details>
        <details><summary className="period">{t('logProgress')}</summary>{eligible.length?eligible.map(record):empty('noRecord','/goals')}</details>
        <details><summary className="period">{t('checkIn')}</summary>{data.checkins.length?data.checkins.map(check):empty('noCheck','/challenges')}</details>
      </div>
      case 'todayList':return data.checkins.length?data.checkins.map(check):empty('noCheck','/challenges')
      case 'priorityGoals':return data.priority.length?data.priority.map(({goal})=>record(goal)):empty('noPriority','/goals')
      case 'activeList':
      case 'upcomingList':{
        const active=id==='activeList'
        const rows=active?data.active:data.upcoming
        return rows.length?rows.map(c=><Link className="dash-line" to="/challenges" key={c.id}>
          <b>{c.title}</b><span>{active?t('challengeEnd'):t('startsOn')} · {date(active?c.end:c.start)}</span>
        </Link>):empty(active?'noActive':'noUpcoming','/challenges')
      }
      case 'recentActivity':
      case 'deadlines':{
        const recent=id==='recentActivity'
        const rows=recent?data.recent:data.deadlines
        return rows.length?rows.map((r,i)=><Link className="dash-line" key={i} to={r.path}>
          <b>{r.title}</b><span>{!recent && r.date<today?t('overdue'):t(r.path.slice(1))} · {date(r.date)}</span>
        </Link>):empty(recent?'noRecent':'noDeadlines','/goals')
      }
      case 'yearProgress':{
        if(scope==='longTerm')return null
        const {days,elapsed}=calendarProgress(scope,today)
        return <><strong>{Math.floor(elapsed*100/days)}% · {elapsed} / {days} {t('calendarDays')}</strong>
          <progress aria-label={t(id)} max={days} value={elapsed}/></>
      }
      case 'lifeGoals':return <>
        {data.life.map(g=><div key={g.id} className="dash-line"><b>{g.title}</b><span>{t(progress(g,today).status)}</span></div>)}
        {!data.life.length && <p>{t('noLife')}</p>}
        <button className="period" disabled={busy} onClick={()=>void update({period:'longTerm'})} hidden={scope==='longTerm'}>{t('showLife')}</button>
        {scope==='longTerm' && <Link className="period" to="/goals">{t('goals')} ↗</Link>}
      </>
      case 'boardPreview':return board.items.length?<Link className="dash-preview" to="/vision-board">
        {board.freeform.order.slice(-4).reverse().map(key=>{
          const item=board.items.find(i=>i.id===key)!
          const goal=allGoals.find(g=>g.id===item.goalId)
          const picture=item.picture ?? (item.kind==='goalCard'?goal?.cover:undefined)
          return <span key={key}>{picture && <PictureView store={boards} picture={picture} alt={item.alt||goal?.title||''}/>}
            <b>{item.title||item.body||goal?.title||item.alt}</b></span>
        })}
      </Link>:empty('boardEmpty','/vision-board')
    }
  }
  return <section className="dash">
    <div className="dash-head"><time dateTime={today}>{date(today)}</time><Options {...props}/></div>
    {!visible.length && <p className="panel">{t('allHidden')}</p>}
    <div className="dash-grid">{visible.map(id=>{
      const Icon=icons[id]
      return <article className="panel" key={id} data-widget={id}>
        <h2><Icon size={20}/>{t(id==='overview' && scope==='longTerm'?'lifeOverview':id)}{id==='overview' && scope!=='longTerm'?' · '+scope:''}</h2>
        {content(id)}
      </article>
    })}</div>
  </section>
}
