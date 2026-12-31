import { useState } from 'react'
import { createDemoContent, createDemoStore, localCategories, localGoals, localBoards, localChallenges, localStore } from '../data/preferences'
import { defaults, type Mode, type Preferences, type Workspace } from '../domain/workspace'
import i18n from '../i18n'

const modeKey = 'horizon-within:mode'
const stores = { demo: createDemoStore(), local: localStore }
const content = { demo: createDemoContent(false), local: { boards:localBoards, categories: localCategories, goals: localGoals, challenges: localChallenges } }

export async function restoreWorkspace() {
  const demo: Workspace = { mode: 'demo', preferences: defaults() }
  try {
    if (localStorage.getItem(modeKey) === 'local') {
      const preferences = await localStore.load()
      return { workspace: { mode: 'local', preferences } as Workspace, error: '' }
    }
    return { workspace: demo, error: '' }
  } catch {
    return { workspace: demo, error: 'restoreError' }
  }
}

export function useWorkspace(initial: Awaited<ReturnType<typeof restoreWorkspace>>) {
  const [workspace, setWorkspace] = useState(initial.workspace)
  const [error, setError] = useState(initial.error)
  const [pending, setPending] = useState<'switch'|'save'|null>(null)
  const busy = pending !== null

  async function apply(mode: Mode, changes?: Partial<Preferences>) {
    if (busy) return
    setPending(mode === workspace.mode ? 'save' : 'switch')
    setError('')
    if (changes) {
      setWorkspace({ mode, preferences: { ...workspace.preferences, ...changes } })
    }
    try {
      const store = stores[mode]
      const preferences = changes ? await store.update(changes) : await store.load()
      if (mode !== workspace.mode) {
        try { localStorage.setItem(modeKey, mode) }
        catch { setError('modeError') }
      }
      if(mode==='demo')content.demo.translate?.(preferences.language==='cs')
      await i18n.changeLanguage(preferences.language)
      setWorkspace({ mode, preferences })
    } catch {
      setWorkspace(workspace)
      setError('storageError')
    } finally {
      setPending(null)
    }
  }
  function resetDemo() {
    if (busy || workspace.mode !== 'demo') return
    content.demo = createDemoContent(false)
    void apply('demo')
  }
  return { ...workspace, error, busy, switching:pending==='switch', resetDemo, ...content[workspace.mode],
    switchMode: (mode: Mode) => apply(mode),
    update: (changes: Partial<Preferences>) => apply(workspace.mode, changes) }
}
