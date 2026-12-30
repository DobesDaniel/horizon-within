import {useTranslation} from 'react-i18next'
import {arrange,arrangements,batchStyle} from '../domain/cardGroup'
import {aligns,fonts,sizes,withoutItem,type Board} from '../domain/vision'
import {ask} from './Feedback'

export function CardGroup({board,ids,save,duplicate,clear}:{board:Board,ids:string[],save:(b:Board)=>void,duplicate:()=>void,clear:()=>void}){
  const {t}=useTranslation()
  const selected=board.items.filter(i=>ids.includes(i.id))
  const movable=selected.filter(i=>!i.locked&&!i.positionLocked).map(i=>i.id)
  const style=(patch:Parameters<typeof batchStyle>[2],step=0)=>save(batchStyle(board,ids,patch,step))
  function layout(op:Parameters<typeof arrange>[2],factor=1){
    const boxes=arrange(board.freeform.boxes,movable,op,factor)
    save({...board,freeform:{...board.freeform,boxes}})
  }
  function field(key:'font'|'size'|'align'|'bold'|'italic',values:readonly (string|number|boolean)[]){
    const common=new Set(selected.map(i=>i[key]??{
      font:i.kind==='quote'?'Georgia':'Segoe UI',size:i.kind==='quote'?24:i.kind==='freeText'?36:16,
      bold:false,italic:i.kind==='quote',align:i.kind==='quote'?'center':'left'
    }[key]))
    const label=key==='size'?'textSize':key==='align'?'textAlignment':key
    return <label>{t(label)}<select className="period" value={common.size===1?String([...common][0]):''}
      onChange={e=>{if(e.target.value)style({[key]:values.find(v=>String(v)===e.target.value)})}}>
      <option value="">{t(common.size>1?'mixedValues':'bgDefault')}</option>
      {key==='size'&&common.size===1&&selected[0].size&&!sizes.includes(selected[0].size)&&<option value={selected[0].size}>{selected[0].size} px</option>}
      {values.map(v=><option key={String(v)} value={String(v)}>{typeof v==='boolean'?t(v?'groupOn':'groupOff'):key==='align'?t(String(v)):v}</option>)}
    </select></label>
  }
  const lock=(locked:boolean)=>save({...board,items:board.items.map(i=>ids.includes(i.id)?{...i,locked,positionLocked:false,designLocked:false}:i)})
  const layer=(front:boolean)=>{
    const a=board.freeform.order.filter(id=>!movable.includes(id)),b=board.freeform.order.filter(id=>movable.includes(id))
    save({...board,freeform:{...board.freeform,order:front?[...a,...b]:[...b,...a]}})
  }
  const color=(key:'paper'|'ink')=><label>{t(key)}{new Set(selected.map(i=>i[key])).size>1&&<small>{t('mixedValues')}</small>}<input type="color" value={selected[0][key]||'#142d38'} onChange={e=>style({[key]:e.target.value})}/></label>
  return <div className="batch-panel">
    <strong>{ids.length} · {t('selectedCount')}</strong>
    {board.palette?.map((paper,i)=><button key={i} style={{background:paper}} className="swatch" aria-label={t('paper')+' '+paper} onClick={()=>style({paper})}/>)}
    {color('paper')}{color('ink')}{field('font',fonts)}
    <button className="period" aria-label={t('smallerText')} onClick={()=>style({},-1)}>A−</button>
    <button className="period" aria-label={t('largerText')} onClick={()=>style({},1)}>A+</button>
    <button className="period" onClick={()=>lock(!selected.every(i=>i.locked))}>{t(selected.every(i=>i.locked)?'unlockCard':'lockCard')}</button>
    <button className="period" onClick={clear}>{t('clearSelection')}</button>
    <details><summary className="period">{t('moreActions')}</summary><div className="batch-panel">
      {field('size',sizes)}{field('align',aligns)}{field('bold',[true,false])}{field('italic',[true,false])}
      <select aria-label={t('alignGroup')} className="period" value="" disabled={movable.length<2} onChange={e=>layout(e.target.value as typeof arrangements[number])}>
        <option value="">{t('alignGroup')}</option>{arrangements.map(a=><option value={a} key={a}>{t(a)}</option>)}
      </select>
      {[.9,1.1].map(f=><button key={f} className="period" disabled={!movable.length} onClick={()=>layout('scale',f)}>{t('resizeGroup')} {f===.9?'−10%':'+10%'}</button>)}
      <button className="period" onClick={()=>layer(true)}>{t('layerFront')}</button>
      <button className="period" onClick={()=>layer(false)}>{t('layerBack')}</button>
      <button className="period" onClick={duplicate}>{t('duplicate')}</button>
      <button className="period" disabled={selected.some(i=>i.locked)} onClick={async()=>{
        if(await ask(t('deleteGroup')))save(ids.reduce((b,id)=>withoutItem(b,id),board))
      }}>{t('remove')}</button>
    </div></details>
  </div>
}
