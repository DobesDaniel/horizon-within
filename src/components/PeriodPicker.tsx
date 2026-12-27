import { useRef } from 'react'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { validYear, type Period } from '../domain/workspace'

export function PeriodPicker({ period, select, busy }: {
  period: Period, select: (period: Period) => void, busy: boolean
}) {
  const { t } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const current = new Date().getFullYear()
  const year = typeof period === 'number' ? period : current
  function choose(value: Period) {
    dialog.current?.close()
    select(value)
  }
  return <>
    <button className="period" disabled={busy} aria-haspopup="dialog"
      onClick={() => dialog.current?.showModal()}>
      <CalendarDays size={17}/>{period === 'longTerm' ? t('longTerm') : year}<ChevronDown size={15}/>
    </button>
    <dialog ref={dialog} aria-labelledby="period-title" className="editor">
      <form key={period} onSubmit={event => {
        event.preventDefault()
        const value = Number(new FormData(event.currentTarget).get('year'))
        if (validYear(value)) choose(value)
      }}>
        <h2 id="period-title">{t('period')}</h2>
        <label>{t('year')}<input name="year" type="number" min="1" max="9999" required defaultValue={year}/></label>
        <button className="primary">{t('selectYear')}</button>
        <button type="button" onClick={() => choose('current')}>{t('current')} · {current}</button>
        <button type="button" onClick={() => choose('longTerm')}>{t('longTerm')}</button>
        <button type="button" onClick={() => dialog.current?.close()}>{t('cancel')}</button>
      </form>
    </dialog>
  </>
}
