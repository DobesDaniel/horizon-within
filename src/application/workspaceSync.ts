import {decodeWorkspace,encodeWorkspace,summary,type Snapshot} from '../domain/backup'

// One adapter instance is bound to one provider account and workspace.
// Errors (including revoked access) must reject, never masquerade as absence.
export interface WorkspaceStorage {
  readonly provider:string
  readonly account:string
  readonly workspace:string
  read():Promise<{revision:string,file:Blob}|null>
  // Atomic create if expected is null, otherwise replace only that exact revision.
  // Providers without this guarantee must not expose automatic writes.
  write(file:Blob,expected:string|null):Promise<string>
}

export interface LocalWorkspace {
  snapshot():Promise<Snapshot>
  // Compare and replace in one transaction. Return the actual committed rows.
  replace(before:Snapshot,next:Snapshot):Promise<Snapshot>
}

export type Checkpoint={target:string,revision:string,localHash:string}

function targetOf(storage:WorkspaceStorage) {
  const keys=[storage.provider,storage.account,storage.workspace]
  if(keys.some(key=>!key.trim()))throw Error('Missing storage identity')
  return JSON.stringify(keys)
}

// A preview never writes. The caller retains the checkpoint only on success.
export async function previewSync(local:LocalWorkspace,storage:WorkspaceStorage,base?:Checkpoint) {
  const target=targetOf(storage)
  function checkTarget() {
    if(targetOf(storage)!==target)throw Error('Storage changed')
  }
  if(base && base.target!==target)throw Error('Storage changed')
  const before=await local.snapshot()
  const outgoing=await encodeWorkspace(before)
  checkTarget()
  const remote=await storage.read()
  checkTarget()
  if(remote && !remote.revision)throw Error('Missing revision')
  const incoming=remote && await decodeWorkspace(remote.file,before.preferences)
  checkTarget()
  const details={target,local:summary(before),remote:incoming && summary(incoming)}
  const changed=base && outgoing.hash!==base.localHash

  if(base && !remote)return {...details,action:'missing' as const}
  // A write can succeed even when the response never reaches this device.
  if(remote && incoming && remote.revision!==base?.revision &&
    (await encodeWorkspace(incoming)).hash===outgoing.hash) {
    return {...details,action:'matched' as const,checkpoint:{target,revision:remote.revision,localHash:outgoing.hash}}
  }
  if(base && remote && remote.revision!==base.revision && changed) {
    return {...details,action:'conflict' as const}
  }
  if(base && remote?.revision===base.revision && !changed) {
    return {...details,action:'current' as const}
  }

  async function upload():Promise<Checkpoint> {
    const current=await encodeWorkspace(await local.snapshot())
    checkTarget()
    if(current.hash!==outgoing.hash)throw Error('Local changed')
    const revision=await storage.write(outgoing.file,remote?.revision??null)
    checkTarget()
    if(!revision || revision===remote?.revision)throw Error('Invalid revision')
    return {target,revision,localHash:outgoing.hash}
  }

  if(!remote || !incoming || changed)return {...details,action:'upload' as const,upload}

  // Never overwrite an existing remote workspace on first connection.
  const download=async():Promise<Checkpoint>=>{
    checkTarget()
    const latest=await storage.read()
    checkTarget()
    if(latest?.revision!==remote.revision)throw Error('Remote changed')
    const committed=await local.replace(before,incoming)
    const {hash}=await encodeWorkspace(committed)
    return {target,revision:remote.revision,localHash:hash}
  }
  return {...details,action:base?'download' as const:'review' as const,download}
}
