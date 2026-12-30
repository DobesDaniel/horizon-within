import type {CSSProperties} from 'react'
import {customSwatches} from '../config/colors'
import {accentPair} from '../domain/palettes'
import {moduleSwatches,modules,type Preferences} from '../domain/workspace'

export function accentStyle(color:string){
  const [light,dark]=accentPair(color)
  return {'--accent':'light-dark('+light+','+dark+')'} as CSSProperties
}

export function moduleStyle(prefs:Preferences,id:typeof modules[number]){
  return accentStyle(moduleSwatches(prefs)[modules.indexOf(id)])
}

export function categoryStyle(color:keyof typeof customSwatches){
  return accentStyle(customSwatches[color])
}
