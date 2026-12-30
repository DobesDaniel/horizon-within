import type { Scope } from '../domain/goals'
import type { Board, Upload } from '../domain/vision'

export interface BoardStore {
  load(scope:Scope): Promise<Board>
  save(board:Board, upload?:Upload|Upload[]): Promise<Board>
  image(id:string): Promise<Blob | undefined>
}
