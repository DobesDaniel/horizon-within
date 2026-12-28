import {useTranslation} from 'react-i18next'
import {colors,modules,palettes,type Preferences} from '../domain/workspace'
export function Palette({prefs,update}:{prefs:Preferences,update:(value:Partial<Preferences>)=>void}) {
  const {t}=useTranslation()
  return <fieldset className="palettes"><legend>{t('palette')}</legend>
    <div>{(['horizon','ocean','sunset','custom'] as const).map(name=>
      <label key={name}><input type="radio" name="palette" checked={prefs.palette===name}
        onChange={()=>update({palette:name})}/>{t(name)}
        <span>{modules.map(id=><i key={id} data-accent={(name==='custom'?prefs.custom:palettes[name])[id]}/>)}</span>
      </label>)}</div>
    {prefs.palette==='custom'&&modules.map(id=><details key={id}><summary><i data-accent={prefs.custom[id]}/> {t(id)}</summary>
      <div className="pick">{colors.map(color=><button type="button" className="period" key={color} title={t(color)}
        aria-label={t(color)} aria-pressed={prefs.custom[id]===color} onClick={()=>update({custom:{...prefs.custom,[id]:color}})}>
        <i data-accent={color}/></button>)}</div>
    </details>)}
  </fieldset>
}
