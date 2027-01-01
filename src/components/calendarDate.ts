import {validDate} from '../domain/goals'

export function calendarDate(iso:string,language:string,short=false){
  if(!iso)return ''
  const [year,month,day]=iso.split('-')
  if(language.startsWith('cs'))return Number(day)+'. '+Number(month)+'.'+(short?'':' '+year)
  return day+'/'+month+(short?'':'/'+year)
}

export function parseCalendarDate(text:string){
  const value=text.trim()
  const parts=/^(\d{1,2})[./-]\s*(\d{1,2})[./-]\s*(\d{4})$/.exec(value)
  const iso=parts?parts[3]+'-'+parts[2].padStart(2,'0')+'-'+parts[1].padStart(2,'0'):value
  return validDate(iso)&&!iso.startsWith('0000')?iso:''
}
