import {useEffect,useRef,useState} from 'react'
import {useLocation} from 'react-router'
import {useTranslation} from 'react-i18next'
import {Settings2,LayoutDashboard,Crosshair,ChartNoAxesCombined,SlidersHorizontal,ArrowUp,ArrowDown} from 'lucide-react'
import {designOptions,appPalette,type Design,choices,defaults,layouts,quickActions,widths,type View,type ViewConfig,type Settings,type Widget} from '../domain/workspace'
import {resolveLayout} from '../domain/dashboard'
import type {useWorkspace} from '../application/useWorkspace'
type Props=ReturnType<typeof useWorkspace>
export const titles:Partial<Record<Widget,string>>={welcome:'dashWelcome',week:'dashWeek',stats:'dashStats',trend:'dashTrend',ring:'dashRing'}
const fields:Partial<Record<Widget,readonly (keyof Settings)[]>>={
  welcome:['welcomeStyle','showDate','showMessage','showRing'],overview:['showYear'],quickActions,
  todayList:['showCompleted'],deadlines:['goalDates','lateDates','startDates','endDates','range'],
  yearProgress:['yearChart'],streaks:['streakChart','streaks'],activeList:['activeList'],upcomingList:['upcomingList'],
  priorityGoals:['priorityGoals'],lifeGoals:['lifeGoals'],recentActivity:['recentActivity']
}
const viewIcons={balanced:LayoutDashboard,focus:Crosshair,insights:ChartNoAxesCombined,custom:SlidersHorizontal}
export function ViewButtons({view,select,disabled=[],compact=false}:{compact?:boolean,view:View,select:(v:View)=>void,disabled?:View[]}){
  const {t}=useTranslation()
  return <div className={compact?'dash-presets compact-switch':'dash-presets'} role="group" aria-label={t('dwdashSwitch')}>
    {compact&&<select aria-label={t('dwdashSwitch')} value={view} onChange={e=>select(e.target.value as View)}>
      {layouts.filter(v=>!disabled.includes(v)).map(v=><option key={v} value={v}>{t('dash'+v)}</option>)}
    </select>}
    {layouts.filter(v=>!disabled.includes(v)).map(v=>{
      const Icon=viewIcons[v]
      return <button type="button" className="period" key={v} aria-label={t('dash'+v)} title={t('dash'+v)} aria-pressed={view===v} onClick={()=>select(v)}>
        <Icon size={16}/><span>{t('dash'+v)}</span></button>
    })}
  </div>
}

