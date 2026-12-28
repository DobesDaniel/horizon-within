import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Hash, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import type { CategoryStore } from '../application/PreferenceStore'
import type { GoalStore } from '../application/GoalStore'
import { categoryName, type Category } from '../domain/categories'
import { comparisons, decimal, localDay, measured, progress, validGoal, type Entry, type Goal, type Scope } from '../domain/goals'

type Props = { store: GoalStore, categories: CategoryStore, scope: Scope }
type Editor = { kind: 'goal', goal?: Goal } | { kind: 'entry', goal: Goal, entry?: Entry }

export function Goals({store, categories, scope}: Props) {
  const {t, i18n} = useTranslation()
  const [rows, setRows] = useState<Goal[]>([])
  const [labels, setLabels] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<Editor>()
  const [type, setType] = useState<Goal['type']>('completion')
  const dialog = useRef<HTMLDialogElement>(null)
  const today = localDay()
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 6, useGrouping: false })
  const inputValue = (n?: number) => n === undefined ? '' : number.format(n)
  const format = (date: string) => new Date(date + 'T12:00:00').toLocaleDateString(i18n.language)
  useEffect(() => {
    let active = true
    Promise.all([store.list(scope), categories.list()]).then(([goals, items]) => {
      if (active) { setRows(goals); setLabels(items); setLoading(false) }
    }).catch(() => { if (active) setError('goalError') })
    return () => {active = false}
  }, [store, categories, scope])

  function open(next: Editor) {
    setType(next.goal?.type ?? 'completion')
    setEditor(next)
    setError('')
  }
  useEffect(() => { if (editor) dialog.current?.showModal() }, [editor])

  async function commit(goal: Goal, remove = false) {
    if (busy) return
    if (!remove && !validGoal(goal, localDay())) { setError(measured(goal.type) ? 'invalidMeasurement' : 'invalidGoal'); return }
    setBusy(true)
    setError('')
    try {
      if (remove) await store.remove(goal)
      else await store.save(goal)
      dialog.current?.close()
      setRows(await store.list(scope))
    } catch { setError('goalError') }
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
        amount: measured(type) ? decimal(field('amount')) : goal.type === 'completion' ? 1 : Number(field('amount')) }
      const entries = entry ? goal.entries.map(e => e.id === entry.id ? next : e) : [...goal.entries, next]
      void commit({...goal, entries})
    } else {
      const old = editor.goal
      void commit({ id: old?.id ?? crypto.randomUUID(), revision: old?.revision ?? 0, scope, type,
        title: field('title'), description: field('description'), motivation: field('motivation'),
        target: measured(type) ? decimal(field('target')) : type === 'count' ? Number(field('target')) : 1,
        ...(measured(type) && {
          comparison: field('comparison') as Goal['comparison'], unit: field('unit'),
          baseline: field('baseline') ? decimal(field('baseline')) : undefined,
        }),
        category: field('category'),
        priority: field('priority') as Goal['priority'], deadline: field('deadline'),
        state: field('state') as Goal['state'], entries: old?.entries ?? [] })
    }
  }

  const problem = error && <p role="alert">{t(error)}</p>
  const goal = editor?.goal
  const entry = editor?.kind === 'entry' ? editor.entry : undefined
  return <section className="goals">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <strong>{t('completed')} · {rows.filter(g => progress(g,today).status === 'completed').length} / {rows.length}</strong>
      <button className="period action" disabled={loading || busy} onClick={() => open({kind:'goal'})}><Plus size={18}/>{t('addGoal')}</button>
    </div>
    {!editor && problem}
    {!loading && !rows.length && <div className="panel empty"><span className="tile"><Target/></span>
      <h2>{t('noGoals')}</h2><p>{t('goalHint')}</p></div>}
    {rows.map(item => {
      const {status, total, overdue, measurement} = progress(item,today)
      const value = (n?: number) => n === undefined ? '—' : [number.format(n), item.unit].filter(Boolean).join(' ')
      const category = labels.find(c => c.id === item.category)
      const Icon = measurement ? Target : item.type === 'count' ? Hash : CheckCircle2
      return <article className="panel goal" key={item.id}>
        <div className="flex items-center flex-wrap gap-2">
          <Icon size={18}/>{t(item.type)}
          {category && <span className="category-label" data-accent={category.color}>{categoryName(category,t)}</span>}
          <span className="badge ml-auto">{t(status)}</span>
        </div>
        <h2>{item.title}</h2>
        {item.description && <p>{item.description}</p>}
        {item.motivation && <p><b>{t('motivation')} · </b>{item.motivation}</p>}
        <div className="flex flex-wrap gap-3 text-sm">
          {item.priority && <span>{t('priority')} · {t(item.priority)}</span>}
          {item.deadline && <span>{t(overdue ? 'overdue' : 'deadline')} · {format(item.deadline)}</span>}
        </div>
        {measurement && <dl className="measurements">
          <div><dt>{t('measureTarget')}</dt><dd>{measurement.op} {value(item.target)}</dd></div>
          {item.baseline !== undefined && <div><dt>{t('baseline')}</dt><dd>{value(item.baseline)}</dd></div>}
          <div><dt>{t('latestValue')}</dt><dd>{value(measurement.current)}</dd></div>
          <div><dt>{t('bestValue')}</dt><dd>{value(measurement.best)}</dd></div>
          <div><dt>{t('targetGap')}</dt><dd>{value(measurement.gap)}</dd></div>
        </dl>}
        {item.type === 'count' && <div className="flex items-center gap-3">
          <progress aria-label={item.title} value={Math.min(total,item.target)} max={item.target}/>
          <strong>{total} / {item.target}</strong>
        </div>}
        <div className="flex flex-wrap gap-2">
          {item.state === 'active' && (item.type !== 'completion' || !total) &&
            <button disabled={busy} className="period action" onClick={() => open({kind:'entry',goal:item})}>
              {t(measurement ? 'logMeasurement' : item.type === 'count' ? 'logProgress' : 'finishGoal')}</button>}
          <button className="period" onClick={() => open({kind:'goal',goal:item})}><Pencil size={16}/>{t('edit')}</button>
          <button className="period" disabled={busy} aria-label={t('remove')+' '+item.title} onClick={() => {
            if (window.confirm(t('deleteGoal',{name:item.title}))) void commit(item,true)
          }}><Trash2 size={17}/></button>
        </div>
        <details><summary>{t('history')} ({item.entries.length})</summary>
          {[...item.entries].reverse().sort((a,b) => b.date.localeCompare(a.date)).map(e =>
            <div className="entry" key={e.id}>
              <div>{format(e.date)} · {measurement ? value(e.amount) : item.type === 'count' ? '+' + e.amount : t('completed')}<p>{e.note}</p></div>
              <button className="period" aria-label={t('editEntry')} onClick={() => open({kind:'entry',goal:item,entry:e})}><Pencil size={16}/></button>
              <button className="period" disabled={busy} aria-label={t('removeEntry')} onClick={() => {
                if (window.confirm(t('removeEntry')+'?')) void commit({...item, entries:item.entries.filter(x => x.id !== e.id)})
              }}><Trash2 size={16}/></button>
            </div>)}
        </details>
      </article>
    })}
    <dialog className="editor goal-editor" ref={dialog} aria-labelledby="goal-dialog"
      onClose={() => {setEditor(undefined); setError('')}}>
      {editor && <form onSubmit={submit}>
        <h2 id="goal-dialog">{t(editor.kind === 'goal' ? goal ? 'editGoal' : 'addGoal' : entry ? 'editEntry' : 'logProgress')}</h2>
        {editor.kind === 'goal' ? <>
          <label>{t('title')}<input name="title" required maxLength={120} pattern=".*\S.*" defaultValue={goal?.title}/></label>
          <label>{t('goalType')}<select value={type} disabled={Boolean(goal)} onChange={e => setType(e.target.value as Goal['type'])}>
            <option value="completion">{t('completion')}</option><option value="count">{t('count')}</option>
            <option value="numeric">{t('numeric')}</option><option value="threshold">{t('threshold')}</option>
          </select></label>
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
          <label>{t('category')}<select name="category" defaultValue={goal?.category}>
            <option value="">—</option>{labels.map(c => <option key={c.id} value={c.id}>{categoryName(c,t)}</option>)}
          </select></label>
          <label>{t('priority')}<select name="priority" defaultValue={goal?.priority}>
            <option value="">—</option>{['low','medium','high'].map(p => <option key={p} value={p}>{t(p)}</option>)}
          </select></label>
          <label>{t('deadline')}<input type="date" name="deadline" defaultValue={goal?.deadline}/></label>
          <label>{t('goalState')}<select name="state" defaultValue={goal?.state}>
            {['active','paused','cancelled'].map(s => <option key={s} value={s}>{t(s)}</option>)}
          </select></label>
          <label>{t('description')}<textarea name="description" defaultValue={goal?.description}/></label>
          <label>{t('motivation')}<textarea name="motivation" defaultValue={goal?.motivation}/></label>
        </> : <>
          <strong>{goal?.title}</strong>
          {measured(type) && <label>{t('reading')} {goal?.unit}<input name="amount" inputMode="decimal" required defaultValue={inputValue(entry?.amount)}/></label>}
          {type === 'count' && <label>{t('amount')}<input type="number" min="1" name="amount" required defaultValue={entry?.amount ?? 1}/></label>}
          <label>{t('entryDate')}<input name="date" type="date" required max={today} defaultValue={entry?.date ?? today}/></label>
          <label>{t('note')}<textarea name="note" defaultValue={entry?.note}/></label>
        </>}
        {problem}
        <button className="primary" disabled={busy}>{t('save')}</button>
        <button type="button" onClick={() => dialog.current?.close()}>{t('cancel')}</button>
      </form>}
    </dialog>
  </section>
}
