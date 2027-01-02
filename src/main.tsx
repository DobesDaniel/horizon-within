import { StrictMode, lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import {LandingPage,WorkspaceMenu} from './components/WorkspaceAccess'
import {driveSync} from './application/driveSync'
import {DriveStatus} from './components/DrivePanel'
import {SettingsPage} from './components/SettingsPage'
import {Feedback} from "./components/Feedback"
import { CalendarDays,Flag, Images, LayoutGrid, Settings, Target } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {localDay} from './domain/goals'
import { branding } from './config/branding'
import i18n from './i18n'
import { restoreWorkspace, useWorkspace } from './application/useWorkspace'
import {WaveBackground} from './components/AppBackground'
import {moduleStyle} from './components/appearance'
import {ViewButtons} from './components/DashboardOptions'
import {appPalette,type View} from './domain/workspace'
import { PeriodPicker } from './components/PeriodPicker'
import './style.css'
import './refinement.css'
import './studio.css'
import './styles/tokens.css'

const Goals = lazy(async () => ({default:(await import('./components/Goals')).Goals}))
const VisionBoard = lazy(() => import('./components/VisionBoard'))

const pages = [
  { id: 'dashboard', short: 'home', icon: LayoutGrid },
  { id: 'calendar', short: 'calendar', icon: CalendarDays },
  { id: 'challenges', short: 'trials', icon: Flag },
  { id: 'goals', short: 'targets', icon: Target },
  { id: 'vision-board', short: 'board', icon: Images },
  { id: 'settings', short: 'settings', icon: Settings },
] as const

const Challenges=lazy(async()=>({default:(await import('./components/Challenges')).Challenges}))
const Dashboard=lazy(()=>import('./components/Dashboard'))

const mobileHeader=window.matchMedia('(max-width: 760px)')
function subscribeHeader(refresh:()=>void){
  mobileHeader.addEventListener('change',refresh)
  return ()=>mobileHeader.removeEventListener('change',refresh)
}

function Shell({ initial }: { initial: Awaited<ReturnType<typeof restoreWorkspace>> }) {
  const { t } = useTranslation()
  const workspace=useWorkspace(initial)
  const { mode, preferences, update, error, busy, boards, categories, goals, challenges } = workspace
  useEffect(()=>mode==='local'?driveSync.watch():undefined,[mode])
  const [selection,setSelection]=useState<{mode:typeof mode,view:View}>()
  if(selection&&(selection.mode!==mode||preferences.disabledViews.includes(selection.view)))setSelection(undefined)
  const view=selection?.view??preferences.layout
  const selectView=(view:View)=>setSelection({mode,view})
  const [today,setToday]=useState(()=>localDay())
  useEffect(()=>{
    const refresh=()=>setToday(localDay())
    const timer=setInterval(refresh,30000)
    window.addEventListener('focus',refresh)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[])
  const scope = preferences.period === 'current' ? Number(today.slice(0,4)) : preferences.period
  const { theme } = preferences
  const { pathname } = useLocation()
  const navigate=useNavigate()
  const mobile=useSyncExternalStore(subscribeHeader,()=>mobileHeader.matches)
  const page = pages.find(p => '/' + p.id === pathname.toLowerCase().replace(/\/+$/, ''))
  useEffect(() => {
    document.documentElement.lang = i18n.language
    document.title = page ? t(page.id) + ' · ' + branding.name : branding.name
  }, [page, t, i18n.language])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('content')?.focus({ preventScroll: true })
  }, [pathname])
  const active=page?.id??'dashboard'
  if(!page){
    if(mode==='local')return <Navigate to={driveSync.get().label?'/settings#data':'/'+preferences.startup} replace/>
    return <LandingPage busy={busy} error={error} enter={async target=>{
      await workspace.enterWorkspace(target,i18n.language==='cs'?'cs':'en')
      if(target==='demo')navigate('/'+preferences.startup,{replace:true})
    }}/>
  }
  function exit(){
    if(workspace.exitWorkspace()){
      driveSync.close()
      setSelection(undefined)
      navigate('/',{replace:true})
    }
  }
  const accent=preferences.palette==='custom'?preferences.custom[active]:preferences.palette
  return <div className="shell" data-theme={theme} data-accent={accent} style={moduleStyle(preferences,active)}>
    <WaveBackground variant={preferences.appBackground} dashboard={active==='dashboard'}/>
    <Feedback/>
    <button className="skip" onClick={() => document.getElementById('content')?.focus()}>{t('skip')}</button>
    <aside>
      <Link to="/dashboard" className="brand" aria-label={branding.name}><img width={34} height={34} src={theme==='dark'?branding.darkSymbol:branding.symbol} alt=""/><span>{branding.name}</span></Link>
      {mobile&&<span className="badge workspace-indicator">{t(mode)}</span>}
      <nav aria-label={t('navigation')}>
        {pages.map(({id, short, icon: Icon}) =>
          <NavLink style={moduleStyle(preferences,id)} aria-label={t(id)} key={id} to={'/' + id}>
            <Icon size={20}/><span className="full">{t(id)}</span><span className="brief">{t(short)}</span>
          </NavLink>)}
      </nav>
    </aside>
    <main id="content" tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-2">
        <div className="page-title mr-auto">
          <h1>{page && t(page.id)}</h1>
          {active==='dashboard'&&<ViewButtons compact view={view} select={selectView} disabled={preferences.disabledViews}/>}
        </div>
        {page?.id!=='settings'&&<PeriodPicker lastYear={preferences.lastYear} key={mode} period={preferences.period} busy={busy} select={period => update({period,...(period!=='longTerm'&&{lastYear:period})})}/>}
        {mode==='local'&&<DriveStatus/>}
        {!mobile&&<WorkspaceMenu key={pathname} workspace={workspace} exit={exit}/>}
      </header>
      {error && <p role="alert" className="panel mb-4">{t(error)}</p>}
      <Routes key={mode+workspace.revision}>
        <Route path="/calendar" element={<section className="panel empty"><span className="tile"><CalendarDays/></span><h2>{t('soon')}</h2></section>}/>
        <Route path="/dashboard" element={<Suspense fallback={<p role="status">…</p>}><Dashboard view={view} selectView={selectView} today={today} {...workspace} scope={scope} key={mode+scope}/></Suspense>}/>
        <Route path="/goals" element={<Suspense fallback={<p role="status">…</p>}><Goals cards={preferences.goalCards} view={preferences.goalView} changeView={goalView=>update({goalView})} selectScope={period=>update({period})} weekStart={preferences.weekStart} boards={boards} key={mode + scope} scope={scope} store={goals} categories={categories} challenges={challenges}/></Suspense>}/>
        <Route path="/challenges" element={<Suspense fallback={<p role="status">…</p>}><Challenges cards={preferences.challengeCards} view={preferences.challengeView} changeView={challengeView=>update({challengeView})} weekStart={preferences.weekStart} key={mode + scope} scope={scope} store={challenges} categories={categories} goals={goals}/></Suspense>}/>
        <Route path="/vision-board" element={<Suspense fallback={<p role="status">…</p>}>
          <VisionBoard appColors={appPalette(preferences)} key={mode + scope} scope={scope} store={boards} categories={categories} goals={goals}/>
        </Suspense>}/>
        <Route path="/settings" element={<SettingsPage exit={exit} workspace={workspace} pages={pages}/>}/>
      </Routes>
    </main>
  </div>
}

void restoreWorkspace().then(async initial => {
  await i18n.changeLanguage(initial.workspace.preferences.language)
  createRoot(document.getElementById('root')!).render(
    <StrictMode><HashRouter><Shell initial={initial}/></HashRouter></StrictMode>,
  )
})
