import {useTranslation} from 'react-i18next'
import {customSwatches} from '../config/colors'
import {accentStyle} from './appearance'
import {WaveBackground} from './AppBackground'
import {backgrounds,defaultBackground,cardStyles,trackerCards,colors,modules,paletteNames,moduleSwatches,defaultCustom,type Preferences} from '../domain/workspace'
export function Palette({prefs,update}:{prefs:Preferences,update:(value:Partial<Preferences>)=>void}) {
  const {t}=useTranslation()
  return <>
  <fieldset className="background-options">
    <legend>{t('appBackground')}</legend>
    <div>{backgrounds.map(variant=>
      <label key={variant}>
        <input type="radio" name="appBackground" value={variant} checked={prefs.appBackground===variant}
          onChange={()=>update({appBackground:variant})}/>
        {t(`bg_${variant}`)}
        <WaveBackground variant={variant} preview/>
      </label>)}</div>
  </fieldset>
  <fieldset className="palettes"><legend>{t('palette')}</legend>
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
    <button className="period" type="button" onClick={()=>update({appBackground:defaultBackground,goalCards:trackerCards(),challengeCards:trackerCards(),theme:'system',palette:'horizon',accent:'teal',custom:{...defaultCustom}})}>{t('resetAppearance')}</button>
    <p>{t('resetScope')}</p>
  </fieldset>
  </>
}

export function TrackerAppearance({prefs,update,field:key}:{prefs:Preferences,update:(value:Partial<Preferences>)=>void,field:'goalCards'|'challengeCards'}) {
  const {t}=useTranslation()
  const cards=prefs[key]
  return <div className="tracker-appearance">
    <fieldset>
        <legend>{t('trackerAppearance')}</legend>
        <label>{t('trackerStyle')}
          <select name={key+'Style'} value={cards.style} onChange={event=>{
            const style=cardStyles.find(id=>id===event.target.value)
            if(style)update({[key]:{...cards,style}})
          }}>
            {cardStyles.map(id=><option key={id} value={id}>{t('tracker_'+id)}</option>)}
          </select>
        </label>
        <label>{t('trackerColor')}
          <select name={key+'Color'} value={cards.color} onChange={event=>
            update({[key]:{...cards,color:event.target.value}})}>
            <option value="module">{t('trackerModule')}</option>
            <option value="category">{t('trackerCategory')}</option>
          </select>
        </label>
      </fieldset>
    <small>{t('trackerFallback')}</small>
  </div>
}
