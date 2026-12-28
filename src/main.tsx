import { StrictMode, lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import { ArrowUpRight, Flag, Images, LayoutGrid, Monitor, Moon, Settings, Sunrise, Sun, Target } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { branding } from './config/branding'
import { ChoiceGroup } from './components/ChoiceGroup'
import i18n from './i18n'
import { restoreWorkspace, useWorkspace } from './application/useWorkspace'
import { accents, themes } from './domain/workspace'
import { Categories } from './components/Categories'
import { Challenges } from './components/Challenges'
import { PeriodPicker } from './components/PeriodPicker'
import './style.css'

const Goals = lazy(async () => ({default:(await import('./components/Goals')).Goals}))
const VisionBoard = lazy(() => import('./components/VisionBoard'))

const modules = [
  { id: 'vision-board', short: 'board', icon: Images, hint: 'visionHint' },
  { id: 'goals', short: 'targets', icon: Target, hint: 'goalHint' },
  { id: 'challenges', short: 'trials', icon: Flag, hint: 'challengeHint' },
]
const pages = [
  { id: 'dashboard', short: 'home', icon: LayoutGrid },
  ...modules,
  { id: 'settings', short: 'settings', icon: Settings },
]
const themeIcons = { system: Monitor, light: Sun, dark: Moon }

function Dashboard() {
  const { t } = useTranslation()
  return <>
    <section className="hero">
      <p>{t('intro')}</p>
      <h2>{branding.tagline}</h2>
    </section>
    <h2 className="section-title">{t('explore')}</h2>
    <div className="cards">
      {modules.map(({ id, icon: Icon, hint }) =>
        <Link key={id} to={'/' + id} className="panel card">
          <div className="flex items-center justify-between"><span className="tile"><Icon /></span><ArrowUpRight size={19}/></div>
          <h3>{t(id)}</h3><p>{t(hint)}</p>
        </Link>)}
    </div>
  </>
}

function Shell({ initial }: { initial: Awaited<ReturnType<typeof restoreWorkspace>> }) {
  const { t } = useTranslation()
  const { mode, preferences, update, switchMode, error, busy, resetDemo, boards, categories, goals, challenges } = useWorkspace(initial)
  const scope = preferences.period === 'current' ? new Date().getFullYear() : preferences.period
  const { theme, accent, language } = preferences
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
  return <div className="shell" data-theme={theme} data-accent={accent}>
    <button className="skip" onClick={() => document.getElementById('content')?.focus()}>{t('skip')}</button>
    <aside>
      <Link to="/dashboard" className="brand" aria-label={branding.name}><Sunrise size={30}/><span>{branding.name}</span></Link>
      <nav aria-label={t('navigation')}>
        {pages.map(({id, short, icon: Icon}) =>
          <NavLink key={id} to={'/' + id}>
            <Icon size={20}/><span className="full">{t(id)}</span><span className="brief">{t(short)}</span>
          </NavLink>)}
      </nav>
    </aside>
    <main id="content" tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto">{page && t(page.id)}</h1>
        <PeriodPicker key={mode} period={preferences.period} busy={busy} select={period => update({period})}/>
        <Link className="badge" to="/settings">{t(mode)}</Link>
      </header>
      {error && <p role="alert" className="panel mb-4">{t(error)}</p>}
      <Routes>
        <Route path="/dashboard" element={<Dashboard/>}/>
        <Route path="/goals" element={<Suspense fallback={<p role="status">…</p>}><Goals boards={boards} key={mode + scope} scope={scope} store={goals} categories={categories} challenges={challenges}/></Suspense>}/>
        <Route path="/challenges" element={<Challenges key={mode + scope} scope={scope} store={challenges} categories={categories} goals={goals}/>}/>
        <Route path="/vision-board" element={<Suspense fallback={<p role="status">…</p>}>
          <VisionBoard key={mode + scope} scope={scope} store={boards} categories={categories} goals={goals}/>
        </Suspense>}/>
        <Route path="/settings" element={<section className="panel preferences" aria-busy={busy}>
          <div className="workspace">
            <h2 className="font-semibold">{t('workspace')} · {t(mode)}</h2>
            <p>{t(mode === 'demo' ? 'temporary' : 'localInfo')}</p>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy} onClick={() => switchMode(mode === 'demo' ? 'local' : 'demo')}>
                {t(mode === 'demo' ? 'useLocal' : 'useDemo')}
              </button>
              {mode === 'demo' && <button disabled={busy} onClick={() => {
                if (window.confirm(t('confirmReset'))) resetDemo()
              }}>{t('resetDemo')}</button>}
            </div>
          </div>
          <label>{t('language')}
            <select value={language} onChange={event => void update({language: event.target.value === 'cs' ? 'cs' : 'en'})}>
              <option value="en">English</option><option value="cs">Čeština</option>
            </select>
          </label>
          <ChoiceGroup name="theme" legend={t('theme')} value={theme} onChange={theme => update({theme})}
            options={themes.map(id => {
              const Icon = themeIcons[id]
              return { id, label: t(id), icon: <Icon size={19} aria-hidden/> }
            })}/>
          <ChoiceGroup name="accent" legend={t('accent')} value={accent} onChange={accent => update({accent})}
            options={accents.map(id => ({
              id, label: t(id), icon: <span className="swatch" data-accent={id}/>,
            }))}/>
          <Categories key={mode} store={categories}/>
        </section>}/>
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
