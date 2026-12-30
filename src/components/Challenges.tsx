import type {TrackerCards} from '../domain/workspace'
import {categoryStyle} from './appearance'
import {Detail,SortHeader,type Display} from './Tracker'
import {ask,notify,useDismiss} from './Feedback'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {useQuickAction} from '../application/useQuickAction'
import { Flag, Plus, Trash2 } from 'lucide-react'
import type { CategoryStore } from '../application/PreferenceStore'
import type { ChallengeStore } from '../application/ChallengeStore'
import { categoryName, type Category } from '../domain/categories'
import { challengeProgress, clockText, dayResult, individualLogs, inScope, parseClock, validChallenge, type Challenge } from '../domain/challenges'
import { WeekResults } from './GoalBrowser'
import { ChallengeBrowser, challengeGroup, challengeTypes, defaults, statuses } from './ChallengeBrowser'
import { ChallengeCalendar } from './ChallengeCalendar'
import type { GoalStore } from '../application/GoalStore'
import { progress, type Goal } from '../domain/goals'
import { comparisons, decimal, localDay, type Comparison, type Scope } from '../domain/goals'

type Props = Display & { cards:TrackerCards, weekStart:0|1,store: ChallengeStore, categories: CategoryStore, scope: Scope, goals: GoalStore }
type Editor = { item: Challenge, date?: string, logId?: string }

function logLabel(item: Challenge) {
  return item.type === 'frequency' ? 'addActivity' : item.type === 'cumulative' ? 'addAmount' : 'checkIn'
}

function readingText(item: Challenge, value: number, number: Intl.NumberFormat) {
  return item.readingType === 'time' ? clockText(value) : [number.format(value),item.unit].filter(Boolean).join(' ')
}

function resultLabel(item: Challenge, log?: Challenge['logs'][number]) {
  const result = dayResult(item,log)
  if (item.type !== 'avoidance' || result === 'noEntry') return result
  return result === 'completed' ? 'keptRule' : 'brokeRule'
}

export function endDate(start:string,days:number){
  if(!start)return ''
  const date=new Date(start)
  date.setUTCDate(date.getUTCDate()+days-1)
  return date.getUTCFullYear()>9999?'9999-12-31':date.toISOString().slice(0,10)
}
function Dates({item}:{item:Challenge}){
  const {t}=useTranslation()
  const [start,setStart]=useState(item.start)
  const [duration,setDuration]=useState(item.revision?0:30)
  const [end,setEnd]=useState(item.end)
  return <>
    <div className="flex gap-2">{[7,30,90].map(days=><button type="button" key={days} aria-pressed={days===duration} onClick={()=>{setDuration(days);setEnd(endDate(start,days))}}>{days} {t('calendarDays')}</button>)}</div>
    <div className="horizon-row">
      <label>{t('startDay')}<input type="date" name="start" required value={start} onChange={e=>{setStart(e.target.value);if(duration)setEnd(endDate(e.target.value,duration))}}/></label>
      <label>{t('challengeEnd')}<input type="date" name="end" required value={end} onChange={e=>{setDuration(0);setEnd(e.target.value)}}/></label>
    </div>
  </>
}
function blank(start = ''): Challenge {
  return {id:crypto.randomUUID(), revision:0, title:'', description:'', motivation:'', category:'',
    type:'dailyCompletion', target:1, unit:'', percent:100, start, end:endDate(start,30), cancelled:false, logs:[]}
}

const normalize = (text:string) => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()

