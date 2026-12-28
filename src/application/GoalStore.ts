import type { Goal, Scope } from '../domain/goals'

export interface GoalStore {
  all(): Promise<Goal[]>
  list(scope: Scope): Promise<Goal[]>
  linkedAnnual(): Promise<Goal[]>
  save(goal: Goal): Promise<void>
  remove(goal: Goal): Promise<void>
}
