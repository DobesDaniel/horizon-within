import type Dexie from 'dexie'
import type { BoardStore } from '../application/BoardStore'
import type { Board, Picture, Upload } from '../domain/vision'
import { emptyBoard, validateBoard } from '../domain/vision'
import type { Goal, Scope } from '../domain/goals'

// Each image has exactly one owner. Replacements always use a fresh ID.
export function imageChange(before:Picture[],after:Picture[],upload?:Upload) {
  const previous = new Set(before.map(p => p.id))
  const ids = new Set(after.map(p => p.id))
  const added = after.filter(p => !previous.has(p.id))
  if (ids.size !== after.length || added.length !== (upload ? 1 : 0) ||
      (upload && (added[0].id !== upload.picture.id || added[0].bytes !== upload.blob.size))) {
    throw new Error('Invalid image reference')
  }
  return [...previous].filter(id => !ids.has(id))
}

const pictures = (board?:Board) => board?.items.flatMap(item => item.picture ? [item.picture] : []) ?? []
function prepare(board:Board, old:Board|undefined, upload?:Upload) {
  if (board.revision !== (old?.revision ?? 0) || !validateBoard(board)) throw new Error('Invalid or stale board')
  return {next:{...board,revision:board.revision+1}, removed:imageChange(pictures(old),pictures(board),upload)}
}

export function detachItemLinks(board:Board,kind:'goalId'|'category',id:string,title='') {
  let changed = false
  for (const item of board.items) {
    if (item[kind] !== id) continue
    changed = true
    item[kind] = ''
    if (kind === 'goalId' && item.kind === 'goalCard' && !item.title) item.title = title
  }
  if (changed) board.revision++
}

export function localBoardStorage(db:Dexie) {
  const boards = db.table<Board,Scope>('boards')
  const images = db.table<Blob,string>('images')
  const store: BoardStore = {
    image:id => images.get(id),
    load:async scope => await boards.get(scope) ?? emptyBoard(scope),
    save:(board,upload) => db.transaction('rw',[boards,images,db.table('goals'),db.table('categories')],async () => {
      const {next,removed} = prepare(board,await boards.get(board.scope),upload)
      for (const id of new Set(board.items.map(i => i.goalId).filter(Boolean))) {
        if (!await db.table('goals').get(id)) throw new Error('Missing goal')
      }
      for (const id of new Set(board.items.map(i => i.category).filter(Boolean))) {
        if (!await db.table('categories').get(id)) throw new Error('Missing category')
      }
      if (upload) await images.add(upload.blob,upload.picture.id)
      await images.bulkDelete(removed)
      await boards.put(next)
      return next
    }),
  }
  return {boards,images,store}
}

export function demoBoardStorage(goals:Map<string,Goal>, categories:Map<string,unknown>) {
  const boards = new Map<Scope,Board>()
  const images = new Map<string,Blob>()
  const store:BoardStore = {
    async image(id) { return images.get(id) },
    async load(scope) { return structuredClone(boards.get(scope) ?? emptyBoard(scope)) },
    async save(board,upload) {
      const {next,removed} = prepare(board,boards.get(board.scope),upload)
      if (board.items.some(i => (i.goalId && !goals.has(i.goalId)) || (i.category && !categories.has(i.category)))) {
        throw new Error('Missing link')
      }
      if (upload) {
        if (images.has(upload.picture.id)) throw new Error('Duplicate image')
        images.set(upload.picture.id,upload.blob)
      }
      removed.forEach(id => images.delete(id))
      boards.set(board.scope,structuredClone(next))
      return next
    },
  }
  return {boards,images,store}
}