export function Challenges({cards,view,changeView,weekStart,store,categories,scope,goals}: Props) {
  const [filters,setFilters] = useState({...defaults,group:typeof scope==="number"&&scope<new Date().getFullYear()?"archive":"now"})
  const [targets,setTargets] = useState<Goal[]>([])
  const {t,i18n} = useTranslation()
  const [rows,setRows] = useState<Challenge[]>([])
  const [labels,setLabels] = useState<Category[]>([])
  const [loading,setLoading] = useState(true)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [outside,setOutside] = useState('')
  const [editor,setEditor] = useState<Editor>()
  const [retry,setRetry] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const close=useDismiss(dialog,busy)
  const today = localDay()
  const start = scope === 'longTerm' || scope === new Date().getFullYear() ? today : String(scope).padStart(4,'0')+'-01-01'
  const dateText = (date:string) => new Date(date+'T12:00:00').toLocaleDateString(i18n.language)
  const number = new Intl.NumberFormat(i18n.language,{maximumFractionDigits:6,useGrouping:false})
  const mode = editor?.item
  const original = mode?.revision ? rows.find(row => row.id === mode.id) : undefined
  const sameReading = original?.type === 'threshold' && original.readingType === (mode?.readingType ?? 'number')
  const selected = mode?.logs.find(log => individualLogs(mode) ? log.id === editor?.logId : log.date === editor?.date)
  useEffect(() => {
    let active = true
    Promise.all([store.list(),categories.list(),goals.all()]).then(([items,labels,choices]) => {
      if (active) setTargets(choices)
      if (active) { setRows(items); setLabels(labels); setLoading(false) }
    }).catch(() => { if (active) setError('challengeError') })
    return () => {active = false}
  },[store,categories,retry,goals])
  useEffect(() => { if (editor) dialog.current?.showModal() },[editor?.item.id])

  useQuickAction(!loading,(action,id)=>{
    if (action==='newChallenge') setEditor({item:blank(start)})
    if (action==='newIdea') setEditor({item:blank()})
    const item=rows.find(c=>c.id===id)
    if (action==='checkIn' && item && inScope(item,scope) && challengeProgress(item,today).status==='active') {
      setEditor({item,date:today})
    }
  })
  async function commit(item:Challenge, remove = false) {
    if (busy) return
    if (!remove && !validChallenge(item,localDay())) {
      setError(item.type === 'threshold' ? 'invalidThreshold' : individualLogs(item) ? 'invalidActivity'
        : editor?.date !== undefined ? 'invalidReading' : 'invalidChallenge')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (remove) await store.remove(item)
      else await store.save(item)
      setRows(await store.list())
      const previous=rows.find(row=>row.id===item.id)
      if (!remove && (!previous || previous.cancelled!==item.cancelled || previous.start!==item.start || previous.end!==item.end)){
        const status=challengeProgress(item,localDay()).status
        setFilters({...defaults,group:challengeGroup(status)})
      }
      setOutside(!remove && !inScope(item,scope) ? dateText(item.start) : '')
      notify()
      dialog.current?.close()
    } catch { setError('challengeError') }
    finally { setBusy(false) }
  }
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const {item,date} = editor
    const data = new FormData(event.currentTarget)
    const field = (name:string) => String(data.get(name) ?? '').trim()
    if (date !== undefined) {
      if (individualLogs(item)) {
        const log = {id:editor.logId ?? crypto.randomUUID(),date,note:field('note'),
          value:item.type === 'frequency' ? true : decimal(field('value'))}
        const logs = editor.logId ? item.logs.map(old => old.id === log.id ? log : old) : [...item.logs,log]
        void commit({...item,logs})
        return
      }
      const result = field('result')
      if (item.type === 'avoidance' && result !== 'record' && result !== 'missed') {
        setError('chooseOutcome')
        return
      }
      const value = result === 'missed' ? false
        : item.type === 'dailyCompletion' || item.type === 'avoidance' ? true
        : item.readingType === 'time' ? parseClock(field('value')) : decimal(field('value'))
      const logs = item.logs.filter(log => log.date !== date)
      void commit({...item,logs:[...logs,{date,value,note:field('note')}]})
    } else {
      const readingType = item.type === 'threshold' ? item.readingType ?? 'number' : undefined
      void commit({...item,title:field('title'),description:field('description'),motivation:field('motivation'),
        category:field('category'),goalId:field('goalId') || undefined,
        percent:Number(field('percent') || 100),start:field('start'),end:field('end'),
        weekStart:item.type === 'frequency' ? (field('weekStart') === '0' ? 0 : 1) : undefined,
        readingType, comparison:item.type === 'threshold' ? field('comparison') as Comparison : undefined,
        target:item.type === 'dailyCompletion' || item.type === 'avoidance' ? 1
          : readingType === 'time' ? parseClock(field('target')) : decimal(field('target')), unit:field('unit')})
    }
  }

  const problem = error && <p role="alert">{t(error)}</p>
  const scoped = rows.filter(row => inScope(row,scope))
  const matches = scoped.map(item => ({item,result:challengeProgress(item,today)})).filter(({item,result}) =>
    (!filters.status || filters.status === result.status)
    && (!filters.category || filters.category === (item.category || 'none'))
    && (!filters.type || filters.type === item.type)
    && normalize(item.title).includes(normalize(filters.search)))
  const counts={now:0,idea:0,archive:0,all:matches.length}
  for(const {result} of matches)counts[challengeGroup(result.status)]++
  const visible=matches.filter(({result})=>filters.group==='all'||challengeGroup(result.status)===filters.group)
  const goalLabel = (goal:Goal) => (goal.scope === 'longTerm' ? t('longTerm') : goal.scope)+' · '+goal.title
  const actionsDisabled = busy || loading
  return <section className="goals">
    <div className="track-toolbar"><div className="track-heading">
      <button className="period action" disabled={actionsDisabled} onClick={() => setEditor({item:blank(start)})}>
        <Plus size={18}/>{t('newChallenge')}</button>
      <button className="period" disabled={actionsDisabled} onClick={() => setEditor({item:blank()})}>{t('newIdea')}</button>
    </div>

    {!!scoped.length && <ChallengeBrowser view={view} changeView={changeView} filters={filters} change={setFilters} labels={labels} counts={counts}/>}
    </div>
    {scope === 'longTerm' && <p>{t('allChallenges')}</p>}
    {!!scoped.length && !visible.length && <p className="panel">{t('noChallengeMatches')}</p>}
    {outside && <p role="status">{t('outsideYear',{date:outside})}</p>}
    {!editor && problem}
    {!editor && error && <button className="period" onClick={() => {setError('');setRetry(retry+1)}}>{t('retryChallenges')}</button>}
    {loading && !error && <p role="status">{t('loadingChallenges')}</p>}
    {!loading && !scoped.length && <div className="panel empty"><span className="tile"><Flag/></span>
      <h2>{t('noChallenges')}</h2><p>{t('challengeHint')}</p></div>}
    {statuses.map(status => {
      const items = visible.filter(row => row.result.status === status)
        .sort(({item:a},{item:b}) => {
          const order = filters.sort === 'title' ? 0 : filters.sort === 'end' ? a.end.localeCompare(b.end) : a.start.localeCompare(b.start)
          return order || a.title.localeCompare(b.title,i18n.language,{numeric:true})
        })
      if (!items.length) return null
      return <section key={status} className="goals">
        <h2 data-state={status} className="text-xl font-semibold">{t(status)} · {items.length}</h2>
        <div className={'track-'+view}>
        {view==='table'&&<SortHeader challenge sort={filters.sort} change={sort=>setFilters({...filters,sort})}/>}
        {items.map(({item,result}) => {
          const {weekly,cumulative} = result
          const goal = targets.find(g => g.id === item.goalId)
          const label = labels.find(c => c.id === item.category)
          const numeric = item.type === 'dailyNumeric'
          const isToday = today >= item.start && today <= item.end
          const last = item.end < today ? item.end : today
          return <article className="panel goal" key={item.id}
            data-card-style={view==='grid'?cards.style:undefined}
            style={view==='grid'&&cards.color==='category'&&label?categoryStyle(label.color):undefined}>
            <div className="track-meta"><span><Flag size={18}/>{t(item.type)}</span>
              {label && <span className="category-label" data-accent={label.color} style={categoryStyle(label.color)}>{categoryName(label,t)}</span>}</div>
            <Detail title={item.title} calendar={item.start && <ChallengeCalendar weekStart={weekStart} item={item} today={today} scope={scope} busy={busy} edit={(date,logId) => setEditor({item,date,logId})}/>} count={item.logs.length} actions={<>
              {isToday&&!item.cancelled&&<button className="period" onClick={()=>setEditor({item,date:today})}>{t('fullLog')}</button>}
              <button className="period" disabled={busy} onClick={() => setEditor({item})}>{t('edit')}</button>
              {item.start && <button className="period" disabled={busy} onClick={async()=>{
                if (item.cancelled || await ask(t('confirmCancel'),'cancelChallenge')) void commit({...item,cancelled:!item.cancelled})
              }}>{t(item.cancelled ? 'resumeChallenge' : 'cancelChallenge')}</button>}
              <button className="period" aria-label={t('remove')+' '+item.title} disabled={busy} onClick={async()=>{
                if (await ask(t('deleteChallenge',{name:item.title}))) void commit(item,true)
              }}><Trash2 size={17}/></button>
            </>} overview={<><p>{t(item.type)} · {t(result.status)}</p>
            {goal && <div className="related-goals"><strong>{t('linkedGoal')}</strong>
              <p>{goalLabel(goal)} · {t(progress(goal,today).status)}</p></div>}
            {item.description && <p>{item.description}</p>}
            {item.motivation && <p><b>{t('motivation')} · </b>{item.motivation}</p>}
            {numeric && <strong>{t('dailyMinimum')} · {number.format(item.target)} {item.unit}</strong>}
            {item.type === 'threshold' && <strong>{t('dailyBoundary')} · {item.comparison} {readingText(item,item.target,number)}</strong>}
            {item.type === 'frequency' && <strong>{item.target}× {t('perWeek')} · {t(item.weekStart === 0 ? 'sunday' : 'monday')}</strong>}
            {cumulative && <strong>{t('totalTarget')} · {number.format(item.target)} {item.unit}</strong>}
            {item.start && <>
              <p>{dateText(item.start)} – {dateText(item.end)}{!cumulative && ' · '+item.percent+' %'}</p>
              {weekly ? <dl className="measurements">
                {weekly.current && <div><dt>{t('thisWeek')}</dt><dd>{weekly.current.count} / {weekly.current.required}</dd></div>}
                <div><dt>{t('successfulWeeks')}</dt><dd>{weekly.successful} / {weekly.closed}</dd></div>
                <div><dt>{t('successRate')}</dt><dd>{weekly.closed ? number.format(100*weekly.successful/weekly.closed)+' %' : '—'}</dd></div>
              </dl> : cumulative ? <>
                <dl className="measurements">
                  <div><dt>{t('accumulated')}</dt><dd>{number.format(cumulative.total)} {item.unit}</dd></div>
                  <div><dt>{t('remaining')}</dt><dd>{number.format(cumulative.remaining)} {item.unit}</dd></div>
                </dl>
                <progress aria-label={item.title} className="min-w-full" value={Math.min(cumulative.total,item.target)} max={item.target}/>
              </> : <dl className="measurements">
                <div><dt>{t('daysMet')}</dt><dd>{result.successes} / {result.days}</dd></div>
                <div><dt>{t('daysRequired')}</dt><dd>{result.required}</dd></div>
                <div><dt>{t('missed')}</dt><dd>{result.missed}</dd></div>
                <div><dt>{t('missingClosed')}</dt><dd>{result.missing}</dd></div>
              </dl>}
              {!cumulative && <div className="challenge-meter">
                <progress aria-label={item.title} max={weekly ? 100 : result.required}
                  value={weekly ? weekly.closed ? 100*weekly.successful/weekly.closed : 0 : Math.min(result.required,result.successes)}/>
                <small>{weekly ? t('successRate') : t('remainingDays',{count:Math.max(0,result.required-result.successes)})}</small>
              </div>}

            </>}
            </>} history={item.start&&<>
              {weekly && <WeekResults weekly={weekly} format={dateText}/>}
              {!item.logs.length && <p>{t('noEntries')}</p>}
              {[...item.logs].sort((a,b) => b.date.localeCompare(a.date)).map(log =>
                <div className="entry" key={log.id ?? log.date}>
                  <div><time dateTime={log.date}>{dateText(log.date)}</time>{t(individualLogs(item) ? 'activity' : resultLabel(item,log))}
                    {typeof log.value === 'number' && ' · '+readingText(item,log.value,number)}<p>{log.note}</p></div>
                  {!item.cancelled && <>
                    <button className="period" disabled={busy} onClick={() => setEditor({item,date:log.date,logId:log.id})}>{t('editEntry')}</button>
                    <button className="period" disabled={busy} aria-label={t('removeEntry')} onClick={async()=>{
                      if (await ask(t('removeEntry')+'?')) void commit({...item,logs:item.logs.filter(l => l !== log)})
                    }}><Trash2 size={16}/></button>
                  </>}
                </div>)}
            </>}>
            <div className="track-summary">
              {!individualLogs(item) && isToday && !item.cancelled && <strong>{t('todayCheck')} · {t(resultLabel(item,item.logs.find(l => l.date === today)))}</strong>}
              {item.start&&<><small>{dateText(item.start)} – {dateText(item.end)}</small>
              <p>{weekly?t('thisWeek')+' · '+(weekly.current?.count??0)+' / '+(weekly.current?.required??item.target):
                cumulative?number.format(cumulative.total)+' / '+item.target+' '+item.unit:t('daysMet')+' · '+result.successes+' / '+result.days}</p></>}
            </div>
            <div className="track-actions">
              {!item.cancelled && item.start && item.start <= last && <button className="period action" disabled={busy}
                onClick={()=>{
                  if(isToday&&(item.type==='frequency'||(item.type==='dailyCompletion'&&!item.logs.some(l=>l.date===today)))){
                    const log={date:today,value:true,note:'',...(item.type==='frequency'?{id:crypto.randomUUID()}:{})}
                    void commit({...item,logs:[...item.logs,log]})
                  }else setEditor({item,date:last})
                }}>{t(logLabel(item))}</button>}
              {!item.cancelled && !item.start && <button className="period action" onClick={() => setEditor({item:{...item,start,end:endDate(start,30)}})}>{t('scheduleIdea')}</button>}
            </div>
            </Detail>
          </article>
        })}
        </div>
      </section>
    })}
    <dialog onCancel={close.cancel} className="editor goal-editor" ref={dialog} aria-labelledby="challenge-title" onClose={() => {setEditor(undefined);setError('')}}>
      {editor && mode && <form onSubmit={submit}>
        <h2 id="challenge-title">{t(editor.date !== undefined ? editor.logId ? 'editEntry' : logLabel(mode) : !mode.start ? 'idea' : mode.revision ? 'editChallenge' : 'newChallenge')}{close.button}</h2>
        {editor.date !== undefined ? <>
          <strong>{mode.title}</strong>
          <label>{t('entryDate')}<input type="date" required min={mode.start} max={mode.end < today ? mode.end : today}
            value={editor.date} onChange={e => setEditor({...editor,date:e.target.value})}/></label>
          {individualLogs(mode) ? <>
            {mode.type === 'cumulative' && <label>{t('amount')} {mode.unit}<input name="value" required inputMode="decimal"
              defaultValue={typeof selected?.value === 'number' ? number.format(selected.value) : ''}/></label>}
            <label>{t('note')}<textarea name="note" defaultValue={selected?.note}/></label>
          </> : <LogFields key={editor.date} item={mode} initial={selected} />}
        </> : <>
          <label>{t('title')}<input name="title" required pattern=".*\S.*" maxLength={120} defaultValue={mode.title}/></label>
          <label>{t('challengeType')}<select value={mode.type} disabled={!!mode.logs.length}
            onChange={e => setEditor({item:{...mode,type:e.target.value as Challenge['type']}})}>
            {challengeTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
          </select></label>
          {mode.type === 'avoidance' && <p>{t('avoidanceHelp')}</p>}
          {mode.type === 'threshold' && <>
            <label>{t('readingType')}<select value={mode.readingType ?? 'number'} disabled={!!mode.logs.length}
              onChange={event => setEditor({item:{...mode,readingType:event.target.value === 'time' ? 'time' : 'number'}})}>
              <option value="number">{t('numberValue')}</option><option value="time">{t('clockValue')}</option>
            </select></label>
            <label>{t('compare')}<select name="comparison" defaultValue={mode.comparison ?? '<'}>
              {comparisons.map(op => <option value={op} key={op}>{op} {t(op)}</option>)}
            </select></label>
            {mode.readingType === 'time' ? <>
              <label>{t('dailyBoundary')}<input key="time" type="time" required name="target" defaultValue={sameReading ? clockText(mode.target) : ''}/></label>
              <p>{t('clockHelp')}</p>
            </> : <>
              <label>{t('dailyBoundary')}<input key="number" inputMode="decimal" required name="target" defaultValue={sameReading ? number.format(mode.target) : ''}/></label>
              <label>{t('unit')}<input name="unit" maxLength={24} readOnly={!!mode.logs.length} defaultValue={mode.unit}/></label>
            </>}
          </>}
          {mode.type === 'frequency' && <>
            <label>{t('weeklyTarget')}<input name="target" type="number" min="1" required defaultValue={mode.weekStart === undefined ? 3 : mode.target}/></label>
            <label>{t('weekStart')}<select name="weekStart" defaultValue={mode.weekStart ?? weekStart}>
              <option value="1">{t('monday')}</option><option value="0">{t('sunday')}</option>
            </select></label>
            <p>{t('frequencyHelp')}</p>
          </>}
          {(mode.type === 'dailyNumeric' || mode.type === 'cumulative') && <>
            <label>{t(mode.type === 'cumulative' ? 'totalTarget' : 'dailyMinimum')}<input name="target" required inputMode="decimal" defaultValue={number.format(mode.target)}/></label>
            <label>{t('unit')}<input name="unit" maxLength={24} readOnly={!!mode.logs.length} defaultValue={mode.unit}/></label>
            {mode.type === 'cumulative' && <p>{t('cumulativeHelp')}</p>}
          </>}
          {mode.start && <Dates item={mode}/>}
          <details className="more" open={!!mode.revision}><summary>{t('additional')}</summary>
          {mode.type !== 'cumulative' && <label>{t(mode.type === 'frequency' ? 'successPercent' : 'dayPercent')}<input type="number" name="percent" required min="1" max="100" defaultValue={mode.percent}/></label>}
          <label>{t('linkedGoal')}<select name="goalId" defaultValue={mode.goalId}>
            <option value="">{t('none')}</option>
            {targets.map(goal => <option key={goal.id} value={goal.id}>{goalLabel(goal)}</option>)}
          </select></label>
          <label>{t('category')}<select name="category" defaultValue={mode.category}>
            <option value="">—</option>{labels.map(c => <option key={c.id} value={c.id}>{categoryName(c,t)}</option>)}
          </select></label>
          <label>{t('description')}<textarea name="description" defaultValue={mode.description}/></label>
          <label>{t('motivation')}<textarea name="motivation" defaultValue={mode.motivation}/></label></details>
        </>}
        {problem}
        <button className="primary" disabled={busy}>{t('save')}</button>
        <button type="button" onClick={close.dismiss}>{t('cancel')}</button>
      </form>}
    </dialog>
  </section>
}

