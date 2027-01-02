import {useRef,useState,useEffect,type CSSProperties} from 'react'
import {ArrowRight,ChevronDown,Compass,HardDrive,LogOut,RotateCcw} from 'lucide-react'
import {useTranslation} from 'react-i18next'
import type {useWorkspace} from '../application/useWorkspace'
import {branding} from '../config/branding'
import type {Mode} from '../domain/workspace'
import {accentStyle} from './appearance'
import {ask,notify} from './Feedback'
import './workspace.css'
import {DrivePanel} from './DrivePanel'
import {clientId} from '../data/googleAuth'
import {driveSync} from '../application/driveSync'

const [deep,sea,,wave,foam]=branding.palette
const colors={...accentStyle(deep),'--deep':deep,'--sea':sea,'--wave':wave,'--foam':foam} as CSSProperties

export function LandingPage({busy,error,enter}:{
  busy:boolean,error:string,enter:(mode:Mode)=>Promise<void>
}){
  const {t,i18n}=useTranslation()
  return <div className="shell entry" style={colors} data-theme="system">
    <div className="entry-language" role="group" aria-label={t('language')}>
      {(['en','cs'] as const).map(lang=><button key={lang} lang={lang} disabled={busy}
        aria-pressed={i18n.language===lang} onClick={()=>void i18n.changeLanguage(lang)}>
        {lang==='cs'?'Čeština':'English'}
      </button>)}
    </div>
    <main id="content" tabIndex={-1} aria-busy={busy}>
      <img src={branding.symbol} alt="" width="90" height="90"/>
      <h1>{branding.name}</h1>
      <p>{branding.tagline}</p>
      {clientId&&<DrivePanel disabled={busy} enter={()=>enter('local')}/>}
      <div className="entry-actions">
        {(['demo','local'] as const).map(mode=>{
          const Icon=mode==='demo'?Compass:HardDrive
          return <button key={mode} disabled={busy} aria-labelledby={mode+'-action'}
            aria-describedby={mode+'-description'} onClick={()=>{driveSync.close();void enter(mode)}}>
            <Icon size={24} aria-hidden/>
            <strong id={mode+'-action'}>{t(mode==='demo'?'tryDemo':'useBrowser')}</strong>
            <ArrowRight size={19} aria-hidden/>
            <span id={mode+'-description'}>{t(mode==='demo'?'demoBrief':'localBrief')}</span>
          </button>
        })}
      </div>
      {error&&<p role="alert">{t(error)}</p>}
      <div className="entry-links">
        <details>
          <summary>{t('entryPrivacy')}</summary>
          <p>{t('privacyHint')}</p>
        </details>
        <a href={branding.repository+'/blob/main/LICENSE'} target="_blank" rel="noopener noreferrer">{branding.license.replaceAll('-',' ')}</a>
        <a href={branding.repository} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
      </div>
    </main>
    <svg className="entry-waves" aria-hidden viewBox={branding.waves.viewBox} preserveAspectRatio="none">
      {['foam','wave','sea','deep'].map((tone,i)=>
        <path key={tone} fill={'var(--'+tone+')'} d={branding.waves.paths[i]}/>
      )}
    </svg>
  </div>
}

type AccessProps={workspace:ReturnType<typeof useWorkspace>,exit:()=>void}

function WorkspaceActions({workspace,exit,beforeReset}:AccessProps & {beforeReset?:()=>void}){
  const {t}=useTranslation()
  const {mode,busy,resetDemo}=workspace
  const demo=mode==='demo'
  return <>
    {demo&&<button disabled={busy} onClick={async()=>{
      beforeReset?.()
      if(await ask(t('confirmReset'),'resetDemo')){resetDemo();notify()}
    }}><RotateCcw aria-hidden size={18}/>{t('resetDemo')}</button>}
    <button disabled={busy} onClick={exit}>
      <LogOut aria-hidden size={18}/>{t(demo?'exitDemo':'leaveWorkspace')}
    </button>
  </>
}

export function WorkspaceCard({workspace,exit}:AccessProps){
  const {t}=useTranslation()
  const demo=workspace.mode==='demo'
  const Icon=demo?Compass:HardDrive
  return <section className="workspace-card" aria-labelledby="workspace-title">
    <h2 id="workspace-title"><Icon aria-hidden size={20}/>{t(demo?'demoWorkspace':'localWorkspace')}</h2>
    <WorkspaceActions workspace={workspace} exit={exit}/>
  </section>
}

export function WorkspaceMenu({workspace,exit}:AccessProps){
  const {t}=useTranslation()
  const [open,setOpen]=useState(false)
  const container=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  const {mode,busy}=workspace
  useEffect(()=>{
    if(!open)return
    function dismiss(event:Event){
      if(event.target instanceof Node&&!container.current?.contains(event.target))setOpen(false)
    }
    function escape(event:KeyboardEvent){
      if(event.key==='Escape'){
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    document.addEventListener('keydown',escape)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('focusin',dismiss)
      document.removeEventListener('keydown',escape)
    }
  },[open])
  return <div className="workspace-menu" ref={container}>
    <button className="badge workspace-trigger" disabled={busy} ref={trigger}
      aria-expanded={open} aria-controls={open?'workspace-actions':undefined}
      aria-label={t('workspace')+' · '+t(mode)} onClick={()=>setOpen(!open)}>
      {t(mode)}<ChevronDown aria-hidden size={16}/>
    </button>
    {open&&<div id="workspace-actions" role="group" aria-label={t('workspace')}>
      <WorkspaceActions workspace={workspace} exit={exit} beforeReset={()=>{
        setOpen(false)
        trigger.current?.focus()
      }}/>
    </div>}
  </div>
}
