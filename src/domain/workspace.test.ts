import { expect, test } from 'vitest'
import { defaults, readPreferences } from './workspace'
import { createDemoStore } from '../data/preferences'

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
