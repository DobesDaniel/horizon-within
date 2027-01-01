import {CalendarDays} from 'lucide-react'
import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {calendarDate,parseCalendarDate} from './calendarDate'

type Props={
  label:string,name?:string,required?:boolean,min?:string,max?:string
  value?:string,defaultValue?:string,onChange?:(iso:string)=>void
}

export function DateField({label,name,required,min,max,value,defaultValue='',onChange}:Props){
  const {t,i18n}=useTranslation()
  const [local,setLocal]=useState(defaultValue)
  const iso=value??local
  const [draft,setDraft]=useState<{base:string,text:string}>()
  const format=(day:string)=>calendarDate(day,i18n.language)
  const text=draft?.base===iso?draft.text:format(iso)
  const parsed=parseCalendarDate(text)
  const invalid=!!text&&(!parsed||(min&&parsed<min)||(max&&parsed>max))
  function update(day:string,raw?:string){
    setDraft(raw===undefined?undefined:{base:day,text:raw})
    setLocal(day)
    onChange?.(day)
  }
  return <div className="calendar-field">
    <label>{label}
      <input type="text" autoComplete="off" placeholder={t('datePattern')} required={required}
        ref={el=>el?.setCustomValidity(invalid?t('dateFormatError'):'')}
        value={text} onChange={e=>{
          const raw=e.target.value
          const day=parseCalendarDate(raw)
          update(day,day&&raw===day?undefined:raw)
        }} onBlur={()=>{if(!invalid)setDraft(undefined)}}/>
    </label>
    <span className="calendar-picker">
      <CalendarDays size={18} aria-hidden="true"/>
      <input type="date" aria-label={t('calendar')} aria-description={label} name={name} value={iso}
        min={min} max={max} onChange={e=>update(e.target.value)}/>
    </span>
  </div>
}
