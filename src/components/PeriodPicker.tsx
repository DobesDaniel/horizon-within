import { useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { validYear, type Period } from '../domain/workspace'

export function PeriodPicker({ lastYear,period, select, busy }: {
  lastYear:number|'current', period: Period, select: (period: Period) => void, busy: boolean
}) {
  const { t } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const current = new Date().getFullYear()
  const year = typeof lastYear === 'number' ? lastYear : current
  function choose(value: Period) {
    dialog.current?.close()
    select(value)
  }
  return <>
    <div className="period-switch" role="group" aria-label={t('period')}>
      <button disabled={busy} aria-pressed={period!=='longTerm'} onClick={()=>select(lastYear)}>{year}</button>
      <button className="year-menu" disabled={busy} aria-label={t('year')} aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}><ChevronDown size={16}/></button>
      <button disabled={busy} aria-pressed={period==='longTerm'} onClick={()=>select('longTerm')}>{t('longTerm')}</button>
    </div>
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
        <button type="button" onClick={() => dialog.current?.close()}>{t('cancel')}</button>
      </form>
    </dialog>
  </>
}
