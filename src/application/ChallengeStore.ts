import type { Challenge } from '../domain/challenges'

export interface ChallengeStore {
  list(): Promise<Challenge[]>
  save(item: Challenge): Promise<void>
  remove(item: Challenge): Promise<void>
}
