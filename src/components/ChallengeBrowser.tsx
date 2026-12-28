import {Views,type Display} from './Tracker'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SlidersHorizontal } from 'lucide-react'
import { categoryName, type Category } from '../domain/categories'

export const statuses = ['active','upcoming','idea','successful','unsuccessful','cancelled']
export const challengeTypes = ['dailyCompletion','dailyNumeric','frequency','cumulative','threshold','avoidance']
export function challengeGroup(status:string){
  if(status==='idea')return 'idea'
  return status==='active'||status==='upcoming'?'now':'archive'
}
export const defaults = {group:'now',search:'',type:'',status:'',category:'',sort:'start'}
type Filters = typeof defaults

export function ChallengeBrowser({view,changeView,filters,change,labels,counts}: Display & {
  filters:Filters, change:(filters:Filters)=>void, labels:Category[], counts:Record<string,number>
}) {
  const {t} = useTranslation()
  const [expanded,setExpanded] = useState(false)
  const active = [filters.type,filters.category,filters.status].filter(Boolean).length
  function select(key:keyof Filters,label:string,values:string[]) {
    return <label>{t(label)}
      <select value={filters[key]} onChange={event => change({...filters,...(key==="status"&&{group:"all"}),[key]:event.target.value})}>
        {key !== 'sort' && <option value="">{t('allOptions')}</option>}
        {values.map(value => <option key={value} value={value}>{t(value)}</option>)}
        {key === 'category' && labels.map(c => <option key={c.id} value={c.id}>{categoryName(c,t)}</option>)}
      </select>
    </label>
  }
  return <section className="goal-browser">
    <div className="flex flex-wrap gap-2">
      <input type="search" aria-label={t('searchChallenges')} placeholder={t('searchChallenges')}
        value={filters.search} onChange={e => change({...filters,search:e.target.value})}/>
      <button className="period" aria-label={t('filters')+(active?' ('+active+')':'')} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={17}/>{t('filters')}{active > 0 && ' ('+active+')'}
      </button>
    </div>
    {expanded && <div className="filter-fields">
      {select('category','category',['none'])}
      {select('type','challengeType',challengeTypes)}
      {select('status','statusLabel',statuses)}
      {select('sort','sortGoals',['start','end','title'])}
    </div>}
    {(active > 0 || filters.search || filters.sort !== 'start') && <div className="flex items-center justify-between">
      <span role="status">{t('matches')} · {counts[filters.group]}</span>
      <button className="period" onClick={() => change(defaults)}>{t('clearFilters')}</button>
    </div>}
    <div className="view-row">
    <div className="track-heading groups">
      {['now','idea','archive','all'].map(group=><button className="period" key={group} aria-pressed={filters.group===group}
        onClick={()=>change({...filters,group,status:''})}>{t(group==='all'?'allOptions':group)} · {counts[group]}</button>)}
    </div>
      <Views view={view} changeView={changeView}/>
    </div>
  </section>
}
