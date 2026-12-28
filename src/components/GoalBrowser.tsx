import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SlidersHorizontal } from 'lucide-react'
import { initialFilters, type Filters } from '../domain/goalList'
import { categoryName, type Category } from '../domain/categories'
import type { weeklyProgress } from '../domain/consistency'

type Props = { filters: Filters, change: (next: Filters) => void, labels: Category[], count: number }

export function GoalBrowser({filters, change, labels, count}: Props) {
  const {t} = useTranslation()
  const [expanded,setExpanded] = useState(false)
  const active = [filters.category,filters.priority,filters.type,filters.status].filter(Boolean).length
  function select(key: keyof Filters, label: string, values: string[]) {
    return <label>{t(label)}
      <select value={filters[key]} onChange={event => change({...filters,[key]:event.target.value})}>
        {key !== 'sort' && <option value="">{t('allOptions')}</option>}
        {values.map(value => <option key={value} value={value}>{t(value)}</option>)}
        {key === 'category' && labels.map(c => <option key={c.id} value={c.id}>{categoryName(c,t)}</option>)}
      </select>
    </label>
  }
  return <section className="goal-browser">
    <div className="flex flex-wrap gap-2">
      <input type="search" aria-label={t('searchGoals')} placeholder={t('searchGoals')}
        value={filters.search} onChange={e => change({...filters,search:e.target.value})}/>
      <button className="period" aria-label={t('filters')+(active?' ('+active+')':'')} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={17}/>{t('filters')}{active > 0 && ' ('+active+')'}
      </button>
    </div>
    {expanded && <div className="filter-fields">
      {select('category','category',['none'])}
      {select('type','goalType',['completion','count','numeric','threshold','milestone','consistency'])}
      {select('priority','priority',['high','medium','low','none'])}
      {select('status','statusLabel',['active','upcoming','inProgress','completed','paused','cancelled','overdue','endedBelowTarget'])}
      {select('sort','sortGoals',['smart','title','deadline','priority'])}
    </div>}
    {(active > 0 || filters.search || filters.sort !== 'smart') && <div className="flex items-center justify-between">
      <span role="status">{t('matches')} · {count}</span>
      <button className="period" onClick={() => change(initialFilters)}>{t('clearFilters')}</button>
    </div>}
  </section>
}

export function WeekResults({weekly,format}: {
  weekly: ReturnType<typeof weeklyProgress>, format: (day: string) => string
}) {
  const {t} = useTranslation()
  const [page,setPage] = useState(0)
  const count = weekly.closed + Number(!!weekly.current)
  const offset = Math.min(page, Math.max(0, Math.ceil(count/8)-1)) * 8
  const rows = Array.from({length:Math.min(count-offset,8)}, (_,i) => weekly.weekAt(count-offset-i-1))
  return <section className="week-results">
    <h3>{t('weeklyResults')}</h3>
    {!count && <p>{t('futureSchedule')}</p>}
    {rows.map(row => <div key={row.from} className="week-row">
      <span>{format(row.from)} – {format(row.to)}</span>
      <strong>{row.count} / {row.target}</strong><span>{t(row.result)}</span>
    </div>)}
    {count > 8 && <div className="flex gap-2 mt-2">
      <button className="period" disabled={!offset} onClick={() => setPage(offset/8-1)}>{t('newer')}</button>
      <button className="period" disabled={offset+8 >= count} onClick={() => setPage(offset/8+1)}>{t('older')}</button>
    </div>}
  </section>
}
