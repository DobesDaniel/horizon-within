import {branding} from '../config/branding'
import type {AppBackground} from '../domain/workspace'

export function WaveBackground({variant,dashboard=false,preview=false}:{
  variant:AppBackground,dashboard?:boolean,preview?:boolean
}){
  if(variant==='plain'&&!preview)return null
  const waves=branding.waves
  const opacity=waves.opacity[variant]*(dashboard?waves.dashboardFactor:1)
  return <div aria-hidden="true" className={preview?'wave-preview':'app-waves'} data-background={variant}>
    {variant!=='plain'&&<svg viewBox={waves.viewBox} preserveAspectRatio="none" focusable="false">
      {waves.paths.map(path=><path key={path} d={path} fill="var(--accent)" opacity={opacity}/>)}
    </svg>}
  </div>
}
