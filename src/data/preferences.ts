import Dexie from 'dexie'
import type { GoalStore } from '../application/GoalStore'
import { localDay, validGoal, type Goal } from '../domain/goals'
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
db.version(3).stores({ goals: 'id,scope,category' })
db.on('populate', tx => tx.table('categories').bulkAdd(defaultCategories()))
const goals = db.table<Goal, string>('goals')
function detach(goal: Goal) {
  goal.category = ''
  goal.revision++
}
function checkRevision(goal: Goal, existing?: Goal) {
  if ((existing?.revision ?? 0) !== goal.revision) throw new Error('Stale goal')
}
function unlink(goal: Goal) {
  delete goal.longTermId
  goal.revision++
}
function nextGoal(goal: Goal, existing: Goal | undefined, categoryExists: boolean, parent?: Goal) {
  checkRevision(goal, existing)
  if (existing && existing.scope !== goal.scope) throw new Error('Scope cannot change')
  if (goal.longTermId && (goal.scope === 'longTerm' || parent?.scope !== 'longTerm' || goal.id === parent.id)) {
    throw new Error('Invalid long-term goal')
  }
  if (!validGoal(goal, localDay()) || !categoryExists) throw new Error('Invalid goal')
  return { ...goal, revision: goal.revision + 1 }
}
export const localGoals: GoalStore = {
  list: scope => goals.where('scope').equals(scope).toArray(),
  linkedAnnual: () => goals.filter(g => !!g.longTermId).toArray(),
  save: goal => db.transaction('rw', goals, categories, async () => {
    const linked = !goal.category || Boolean(await categories.get(goal.category))
    const parent = goal.longTermId ? await goals.get(goal.longTermId) : undefined
    await goals.put(nextGoal(goal, await goals.get(goal.id), linked, parent))
  }),
  remove: goal => db.transaction('rw', goals, async () => {
    const existing = await goals.get(goal.id)
    checkRevision(goal, existing)
    if (existing?.scope === 'longTerm') await goals.filter(g => g.longTermId === goal.id).modify(unlink)
    await goals.delete(goal.id)
  }),
}
const categories = db.table<Category, string>('categories')
export const localCategories: CategoryStore = {
  list: () => categories.toArray(),
  async save(category) { await categories.put(category) },
  remove: id => db.transaction('rw', categories, goals, async () => {
    await goals.where('category').equals(id).modify(detach)
    await categories.delete(id)
  }),
}

export function createDemoContent() {
  const records = new Map<string, Goal>()
  const items = new Map(defaultCategories().map(item => [item.id, item]))
  const categories: CategoryStore = {
    async list() { return Array.from(items.values(), item => ({ ...item })) },
    async save(item) { items.set(item.id, { ...item }) },
    async remove(id) {
      for (const goal of records.values()) if (goal.category === id) detach(goal)
      items.delete(id)
    },
  }
  const goals: GoalStore = {
    async linkedAnnual() { return structuredClone([...records.values()].filter(g => g.longTermId)) },
    async list(scope) { return structuredClone([...records.values()].filter(g => g.scope === scope)) },
    async save(goal) {
      const next = nextGoal(goal, records.get(goal.id), !goal.category || items.has(goal.category),
        goal.longTermId ? records.get(goal.longTermId) : undefined)
      records.set(goal.id, structuredClone(next))
    },
    async remove(goal) {
      checkRevision(goal, records.get(goal.id))
      for (const child of records.values()) if (child.longTermId === goal.id) unlink(child)
      records.delete(goal.id)
    },
  }
  return { categories, goals }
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