function LogFields({item,initial}: {item:Challenge, initial?:Challenge['logs'][number]}) {
  const {t,i18n} = useTranslation()
  const [missed,setMissed] = useState(initial?.value === false)
  const numeric = item.type === 'dailyNumeric' || item.type === 'threshold'
  const number = new Intl.NumberFormat(i18n.language,{maximumFractionDigits:6,useGrouping:false})
  if (item.type === 'avoidance') return <>
    <p>{t('avoidanceHelp')}</p>
    <label>{t('dayResult')}<select name="result" required defaultValue={!initial ? '' : initial.value ? 'record' : 'missed'}>
      <option value="" disabled>{t('chooseOutcome')}</option>
      <option value="record">{t('keptRule')}</option><option value="missed">{t('brokeRule')}</option>
    </select></label>
    <label>{t('note')}<textarea name="note" defaultValue={initial?.note}/></label>
  </>
  return <>
    <p>{t(dayResult(item,initial))}{numeric && ' · '+(item.comparison ?? t('dailyMinimum'))+' '+readingText(item,item.target,number)}</p>
    <label>{t('dayResult')}<select name="result" value={missed ? 'missed':'record'} onChange={e => setMissed(e.target.value === 'missed')}>
      <option value="record">{t(numeric ? 'reading':'completed')}</option><option value="missed">{t('missed')}</option>
    </select></label>
    {numeric && !missed && <label>{t('reading')} {item.unit}<input name="value" required
      type={item.readingType === 'time' ? 'time' : 'text'} inputMode={item.readingType === 'time' ? undefined : 'decimal'}
      defaultValue={typeof initial?.value === 'number' ? item.readingType === 'time' ? clockText(initial.value) : number.format(initial.value) : ''}/></label>}
    <label>{t('note')}<textarea name="note" defaultValue={initial?.note}/></label>
  </>
}
