import {contrastInk} from '../domain/palettes'
import {CreativeTools,Backdrop,type Tool} from './CreativeTools'
import {historyFor,saveStep,type Direction} from '../application/boardHistory'
import {Lock,LockOpen,Undo2,Redo2,WandSparkles,Dices,Palette} from 'lucide-react'
import {ask,notify,useDismiss} from './Feedback'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {useTranslation} from 'react-i18next'
import {Bold,Italic,AlignLeft,AlignCenter,AlignRight,Type,ImagePlus,Quote,StickyNote,Target,BringToFront,SendToBack} from 'lucide-react'
import type {BoardStore} from '../application/BoardStore'
import type {GoalStore} from '../application/GoalStore'
import type {CategoryStore} from '../application/PreferenceStore'
import {categoryName,type Category} from '../domain/categories'
import {localDay,progress,type Goal,type Scope} from '../domain/goals'
import {displayBody,type Upload,papers,fonts,sizes,aligns,availableBox,kinds,place,reorder,withoutItem,type VisionItem,type Board,type Box} from '../domain/vision'
import {PictureView,encodeImage,formats} from './PictureView'
import {useQuickAction} from '../application/useQuickAction'
import {ExportBoard} from './ExportBoard'
import {BoardCanvas,useCanvas} from './BoardCanvas'
import './vision.css'

type Props={appColors:string[],store:BoardStore,goals:GoalStore,categories:CategoryStore,scope:Scope}
const icons={freeText:Type,image:ImagePlus,quote:Quote,note:StickyNote,goalCard:Target}
function LayerButton({forward,label,disabled,move}:{forward:boolean,label:string,disabled:boolean,move:()=>void}){
  const [hint,show]=useState(false)
  useEffect(()=>{
    if(!hint)return
    function dismiss(e:KeyboardEvent){if(e.key==='Escape')show(false)}
    document.addEventListener('keydown',dismiss)
    return ()=>document.removeEventListener('keydown',dismiss)
  },[hint])
  return <span className="layer-button" onPointerEnter={e=>{if(e.pointerType==='mouse')show(true)}}
    onPointerLeave={()=>show(false)}>
    <button className="period" aria-label={label} disabled={disabled}
      onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))show(true)}} onBlur={()=>show(false)}
      onClick={()=>{show(false);move()}}>
      {forward?<BringToFront/>:<SendToBack/>}
    </button>
    {hint&&<span role="tooltip" ref={el=>{
      if(el)el.style.right=Math.min(0,el.parentElement!.getBoundingClientRect().right-el.offsetWidth-8)+'px'
    }}>{label}</span>}
  </span>
}

function GoalSummary({goal}:{goal:Goal}) {
  const {t,i18n}=useTranslation()
  const number=new Intl.NumberFormat(i18n.language,{maximumFractionDigits:6})
  const {status,measurement,weekly,total}=progress(goal,localDay())
  return <strong>{goal.title} · {t(status)}<br/>
    {measurement ? [measurement.current===undefined?'—':number.format(measurement.current),measurement.op,number.format(goal.target),goal.unit].join(' ')
      : weekly ? t('successfulWeeks')+' '+weekly.successful+' / '+weekly.closed : total+' / '+goal.target}
  </strong>
}

