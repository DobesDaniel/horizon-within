import {clearHistory} from '../application/boardHistory'
import type {LocalWorkspace} from '../application/workspaceSync'
import {localBoards,db,localStore} from './preferences'
import type {Snapshot} from '../domain/backup'
import type {Category} from '../domain/categories'
import type {Goal,Scope} from '../domain/goals'
import type {Challenge} from '../domain/challenges'
import type {Board} from '../domain/vision'

const goals=db.table<Goal,string>('goals')
const challenges=db.table<Challenge,string>('challenges')
const boards=db.table<Board,Scope>('boards')
const categories=db.table<Category,string>('categories')
const preferences=db.table('preferences')
const images=db.table<Blob,string>('images')
const tables=[preferences,categories,goals,challenges,boards,images]

async function read():Promise<Snapshot> {
  const blobs=new Map<string,Blob>()
  await images.each((blob,cursor)=>{blobs.set(cursor.primaryKey,blob)})
  const rows=await goals.toArray()
  // Early Local records may omit optional display fields.
  const normalized=rows.map(g=>({...g,description:g.description??'',motivation:g.motivation??'',
    deadline:g.deadline??'',priority:g.priority??'',category:g.category??''}))
  return {preferences:await localStore.load(),goals:normalized,categories:await categories.toArray(),
    challenges:await challenges.toArray(),boards:await boards.toArray(),images:blobs}
}

export function snapshot() {
  return db.transaction('r',tables,read)
}

// Image IDs are immutable. Compare metadata and keys without decoding blobs in a transaction.
function stamp({images,...records}:Snapshot) {
  return JSON.stringify([records,[...images.keys()]])
}

function replace(before:Snapshot,next:Snapshot,readBack:boolean) {
  return db.transaction('rw',tables,async()=>{
    if(stamp(before)!==stamp(await read()))throw Error('changed')
    for(const table of tables)await table.clear()
    await preferences.add(next.preferences,'workspace')
    await categories.bulkAdd(next.categories)
    const advance=<T extends {revision:number}>(row:T,previous?:T)=>({
      ...row,revision:Math.max(row.revision,previous?.revision??0)+1,
    })
    const oldGoals=new Map(before.goals.map(g=>[g.id,g]))
    const oldChallenges=new Map(before.challenges.map(c=>[c.id,c]))
    const oldBoards=new Map(before.boards.map(b=>[b.scope,b]))
    await goals.bulkAdd(next.goals.map(g=>advance(g,oldGoals.get(g.id))))
    await challenges.bulkAdd(next.challenges.map(c=>advance(c,oldChallenges.get(c.id))))
    await boards.bulkAdd(next.boards.map(b=>advance(b,oldBoards.get(b.scope))))
    await images.bulkAdd([...next.images.values()],[...next.images.keys()])
    // Sync needs the assigned revisions. Manual restores already reload the UI.
    if(readBack)return read()
  }).then(committed=>{
    clearHistory(localBoards)
    return committed
  })
}

export function replaceLocal(before:Snapshot,next:Snapshot) {
  return replace(before,next,false)
}

export const localWorkspace:LocalWorkspace={
  snapshot,
  async replace(before,next) {
    const committed=await replace(before,next,true)
    if(!committed)throw Error('Missing committed workspace')
    return committed
  },
}
