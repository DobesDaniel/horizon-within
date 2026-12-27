import type { Preferences } from '../domain/workspace'

export interface PreferenceStore {
  load(): Promise<Preferences>
  update(changes: Partial<Preferences>): Promise<Preferences>
}
