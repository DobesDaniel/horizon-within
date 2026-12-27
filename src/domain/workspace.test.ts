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
