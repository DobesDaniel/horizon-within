import type { Preferences } from '../domain/workspace'
import type { Category } from '../domain/categories'

export interface CategoryStore {
  list(): Promise<Category[]>
  save(category: Category): Promise<void>
  remove(id: string): Promise<void>
}

export interface PreferenceStore {
  load(): Promise<Preferences>
  update(changes: Partial<Preferences>): Promise<Preferences>
}
