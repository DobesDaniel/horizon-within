import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Flag, Plus, Trash2 } from 'lucide-react'
import type { CategoryStore } from '../application/PreferenceStore'
import type { ChallengeStore } from '../application/ChallengeStore'
import { categoryName, type Category } from '../domain/categories'
import { challengeProgress, dayResult, inScope, validChallenge, type Challenge } from '../domain/challenges'
import { decimal, localDay, type Scope } from '../domain/goals'

type Props = { store: ChallengeStore, categories: CategoryStore, scope: Scope }
type Editor = { item: Challenge, date?: string }

function blank(start = ''): Challenge {
  return {id:crypto.randomUUID(), revision:0, title:'', description:'', motivation:'', category:'',
    type:'dailyCompletion', target:1, unit:'', percent:100, start, end:start, cancelled:false, logs:[]}
}

export function Challenges({store,categories,scope}: Props) {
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
  const today = localDay()
  const start = scope === 'longTerm' || scope === new Date().getFullYear() ? today : String(scope).padStart(4,'0')+'-01-01'
  const dateText = (date:string) => new Date(date+'T12:00:00').toLocaleDateString(i18n.language)
  const number = new Intl.NumberFormat(i18n.language,{maximumFractionDigits:6,useGrouping:false})
  const mode = editor?.item
  const selected = mode?.logs.find(log => log.date === editor?.date)
  useEffect(() => {
    let active = true
    Promise.all([store.list(),categories.list()]).then(([items,labels]) => {
      if (active) { setRows(items); setLabels(labels); setLoading(false) }
    }).catch(() => { if (active) setError('challengeError') })
    return () => {active = false}
  },[store,categories,retry])
  useEffect(() => { if (editor) dialog.current?.showModal() },[editor?.item.id])

  async function commit(item:Challenge, remove = false) {
    if (busy) return
    if (!remove && !validChallenge(item,localDay())) {
      setError(editor?.date !== undefined ? 'invalidReading' : 'invalidChallenge')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (remove) await store.remove(item)
      else await store.save(item)
      setRows(await store.list())
      setOutside(!remove && !inScope(item,scope) ? dateText(item.start) : '')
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
      const value = field('result') === 'missed' ? false : item.type === 'dailyCompletion' ? true : decimal(field('value'))
      const logs = item.logs.filter(log => log.date !== date)
      void commit({...item,logs:[...logs,{date,value,note:field('note')}]})
    } else {
      void commit({...item,title:field('title'),description:field('description'),motivation:field('motivation'),
        category:field('category'),percent:Number(field('percent')),start:field('start'),end:field('end'),
        target:item.type === 'dailyNumeric' ? decimal(field('target')) : 1, unit:field('unit')})
    }
  }

  const problem = error && <p role="alert">{t(error)}</p>
  const visible = rows.filter(row => inScope(row,scope))
  const actionsDisabled = busy || loading
  return <section className="goals">
    <div className="flex flex-wrap gap-2">
      <button className="period action" disabled={actionsDisabled} onClick={() => setEditor({item:blank(start)})}>
        <Plus size={18}/>{t('newChallenge')}</button>
      <button className="period" disabled={actionsDisabled} onClick={() => setEditor({item:blank()})}>{t('newIdea')}</button>
    </div>
    {scope === 'longTerm' && <p>{t('allChallenges')}</p>}
    {outside && <p role="status">{t('outsideYear',{date:outside})}</p>}
    {!editor && problem}
    {!editor && error && <button className="period" onClick={() => {setError('');setRetry(retry+1)}}>{t('retryChallenges')}</button>}
    {loading && !error && <p role="status">{t('loadingChallenges')}</p>}
    {!loading && !visible.length && <div className="panel empty"><span className="tile"><Flag/></span>
      <h2>{t('noChallenges')}</h2><p>{t('challengeHint')}</p></div>}
    {['active','upcoming','idea','successful','unsuccessful','cancelled'].map(status => {
      const items = visible.filter(item => challengeProgress(item,today).status === status)
        .sort((a,b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title,i18n.language))
      if (!items.length) return null
      return <section key={status} className="goals">
        <h2 className="text-xl font-semibold">{t(status)} · {items.length}</h2>
        {items.map(item => {
          const result = challengeProgress(item,today)
          const label = labels.find(c => c.id === item.category)
          const numeric = item.type === 'dailyNumeric'
          const isToday = today >= item.start && today <= item.end
          const last = item.end < today ? item.end : today
          return <article className="panel goal" key={item.id}>
            <div className="flex flex-wrap gap-2 items-center"><Flag size={18}/>{t(item.type)}
              {label && <span className="category-label" data-accent={label.color}>{categoryName(label,t)}</span>}</div>
            <h3 className="text-xl font-semibold">{item.title}</h3>
            {item.description && <p>{item.description}</p>}
            {item.motivation && <p><b>{t('motivation')} · </b>{item.motivation}</p>}
            {numeric && <strong>{t('dailyMinimum')} · {number.format(item.target)} {item.unit}</strong>}
            {item.start && <>
              <p>{dateText(item.start)} – {dateText(item.end)} · {item.percent} %</p>
              <dl className="measurements">
                <div><dt>{t('daysMet')}</dt><dd>{result.successes} / {result.days}</dd></div>
                <div><dt>{t('daysRequired')}</dt><dd>{result.required}</dd></div>
                <div><dt>{t('missed')}</dt><dd>{result.missed}</dd></div>
                <div><dt>{t('missingClosed')}</dt><dd>{result.missing}</dd></div>
              </dl>
              {isToday && !item.cancelled && <strong>{t('todayCheck')} · {t(dayResult(item,item.logs.find(l => l.date === today)))}</strong>}
            </>}
            <div className="flex flex-wrap gap-2">
              {!item.cancelled && item.start && item.start <= last && <button className="period action" disabled={busy}
                onClick={() => setEditor({item,date:last})}>{t('checkIn')}</button>}
              {!item.cancelled && !item.start && <button className="period action" onClick={() => setEditor({item:{...item,start,end:start}})}>{t('scheduleIdea')}</button>}
              <button className="period" disabled={busy} onClick={() => setEditor({item})}>{t('edit')}</button>
              {item.start && <button className="period" disabled={busy} onClick={() => {
                if (item.cancelled || window.confirm(t('confirmCancel'))) void commit({...item,cancelled:!item.cancelled})
              }}>{t(item.cancelled ? 'resumeChallenge' : 'cancelChallenge')}</button>}
              <button className="period" aria-label={t('remove')+' '+item.title} disabled={busy} onClick={() => {
                if (window.confirm(t('deleteChallenge',{name:item.title}))) void commit(item,true)
              }}><Trash2 size={17}/></button>
            </div>
            {item.start && <details><summary>{t('history')} ({item.logs.length})</summary>
              {!item.logs.length && <p>{t('noEntries')}</p>}
              {[...item.logs].sort((a,b) => b.date.localeCompare(a.date)).map(log =>
                <div className="entry" key={log.date}>
                  <div><time dateTime={log.date}>{dateText(log.date)}</time>{t(dayResult(item,log))}
                    {typeof log.value === 'number' && ' · '+number.format(log.value)+' '+item.unit}<p>{log.note}</p></div>
                  {!item.cancelled && <>
                    <button className="period" disabled={busy} onClick={() => setEditor({item,date:log.date})}>{t('editEntry')}</button>
                    <button className="period" disabled={busy} aria-label={t('removeEntry')} onClick={() => {
                      if (window.confirm(t('removeEntry')+'?')) void commit({...item,logs:item.logs.filter(l => l.date !== log.date)})
                    }}><Trash2 size={16}/></button>
                  </>}
                </div>)}
            </details>}
          </article>
        })}
      </section>
    })}
    <dialog className="editor goal-editor" ref={dialog} aria-labelledby="challenge-title" onClose={() => {setEditor(undefined);setError('')}}>
      {editor && mode && <form onSubmit={submit}>
        <h2 id="challenge-title">{t(editor.date !== undefined ? 'checkIn' : !mode.start ? 'idea' : mode.revision ? 'editChallenge' : 'newChallenge')}</h2>
        {editor.date !== undefined ? <>
          <strong>{mode.title}</strong>
          <label>{t('entryDate')}<input type="date" required min={mode.start} max={mode.end < today ? mode.end : today}
            value={editor.date} onChange={e => setEditor({...editor,date:e.target.value})}/></label>
          <LogFields key={editor.date} item={mode} initial={selected} />
        </> : <>
          <label>{t('title')}<input name="title" required pattern=".*\S.*" maxLength={120} defaultValue={mode.title}/></label>
          <label>{t('challengeType')}<select value={mode.type} disabled={!!mode.logs.length}
            onChange={e => setEditor({item:{...mode,type:e.target.value as Challenge['type']}})}>
            <option value="dailyCompletion">{t('dailyCompletion')}</option><option value="dailyNumeric">{t('dailyNumeric')}</option>
          </select></label>
          {mode.type === 'dailyNumeric' && <>
            <label>{t('dailyMinimum')}<input name="target" required inputMode="decimal" defaultValue={number.format(mode.target)}/></label>
            <label>{t('unit')}<input name="unit" maxLength={24} readOnly={!!mode.logs.length} defaultValue={mode.unit}/></label>
          </>}
          {mode.start && <>
            <label>{t('startDay')}<input type="date" name="start" required defaultValue={mode.start}/></label>
            <label>{t('challengeEnd')}<input type="date" name="end" required defaultValue={mode.end}/></label>
          </>}
          <label>{t('dayPercent')}<input type="number" name="percent" required min="1" max="100" defaultValue={mode.percent}/></label>
          <label>{t('category')}<select name="category" defaultValue={mode.category}>
            <option value="">—</option>{labels.map(c => <option key={c.id} value={c.id}>{categoryName(c,t)}</option>)}
          </select></label>
          <label>{t('description')}<textarea name="description" defaultValue={mode.description}/></label>
          <label>{t('motivation')}<textarea name="motivation" defaultValue={mode.motivation}/></label>
        </>}
        {problem}
        <button className="primary" disabled={busy}>{t('save')}</button>
        <button type="button" onClick={() => dialog.current?.close()}>{t('cancel')}</button>
      </form>}
    </dialog>
  </section>
}

function LogFields({item,initial}: {item:Challenge, initial?:Challenge['logs'][number]}) {
  const {t,i18n} = useTranslation()
  const [missed,setMissed] = useState(initial?.value === false)
  const numeric = item.type === 'dailyNumeric'
  return <>
    <p>{t(dayResult(item,initial))}{numeric && ' · '+t('dailyMinimum')+' '+item.target.toLocaleString(i18n.language,{maximumFractionDigits:6})+' '+item.unit}</p>
    <label>{t('dayResult')}<select name="result" value={missed ? 'missed':'record'} onChange={e => setMissed(e.target.value === 'missed')}>
      <option value="record">{t(numeric ? 'reading':'completed')}</option><option value="missed">{t('missed')}</option>
    </select></label>
    {numeric && !missed && <label>{t('reading')} {item.unit}<input name="value" required inputMode="decimal"
      defaultValue={typeof initial?.value === 'number' ? initial.value.toLocaleString(i18n.language,{useGrouping:false,maximumFractionDigits:6}) : ''}/></label>}
    <label>{t('note')}<textarea name="note" defaultValue={initial?.note}/></label>
  </>
}
