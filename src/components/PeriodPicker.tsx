import {useRef,useState} from 'react'
import {ChevronDown,ChevronUp} from 'lucide-react'
import {useTranslation} from 'react-i18next'
import {validYear,type Period} from '../domain/workspace'

export function PeriodPicker({lastYear,period,select,busy}:{
  lastYear:number|'current',period:Period,select:(period:Period)=>void,busy:boolean
}){
  const {t}=useTranslation()
  const current=new Date().getFullYear()
  const year=lastYear==='current'?current:lastYear
  const picker=useRef<HTMLDetailsElement>(null)
  const [center,setCenter]=useState(year)
  const first=Math.max(1,Math.min(center-2,9995))
  function close(){
    if(picker.current)picker.current.open=false
  }
  function choose(value:Period){
    if(picker.current?.open)picker.current.querySelector('summary')?.focus()
    close()
    select(value)
  }
  function chooseYear(value:number){
    if(!busy&&validYear(value))choose(value===current?'current':value)
  }
  return <div className="period-switch" role="group" aria-label={t('period')}>
    <button disabled={busy} aria-pressed={period==='longTerm'} onClick={()=>choose('longTerm')}>{t('longTerm')}</button>
    <button disabled={busy} aria-pressed={period!=='longTerm'} onClick={()=>choose(lastYear)}>{year}</button>
    <details ref={picker} onToggle={e=>{if(e.currentTarget.open)setCenter(year)}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}
      onKeyDown={e=>{if(e.key==='Escape'){close();picker.current?.querySelector('summary')?.focus()}}}>
      <summary className="year-menu" aria-label={t('year')}><ChevronDown size={16}/></summary>
      <div className="year-list">
        <button disabled={first===1} aria-label={t('earlierYears')} onClick={()=>setCenter(first-3)}><ChevronUp/></button>
        {Array.from({length:5},(_,i)=><button disabled={busy} key={first+i} aria-current={year===first+i?'true':undefined} onClick={()=>chooseYear(first+i)}>{first+i}</button>)}
        <button disabled={first===9995} aria-label={t('laterYears')} onClick={()=>setCenter(first+7)}><ChevronDown/></button>
        <form onSubmit={e=>{e.preventDefault();const n=Number(new FormData(e.currentTarget).get('year'));chooseYear(n)}}>
          <input key={year} aria-label={t('year')} type="number" name="year" min="1" max="9999" placeholder={t('year')}/>
        </form>
      </div>
    </details>
  </div>
}
