import {useRef,useState,type ReactNode} from 'react'
import {useTranslation} from 'react-i18next'
import {CalendarDays,LayoutGrid,Table2,History,Ellipsis,X} from 'lucide-react'

export type Display={view:'grid'|'table',changeView:(next:Display['view'])=>void}
export function Views({view,changeView}:Display){
  const {t}=useTranslation()
  return <div className="groups view-switch flex gap-1">
    {(['grid','table'] as const).map(v=><button key={v} className="period" aria-label={t(v+'View')}
      title={t(v+'View')} aria-pressed={view===v} onClick={()=>changeView(v)}>
      {v==='grid'?<LayoutGrid size={18}/>:<Table2 size={18}/>}</button>)}
  </div>
}

export function SortHeader({challenge=false,sort,change}:{
  challenge?:boolean,sort:string,change:(value:string)=>void
}){
  const {t}=useTranslation()
  const button=(key:string)=><button aria-pressed={key===sort} onClick={()=>change(key)}>
    {t(key)}{key===sort?' ↑':''}
  </button>
  return <div className="track-columns" aria-label={t('sortGoals')} role="group">
    {button('title')}
    <span>{t(challenge?'challengeType':'goalType')}</span>
    <div>{button(challenge?'start':'priority')} · {button(challenge?'end':'deadline')}</div>
  </div>
}

type Props={calendar?:ReactNode,title:string,overview:ReactNode,related?:ReactNode,history?:ReactNode,count:number,actions:ReactNode,children?:ReactNode}
export function Detail({calendar,title,overview,related,history,count,actions,children}:Props){
  const {t}=useTranslation()
  const ref=useRef<HTMLDialogElement>(null)
  const [tab,setTab]=useState('detailsTab')
  const tabs=new Map([['detailsTab',overview],['calendar',calendar],['history',history],['relatedTab',related]])
  function show(key:string){
    setTab(key)
    ref.current?.showModal()
    ref.current?.scrollTo(0,0)
  }
  return <>
    <h3><button className="detail-title" onClick={()=>show('detailsTab')}>{title}</button></h3>
    {children}
    <div className="track-controls">
      {calendar&&<button className="period" aria-label={t("calendar")} title={t("calendar")} onClick={()=>show('calendar')}><CalendarDays size={17}/>{t('calendar')}</button>}
      {history&&<button className="period history-open" title={t('history')} aria-label={t('history')+' ('+count+')'} onClick={()=>show('history')}><History size={17}/>{count}</button>}
      <details className="actions-menu" onKeyDown={e=>{if(e.key==='Escape')e.currentTarget.open=false}}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}>
        <summary className="period" aria-label={t('moreActions')}><Ellipsis size={18}/></summary>
        <div onClick={e=>{if((e.target as Element).closest('button'))e.currentTarget.closest('details')!.open=false}}>{actions}</div>
      </details>
    </div>
    <dialog className="editor side-detail" aria-label={title} ref={ref}>
      <div className="flex items-center justify-between gap-2"><strong>{title}</strong>
        <button className="period" aria-label={t('close')} onClick={()=>ref.current?.close()}><X/></button></div>
      <div className="groups flex flex-wrap gap-1">
        {[...tabs].map(([key,node])=>node&&<button key={key} className="period" aria-pressed={key===tab}
          onClick={()=>setTab(key)}>{t(key)}</button>)}
      </div>
      <div className={'detail-body '+tab+'-body'}>{tabs.get(tab)}</div>
    </dialog>
  </>
}
