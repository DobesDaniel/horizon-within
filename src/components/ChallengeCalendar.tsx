import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dayResult, individualLogs, type Challenge } from '../domain/challenges'
import type { Scope } from '../domain/goals'

type Props = {
  weekStart:0|1
  item: Challenge
  today: string
  scope: Scope
  busy: boolean
  edit: (date: string, logId?: string) => void
}

const marks = {completed:'✓',missed:'×',noEntry:'–',futureDay:'○',recorded:'+'}

export function ChallengeCalendar({weekStart,item,today,scope,busy,edit}: Props) {
  const {t,i18n} = useTranslation()
  const [open,setOpen] = useState(false)
  const [view,setView] = useState('')
  const [selected,setSelected] = useState('')
  const multiple = individualLogs(item)
  const first = item.start.slice(0,7)
  const last = item.end.slice(0,7)
  const requested = view || (scope === 'longTerm' || scope === Number(today.slice(0,4))
    ? today.slice(0,7) : String(scope).padStart(4,'0')+'-01')
  const month = requested < first ? first : requested > last ? last : requested
  const date = new Date(month+'-01T00:00:00Z')
  const offset = (date.getUTCDay()+7-(item.weekStart ?? weekStart))%7
  const monthTitle = date.toLocaleDateString(i18n.language,{month:'long',year:'numeric',timeZone:'UTC'})
  const end = new Date(date)
  end.setUTCMonth(end.getUTCMonth()+1,0)
  const logs = item.logs.filter(log => log.date === selected)
  const move = (delta:number) => {
    date.setUTCMonth(date.getUTCMonth()+delta)
    setView(date.toISOString().slice(0,7))
    setSelected('')
  }
  return <div>
    <button className="period" aria-expanded={open} onClick={() => setOpen(!open)}>
      <CalendarDays size={18}/>{t('calendar')}
    </button>
    {open && <section className="calendar" aria-label={t('calendar')}>
      <div className="flex items-center justify-between">
        <button className="period" aria-label={t('prevMonth')} disabled={month === first} onClick={() => move(-1)}><ChevronLeft/></button>
        <strong aria-live="polite">{monthTitle}</strong>
        <button className="period" aria-label={t('nextMonth')} disabled={month === last} onClick={() => move(1)}><ChevronRight/></button>
      </div>
      <div className="month-grid">
        {Array.from({length:7},(_,i) => <span key={i}>{new Date(Date.UTC(2024,0,i+(item.weekStart ?? weekStart)))
          .toLocaleDateString(i18n.language,{weekday:'short',timeZone:'UTC'})}</span>)}
        {Array.from({length:end.getUTCDate()},(_,i) => {
          const iso = month+'-'+String(i+1).padStart(2,'0')
          const style = i === 0 ? {gridColumnStart:offset+1} : undefined
          if (iso < item.start || iso > item.end) return <span key={iso} style={style}>{i+1}</span>
          const entries = item.logs.filter(log => log.date === iso)
          const state = iso > today ? 'futureDay' : multiple && entries.length ? 'recorded' : dayResult(item,entries[0])
          const label = iso+' · '+t(state)+(multiple && entries.length ? ' '+entries.length : '')
          return <button key={iso} style={style} data-day={iso} data-result={state}
            aria-current={iso === today ? 'date' : undefined} aria-label={label} title={label}
            aria-pressed={multiple ? iso === selected : undefined}
            disabled={busy || item.cancelled || iso > today}
            onClick={() => multiple ? setSelected(iso) : edit(iso)}>
            {i+1}<b>{state === 'recorded' ? '+'+entries.length : marks[state]}</b>
          </button>
        })}
      </div>
      <p className="calendar-key">{multiple ? '+ '+t('recorded') : '✓ '+t('completed')+' · × '+t('missed')}
        {' · – '+t('noEntry')+' · ○ '+t('futureDay')}</p>
      {multiple && selected && !item.cancelled && selected >= item.start && selected <= item.end && <>
        <strong>{selected}</strong>
        <div className="flex flex-wrap gap-2 mt-2">
          <button className="period action" disabled={busy} onClick={() => edit(selected)}>
            {t(item.type === 'frequency' ? 'addActivity' : 'addAmount')}</button>
          {logs.map((log,index) => <button key={log.id} className="period" disabled={busy}
            onClick={() => edit(selected,log.id)}>
            {t('editEntry')} {index+1}
            {typeof log.value === 'number' && ' · '+log.value.toLocaleString(i18n.language,{maximumFractionDigits:6})+' '+item.unit}
            {log.note && ' · '+log.note}
          </button>)}
        </div>
      </>}
    </section>}
  </div>
}