export default function VisionBoard({appColors,store,scope,goals,categories}:Props) {
  const {t}=useTranslation()
  const [board,setBoard]=useState<Board>()
  const [targets,setTargets]=useState<Goal[]>([])
  const [labels,setLabels]=useState<Category[]>([])
  const [filter,setFilter]=useState('')
  const [selected,select]=useState('')
  const [tool,setTool]=useState<Tool>()
  const [editor,setEditor]=useState<VisionItem>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [saved,setSaved]=useState(false)
  const [reload,retry]=useState(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const menu=useRef<HTMLDialogElement>(null)
  const close=useDismiss(dialog,busy)
  const canvas=useCanvas()
  const {fit}=canvas
  useEffect(()=>{
    let active=true
    Promise.all([store.load(scope),goals.all(),categories.list()]).then(([data,rows,items])=>{
      if (!active) return
      setBoard(data)
      setTargets(rows)
      setLabels(items)
      fit(Object.values(data.freeform.boxes))
    }).catch(()=>{if(active)setError('boardError')})
    return ()=>{active=false}
  // Fit only on load, preserving the camera during edits.
  },[store,goals,categories,scope,reload])
  useEffect(()=>{if(editor)dialog.current?.showModal()},[editor])

  function create(kind:VisionItem['kind'],body='') {
    setEditor({kind,id:crypto.randomUUID(),title:'',body,description:'',alt:'',category:filter,goalId:''})
  }
  useQuickAction(!!board,(action,id)=>{
    const kind=kinds.find(k=>k===action)
    if (kind) create(kind,kind==='quote'&&typeof id==='string'?id:'')
  })
  async function commit(next:Board,file?:File,id?:string,copyPicture=false,direction?:Direction,asset?:Upload) {
    if (busy||!board) return false
    setBusy(true)
    setSaved(false)
    setError('')
    try {
      let upload=file?.name ? await encodeImage(file) : asset
      if(copyPicture){
        const picture=next.items.find(item=>item.id===id)!.picture!
        const blob=await store.image(picture.id)
        if(!blob)throw Error('Missing image')
        upload={blob,picture:{...picture,id:crypto.randomUUID()}}
      }
      if (upload&&!asset) next={...next,items:next.items.map(i=>i.id===id?{...i,picture:upload.picture}:i)}
      const result=await saveStep(store,board,next,upload,direction)
      setBoard(result)
      setSaved(true)
      if(direction||tool){
        setFilter('')
        select(id??'')
        fit(Object.values(result.freeform.boxes))
        setTool(undefined)
      }else if (id!==undefined) {
        select(id)
        if (id) {
          setFilter('')
          fit(Object.values(result.freeform.boxes))
        }
        if(!id)notify()
        dialog.current?.close()
      }
      return true
    } catch (e) {setError(e instanceof Error && e.message==='imageError'?'imageError':'boardError');return false}
    finally {setBusy(false)}
  }
  const history=board&&historyFor(store,board)
  function restore(direction:Direction){
    if(board&&history?.[direction].length)void commit(board,undefined,undefined,false,direction)
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(!(e.ctrlKey||e.metaKey)||e.altKey||document.querySelector('dialog[open]')||
        (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]'))return
      const k=e.key.toLowerCase()
      if(k!=='z'&&k!=='y')return
      e.preventDefault()
      if(!e.repeat)restore(k==='y'||e.shiftKey?'redo':'undo')
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editor || !board) return
    const data=new FormData(e.currentTarget)
    const field=(key:string)=>String(data.get(key)??'').trim()
    const item={...editor,showQuotes:editor.kind==='quote'?data.has('showQuotes'):undefined,
      boardTitle:data.has('boardTitle'),paper:field('paper'),ink:data.has('customInk')?field('ink'):undefined,
      font:field('font')||undefined,size:Number(field('size'))||undefined,align:field('align') as VisionItem['align'],
      bold:data.has('bold'),italic:data.has('italic'),title:field('title'),description:field('description'),category:field('category'),
      goalId:field('goalId'),alt:field('alt'),body:field('body')}
    if (item.kind==='goalCard' && !item.goalId && !item.title) return setError('needGoal')
    if ((item.kind==='note'||item.kind==='freeText'||item.kind==='quote')&&!item.body) return setError('blankCard')
    const box={x:+field('x'),y:+field('y'),width:+field('width'),height:+field('height'),angle:+field('angle')}
    const items=board.items.filter(i=>i.id!==item.id).map(i=>item.boardTitle&&i.boardTitle?{...i,boardTitle:false}:i)
    void commit(place({...board,items:[...items,item]},item.id,box),data.get('file') as File,item.id)
  }
  const problem=error && <p role="alert">{t(error)}</p>
  const swatches=[...new Set([...(board?.palette??[]),...papers,editor?.paper??''])]
  const items=new Map(board?.items.map(i=>[i.id,i]))
  const links=new Map(targets.map(g=>[g.id,g]))
  const {order,boxes}=board?.freeform ?? {order:[],boxes:{} as Record<string,Box>}
  const ids=order.filter(id=>!filter || items.get(id)?.category===filter)
  const current=items.get(selected)
  const box=editor && (boxes[editor.id] ?? availableBox(canvas.initialBox(),Object.values(boxes)))
  const options=labels.map(c=><option key={c.id} value={c.id}>{categoryName(c,t)}</option>)
  function duplicate(){
    if(!current||!board)return
    const copy={...current,boardTitle:false,locked:false,id:crypto.randomUUID()}
    const position=availableBox(boxes[current.id],Object.values(boxes))
    void commit(place({...board,items:[...board.items,copy]},copy.id,position),undefined,copy.id,!!copy.picture)
  }
  function showMenu(id:string,x:number,y:number){
    if(!menu.current||busy)return
    select(id)
    const el=menu.current
    el.showModal()
    el.style.left=Math.max(8,Math.min(x,innerWidth-el.offsetWidth-8))+'px'
    el.style.top=Math.max(8,Math.min(y,innerHeight-el.offsetHeight-8))+'px'
  }
  function toggleLock(){
    if(current&&board)void commit({...board,items:board.items.map(i=>i.id===selected?{...i,locked:!i.locked}:i)})
  }
  async function remove(){
    if(current?.locked)return
    if(board&&await ask(t('deleteCard')))void commit(withoutItem(board,selected),undefined,'')
  }
  const layer=ids.indexOf(selected)
  const destinations={layerFront:ids.length-1,raiseCard:layer+1,lowerCard:layer-1,layerBack:0}
  type LayerAction=keyof typeof destinations
  function canMove(action:LayerAction){
    const target=destinations[action]
    return !!current&&!current.locked&&layer>=0&&target!==layer&&target>=0&&target<ids.length
  }
  function move(action:LayerAction){
    if(!board||!canMove(action))return
    const target=ids[destinations[action]]
    void commit(reorder(board,selected,order.indexOf(target)))
  }
  function render(id:string) {
    const item=items.get(id)!
    const goal=links.get(item.goalId)
    const picture=item.picture ?? (item.kind==='goalCard'?goal?.cover:undefined)
    const category=labels.find(c=>c.id===item.category)
    return <span className={'vision-content '+item.kind+(item.paper||item.ink?' tinted':'')} style={{
      backgroundColor:item.paper||undefined,color:item.ink||(item.paper?contrastInk(item.paper):undefined),fontFamily:item.font,
      fontSize:item.size,textAlign:item.align,fontStyle:item.italic?'italic':undefined,fontWeight:item.bold?700:undefined}}>
      {picture && <PictureView store={store} picture={picture} alt={item.alt || goal?.title || ''}/>}
      {category && <small>{categoryName(category,t)}</small>}
      {item.title && <b>{item.title}</b>}
      {goal ? <GoalSummary goal={goal}/> : item.kind==='goalCard' && <small>{t('unlinked')}</small>}
      {item.body && <span>{displayBody(item)}</span>}
      {item.description && <small>{item.description}</small>}
    </span>
  }
  function card(id:string){
    const item=items.get(id)!
    const category=labels.find(c=>c.id===item.category)
    return {box:boxes[id],item,goal:links.get(item.goalId),category:category?categoryName(category,t):undefined}
  }
  return <section className="vision">
    {!editor && problem}
    {!editor && error && <button className="period" onClick={()=>{setBoard(undefined);setError('');select('');setFilter('');retry(reload+1)}}>{t('reloadBoard')}</button>}
    {!board && !error && <p role="status">…</p>}
    <fieldset disabled={busy || !board} className="vision-tools">
      {kinds.map(kind=>{
        const Icon=icons[kind]
        return <button key={kind} className="period" onClick={()=>create(kind)}><Icon/>{t(kind)}</button>
      })}
      <select className="period" aria-label={t('category')} value={filter} onChange={e=>{
        const value=e.target.value
        setFilter(value);select('')
        fit(order.filter(id=>!value || items.get(id)?.category===value).map(id=>boxes[id]))
      }}><option value="">{t('category')} · {t('allOptions')}</option>{options}</select>
    </fieldset>
    <fieldset disabled={busy || !board} className="vision-tools">
      <select className="period" aria-label={t('layer')} value={selected} onChange={e=>{
        select(e.target.value)
        if(e.target.value)fit([boxes[e.target.value]])
      }}>
        <option value="">{t('layer')} ({ids.length})</option>
        {ids.map((id,index)=>{
          const i=items.get(id)!
          return <option key={id} value={id}>{index+1} · {(i.title||i.body||i.alt||links.get(i.goalId)?.title||t(i.kind)).slice(0,50)}</option>
        })}
      </select>
      <button className="period" disabled={!current} title={t(current?.locked?'unlockCard':'lockCard')} aria-label={t(current?.locked?'unlockCard':'lockCard')} onClick={toggleLock}>{current?.locked?<Lock/>:<LockOpen/>}</button>
      <button className="period" disabled={!current} onClick={()=>setEditor(current)}>{t('edit')}</button>
      {(['lowerCard','raiseCard'] as const).map(action=><LayerButton key={action} forward={action==='raiseCard'}
        label={t(action)} disabled={!canMove(action)} move={()=>move(action)}/>)}
      <button className="period" disabled={!current||current.locked} onClick={remove}>{t('remove')}</button>
      <small role="status">{busy?t('boardSaving'):saved?t('boardSaved'):''}</small>
    </fieldset>
    <div className="vision-tools creative-tools">
      <button className="period" disabled={busy||!history?.undo.length} aria-label={t('historyUndo')} title={t('historyUndo')} onClick={()=>restore('undo')}><Undo2/></button>
      <button className="period" disabled={busy||!history?.redo.length} aria-label={t('redo')} title={t('redo')} onClick={()=>restore('redo')}><Redo2/></button>
      <button className="period" disabled={busy||!board?.items.some(i=>!i.locked)} onClick={()=>setTool('designBoard')}><WandSparkles/>{t('designBoard')}</button>
      <button className="period" disabled={busy||!board} onClick={()=>setTool('inspire')}><Dices/>{t('inspire')}</button>
      <button className="period" disabled={busy||!board} onClick={()=>setTool('boardBg')}><Palette/>{t('boardBg')}</button>
      <ExportBoard key={JSON.stringify(board?.freeform.output)} output={board?.freeform.output} store={store} background={board?.background} viewport={canvas.viewport} view={canvas.view} cards={ids.map(card)}/>
    </div>
    {board&&tool&&<CreativeTools appColors={appColors} tool={tool} board={board} store={store} focus={selected} initial={canvas.initialBox()} cards={order.map(card)}
      close={()=>setTool(undefined)} error={error} busy={busy} apply={(next,asset,id)=>commit(next,undefined,id,false,undefined,asset)}/>}
    <dialog ref={menu} className="card-menu" aria-label={t('moreActions')} onClick={e=>{
      if(e.target===e.currentTarget)menu.current?.close()
    }}>
      <div onClickCapture={()=>menu.current?.close()}>
        <button onClick={()=>setEditor(current)}>{t('edit')}</button>
        <button onClick={toggleLock}>{t(current?.locked?'unlockCard':'lockCard')}</button>
        <button onClick={duplicate}>{t('duplicate')}</button>
        {(['layerFront','raiseCard','lowerCard','layerBack'] as const).map(action=>
          <button key={action} disabled={!canMove(action)} onClick={()=>move(action)}>{t(action)}</button>)}
        <button disabled={current?.locked} onClick={remove}>{t('remove')}</button>
        <button onClick={()=>menu.current?.close()}>{t('close')}</button>
      </div>
    </dialog>
    <BoardCanvas backdrop={<Backdrop store={store} bg={board?.background}/>} locked={id=>!!items.get(id)?.locked} menu={showMenu} edit={id=>setEditor(items.get(id))} canvas={canvas} ids={ids} boxes={boxes} selected={selected} select={select} busy={busy}
      render={render} empty={board?t(filter?'boardFiltered':'boardEmpty'):''} save={(id,b)=>board && commit(place(board,id,b))}/>
    <dialog onCancel={close.cancel} ref={dialog} className="editor goal-editor" aria-labelledby="card-heading"
      onClose={()=>{setEditor(undefined);if(error!=='boardError')setError('')}}>
      {editor && box && <form onSubmit={submit}>
        <h2 id="card-heading">{t(editor.kind)}{close.button}</h2>
        {editor.kind!=='freeText'&&<label>{t('title')}<input name="title" maxLength={120} defaultValue={editor.title}/></label>}
        {editor.kind==='image' && <>
          <label>{t('image')}<input type="file" name="file" accept={formats} required={!editor.picture}/></label>
          <label>{t('altText')}<input name="alt" required pattern=".*\S.*" defaultValue={editor.alt}/></label>
        </>}
        {(editor.kind==='note'||editor.kind==='freeText'||editor.kind==='quote') && <label>{t('cardText')}<textarea required name="body" defaultValue={editor.body}/></label>}
        {editor.kind==='quote'&&<label><input type="checkbox" name="showQuotes" defaultChecked={editor.showQuotes!==false}/>{t('showQuotes')}</label>}
        {editor.kind==='freeText'&&<label><input type="checkbox" name="boardTitle" defaultChecked={editor.boardTitle}/>{t('asTitle')}
          {board?.items.some(i=>i.boardTitle&&i.id!==editor.id)&&<small>{t('titleHint')}</small>}</label>}
        {editor.kind!=='freeText'&&<fieldset className="papers"><legend>{t('paper')}</legend>{swatches.map(color=>
          <label key={color} style={{backgroundColor:color||'var(--surface)'}}><input type="radio" name="paper" value={color}
          onChange={e=>{
            const form=e.currentTarget.form!
            const toggle=form.elements.namedItem('customInk') as HTMLInputElement
            if(color&&toggle.checked){
              const input=form.elements.namedItem('ink') as HTMLInputElement
              input.value=contrastInk(color)
            }
          }}
          aria-label={papers.includes(color)?t('paper'+papers.indexOf(color)):color} defaultChecked={color===(editor.paper||'')}/></label>)}</fieldset>}
        <details className="more typography" open={editor.kind==='freeText'}><summary>{t('typography')}</summary>
          <div className="horizon-row">
            <label>{t('font')}<select name="font" defaultValue={editor.font??(editor.kind==='quote'?'Georgia':'Segoe UI')}>
              {fonts.map(f=><option key={f} style={{fontFamily:f}}>{f}</option>)}</select></label>
            <label>{t('textSize')}<select name="size" defaultValue={editor.size??(editor.kind==='freeText'?36:editor.kind==='quote'?24:16)}>
              {sizes.map((n,i)=><option key={n} value={n}>{['S','M','L','XL'][i]}</option>)}</select></label>
          </div>
          <div className="format-strip">
            {(['bold','italic'] as const).map((key,i)=>{
              const Icon=i?Italic:Bold
              return <label key={key} title={t(key)}><input type="checkbox" name={key} aria-label={t(key)}
                defaultChecked={editor[key]??(key==='italic'&&editor.kind==='quote')}/><Icon/></label>
            })}
            {aligns.map((value,i)=>{
              const Icon=[AlignLeft,AlignCenter,AlignRight][i]
              return <label key={value} title={t(value)}><input type="radio" name="align" value={value}
                aria-label={t(value)} defaultChecked={value===(editor.align??(editor.kind==='quote'?'center':'left'))}/><Icon/></label>
            })}
            <label title={t('ink')}><input type="checkbox" name="customInk" aria-label={t('ink')} defaultChecked={!!editor.ink}/>A</label>
            <input aria-label={t('ink')} type="color" name="ink" defaultValue={editor.ink||'#142d38'} onInput={e=>{
              const toggle=e.currentTarget.form?.elements.namedItem('customInk') as HTMLInputElement
              toggle.checked=true
            }}/>
          </div>
        </details>
        <details className="more card-options" open={editor.kind==='goalCard'}><summary>{t('additional')}</summary>
        {editor.kind==='freeText'&&<label>{t('title')}<input name="title" maxLength={120} defaultValue={editor.title}/></label>}
        <label>{t('description')}<textarea name="description" defaultValue={editor.description}/></label>
        <label>{t('category')}<select name="category" defaultValue={editor.category}><option value="">{t('none')}</option>{options}</select></label>
        <label>{t('linkedGoal')}<select name="goalId" defaultValue={editor.goalId} required={editor.kind==='goalCard' && (!items.has(editor.id)||!!editor.goalId)}>
          <option value="">{t('none')}</option>
          {targets.map(g=><option key={g.id} value={g.id}>{g.scope==='longTerm'?t('longTerm'):g.scope} · {g.title}</option>)}
        </select></label>
        {editor.kind==='goalCard' && !targets.length && <small>{t('needGoal')}</small>}
        </details>
        {editor.locked&&<small>{t('lockHint')}</small>}
        <details><summary>{t('layoutBox')}</summary>
          <div className="vision-fields">{(['x','y','width','height','angle'] as const).map(key=>
            <label key={key}>{key.length===1?key.toUpperCase():t(key==='angle'?key:key+'Box')}
              <input type="number" readOnly={editor.locked} name={key} required defaultValue={box[key]}
                min={{x:-10000,y:-10000,width:160,height:120,angle:-180}[key]}
                max={{x:10000,y:10000,width:1600,height:1600,angle:180}[key]}/>
            </label>)}</div>
        </details>
        {problem}
        <button className="primary" disabled={busy}>{t(busy?'boardSaving':'save')}</button>
        <button type="button" disabled={busy} onClick={close.dismiss}>{t('cancel')}</button>
      </form>}
    </dialog>
  </section>
}
