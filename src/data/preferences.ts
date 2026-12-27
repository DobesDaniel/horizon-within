import Dexie from 'dexie'
import type { CategoryStore, PreferenceStore } from '../application/PreferenceStore'
import { defaultCategories, type Category } from '../domain/categories'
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
db.version(2).stores({ categories: 'id' }).upgrade(async tx => {
  await tx.table('preferences').toCollection().modify({ period: 'current' })
  await tx.table('categories').bulkAdd(defaultCategories())
})
db.on('populate', tx => tx.table('categories').bulkAdd(defaultCategories()))
const categories = db.table<Category, string>('categories')
export const localCategories: CategoryStore = {
  list: () => categories.toArray(),
  async save(category) { await categories.put(category) },
  remove: id => categories.delete(id),
}

export function createDemoCategories(): CategoryStore {
  const items = new Map(defaultCategories().map(item => [item.id, item]))
  return {
    async list() { return Array.from(items.values(), item => ({ ...item })) },
    async save(item) { items.set(item.id, { ...item }) },
    async remove(id) { items.delete(id) },
  }
}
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
