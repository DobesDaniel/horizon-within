import {customSwatches,library,moduleColors} from '../config/colors'
import {accentPair,luminance} from './palettes'
import {moduleSwatches,appPalette,modules,paletteNames} from './workspace'
import { expect, test } from 'vitest'
import { defaults, readPreferences } from './workspace'
import { createDemoStore } from '../data/preferences'

test('only calendar years and defined period choices are accepted', () => {
  for (const period of ['current', 'longTerm', 1999, 2035]) {
    expect(readPreferences({...defaults(), period}).period).toBe(period)
  }
  for (const period of [0, -1, 2027.5, 10000, '2027', null]) {
    expect(() => readPreferences({...defaults(), period})).toThrow()
  }
})

test('invalid saved preferences are rejected', () => {
  for (const value of [null, {}, { ...defaults(), language: 'cz' }, { ...defaults(), accent: 'red' }]) {
    expect(() => readPreferences(value)).toThrow()
  }
})

test('demo sessions and returned snapshots are independent', async () => {
  const demo = createDemoStore()
  const snapshot = await demo.update({ accent: 'rose' })
  snapshot.theme = 'dark'
  expect(await demo.load()).toEqual({ ...defaults(), accent: 'rose' })
  expect(await createDemoStore().load()).toEqual(defaults())
})

test('module colors keep text contrast on light, dark and tinted surfaces',()=>{
  const number=(hex:string)=>parseInt(hex.slice(1),16)
  for(const color of [...paletteNames.flatMap(moduleColors),...Object.values(customSwatches)]){
    for(const [index,accent] of accentPair(color).entries()){
      const rgb=number(accent)
      const surface=index?0x183339:0xffffff
      const wash=[16,8,0].reduce((value,shift)=>value*256+
        Math.round((rgb>>shift&255)*.09+(surface>>shift&255)*.91),0)
      for(const bg of [surface,wash,index?0x0e2329:0xeff4f2]){
        const ratio=(luminance(rgb)+.05)/(luminance(bg)+.05)
        expect(Math.max(ratio,1/ratio),color+' '+accent+' '+bg.toString(16)).toBeGreaterThanOrEqual(4.5)
      }
    }
  }
})

test('ten themes map to six modules and independent five-color board snapshots',()=>{
  expect(Object.keys(library)).toHaveLength(10)
  for(const palette of Object.keys(library)){
    const prefs=readPreferences({...defaults(),palette})
    expect(prefs.palette).toBe(palette)
    expect(moduleSwatches(prefs)).toHaveLength(modules.length)
    expect(appPalette(prefs)).toHaveLength(5)
  }
  expect(moduleSwatches(defaults())).toEqual(['#098f81','#6bd9c9','#fec23f','#34b8a7','#c5f1e3','#034f45'])
})
