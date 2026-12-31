import { StrictMode, lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import {Palette} from "./components/Palette"
import {Feedback,ask,notify} from "./components/Feedback"
import { CalendarDays,Flag, Images, LayoutGrid, Monitor, Moon, Settings, Sun, Target } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {localDay} from './domain/goals'
import { branding } from './config/branding'
import { ChoiceGroup } from './components/ChoiceGroup'
import i18n from './i18n'
import { restoreWorkspace, useWorkspace } from './application/useWorkspace'
import {moduleStyle} from './components/appearance'
import {ViewButtons} from './components/DashboardOptions'
import {appPalette, themes,type View} from './domain/workspace'
import { Categories } from './components/Categories'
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
const themeIcons = { system: Monitor, light: Sun, dark: Moon }

const Challenges=lazy(async()=>({default:(await import('./components/Challenges')).Challenges}))
const BackupPanel=lazy(()=>import('./components/BackupPanel'))
const DashboardOptions=lazy(async()=>({default:(await import('./components/Dashboard')).Options}))
const Dashboard=lazy(()=>import('./components/Dashboard'))

function Shell({ initial }: { initial: Awaited<ReturnType<typeof restoreWorkspace>> }) {
  const { t } = useTranslation()
  const workspace=useWorkspace(initial)
  const [generation,setGeneration]=useState(0)
  const { mode, preferences, update, switchMode, error, busy, resetDemo, boards, categories, goals, challenges } = workspace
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
  const { theme, language } = preferences
  const { pathname } = useLocation()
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
  const accent=preferences.palette==='custom'?preferences.custom[active]:preferences.palette
  return <div className="shell" data-theme={theme} data-accent={accent} style={moduleStyle(preferences,active)}>
    <Feedback/>
    <button className="skip" onClick={() => document.getElementById('content')?.focus()}>{t('skip')}</button>
    <aside>
      <Link to="/dashboard" className="brand" aria-label={branding.name}><img width={34} height={34} src={theme==='dark'?branding.darkSymbol:branding.symbol} alt=""/><span>{branding.name}</span></Link>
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
        <Link className="badge" to="/settings">{t(mode)}</Link>
      </header>
      {error && <p role="alert" className="panel mb-4">{t(error)}</p>}
      <Routes>
        <Route path="/calendar" element={<section className="panel empty"><span className="tile"><CalendarDays/></span><h2>{t('soon')}</h2></section>}/>
        <Route path="/dashboard" element={<Suspense fallback={<p role="status">…</p>}><Dashboard view={view} selectView={selectView} today={today} {...workspace} scope={scope} key={mode+scope}/></Suspense>}/>
        <Route path="/goals" element={<Suspense fallback={<p role="status">…</p>}><Goals cards={preferences.goalCards} view={preferences.goalView} changeView={goalView=>update({goalView})} selectScope={period=>update({period})} weekStart={preferences.weekStart} boards={boards} key={mode + scope} scope={scope} store={goals} categories={categories} challenges={challenges}/></Suspense>}/>
        <Route path="/challenges" element={<Suspense fallback={<p role="status">…</p>}><Challenges cards={preferences.challengeCards} view={preferences.challengeView} changeView={challengeView=>update({challengeView})} weekStart={preferences.weekStart} key={mode + scope} scope={scope} store={challenges} categories={categories} goals={goals}/></Suspense>}/>
        <Route path="/vision-board" element={<Suspense fallback={<p role="status">…</p>}>
          <VisionBoard appColors={appPalette(preferences)} key={mode + scope} scope={scope} store={boards} categories={categories} goals={goals}/>
        </Suspense>}/>
        <Route path="/settings" element={<section className="panel preferences" aria-busy={busy} inert={workspace.switching}>
          <div className="workspace">
            <h2 className="font-semibold">{t('workspace')} · {t(mode)}</h2>
            <p>{t(mode === 'demo' ? 'temporary' : 'localInfo')}</p>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy} onClick={() => switchMode(mode === 'demo' ? 'local' : 'demo')}>
                {t(mode === 'demo' ? 'useLocal' : 'useDemo')}
              </button>
              {mode === 'demo' && <button disabled={busy} onClick={async() => {
                if (await ask(t('confirmReset'),'resetDemo')) {resetDemo();notify()}
              }}>{t('resetDemo')}</button>}
            </div>
          </div>
          <h2 className="settings-title">{t('generalSettings')}</h2>
          <label>{t('language')}
            <select value={language} onChange={event => void update({language: event.target.value === 'cs' ? 'cs' : 'en'})}>
              <option value="en">English</option><option value="cs">Čeština</option>
            </select>
          </label>
          <details className="startup">
            <summary>{t('startup')} · {t(preferences.startup)}</summary>
            <fieldset disabled={busy}><legend>{t('startup')}</legend>
              {pages.map(({id})=><label key={id}><input type="radio" name="startup" value={id}
                checked={preferences.startup===id} onChange={()=>void update({startup:id as typeof preferences.startup})}/>{t(id)}</label>)}
            </fieldset>
          </details>
          <div className="startup">
            <fieldset disabled={busy}><legend>{t('weekStart')}</legend>
              {([1,0] as const).map(day=><label key={day}><input type="radio" name="weekStart"
                checked={preferences.weekStart===day} onChange={()=>void update({weekStart:day})}/>{t(day?'monday':'sunday')}</label>)}
            </fieldset>
            <p>{t('weekHint')}</p>
          </div>
          <h2 className="settings-title">{t('appearanceTitle')}</h2>
          <ChoiceGroup name="theme" legend={t('theme')} value={theme} onChange={theme => update({theme})}
            options={themes.map(id => {
              const Icon = themeIcons[id]
              return { id, label: t(id), icon: <Icon size={19} aria-hidden/> }
            })}/>
          <Palette prefs={preferences} update={update}/>
          <p>{t('layouts')} · {t('layoutInfo')}</p>
          <div className="dash"><Suspense fallback={null}><DashboardOptions {...workspace}/></Suspense></div>
          <Categories key={mode+generation} store={categories}/>
          {mode==='local'?<Suspense fallback={<p role="status">…</p>}>
            <BackupPanel disabled={busy} refresh={async()=>{await switchMode('local');setGeneration(n=>n+1)}}/>
          </Suspense>:<div><h2 className="settings-title">{t('backupPanel')}</h2><p>{t('backupLocal')}</p></div>}
          <section className="release-info" aria-labelledby="about-title">
            <h2 id="about-title" className="settings-title">{t('aboutApp')}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <img src={theme==='dark'?branding.darkSymbol:branding.symbol} alt="" width="32" height="32"/>
              <strong>{branding.name}</strong>
              <span>v{branding.version}</span>
              <span className="release-phase">{branding.phase}</span>
            </div>
            <p>{branding.tagline}</p>
            <p>{t('alphaInfo')}</p>
            <p>{t('createdBy',{author:branding.author})} · {branding.license.replaceAll('-', ' ')}</p>
            <div className="release-links">
              <a href={branding.repository} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <a href={branding.repository+'/blob/main/CHANGELOG.md'} target="_blank" rel="noopener noreferrer">{t('changesLink')} ↗</a>
              <a href={branding.repository+'/issues/new'} target="_blank" rel="noopener noreferrer">{t('issueLink')} ↗</a>
              {import.meta.env.PROD&&<a href={import.meta.env.BASE_URL+'notices.txt'} target="_blank" rel="noopener noreferrer">{t('noticesLink')} ↗</a>}
            </div>
            <small>{t('issuePrivacy')}</small>
          </section>
        </section>}/>
        <Route path="/" element={<Navigate to={'/'+preferences.startup} replace/>}/>
        <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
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
