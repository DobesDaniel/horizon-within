import {useState,useSyncExternalStore} from 'react'
import {useTranslation} from 'react-i18next'
import {Cloud,RefreshCw} from 'lucide-react'
import {Link} from 'react-router'
import {driveSync as sync} from '../application/driveSync'
import {ask} from './Feedback'
import {Counts} from './BackupPanel'
import './drive.css'

function useDrive(){return useSyncExternalStore(sync.subscribe,sync.get)}

export function DriveStatus(){
  const {t}=useTranslation()
  const {label,status}=useDrive()
  if(!label&&status!=='driveExpired')return null
  return <Link className="drive-status" to="/settings#data" aria-label={'Google Drive · '+t(status)}>
    <Cloud size={18}/><span>{t(status==='driveExpired'?'driveReconnect':
      ['driveCurrent','drivePending','driveBusy','driveOffline'].includes(status)?status:'driveReview')}</span>
  </Link>
}

export function DrivePanel({enter,refresh,disabled}:{enter?:()=>Promise<void>,refresh?:()=>Promise<void>,disabled:boolean}){
  const {t,i18n}=useTranslation()
  const s=useDrive()
  const [erase,setErase]=useState(false)
  const p=s.preview
  const confirm=async (direction:'download'|'upload')=>{
    const action=s.selected?'driveChoose':direction==='upload'?'driveUpload':'driveDownload'
    if(await ask(t(s.selected?'driveResolve':direction==='upload'?'drivePush':'drivePull'),action)){
      if(sync.get().preview===p)await sync.apply(direction,refresh??(async()=>{}))
    }
  }
  const disconnect=async()=>{
    if(await ask(t(erase?'driveErase':'driveForget'),'driveDisconnect')){
      await sync.disconnect(erase)
      setErase(false)
    }
  }
  return <fieldset className="drive-panel" disabled={disabled||s.busy}>
    {!enter&&<h2><Cloud size={20}/> Google Drive</h2>}
    {s.label&&<strong>{s.label}</strong>}
    {!s.label&&<button type="button" className="period" onClick={()=>void sync.connect(enter??(()=>{}))}>
      <Cloud size={19}/>{t(s.status==='driveReady'?'driveReady':s.status==='driveExpired'?'driveReconnect':'driveConnect')}
    </button>}
    {s.status!=='driveReady'&&<p role="status">{t(s.status)}</p>}
    {s.label&&!enter&&<>
      <p>{t('driveWarning')}</p>
      {s.used!==undefined&&<small>{t('driveUsage')} · {new Intl.NumberFormat(i18n.language,{maximumFractionDigits:1}).format(s.used/1000)} kB</small>}
      {s.branches?.map((row,i)=><button className="period" key={row.id} aria-pressed={s.selected===row.id}
        onClick={()=>void sync.check(row.id)}>{t('driveVersion')} {i+1} · {new Date(row.time).toLocaleString(i18n.language==='cs'?'cs-CZ':'en-GB')}</button>)}
      {p&&<div className="drive-preview">
        <strong>{t('driveLocal')}</strong><Counts value={p.local}/>
        {p.remote&&<><strong>Google Drive</strong><Counts value={p.remote}/></>}
        {s.selected?<button className="period" onClick={()=>void confirm('upload')}>{t('driveChoose')}</button>:<>
          {p.download&&<button className="period" onClick={()=>void confirm('download')}>{t('driveDownload')}</button>}
          {p.upload&&<button className="period" onClick={()=>void confirm('upload')}>{t('driveUpload')}</button>}
        </>}
      </div>}
      {sync.linked()&&s.status!=='driveAccount'&&<label><input type="checkbox" checked={s.automatic} onChange={sync.toggle}/>{t('driveAuto')}</label>}
      <div className="flex flex-wrap gap-2">
        {s.status!=='driveAccount'&&<button className="period" onClick={()=>void sync.check()}><RefreshCw size={16}/>{t('driveNow')}</button>}
        <button className="period" onClick={()=>void disconnect()}>{t('driveDisconnect')}</button>
      </div>
      {s.status!=='driveAccount'&&<label><input type="checkbox" checked={erase} onChange={e=>setErase(e.target.checked)}/>{t('driveClear')}</label>}
      <a target="_blank" rel="noopener noreferrer" href="https://myaccount.google.com/connections">{t('driveAccess')} ↗</a>
    </>}
  </fieldset>
}
