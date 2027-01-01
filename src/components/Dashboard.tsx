import {calendarDate} from './calendarDate'
import {HorizonArt,HistoryChart} from './DashboardCharts'
import {accentStyle,moduleStyle} from './appearance'
import {useEffect,useState,useRef} from 'react'
import {Link} from 'react-router'
import {useTranslation} from 'react-i18next'
import {Activity,Quote,ChartLine,ChartPie,Flame,Grid3X3,Lightbulb,ImagePlus,TrendingUp,CalendarDays,CheckCircle2,Clock,Flag,History,Images,LayoutGrid,Sunrise,Target,Zap} from 'lucide-react'
import type {useWorkspace} from '../application/useWorkspace'
import {quotes} from '../domain/inspiration'
import {bounds,render} from '../application/boardExport'
import {monthlyProgress,agenda,welcomeMessage,resolveLayout,dailyReport,calendarProgress,canRecord,dashboardData} from '../domain/dashboard'
import {decimal,measured,progress,type Goal,type Scope} from '../domain/goals'
import {challengeProgress,clockText,parseClock,dayResult,individualLogs,type Challenge} from '../domain/challenges'
import {kinds,type Board} from '../domain/vision'
import {layouts,appPalette,type View,quickActions,type Widget} from '../domain/workspace'
import {branding} from '../config/branding'
import {PictureView} from './PictureView'
import {titles} from './DashboardOptions'
import './dashboard.css'

const widgetModules={welcome:'dashboard',stats:'dashboard',week:'challenges',streaks:'challenges',dailyQuote:'vision-board',trend:'challenges',heatmap:'challenges',ring:'challenges',overview:'dashboard',quickActions:'dashboard',todayList:'challenges',priorityGoals:'goals',
  activeList:'challenges',upcomingList:'challenges',boardPreview:'vision-board',recentActivity:'dashboard',
  deadlines:'calendar',yearProgress:'dashboard',lifeGoals:'goals'} as const
export {Options} from './DashboardOptions'
const icons={welcome:Sunrise,stats:Activity,week:CalendarDays,streaks:Flame,dailyQuote:Quote,trend:ChartLine,heatmap:Grid3X3,ring:ChartPie,overview:LayoutGrid,quickActions:Zap,todayList:CheckCircle2,priorityGoals:Target,activeList:Flag,
  upcomingList:CalendarDays,boardPreview:Images,recentActivity:History,deadlines:Clock,yearProgress:CalendarDays,lifeGoals:Sunrise}
