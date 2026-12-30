import {moduleStyle} from './appearance'
import {useEffect,useState,useRef} from 'react'
import {Link,useLocation} from 'react-router'
import {useTranslation} from 'react-i18next'
import {ArrowDown,ArrowUp,CalendarDays,CheckCircle2,Clock,Flag,History,Images,LayoutGrid,SlidersHorizontal,Sunrise,Target,Zap} from 'lucide-react'
import type {useWorkspace} from '../application/useWorkspace'
import {calendarProgress,canRecord,dashboardData} from '../domain/dashboard'
import {decimal,measured,progress,type Goal,type Scope} from '../domain/goals'
import {clockText,parseClock,dayResult,individualLogs,type Challenge} from '../domain/challenges'
import {kinds,type Board} from '../domain/vision'
import {widgets,type Widget} from '../domain/workspace'
import {branding} from '../config/branding'
import {PictureView} from './PictureView'
import './dashboard.css'

const widgetModules={overview:'dashboard',quickActions:'dashboard',todayList:'challenges',priorityGoals:'goals',
  activeList:'challenges',upcomingList:'calendar',boardPreview:'vision-board',recentActivity:'dashboard',
  deadlines:'calendar',yearProgress:'dashboard',lifeGoals:'goals'} as const
const icons={overview:LayoutGrid,quickActions:Zap,todayList:CheckCircle2,priorityGoals:Target,activeList:Flag,
  upcomingList:CalendarDays,boardPreview:Images,recentActivity:History,deadlines:Clock,yearProgress:CalendarDays,lifeGoals:Sunrise}
type Props=ReturnType<typeof useWorkspace> & {scope:Scope,today:string}
type Snapshot={goals:Goal[],challenges:Challenge[],board:Board}

export function Options({preferences,update,busy}:Pick<Props,'preferences'|'update'|'busy'>) {
  const {t}=useTranslation()
  const {order,hidden}=preferences
  const {hash}=useLocation()
  const panel=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{if(hash==='#widgets'&&panel.current){panel.current.open=true;panel.current.scrollIntoView()}},[hash])
  function move(i:number,step:number) {
    const next=[...order]
    next.splice(i+step,0,...next.splice(i,1))
    void update({order:next})
  }
  return <details ref={panel} className="dash-options">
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
  const [undo,setUndo]=useState<Goal|Challenge>()
  const [writing,setWriting]=useState(false)
  const [writeError,setWriteError]=useState(false)
  const lock=useRef(false)
  async function write(next:Goal|Challenge,previous?:Goal|Challenge){
    if(lock.current)return
    lock.current=true
    setWriting(true)
    setWriteError(false)
    try{
      if('entries' in next)await goals.save(next)
      else await challenges.save(next)
      setUndo(previous?{...previous,revision:next.revision+1}:undefined)
      setRetry(n=>n+1)
    }catch{setWriteError(true);setUndo(undefined)}
    finally{setTimeout(()=>{lock.current=false;setWriting(false)},400)}
  }
  useEffect(()=>{
    if(!undo)return
    const timer=setTimeout(()=>setUndo(undefined),8000)
    return ()=>clearTimeout(timer)
  },[undo])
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
    function log(value:number|boolean){
      const many=individualLogs(c)
      const entries=many?c.logs:c.logs.filter(l=>l.date!==today)
      void write({...c,logs:[...entries,{date:today,value,note:many?'':logs[0]?.note??'',...(many&&{id:crypto.randomUUID()})}]},c)
    }
    const current=logs[0]?.value
    const result=dayResult(c,logs[0])
    const label=c.type==='avoidance'&&result!=='noEntry'?(result==='completed'?'keptRule':'brokeRule'):result
    return <div key={c.id} className="quick-row"><Link className="dash-line" to="/challenges" state={{action:'checkIn',id:c.id}}>
      <b>{c.title}</b><span>{individualLogs(c)?t('recorded')+' · '+logs.length:t(label)} ↗</span>
    </Link>
      {c.type==='frequency'?<button className="period" onClick={()=>log(true)}>+1</button>
        :c.type==='dailyCompletion'||c.type==='avoidance'?<>
          <button className="period" aria-label={t('completed')+' '+c.title} aria-pressed={current===true} disabled={current===true} onClick={()=>log(true)}>✓</button>
          {c.type==='avoidance'&&<button className="period" aria-pressed={current===false} disabled={current===false} aria-label={t('brokeRule')+' '+c.title} onClick={()=>log(false)}>×</button>}
        </>:<QuickValue key={c.revision} name={c.title} time={c.readingType==='time'} unit={c.unit}
          current={typeof current==='number'&&!individualLogs(c)?current:undefined} save={log} increment={c.type==='cumulative'}/>}
    </div>
  }
  const record=(g:Goal)=>{
    const add=(amount:number,stepId?:string)=>write({...g,entries:[...g.entries,{id:crypto.randomUUID(),date:today,amount,note:'',...(stepId&&{stepId})}]},g)
    const steps=g.steps?.filter(s=>!g.entries.some(e=>e.stepId===s.id))
    return <div key={g.id} className="quick-row"><Link className="dash-line" to="/goals" state={{action:'record',id:g.id}}>
    <b>{g.title}</b><span>{t(progress(g,today).status)} ↗</span>
  </Link>
    {canRecord(g,today)&&(!g.schedule?.end||g.schedule.end>=today)&&
      (steps?steps.map(s=><button key={s.id} className="period" onClick={()=>add(1,s.id)}>✓ {s.title}</button>):
        measured(g.type)?<QuickValue key={g.revision} name={g.title} unit={g.unit} save={v=>add(v)}/>:
        <button className="period" aria-label={t('logProgress')+' '+g.title} onClick={()=>add(1)}>{g.type==='completion'?'✓':'+1'}</button>)}
    </div>
  }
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
    <div className="dash-head"><time dateTime={today}>{date(today)}</time></div>
    {writeError&&<p role="alert">{t('quickError')} <button className="period" onClick={()=>{setWriteError(false);setRetry(n=>n+1)}}>{t('reloadDash')}</button></p>}
    {undo&&<div className="toast" role="status">{t('boardSaved')} · {undo.title} <button disabled={writing} onClick={()=>write(undo)}>{t('undo')}</button></div>}
    {!visible.length && <Link className="panel" to="/settings#widgets">{t('customize')} ↗</Link>}
    <fieldset disabled={writing} className="dash-grid">{visible.map(id=>{
      const Icon=icons[id]
      return <article className="panel" key={id} data-widget={id} style={moduleStyle(preferences,widgetModules[id])}>
        <h2><Icon size={20}/>{t(id==='overview' && scope==='longTerm'?'lifeOverview':id)}{id==='overview' && scope!=='longTerm'?' · '+scope:''}</h2>
        {content(id)}
      </article>
    })}</fieldset>
  </section>
}

function QuickValue({name,time,unit,current,save,increment}:{name:string,time?:boolean,unit?:string,current?:number,save:(v:number)=>void,increment?:boolean}){
  const {t}=useTranslation()
  return <form className="quick-value" onSubmit={e=>{
    e.preventDefault()
    const value=String(new FormData(e.currentTarget).get('value'))
    save(time?parseClock(value):decimal(value))
  }}>
    {increment&&[1,5].map(n=><button className="period" key={n} type="button" onClick={()=>save(n)}>+{n}</button>)}
    <input key={current} type={time?'time':'text'} inputMode={time?undefined:'decimal'} aria-label={name}
      defaultValue={time&&current!==undefined?clockText(current):current} required name="value"/>
    {unit}<button className="period">{t('save')}</button>
  </form>
}
