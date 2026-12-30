import {branding} from '../config/branding'
import {useId,useState} from 'react'
import {useTranslation} from 'react-i18next'
import type {dailyReport} from '../domain/dashboard'

type Report=ReturnType<typeof dailyReport>
export function HistoryChart({report,count,heat}:{report:Report,count:number,heat:boolean}){
  const {t,i18n}=useTranslation()
  const [detail,setDetail]=useState('')
  const weeks=report.weeks.slice(-count)
  const rates=report.rates.slice(-count)
  const date=(day:string,short=false)=>new Date(day+'T12:00').toLocaleDateString(i18n.language,
    short?{day:'numeric',month:'numeric'}:{day:'numeric',month:'short',year:'numeric'})
  const describe=(text:string)=>({'aria-label':text,onFocus:()=>setDetail(text),onMouseEnter:()=>setDetail(text),onClick:()=>setDetail(text)})
  const x=(i:number)=>100*i/(count-1)
  const end=report.current.date
  return <div className="history-chart" data-count={count} onMouseLeave={()=>setDetail('')} onBlur={()=>setDetail('')}>
    {heat?<div className="heat-grid">
      <div className="daily-strip">{weeks[0].map(d=><b key={d.date}>{new Date(d.date+'T12:00').toLocaleDateString(i18n.language,{weekday:'short'})}</b>)}</div>
      {weeks.map(w=><div key={w[0].date} className="daily-strip">{w.map(d=>
        d.total?<button key={d.date} aria-current={d.date===end?'date':undefined}
          {...describe(date(d.date)+' · '+d.done+' / '+d.total+' · '+Math.round(100*d.done/d.total)+'%')}
          style={{background:'color-mix(in srgb,var(--accent) '+(15+80*d.done/d.total)+'%,var(--surface))'}}/>:
          <i key={d.date} aria-hidden="true"/>)}</div>)}
    </div>:<div className="rate-plot">
      {[0,25,50,75,100].map(v=><div className="rate-rule" key={v} style={{bottom:v+'%'}}><span>{v}%</span></div>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {rates.map((r,i)=>{
          const prev=rates[i-1]
          if(r===null||prev==null)return null
          return <g key={i}><polygon fill="currentColor" opacity=".09" points={[x(i-1),100,x(i-1),100-prev,x(i),100-r,x(i),100].join(' ')}/>
            <line x1={x(i-1)} y1={100-prev} x2={x(i)} y2={100-r} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/></g>
        })}
      </svg>
      {rates.map((r,i)=><div key={i} style={{left:x(i)+'%'}} className="rate-mark">
        {r!==null&&<button style={{bottom:r+'%'}} {...describe(t('chartWeek')+' '+date(weeks[i][0].date)+' · '+r+'%')}/>}
        <span>{date(weeks[i][0].date,true)}</span>
      </div>)}
    </div>}
    <div className="history-caption" aria-live="polite">{detail||<>
      <span>{date(weeks[0][0].date,true)} – {date(end)}</span>
      {heat&&<div>{t('chartLess')}{[15,35,55,75,95].map(v=><i key={v} style={{background:'color-mix(in srgb,var(--accent) '+v+'%,var(--surface))'}}/>)}{t('chartMore')}</div>}
    </>}</div>
  </div>
}

export function HorizonArt({colors}:{colors:readonly string[]}){
  const id=useId()
  const brand=branding.dashboardArt
  const themed=colors!==branding.palette
  const sea=themed?[colors[3],colors[1]]:brand.sea
  const foam=themed?[colors[4],colors[3]]:brand.foam
  const glow=themed?[colors[2],colors[2],colors[2]]:brand.glow
  return <div className="horizon-art" aria-hidden="true">
    <i style={{color:colors[2]}}>
      <span style={{opacity:brand.glowOpacity,background:'radial-gradient(ellipse closest-side,'+glow[0]+', '+glow[1]+'70 45%, '+glow[2]+'00)'}}/>
    </i>
    <svg viewBox="0 136 920 80" preserveAspectRatio="none" focusable="false">
      <defs>
        <linearGradient id={id+'sea'} x2="0" y2="1">
          <stop stopColor={sea[0]}/><stop offset="1" stopColor={sea[1]}/>
        </linearGradient>
        <linearGradient id={id+'foam'} x2="0" y2="1">
          <stop stopColor={foam[0]}/><stop offset="1" stopColor={foam[1]}/>
        </linearGradient>
      </defs>
      <path fill={'url(#'+id+'sea)'} d="M0 158 C150 146 228 172 372 160 S554 137 647 145 C692 149 710 151 733 151 S840 136 920 143 V216 H0Z"/>
      <path fill={'url(#'+id+'foam)'} d="M0 191 C147 179 231 204 380 190 S573 174 692 184 S831 179 920 174 V216 H0Z"/>
    </svg>
  </div>
}
