import Dexie from 'dexie'
import type { PreferenceStore } from '../application/PreferenceStore'
import { defaults, readPreferences, type Preferences } from '../domain/workspace'

export function createDemoStore(): PreferenceStore {
  let state = defaults()
  return {
    async load() { return { ...state } },
    async update(changes) {
      state = readPreferences({ ...state, ...changes })
      return { ...state }
    },
  }
}

const db = new Dexie('horizon-within-local', { autoOpen: true })
db.version(1).stores({ preferences: '' })
const preferences = db.table<Preferences, string>('preferences')

async function load() {
  const saved = await preferences.get('workspace')
  return saved === undefined ? defaults() : readPreferences(saved)
}

export const localStore: PreferenceStore = {
  load,
  update(changes) {
    return db.transaction('rw', preferences, async () => {
      const next = readPreferences({ ...await load(), ...changes })
      await preferences.put(next, 'workspace')
      return next
    })
  },
}
