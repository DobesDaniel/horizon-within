import {useTranslation} from 'react-i18next'
import {customSwatches} from '../config/colors'
import {accentStyle} from './appearance'
import {colors,modules,paletteNames,moduleSwatches,defaultCustom,type Preferences} from '../domain/workspace'
export function Palette({prefs,update}:{prefs:Preferences,update:(value:Partial<Preferences>)=>void}) {
  const {t}=useTranslation()
  return <fieldset className="palettes"><legend>{t('palette')}</legend>
    <div>{([...paletteNames,'custom'] as const).map(name=>
      <label key={name}><input type="radio" name="palette" value={name} checked={prefs.palette===name}
        onChange={()=>update({palette:name})}/>{t(name)}
        <span aria-hidden="true">{moduleSwatches({...prefs,palette:name}).map((color,i)=>
          <i key={i} style={{backgroundColor:color}}/>)}</span>
      </label>)}</div>
    <h3>{t('moduleColors')}</h3>
    {prefs.palette!=='custom'&&<ul>{moduleSwatches(prefs).map((color,i)=>
      <li key={modules[i]}><i style={accentStyle(color)}/>{t(modules[i])}</li>)}</ul>}
    {prefs.palette==='custom'&&modules.map(id=><details key={id}><summary><i style={accentStyle(customSwatches[prefs.custom[id]])}/> {t(id)}</summary>
      <div className="pick">{colors.map(color=><button type="button" className="period" key={color} title={t(color)}
        aria-label={t(color)} aria-pressed={prefs.custom[id]===color} onClick={()=>update({custom:{...prefs.custom,[id]:color}})}>
        <i style={accentStyle(customSwatches[color])}/></button>)}</div>
    </details>)}
    <button className="period" type="button" onClick={()=>update({theme:'system',palette:'horizon',accent:'teal',custom:{...defaultCustom}})}>{t('resetAppearance')}</button>
  </fieldset>
}