type Props=ReturnType<typeof useWorkspace> & {scope:Scope,today:string,view:View,selectView:(v:View)=>void}
type Snapshot={goals:Goal[],challenges:Challenge[],board:Board}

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
  const {view,selectView}=props
  const [swiped,setSwiped]=useState<View>()
  useEffect(()=>{
    if(!swiped)return
    const timer=setTimeout(()=>setSwiped(undefined),850)
    return ()=>clearTimeout(timer)
  },[swiped])
  const touch=useRef<{x:number,y:number}|null>(null)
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
  const date=(day:string)=>calendarDate(day,i18n.language)
  const layout=resolveLayout(preferences,view)
  const {settings}=layout
  const max=(n:number)=>n||Infinity
  const visible=layout.order.filter(id=>!layout.hidden.includes(id) && !(scope==='longTerm' && id==='yearProgress'))
  const empty=(label:string,path:string)=><Link className="dash-empty" to={path}>{t(label)} ↗</Link>
  const options=(id:Widget)=>({...preferences.appearance.defaults,...preferences.appearance[view]?.[id]})
  function paletteFor(id:Widget){
    const {palette}=options(id)
    return palette&&palette!=='app'?{...preferences,palette}:preferences
  }
  function paint(id:Widget,module:typeof widgetModules[Widget]=widgetModules[id]){
    const source=options(id).color
    const prefs=paletteFor(id)
    if(source==='fixed')return accentStyle((preferences.appearance[view]?.[id]?.color==='fixed'?options(id).fixed:preferences.appearance.defaults.fixed)??branding.palette[1])
    return typeof source==='number'?accentStyle(appPalette(prefs)[source]):moduleStyle(prefs,source==='dashboard'?'dashboard':module)
  }
  const overview=options('overview')
  const history=(id:Widget)=>options(id).weeks??8
  const report=dailyReport(data.tracked,today,scope,preferences.weekStart,Math.max(history('heatmap'),history('trend')))
  const quote=quotes[(Math.abs(Date.parse(today)/86400000))%quotes.length].text[i18n.language==='cs'?1:0]
  const done=(c:Challenge)=>!individualLogs(c)&&dayResult(c,c.logs.find(l=>l.date===today))==='completed'
  const check=(c:Challenge)=>{
    const logs=c.logs.filter(l=>l.date===today)
    function log(value:number|boolean){
      const many=individualLogs(c)
      const entries=many?c.logs:c.logs.filter(l=>l.date!==today)
      void write({...c,logs:[...entries,{date:today,value,note:many?'':logs[0]?.note??'',...(many&&{id:crypto.randomUUID()})}]},c)
    }
    const {weekly,cumulative}=challengeProgress(c,today)
    const current=logs[0]?.value
    const result=dayResult(c,logs[0])
    const label=c.type==='avoidance'&&result!=='noEntry'?(result==='completed'?'keptRule':'brokeRule'):result
    return <div key={c.id} className="quick-row"><Link className="dash-line" to="/challenges" state={{action:'checkIn',id:c.id}}>
      <b>{c.title}</b><span>{individualLogs(c)?t('recorded')+' · '+logs.length:t(label)}{weekly?.current&&' · '+weekly.current.count+' / '+weekly.current.required}{cumulative&&' · '+cumulative.total+' / '+c.target+' '+c.unit} ↗</span>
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
    const {measurement,weekly,total,status}=progress(g,today)
    const steps=g.steps?.filter(s=>!g.entries.some(e=>e.stepId===s.id))
    return <div key={g.id} className="quick-row"><Link className="dash-line" to="/goals" state={{action:'record',id:g.id}}>
    {g.cover&&<PictureView store={boards} picture={g.cover} alt=""/>}
    <b>{g.title}</b><span>{t(status)}{g.deadline&&' · '+date(g.deadline)} ↗</span>
    {measurement?<span>{measurement.current??'–'} · {measurement.op} {g.target} {g.unit}</span>
      :weekly?<span>{weekly.current&&weekly.current.count+' / '+weekly.current.required+' · '}{weekly.successful} / {weekly.closed} {t('metWeek')}</span>
      :g.type==='completion'?<small>{g.criteria}</small>:<><span>{total} / {g.target}</span><progress aria-label={g.title} value={total} max={g.target}/></>}
  </Link>
    {canRecord(g,today)&&(!g.schedule?.end||g.schedule.end>=today)&&
      (steps?steps.map(s=><button key={s.id} className="period" onClick={()=>add(1,s.id)}>✓ {s.title}</button>):
        measured(g.type)?<QuickValue key={g.revision} name={g.title} unit={g.unit} save={v=>add(v)}/>:
        <button className="period" aria-label={t('logProgress')+' '+g.title} onClick={()=>add(1)}>{g.type==='completion'?'✓':'+1'}</button>)}
    </div>
  }
  const eligible=data.scoped.filter(g=>canRecord(g,today))
  const limit=max(settings.priorityGoals)
  const hour=new Date().getHours()
  const greeting=t(hour<12?'dashMorning':hour<18?'dashAfternoon':'dashEvening')
  const {done:checked,total:scheduled}=report.current
  const ratio=scheduled?Math.round(checked*100/scheduled):0
  const ring=<Link className="dash-ring" to="/challenges">
    <strong style={{background:'conic-gradient(var(--accent) '+ratio+'%,var(--wash) 0)'}}><span>{scheduled?ratio+'%':'–'}</span></strong>
    {checked} / {scheduled} {t('dailyChecks')}</Link>
  const days=(week:typeof report.days)=><div className="daily-strip" key={week[0].date}>{week.map(d=>{
    const label=date(d.date)+' · '+(d.total?d.done+' / '+d.total:'–')
    return <span key={d.date} title={label} aria-label={label} role="img" aria-current={d.date===today?'date':undefined}
      style={{background:d.total?'color-mix(in srgb,var(--accent) '+(15+18*d.done/d.total)+'%,var(--surface))':undefined}}>
      <b>{new Date(d.date+'T12:00').toLocaleDateString(i18n.language,{weekday:'short'})}</b>
      {d.total?d.done+'/'+d.total:'–'}</span>
  })}</div>
  function contentYear(standalone=false){
    if(scope==='longTerm')return null
    const {days,elapsed}=calendarProgress(scope,today)
    return <div className="year-meter"><strong>{Math.floor(elapsed*100/days)}% · {elapsed} / {days} {t('calendarDays')}</strong>
      {standalone&&settings.yearChart==='months'?<>
        <div className="month-bars">{monthlyProgress(scope,today).map(m=>{
          const name=new Date(m.date+'T12:00').toLocaleDateString(i18n.language,{month:'short'})
          return <span key={m.date} title={name+' · '+m.elapsed+' / '+m.days}>{name}<progress aria-label={name} max={m.days} value={m.elapsed}/></span>
        })}</div>
        <small>{t('dwleftDays')} · {days-elapsed}</small>
      </>:<progress aria-label={t('yearProgress')} max={days} value={elapsed}/>}</div>
  }
  function content(id:Widget) {
    switch(id) {
      case 'welcome':return <div className="welcome-card" data-style={settings.welcomeStyle}>
        <div>
          {settings.showDate&&<time dateTime={today}>{t('welcomeToday')} · {new Date(today+'T12:00').toLocaleDateString(i18n.language,{weekday:'long'})} {date(today)}</time>}
          <h2>{greeting}{preferences.greetingName&&', '+preferences.greetingName}!</h2>
          {settings.showMessage&&<p aria-live="polite">{t(welcomeMessage(checked,scheduled))}</p>}
        </div>
        {settings.showRing&&!!scheduled&&<Link className="dash-ring" to="/challenges" aria-label={t('dailyChecks')+' '+checked+' / '+scheduled}>
          <strong style={{background:'conic-gradient(var(--accent) '+checked*360/scheduled+'deg,var(--wash) 0)'}}>
            <span>{checked} / {scheduled}<small>{t('completed')}</small></span>
          </strong>
        </Link>}
      </div>
      case 'overview':return <>
        {overview.tagline!==false&&<p className="dash-motto">{branding.tagline}</p>}
        {overview.date!==false&&<time dateTime={today}>{date(today)}</time>}
        {scope==='longTerm'&&<p>{data.completed} / {data.scoped.length} {t('completed')}</p>}
        {settings.showYear&&scope!=='longTerm'&&!visible.includes('yearProgress')&&contentYear()}
      </>
      case 'stats':return <div className="dash-counts">{[
        ['goals',data.completed+' / '+data.scoped.length,'dashDone'],
        ['challenges',data.active.length,'activeList'],
        ['challenges',report.current.done+' / '+report.current.total,'dailyChecks'],
        ['challenges',report.streaks[0]?.n??0,'bestRun']
      ].map(([path,value,label],i)=>{
        const Icon=[Target,Flag,CheckCircle2,Flame][i]
        return <Link key={label} to={'/'+path} style={paint('stats',i?'challenges':'goals')}>
          <Icon size={22}/><span>{t(String(label))}</span><strong>{value}</strong></Link>
      })}</div>
      case 'ring':return scheduled?ring:empty('noDaily','/challenges')
      case 'week':return <>{days(report.weeks[report.weeks.length-1])}<small>{t('dayLegend')}</small>
        {report.streaks.slice(0,3).map(r=><Link to="/challenges" className="dash-line" key={r.id}>{r.title}<span>{r.n} {t('calendarDays')}</span></Link>)}</>
      case 'streaks':return report.streaks.length?report.streaks.slice(0,max(settings.streaks)).map(r=><Link to="/challenges" className="dash-line streak-row" key={r.id}>
        <b>{r.title}</b><span>{r.n} {t('calendarDays')}</span>
        {settings.streakChart==='bars'&&<progress aria-label={r.title} max={report.streaks[0].n} value={r.n}/>}
      </Link>):empty('noRuns','/challenges')
      case 'heatmap':
      case 'trend':return <HistoryChart report={report} count={history(id)} heat={id==='heatmap'}/>
      case 'dailyQuote':return <><blockquote>{quote}</blockquote>
        <Link className="period" to="/vision-board" state={{action:'quote',id:quote}}>{t('pinQuote')} ↗</Link></>
      case 'quickActions':{
        const actions=quickActions.filter(a=>settings[a])
        if(!actions.length)return empty('dwnoActions','/settings#widgets')
        const icons={addGoal:Target,newChallenge:Flag,newIdea:Lightbulb,newVision:ImagePlus,logProgress:TrendingUp,checkIn:CheckCircle2}
        return <div className="dash-actions">{actions.map(action=>{
          const Icon=icons[action]
          const style=paint('quickActions',action==='newVision'?'vision-board':action==='addGoal'||action==='logProgress'?'goals':'challenges')
          const label=<><Icon size={17}/>{t(action)}</>
          if(action==='newVision'||action==='logProgress'||action==='checkIn')return <details key={action}>
            <summary className="period" style={style}>{label}</summary>
            {action==='newVision'?kinds.map(kind=><Link className="dash-line" key={kind} to="/vision-board" state={{action:kind}}>{t(kind)}</Link>):
              action==='logProgress'?(eligible.length?eligible.map(record):empty('noRecord','/goals')):
              data.checkins.length?data.checkins.map(check):empty('noCheck','/challenges')}
          </details>
          return <Link style={style} className="period" key={action} to={action==='addGoal'?'/goals':'/challenges'} state={{action}}>{label}</Link>
        })}</div>
      }
      case 'todayList':{
        const pending=data.checkins.filter(c=>!done(c)),completed=data.checkins.filter(done)
        if(!data.checkins.length)return empty('noCheck','/challenges')
        return <>{pending.slice(0,6).map(check)}
          {pending.length>6&&<details><summary>{t('dashMore')} ({pending.length-6})</summary>{pending.slice(6).map(check)}</details>}
          {!pending.length&&!settings.showCompleted&&<p>{t('completed')} ✓</p>}
          {settings.showCompleted&&!!completed.length&&<details><summary>{t('completed')} ({completed.length})</summary>{completed.map(check)}</details>}</>
      }
      case 'priorityGoals':return data.priority.length?<>{data.priority.slice(0,limit).map(({goal})=>record(goal))}
        {data.priority.length>limit&&<details><summary>{t('dashMore')}</summary>{data.priority.slice(limit).map(({goal})=>record(goal))}</details>}</>:empty('noPriority','/goals')
      case 'activeList':
      case 'upcomingList':{
        const active=id==='activeList'
        const rows=(active?data.active:data.upcoming).slice(0,max(settings[id]))
        return rows.length?rows.map(c=><Link className="dash-line" to="/challenges" key={c.id}>
          <b>{c.title}</b><span>{active?t('challengeEnd'):t('startsOn')} · {date(active?c.end:c.start)}</span>
        </Link>):empty(active?'noActive':'noUpcoming','/challenges')
      }
      case 'recentActivity':
      case 'deadlines':{
        const recent=id==='recentActivity'
        const rows=recent?data.recent.slice(0,max(settings.recentActivity)):agenda(data.deadlines,today,settings)
        if(!rows.length)return empty(recent?'noRecent':'dwemptyAgenda','/goals')
        const links=rows.map((r,i)=><Link className="dash-line" key={i} to={r.path}>
          <b>{r.title}</b><span>{'event' in r?(r.date<today?t('overdue'):t(String(r.event)))+' · '+new Intl.RelativeTimeFormat(i18n.language,{numeric:'auto'}).format((Date.parse(r.date)-Date.parse(today))/86400000,'day'):t(r.path.slice(1))} · {date(r.date)}</span>
        </Link>)
        const count=recent?links.length:3
        return <>{links.slice(0,count)}{links.length>count&&<details><summary>{t('dashMore')} ({links.length-count})</summary>{links.slice(count)}</details>}</>
      }
      case 'yearProgress':return contentYear(true)
      case 'lifeGoals':return <>
        {data.life.slice(0,max(settings.lifeGoals)).map(g=><div key={g.id} className="dash-line"><b>{g.title}</b><span>{t(progress(g,today).status)}</span></div>)}
        {!data.life.length && <p>{t('noLife')}</p>}
        <button className="period" disabled={busy} onClick={()=>void update({period:'longTerm'})} hidden={scope==='longTerm'}>{t('showLife')}</button>
        {scope==='longTerm' && <Link className="period" to="/goals">{t('goals')} ↗</Link>}
      </>
      case 'boardPreview':return board.items.length?<Link className="dash-preview" to="/vision-board">
        <Thumbnail board={board} goals={allGoals} store={boards}/>
      </Link>:empty('boardEmpty','/vision-board')
    }
  }
  return <section className="dash" data-layout={view}
    onTouchStart={e=>{
      const p=e.touches[0]
      touch.current=e.touches.length===1&&p.clientX>24&&p.clientX<innerWidth-24&&
        !(e.target as Element).closest('input,button,select,textarea,summary,a')?{x:p.clientX,y:p.clientY}:null
    }}
    onTouchCancel={()=>{touch.current=null}}
    onTouchEnd={e=>{
      const start=touch.current
      touch.current=null
      if(!start||e.touches.length)return
      const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y
      if(Math.abs(dx)<64||Math.abs(dx)<2*Math.abs(dy))return
      const available=layouts.filter(v=>!preferences.disabledViews.includes(v))
      const next=available[available.indexOf(view)-Math.sign(dx)]
      if(next){selectView(next);setSwiped(next)}
    }}>
    {swiped===view&&<div className="view-position" aria-hidden="true">{layouts.filter(v=>!preferences.disabledViews.includes(v)).map(v=><i key={v} data-current={view===v}/>)}</div>}
    {writeError&&<p role="alert">{t('quickError')} <button className="period" onClick={()=>{setWriteError(false);setRetry(n=>n+1)}}>{t('reloadDash')}</button></p>}
    {undo&&<div className="toast" role="status">{t('boardSaved')} · {undo.title} <button disabled={writing} onClick={()=>write(undo)}>{t('undo')}</button></div>}
    {!visible.length && <Link className="panel" to="/settings#widgets">{t('customize')} ↗</Link>}
    <fieldset disabled={writing} className="dash-grid" key={view}>{visible.map(id=>{
      const Icon=icons[id]
      const art=id==='welcome'?settings.welcomeStyle:id==='overview'?overview.overviewStyle??'branded':'simple'
      const colors=art==='themed'?appPalette(paletteFor(id)):branding.palette
      return <article className="panel" key={id} data-widget={id} data-width={layout.widths[id]} data-surface={options(id).surface??'simple'} data-art={art}
        style={{...paint(id),...(art!=='simple'&&{background:art==='branded'?'linear-gradient('+branding.dashboardArt.sky.join(',')+')':'linear-gradient(110deg,color-mix(in srgb,'+colors[0]+' 65%,#051927),color-mix(in srgb,'+colors[1]+' 54%,#051927))',color:'#fff'})}}>
        {art!=='simple'&&<HorizonArt colors={colors}/>}
        {id!=='welcome'&&<h2><Icon size={20}/>{t(id==='overview' && scope==='longTerm'?'lifeOverview':titles[id]??id)}{id==='overview' && scope!=='longTerm'?' · '+scope:''}{(id==='trend'||id==='heatmap')&&<small>{history(id)} {i18n.language==='cs'&&history(id)===4?'týdny':t('chartWeeks')}</small>}</h2>}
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

function Thumbnail({board,goals,store}:{board:Board,goals:Goal[],store:Props['boards']}){
  const {t}=useTranslation()
  const ref=useRef<HTMLDivElement>(null)
  const [failed,fail]=useState(false)
  useEffect(()=>{
    let live=true
    const items=new Map(board.items.map(item=>[item.id,item]))
    const cards=board.freeform.order.map(id=>{
      const item=items.get(id)!
      return {item,box:board.freeform.boxes[id],goal:goals.find(g=>g.id===item.goalId)}
    })
    render(cards,store,800,400,8,bounds(cards),'#f5f7fa',true,t,board.background).then(canvas=>{
      if(live){ref.current?.replaceChildren(canvas);fail(false)}
    }).catch(()=>{if(live)fail(true)})
    return ()=>{live=false}
  },[board,goals,store,t])
  return <><div ref={ref} aria-hidden="true"/>{failed&&t('noPreview')}
    <small>{board.items.length} · {board.items.slice(0,3).map(i=>i.title||i.body||i.alt||goals.find(g=>g.id===i.goalId)?.title).join(' · ')}</small></>
}
