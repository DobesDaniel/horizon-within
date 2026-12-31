import {lazy,Suspense} from 'react'
import {useTranslation} from 'react-i18next'
import {Monitor,Moon,Sun} from 'lucide-react'
import type {useWorkspace} from '../application/useWorkspace'
import {themes} from '../domain/workspace'
import {branding} from '../config/branding'
import {SettingsFrame} from './SettingsFrame'
import {Categories} from './Categories'
import {ChoiceGroup} from './ChoiceGroup'
import {TrackerAppearance,Palette} from './Palette'
import {ask,notify} from './Feedback'

const themeIcons = { system: Monitor, light: Sun, dark: Moon }
const BackupPanel=lazy(()=>import('./BackupPanel'))
const DashboardOptions=lazy(async()=>({default:(await import('./Dashboard')).Options}))

export function SettingsPage({workspace,pages}:{
  workspace:ReturnType<typeof useWorkspace>
  pages:readonly {id:ReturnType<typeof useWorkspace>['preferences']['startup']}[]
}) {
  const {t}=useTranslation()
  const {mode,preferences,update,busy,switchMode,resetDemo,categories}=workspace
  const {language,theme}=preferences
  return <SettingsFrame busy={busy} switching={workspace.switching} local={mode==='local'}>
    {{
      general: <>
        <div className="workspace">
          <h3 className="font-semibold">{t('workspace')} · {t(mode)}</h3>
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
        <label>{t('language')}
          <select value={language} onChange={event => void update({language: event.target.value === 'cs' ? 'cs' : 'en'})}>
            <option value="en">English</option><option value="cs">Čeština</option>
          </select>
        </label>
        <details className="startup">
          <summary>{t('startup')} · {t(preferences.startup)}</summary>
          <fieldset disabled={busy}><legend>{t('startup')}</legend>
            {pages.map(({id})=><label key={id}><input type="radio" name="startup" value={id}
              checked={preferences.startup===id} onChange={()=>void update({startup:id})}/>{t(id)}</label>)}
          </fieldset>
        </details>
        <div className="startup">
          <fieldset disabled={busy}><legend>{t('weekStart')}</legend>
            {([1,0] as const).map(day=><label key={day}><input type="radio" name="weekStart"
              checked={preferences.weekStart===day} onChange={()=>void update({weekStart:day})}/>{t(day?'monday':'sunday')}</label>)}
          </fieldset>
          <p>{t('weekHint')}</p>
        </div>
      </>,
      appearance: <>
        <ChoiceGroup name="theme" legend={t('theme')} value={theme} onChange={theme => update({theme})}
          options={themes.map(id => {
            const Icon = themeIcons[id]
            return { id, label: t(id), icon: <Icon size={19} aria-hidden/> }
          })}/>
        <Palette prefs={preferences} update={update}/>
      </>,
      categories: <Categories key={mode} store={categories}/>,
      data: <Suspense fallback={<p role="status">…</p>}>
        <BackupPanel disabled={busy} refresh={async()=>{await switchMode('local')}}/>
      </Suspense>,
      widgets: <div className="dash"><Suspense fallback={<p role="status">…</p>}><DashboardOptions {...workspace}/></Suspense></div>,
      goals: <TrackerAppearance prefs={preferences} update={update} field="goalCards"/>,
      challenges: <TrackerAppearance prefs={preferences} update={update} field="challengeCards"/>,
      about: <section className="release-info">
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
    }}
  </SettingsFrame>
}