export function Options({preferences,update,busy}:Pick<Props,'preferences'|'update'|'busy'>) {
  const {t}=useTranslation()
  const [view,select]=useState(preferences.layout)
  const [expanded,expand]=useState<Widget>()
  const resolved=resolveLayout(preferences,view)
  const disabled=preferences.disabledViews
  const settings=resolved.settings
  const {order,hidden}=resolved
  const edit=(changes:Partial<ViewConfig>)=>void update({views:{...preferences.views,[view]:{...resolved,...changes}}})
  function option(key:keyof Settings){
    const value=settings[key]
    const set=(v:unknown)=>edit({settings:{...settings,[key]:v}})
    const label=quickActions.some(a=>a===key)?t(key):t('dw'+key)
    if(typeof value==='boolean')return <label key={key}><input type="checkbox" checked={value} onChange={e=>set(e.target.checked)}/>{label}</label>
    const limit=typeof value==='number'&&key!=='range'
    return <label key={key}>{limit?t('dwmaxItems'):label}
      <select value={value} onChange={e=>set(typeof value==='number'?Number(e.target.value):e.target.value)}>
        {choices[key].map(v=><option key={String(v)} value={String(v)}>{limit?v||t('dwallItems'):t('dw'+(key==='range'?'range':'')+v)}</option>)}
      </select>
    </label>
  }
  const appearance=preferences.appearance
  function design(key:keyof Design,id?:Widget){
    const value=id?appearance[view]?.[id]:appearance.defaults
    const fallback=id&&(key==='surface'||key==='color'||key==='palette')
    const options=designOptions[key]
    const save=(raw:string)=>{
      const next={...value}
      if(key==='fixed')next.fixed=raw
      else if(raw==='')delete next[key]
      else Object.assign(next,{[key]:options.find(v=>String(v)===raw)})
      void update({appearance:id?{...appearance,[view]:{...appearance[view],[id]:next}}:{...appearance,defaults:next}})
    }
    const label=t('design'+key)
    const palette=value?.palette??appearance.defaults.palette
    const swatches=appPalette(palette&&palette!=='app'?{...preferences,palette}:preferences)
    if(key==='fixed')return <label>{label}<input type="color" value={value?.fixed??'#098f81'} onChange={e=>save(e.target.value)}/></label>
    if(key==='date'||key==='tagline')return <label><input type="checkbox" checked={value?.[key]??true} onChange={e=>save(String(e.target.checked))}/>{label}</label>
    return <label>{label}<select value={String(value?.[key]??(fallback?'':options[0]))} onChange={e=>save(e.target.value)}>
      {fallback&&<option value="">{t('designDefault')}</option>}
      {options.map(v=><option key={String(v)} value={String(v)}>{typeof v==='number'?(key==='weeks'?v:t('designSwatch')+' '+(v+1)+' · '+swatches[v]):key==='palette'&&v!=='app'?String(v).replace('horizonExtended','Horizon Extended').replace(/^./,c=>c.toUpperCase()):t('dw'+v)}</option>)}
    </select></label>
  }
  const {hash}=useLocation()
  const panel=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{if(hash==='#widgets'&&panel.current){panel.current.open=true;panel.current.scrollIntoView()}},[hash])
  function move(i:number,step:number) {
    const next=[...order]
    next.splice(i+step,0,...next.splice(i,1))
    edit({order:next})
  }
  return <details ref={panel} className="dash-options">
    <summary className="period"><SlidersHorizontal size={17}/>{t('customize')}</summary>
    <fieldset disabled={busy} className="panel">
      <label>{t('dwdashDefault')}<select value={preferences.layout} onChange={e=>{
        const layout=e.target.value as View
        void update({layout,disabledViews:disabled.filter(v=>v!==layout)})
        select(layout)
        expand(undefined)
      }}>{layouts.map(v=><option key={v} value={v}>{t('dash'+v)}</option>)}</select></label>
      <div className="widget-fields"><b>{t('designGlobal')}</b>{design('surface')}{design('palette')}{design('color')}{appearance.defaults.color==='fixed'&&design('fixed')}</div>
      <p>{t('dwdashEdit')}</p>
      <ViewButtons view={view} select={v=>{select(v);expand(undefined)}}/>
      <label><input type="checkbox" disabled={view===preferences.layout} checked={!disabled.includes(view)}
        onChange={e=>void update({disabledViews:e.target.checked?disabled.filter(v=>v!==view):[...disabled,view]})}/>{t('dwdashVisible')}</label>
      {order.map((id,i)=><div className="widget-option" key={id} draggable={!busy}
        onDragStart={e=>e.dataTransfer.setData('application/x-widget',id)}
        onDragOver={e=>e.preventDefault()} onDrop={e=>{
          e.preventDefault()
          const from=order.indexOf(e.dataTransfer.getData('application/x-widget') as Widget)
          if(!busy&&from>=0)move(from,i-from)
        }}>
        <label><input type="checkbox" checked={!hidden.includes(id)} onChange={e=>edit({
          hidden:e.target.checked?hidden.filter(x=>x!==id):[...hidden,id]})}/>{t(titles[id]??id)}</label>
        <select aria-label={t('dashSize')+' '+t(titles[id]??id)} value={resolved.widths[id]??'standard'}
          onChange={e=>edit({widths:{...resolved.widths,[id]:e.target.value}})}>
          {widths.map(w=><option key={w} value={w}>{t('dash'+w)}</option>)}
        </select>
        <button className="period" aria-expanded={expanded===id} aria-label={t('dwdashConfig')+' '+t(titles[id]??id)}
          onClick={()=>expand(expanded===id?undefined:id)}><Settings2 size={17}/></button>
        <button className="period" aria-label={t('moveUp')+' '+t(titles[id]??id)} disabled={!i} onClick={()=>move(i,-1)}><ArrowUp size={17}/></button>
        <button className="period" aria-label={t('moveDown')+' '+t(titles[id]??id)} disabled={i===order.length-1} onClick={()=>move(i,1)}><ArrowDown size={17}/></button>
        {expanded===id&&<section className="widget-fields">
          {id==='welcome'&&<form className="dash-name" onSubmit={e=>{e.preventDefault();void update({greetingName:String(new FormData(e.currentTarget).get('name')).trim()})}}>
            <label>{t('greetingName')}<input key={preferences.greetingName} name="name" maxLength={40} defaultValue={preferences.greetingName}/></label>
            <button className="period">{t('save')}</button>
          </form>}
          {id==='overview'&&<>{design('overviewStyle',id)}{design('date',id)}{design('tagline',id)}</>}
          {(id==='trend'||id==='heatmap')&&design('weeks',id)}
          {fields[id]?.map(option)}
          {design('surface',id)}{design('palette',id)}{design('color',id)}{appearance[view]?.[id]?.color==='fixed'&&design('fixed',id)}
        </section>}
      </div>)}
      <button className="period" onClick={()=>{
        const views={...preferences.views}
        delete views[view]
        const appearance={...preferences.appearance}
        delete appearance[view]
        const {order,hidden,widths}=defaults()
        void update(view==='custom'?{views,appearance,order,hidden,widths}:{views,appearance})
      }}>{t('defaultLayout')}</button>
    </fieldset>
  </details>
}

