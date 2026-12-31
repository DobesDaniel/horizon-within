import {useRef,useState,useEffect,type CSSProperties} from 'react'
import {ArrowRight,ChevronDown,Compass,HardDrive,LogOut,RotateCcw,X} from 'lucide-react'
import {useTranslation} from 'react-i18next'
import type {useWorkspace} from '../application/useWorkspace'
import {branding} from '../config/branding'
import type {Mode} from '../domain/workspace'
import {accentStyle} from './appearance'
import {ask,notify} from './Feedback'
import './workspace.css'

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
      <div className="entry-actions">
        {(['demo','local'] as const).map(mode=>{
          const Icon=mode==='demo'?Compass:HardDrive
          return <button key={mode} disabled={busy} aria-labelledby={mode+'-action'}
            aria-describedby={mode+'-description'} onClick={()=>void enter(mode)}>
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
    <svg className="entry-waves" aria-hidden viewBox="0 0 1200 150" preserveAspectRatio="none">
      <path fill="var(--foam)" d="M0 34 Q150 0 300 34 T600 34 T900 34 T1200 34 V150 H0Z"/>
      <path fill="var(--wave)" d="M0 66 Q150 100 300 66 T600 66 T900 66 T1200 66 V150 H0Z"/>
      <path fill="var(--sea)" d="M0 98 Q150 64 300 98 T600 98 T900 98 T1200 98 V150 H0Z"/>
      <path fill="var(--deep)" d="M0 126 Q150 158 300 126 T600 126 T900 126 T1200 126 V150 H0Z"/>
    </svg>
  </div>
}

export function WorkspaceMenu({workspace,exit}:{workspace:ReturnType<typeof useWorkspace>,exit:()=>void}){
  const {t}=useTranslation()
  const [open,setOpen]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{if(open)dialog.current?.showModal()},[open])
  const {mode,busy,switchMode,resetDemo}=workspace
  const demo=mode==='demo'
  const close=()=>{
    dialog.current?.close()
    setOpen(false)
  }
  return <>
    <button className="badge workspace-trigger" disabled={busy} aria-haspopup="dialog"
      aria-label={t('workspace')+' · '+t(mode)} onClick={()=>setOpen(true)}>
      {t(mode)}<ChevronDown aria-hidden size={16}/>
    </button>
    {open&&<dialog ref={dialog} onClose={()=>setOpen(false)} className="workspace-dialog" aria-labelledby="workspace-title"
      onClick={event=>{if(event.target===event.currentTarget)close()}}>
      <div>
        <div className="flex items-center justify-between">
          <h2 id="workspace-title">{t('workspace')} · {t(mode)}</h2>
          <button onClick={close} aria-label={t('close')}><X size={20}/></button>
        </div>
        <p>{t(demo?'temporary':'localInfo')}</p>
        <button disabled={busy} onClick={()=>{
          close()
          void switchMode(demo?'local':'demo')
        }}>
          {demo?<HardDrive size={19}/>:<Compass size={19}/>}{t(demo?'useLocal':'useDemo')}
        </button>
        {demo&&<button disabled={busy} onClick={async()=>{
          close()
          if(await ask(t('confirmReset'),'resetDemo')){resetDemo();notify()}
        }}><RotateCcw size={19}/>{t('resetDemo')}</button>}
        <p id="exit-info">{t(demo?'demoExitHint':'exitHint')}</p>
        <button disabled={busy} aria-describedby="exit-info" onClick={()=>{close();exit()}}>
          <LogOut size={19}/>{t('leaveWorkspace')}
        </button>
      </div>
    </dialog>}
  </>
}
