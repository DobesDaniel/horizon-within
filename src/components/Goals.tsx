import {DateField} from './DateField'
import {calendarDate} from './calendarDate'
import type {TrackerCards} from '../domain/workspace'
import {categoryStyle} from './appearance'
import {Detail,SortHeader,Views,type Display} from './Tracker'
import {ask,notify,useDismiss} from './Feedback'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {useQuickAction} from '../application/useQuickAction'
import {canRecord} from '../domain/dashboard'
import { StepFields, ScheduleFields } from './GoalRules'
import { GoalBrowser, WeekResults } from './GoalBrowser'
import { goalList, initialFilters } from '../domain/goalList'
import { CheckCircle2, Hash, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import type { CategoryStore } from '../application/PreferenceStore'
import type { BoardStore } from '../application/BoardStore'
import { PictureView, encodeImage, formats } from './PictureView'
import type { GoalStore } from '../application/GoalStore'
import { categoryName, type Category } from '../domain/categories'
import { comparisons, decimal, localDay, measured, progress, validGoal, type Entry, type Goal, type Scope } from '../domain/goals'

import type { ChallengeStore } from '../application/ChallengeStore'
import { challengeProgress, type Challenge } from '../domain/challenges'

type Props = Display & { cards:TrackerCards, selectScope:(value:Scope)=>void, weekStart:0|1,boards:BoardStore, store: GoalStore, categories: CategoryStore, scope: Scope, challenges: ChallengeStore }
type Editor = { kind: 'goal', goal?: Goal } | { kind: 'entry', goal: Goal, entry?: Entry }

export function Goals({cards,view,changeView,selectScope,weekStart,boards,store, categories, scope, challenges}: Props) {
  const [linkedChallenges,setLinkedChallenges] = useState<Challenge[]>([])
  const {t, i18n} = useTranslation()
  const [rows, setRows] = useState<Goal[]>([])
  const [related, setRelated] = useState<Goal[]>([])
  const [filters,setFilters] = useState(initialFilters)
  const [retry,setRetry] = useState(0)
  const [labels, setLabels] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<Editor>()
  const [type, setType] = useState<Goal['type']>('completion')
  const dialog = useRef<HTMLDialogElement>(null)
  const close=useDismiss(dialog,busy)
  const [destination,setDestination]=useState<Scope>(scope)
  const [parents,setParents]=useState<Goal[]>([])
  const today = localDay()
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 6, useGrouping: false })
  const inputValue = (n?: number) => n === undefined ? '' : number.format(n)
  const format = (date: string) => calendarDate(date,i18n.language)
  useEffect(() => {
    let active = true
    Promise.all([store.list(scope), categories.list(), scope === 'longTerm' ? store.linkedAnnual() : Promise.resolve([]), challenges.list(),store.list("longTerm")]).then(([goals, items, links, daily,life]) => {
      if(active)setParents(life)
      if (active) setLinkedChallenges(daily.filter(c => c.goalId))
      if (active) { setRows(goals); setLabels(items); setRelated(scope==='longTerm'?links:life); setLoading(false) }
    }).catch(() => { if (active) setError('goalError') })
    return () => {active = false}
  }, [store, categories, scope, retry, challenges])

  useQuickAction(!loading,(action,id)=>{
    if (action==='addGoal') open({kind:'goal'})
    const goal=rows.find(g=>g.id===id)
    if (action==='record' && goal && canRecord(goal,today)) {
      if (goal.steps) document.getElementById('goal-'+id)?.querySelector<HTMLButtonElement>('.detail-title')?.click()
      else open({kind:'entry',goal})
    }
  })
  function open(next: Editor) {
    setDestination(scope)
    setType(next.goal?.type ?? 'completion')
    setEditor(next)
    setError('')
  }
  useEffect(() => { if (editor) dialog.current?.showModal() }, [editor])

  async function commit(goal: Goal, remove = false,file?:File) {
    if (busy) return
    if (!remove && !validGoal(goal, localDay())) {
      setError(goal.type === 'consistency' ? 'invalidSchedule' : measured(goal.type) ? 'invalidMeasurement' : 'invalidGoal')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (remove) await store.remove(goal)
      else {
        const upload = file?.name ? await encodeImage(file) : undefined
        await store.save(upload ? {...goal,cover:upload.picture} : goal,upload)
      }
      // Keep the detail dialog mounted while a checklist moves between groups.
      if(goal.scope===scope)setRows(await store.list(scope))
      if (!goal.revision) setFilters(initialFilters)
      if(!remove&&group!=='allOptions'){
        const nextGroup=groupOf(progress(goal,today).status)
        if(group!==nextGroup)setGroup(nextGroup)
      }
      notify()
      dialog.current?.close()
      if(goal.scope!==scope)selectScope(goal.scope)
    } catch (error) { setError(error instanceof Error && error.message === 'imageError' ? 'imageError' : 'goalError') }
    finally { setBusy(false) }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const data = new FormData(event.currentTarget)
    const field = (key: string) => String(data.get(key) ?? '').trim()
    if (editor.kind === 'entry') {
      const {goal, entry} = editor
      const next = { id: entry?.id ?? crypto.randomUUID(), date: field('date'), note: field('note'),
        ...(entry?.stepId && {stepId: entry.stepId}),
        amount: measured(type) ? decimal(field('amount')) : type === 'count' ? Number(field('amount')) : 1 }
      const entries = entry ? goal.entries.map(e => e.id === entry.id ? next : e) : [...goal.entries, next]
      void commit({...goal, entries})
    } else {
      const old = editor.goal
      const ids = data.getAll('stepId')
      const steps = data.getAll('stepTitle').map((title,i) => ({id: String(ids[i]), title: String(title).trim()}))
      void commit({ id: old?.id ?? crypto.randomUUID(), revision: old?.revision ?? 0, scope:destination, type, criteria:field("criteria"),
        title: field('title'), description: field('description'), motivation: field('motivation'),
        target: measured(type) ? decimal(field('target')) : type === 'count' ? Number(field('target')) : 1,
        ...(type === 'milestone' && {steps, target: steps.length}),
        ...(type === 'consistency' && {target:Number(field('target')), schedule:{
          start:field('start'), end:field('end'), weekStart:field('weekStart') === '0' ? 0 as const : 1 as const,
          successPercent:Number(field('successPercent')),
        }}),
        ...(measured(type) && {
          comparison: field('comparison') as Goal['comparison'], unit: field('unit'),
          baseline: field('baseline') ? decimal(field('baseline')) : undefined,
        }),
        category: field('category'),
        longTermId: field('longTermId') || undefined,
        priority: field('priority') as Goal['priority'], deadline: field('deadline'),
        state: old ? field('state') as Goal['state'] : 'active', cover:data.has('removeCover') ? undefined : old?.cover,
        entries: old?.entries ?? [] }, false, data.get('cover') as File)
    }
  }

  const problem = error && <p role="alert">{t(error)}</p>
  const goal = editor?.goal
  const entry = editor?.kind === 'entry' ? editor.entry : undefined
  const [group,setGroup]=useState('active')
  const groupOf=(status:string)=>status==='completed'?'completed':['active','upcoming','inProgress'].includes(status)?'active':'archive'
  const matches=goalList(rows,filters,today,i18n.language)
  const visible=matches.filter(row=>group==='allOptions'||groupOf(row.result.status)===group)
  return <section className="goals goal-tracker">
    <div className="track-toolbar">
      <button className="period action" disabled={loading || busy} onClick={() => open({kind:'goal'})}><Plus size={18}/>{t('addGoal')}</button>
    {!!rows.length && <GoalBrowser filters={filters} change={next=>{setFilters(next);if(next.status)setGroup('allOptions')}} labels={labels} count={visible.length}/>}
    </div>
    {!editor && problem}
    {!editor && error && <button className="period" onClick={() => {
      setLoading(true); setError(''); setRetry(retry+1)
    }}>{t('retryGoals')}</button>}
    {loading && !error && <p role="status">{t('loadingGoals')}</p>}
    {!!rows.length&&<div className="view-row"><div className="groups track-heading">
      {['active','completed','archive','allOptions'].map(key=><button className="period" key={key} aria-pressed={group===key}
        onClick={()=>{setGroup(key);setFilters({...filters,status:''})}}>{t(key)} · {matches.filter(row=>key==='allOptions'||groupOf(row.result.status)===key).length}</button>)}
    </div><Views view={view} changeView={changeView}/></div>}
    {!!rows.length && !visible.length && <p className="panel">{t('noMatches')}</p>}
    {!loading && !rows.length && <div className="panel empty"><span className="tile"><Target/></span>
      <h2>{t('noGoals')}</h2><p>{t('goalHint')}</p></div>}
    <div className={'track-'+view}>
        {view==='table'&&<SortHeader sort={filters.sort} change={sort=>setFilters({...filters,sort})}/>}
    {visible.map(({item,result}) => {
      const {status, total, overdue, measurement, weekly} = result
      const links = related.filter(other => scope === 'longTerm' ? other.longTermId === item.id : item.longTermId === other.id)
      const linked = linkedChallenges.filter(c => c.goalId === item.id)
      const schedule = item.schedule
      const value = (n?: number) => n === undefined ? '—' : [number.format(n), item.unit].filter(Boolean).join(' ')
      const category = labels.find(c => c.id === item.category)
      const Icon = measurement ? Target : item.type === 'count' ? Hash : CheckCircle2
      return <article id={'goal-'+item.id} tabIndex={-1} className="panel goal" key={item.id}
            data-card-style={view==='grid'?cards.style:undefined}
            style={view==='grid'&&cards.color==='category'&&category?categoryStyle(category.color):undefined}>
        {item.cover && <PictureView store={boards} picture={item.cover} alt={item.title}/>}
        <div className="track-meta">
          <span><Icon size={18}/>{t(item.type)}</span>
          {category && <span className="category-label" data-accent={category.color} style={categoryStyle(category.color)}>{categoryName(category,t)}</span>}
          <span className="badge ml-auto" data-state={status}>{t(status)}</span>
        </div>
        <Detail title={item.title} count={item.entries.length} actions={<>
          <button className="period" onClick={() => open({kind:'goal',goal:item})}><Pencil size={16}/>{t('edit')}</button>
          <button className="period" disabled={busy} aria-label={t('remove')+' '+item.title} onClick={async()=>{
            if (await ask(t('deleteGoal',{name:item.title}) + (scope === 'longTerm' ? ' '+t('unlinkNotice') : '')
              + (linked.length ? ' '+t('keepChallenges') : ''))) void commit(item,true)
          }}><Trash2 size={17}/></button>
        </>} related={links.length||linked.length?<>        {!!linked.length && <div className="related-goals">
          <strong>{t('linkedChallenges')}</strong>
          {linked.map(c => <p key={c.id}>{c.title} · {t(challengeProgress(c,today).status)}</p>)}
        </div>}
        {links.length > 0 && <div className="related-goals">
          <strong>{t(scope === 'longTerm' ? 'annualLinks' : 'longTermLink')}</strong>
          {links.map(link => <p key={link.id}>{typeof link.scope === 'number' && link.scope+' · '}{link.title} · {t(progress(link,today).status)}</p>)}
        </div>}
</>:null}
        overview={<><p>{t(item.type)} · {t(status)}</p>
        {item.criteria && <p><b>{t("criteria")}</b> · {item.criteria}</p>}
        {item.description && <p>{item.description}</p>}
        {item.motivation && <p><b>{t('motivation')} · </b>{item.motivation}</p>}
        {measurement && <dl className="measurements">
          <div><dt>{t('measureTarget')}</dt><dd>{measurement.op} {value(item.target)}</dd></div>
          {item.baseline !== undefined && <div><dt>{t('baseline')}</dt><dd>{value(item.baseline)}</dd></div>}
          <div><dt>{t('latestValue')}</dt><dd>{value(measurement.current)}</dd></div>
          <div><dt>{t('bestValue')}</dt><dd>{value(measurement.best)}</dd></div>
          <div><dt>{t('targetGap')}</dt><dd>{value(measurement.gap)}</dd></div>
        </dl>}
        {weekly && schedule && <>
          <p>{format(schedule.start)} – {schedule.end ? format(schedule.end) : t('ongoing')} · {item.target}× {t('perWeek')}</p>
          <dl className="measurements">
            {weekly.current && <div><dt>{t('thisWeek')}</dt><dd>{weekly.current.count} / {weekly.current.required}</dd></div>}
            <div><dt>{t('successfulWeeks')}</dt><dd>{weekly.successful} / {weekly.closed}</dd></div>
            <div><dt>{t('successRate')}</dt><dd>{weekly.closed ? number.format(100*weekly.successful/weekly.closed)+' %' : '—'}</dd></div>
            <div><dt>{t('requiredRate')}</dt><dd>{schedule.successPercent} %</dd></div>
          </dl>
        </>}
        {item.steps?.map(step => {
          const done = item.entries.find(e => e.stepId === step.id)
          return <label className="goal-step" key={step.id}>
            <input type="checkbox" checked={!!done} disabled={busy || item.state !== 'active'} onChange={async()=>{
              if (done && !await ask(t('undoStep'),'undoStep')) return
              const entries = done ? item.entries.filter(e => e.id !== done.id)
                : [...item.entries,{id:crypto.randomUUID(), stepId:step.id, amount:1, date:localDay(), note:''}]
              void commit({...item,entries})
            }}/><span>{step.title}</span>
          </label>
        })}
        </>} history={<>
          {weekly && <WeekResults weekly={weekly} format={format}/>}
          {!weekly&&item.entries.length>1&&(measurement||item.type==='count'||item.type==='milestone')&&
            <GoalTrend entries={item.entries} cumulative={!measurement} format={format} label={t('goalTrend')}/>}
          {!item.entries.length && <p>{t('noEntries')}</p>}
          {[...item.entries].reverse().sort((a,b) => b.date.localeCompare(a.date)).map(e =>
            <div className="entry" key={e.id}>
              <div><time dateTime={e.date}>{format(e.date)}</time>{item.steps?.find(step => step.id === e.stepId)?.title ??
                (weekly ? t('activity') : measurement ? value(e.amount) : item.type === 'count' ? '+' + e.amount : t('completed'))}<p>{e.note}</p></div>
              <button className="period" aria-label={t('editEntry')} onClick={() => open({kind:'entry',goal:item,entry:e})}><Pencil size={16}/></button>
              <button className="period" disabled={busy} aria-label={t('removeEntry')} onClick={async()=>{
                if (await ask(t('removeEntry')+'?')) void commit({...item, entries:item.entries.filter(x => x.id !== e.id)})
              }}><Trash2 size={16}/></button>
            </div>)}
        </>}>
        <div className="track-summary">
        <div className="flex flex-wrap gap-3 text-sm">
          {item.priority && <span>{t('priority')} · {t(item.priority)}</span>}
          {item.deadline && <span data-state={overdue?'overdue':undefined}>{t(overdue ? 'overdue' : 'deadline')} · {format(item.deadline)}</span>}
        </div>
        <div className="track-value">
        {measurement&&<strong>{value(measurement.current)} / {value(item.target)}</strong>}
        {weekly&&<strong>{t('thisWeek')} · {weekly.current?.count??0} / {weekly.current?.required??item.target}</strong>}
        {(item.type === 'count' || item.type === 'milestone') && <div className="flex items-center gap-3">
          <progress aria-label={item.title} value={Math.min(total,item.target)} max={item.target}/>
          <strong>{total} / {item.target}</strong>
        </div>}
        </div></div>
        <div className="track-actions">
          {canRecord(item,today) && !item.steps &&
            <button disabled={busy} className="period action" onClick={() => open({kind:'entry',goal:item})}>
              {t(weekly ? 'addActivity' : measurement ? 'logMeasurement' : item.type === 'count' ? 'logProgress' : 'finishGoal')}</button>}
          {item.steps&&<button className="period action" onClick={e=>e.currentTarget.closest('article')?.querySelector<HTMLButtonElement>('.detail-title')?.click()}>{t('milestone')}</button>}
        </div>
        </Detail>
      </article>
    })}
    </div>
    <dialog onCancel={close.cancel} className="editor goal-editor" ref={dialog} aria-labelledby="goal-dialog"
      onClose={() => {setEditor(undefined); setError('')}}>
      {editor && <form onSubmit={submit}>
        <h2 id="goal-dialog">{t(editor.kind === 'goal' ? goal ? 'editGoal' : 'addGoal' : entry ? 'editEntry' : 'logProgress')}{close.button}</h2>
        {editor.kind === 'goal' ? <>
          <label>{t('title')}<input name="title" required maxLength={120} pattern=".*\S.*" defaultValue={goal?.title}/></label>
          <label>{t('description')}<textarea rows={2} name="description" defaultValue={goal?.description}/></label>
          {!goal&&<div className="horizon-row">
            <label>{t('horizonLabel')}<select value={destination==='longTerm'?'life':'year'} onChange={e=>setDestination(e.target.value==='life'?'longTerm':typeof scope==='number'?scope:new Date().getFullYear())}>
              <option value="year">{t('annual')}</option><option value="life">{t('longTerm')}</option>
            </select></label>
            {destination!=='longTerm'&&<label>{t('year')}<input type="number" min="1" max="9999" required value={destination||''} onChange={e=>setDestination(Number(e.target.value))}/></label>}
          </div>}
          <label>{t('goalType')}<select value={type} disabled={Boolean(goal)} onChange={e => setType(e.target.value as Goal['type'])}>
            <option value="completion">{t('completion')}</option><option value="count">{t('count')}</option>
            <option value="numeric">{t('numeric')}</option><option value="threshold">{t('threshold')}</option>
            <option value="milestone">{t('milestone')}</option><option value="consistency">{t('consistency')}</option>
          </select></label>
          {type === 'milestone' && <StepFields goal={goal}/>}
          {type === 'consistency' && <ScheduleFields weekStart={weekStart} goal={goal} today={today}/>}
          {measured(type) && <>
            <label>{t('compare')}<select key={type} name="comparison" defaultValue={goal?.comparison}>
              {comparisons.filter(op => type === 'threshold' || op.length === 2).map(op =>
                <option key={op} value={op}>{op} {t(op)}</option>)}
            </select></label>
            <label>{t('measureTarget')}<input name="target" inputMode="decimal" required defaultValue={inputValue(goal?.target)}/></label>
            <label>{t('unit')}<input name="unit" maxLength={24} readOnly={Boolean(goal?.entries.length)} defaultValue={goal?.unit}/></label>
            <label>{t('baseline')}<input name="baseline" inputMode="decimal" defaultValue={inputValue(goal?.baseline)}/></label>
            <p>{t('measureHelp')}</p>
          </>}
          {type === 'count' && <label>{t('targetAmount')}<input name="target" type="number" min="1" required defaultValue={goal?.target}/></label>}
          {type==='completion'&&<label>{t('criteria')}<input name="criteria" defaultValue={goal?.criteria}/></label>}
          <details className="more" open={!!goal}><summary>{t('additional')}</summary>
          {destination !== 'longTerm' && <label>{t('longTermLink')}<select name="longTermId" defaultValue={goal?.longTermId}>
            <option value="">{t('none')}</option>
            {parents.map(link => <option key={link.id} value={link.id}>{link.title}</option>)}
          </select>{!parents.length && <small>{t('createParent')}</small>}</label>}
          <label>{t('category')}<select name="category" defaultValue={goal?.category}>
            <option value="">—</option>{labels.map(c => <option key={c.id} value={c.id}>{categoryName(c,t)}</option>)}
          </select></label>
          <label>{t('priority')}<select name="priority" defaultValue={goal?.priority}>
            <option value="">—</option>{['low','medium','high'].map(p => <option key={p} value={p}>{t(p)}</option>)}
          </select></label>
          {type !== 'consistency' && <DateField label={t('deadline')} name="deadline" defaultValue={goal?.deadline}/>}
          {goal&&<label>{t('goalState')}<select name="state" defaultValue={goal?.state}>
            {['active','paused','cancelled'].map(s => <option key={s} value={s}>{t(s)}</option>)}
          </select></label>}
          <label>{t('cover')}<input type="file" name="cover" accept={formats}/></label>
          {goal?.cover && <label><input type="checkbox" name="removeCover"/>{t('removeCover')}</label>}
          <label>{t('motivation')}<textarea name="motivation" defaultValue={goal?.motivation}/></label></details>
        </> : <>
          <strong>{goal?.title}</strong>
          {measured(type) && <label>{t('reading')} {goal?.unit}<input name="amount" inputMode="decimal" required defaultValue={inputValue(entry?.amount)}/></label>}
          {type === 'count' && <label>{t('amount')}<input type="number" min="1" name="amount" required defaultValue={entry?.amount ?? 1}/></label>}
          <DateField label={t('entryDate')} name="date" required min={goal?.schedule?.start}
            max={goal?.schedule?.end && goal.schedule.end < today ? goal.schedule.end : today}
            defaultValue={entry?.date ?? (goal?.schedule?.end && goal.schedule.end < today ? goal.schedule.end : today)}/>
          <label>{t('note')}<textarea name="note" defaultValue={entry?.note}/></label>
        </>}
        {problem}
        <button className="primary" disabled={busy}>{t('save')}</button>
        <button type="button" onClick={close.dismiss}>{t('cancel')}</button>
      </form>}
    </dialog>
  </section>
}

function GoalTrend({entries,cumulative,format,label}:{entries:{date:string,amount:number}[],cumulative:boolean,format:(date:string)=>string,label:string}){
  const sorted=[...entries].sort((a,b)=>a.date.localeCompare(b.date))
  let total=0
  const values=sorted.map(e=>cumulative?(total+=e.amount):e.amount)
  const low=Math.min(...values),range=Math.max(...values)-low
  const points=values.map((v,i)=>[i*300/(values.length-1),range?76-72*(v-low)/range:40].join(',')).join(' ')
  return <figure className="goal-trend">
    <svg role="img" aria-label={label} viewBox="-3 0 306 80"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2"/></svg>
    <figcaption>{[0,sorted.length-1].map(i=><span key={i}>{format(sorted[i].date)} · {values[i]}</span>)}</figcaption>
  </figure>
}
