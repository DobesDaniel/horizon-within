import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Download,HardDrive,Trash2} from 'lucide-react'
import {snapshot,replaceLocal} from '../data/backup'
import {blankSnapshot,decodeBackup,encodeBackup,summary,type Snapshot} from '../domain/backup'
import {branding} from '../config/branding'
import {localDay} from '../domain/goals'
import {driveSync} from '../application/driveSync'

type Review={before:Snapshot,next:Snapshot,erase:boolean}
export function Counts({value}:{value:ReturnType<typeof summary>}) {
  const {t}=useTranslation()
  return <dl className="storage-counts">{[
    ['goals',value.goals],['challenges',value.challenges],['backupBoards',value.boards],
    ['categories',value.categories],['backupImages',value.images],
  ].map(([label,count])=><div key={label}><dt>{t(String(label))}</dt><dd>{count}</dd></div>)}</dl>
}
export default function BackupPanel({refresh,disabled}:{refresh:()=>Promise<void>,disabled:boolean}) {
  const {t,i18n}=useTranslation()
  const [counts,setCounts]=useState<ReturnType<typeof summary>>()
  const [estimate,setEstimate]=useState<StorageEstimate>()
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [review,setReview]=useState<Review>()
  const [confirmed,confirm]=useState(false)
  const [reload,setReload]=useState(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const size=(n:number)=>new Intl.NumberFormat(i18n.language,{maximumFractionDigits:2}).format(n/1048576)+' MiB'
  useEffect(()=>{
    let current=true
    snapshot().then(data=>{if(current)setCounts(summary(data))}).catch(()=>{if(current)setError('backupFailed')})
    navigator.storage?.estimate?.().then(info=>{if(current)setEstimate(info)}).catch(()=>undefined)
    return ()=>{current=false}
  },[reload])
  useEffect(()=>{if(review)dialog.current?.showModal()},[review])

  async function prepare(action:'export'|'erase'|'restore',file?:File) {
    setBusy(true);setError('');setMessage('')
    try {
      const before=await snapshot()
      setCounts(summary(before))
      if(action==='export'){
        const blob=await encodeBackup(before)
        const link=document.createElement('a')
        link.href=URL.createObjectURL(blob)
        link.download=branding.name+'-'+localDay()+'.hwb'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        setMessage('backupDone')
      } else {
        const next=file?await decodeBackup(file):blankSnapshot()
        confirm(false)
        setReview({before,next,erase:action==='erase'})
      }
    } catch {setError(file?'backupInvalid':'backupFailed')}
    finally {setBusy(false)}
  }
  async function apply() {
    if(!review||busy||!confirmed)return
    setBusy(true)
    try {
      // Import and erase start a new local baseline, never an automatic upload.
      driveSync.forget()
      await replaceLocal(review.before,review.next)
      await refresh()
      setMessage(review.erase?'backupErased':'backupRestored')
      setReload(n=>n+1)
    } catch(e){setError(e instanceof Error && e.message==='changed'?'backupChanged':'backupFailed')}
    finally {dialog.current?.close();setBusy(false)}
  }
  return <section className="backup-area" aria-busy={busy}>
    <h2><HardDrive size={19}/>{t('storagePanel')}</h2>
    {counts && <><Counts value={counts}/><p>{t('imageSpace')} · {size(counts.bytes)}</p></>}
    {estimate?.quota && estimate.usage!==undefined && <div>
      <p>{t('browserSpace')} · {size(estimate.usage)} / {size(estimate.quota)}</p>
      <progress aria-label={t('browserSpace')} value={estimate.usage} max={estimate.quota}/>
    </div>}
    <p>{t('storageHint')}</p>
    <button className="period" disabled={busy} onClick={()=>{setError('');setReload(n=>n+1)}}>{t('storageRefresh')}</button>
    <h2>{t('backupPanel')}</h2>
    <p>{t('backupHint')}</p>
    <button className="period" disabled={busy||disabled} onClick={()=>prepare('export')}><Download size={18}/>{t('backupExport')}</button>
    <label>{t('backupImport')}<input type="file" accept=".hwb" disabled={busy||disabled} onChange={e=>{
      const file=e.target.files?.[0]
      e.target.value=''
      if(file)void prepare('restore',file)
    }}/></label>
    <div className="erase-zone">
      <button className="period danger" disabled={busy||disabled} onClick={()=>prepare('erase')}><Trash2 size={18}/>{t('backupDelete')}</button>
    </div>
    {error && <p role="alert">{t(error)}</p>}
    <span role="status">{busy?t('backupBusy'):message?t(message):''}</span>
    <dialog className="editor" ref={dialog} aria-labelledby="review-title" onClose={()=>setReview(undefined)}
      onCancel={e=>{if(busy)e.preventDefault()}}>
      {review && <form onSubmit={e=>{e.preventDefault();void apply()}}>
        <h2 id="review-title">{t(review.erase?'eraseTitle':'replaceTitle')}</h2>
        <p>{t(review.erase?'eraseHint':'replaceHint')}</p>
        <strong>{t('backupCurrent')}</strong><Counts value={summary(review.before)}/>
        {!review.erase && <><strong>{t('backupIncoming')}</strong><Counts value={summary(review.next)}/></>}
        <label><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>confirm(e.target.checked)}/>{t('confirmLoss')}</label>
        <button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>{t('cancel')}</button>
        <button className="danger" disabled={busy||!confirmed}>{t(busy?'backupBusy':review.erase?'eraseAction':'replaceAction')}</button>
      </form>}
    </dialog>
  </section>
}
