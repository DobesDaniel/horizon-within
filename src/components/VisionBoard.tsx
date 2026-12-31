import {captureCards,pasteCards,type CardClip} from '../application/boardClipboard'
import {moved} from '../domain/cardGroup'
import {selectionInset} from '../domain/boardGeometry'
import {backdropColor,cardInk,resolveBackground,transparentCard} from '../domain/boardColors'
import {imageSample} from '../application/imageSample'
import {BoardPalette,boardSelection} from './PalettePicker'
import {CardGroup} from './CardGroup'
import {randomQuoteStyle} from '../domain/inspiration'
import {palettePaper} from '../domain/palettes'
import {CreativeTools,Backdrop,type Tool} from './CreativeTools'
import {historyFor,saveStep,type Direction} from '../application/boardHistory'
import {Lock,LockOpen,Undo2,Redo2,WandSparkles,Dices,Palette} from 'lucide-react'
import {ask,useDismiss} from './Feedback'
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
    function dismiss(e:KeyboardEvent){if(e.key==='Escape'){e.stopPropagation();show(false)}}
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
  const [selection,pick]=useState<string[]>([])
  const clipboard=useRef<{clip:CardClip,offset:number}|null>(null)
  const [multi,setMulti]=useState(false)
  const group=selection.filter(id=>board?.freeform.order.includes(id))
  const selected=group.length===1?group[0]:''
  function select(id:string){pick(id?[id]:[]);setMulti(false)}
  const palette=board&&boardSelection(board,appColors)
  const colors=palette?.colors
  const [tool,setTool]=useState<Tool>()
  const [editor,setEditor]=useState<VisionItem>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [reload,retry]=useState(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const menu=useRef<HTMLDialogElement>(null)
  const close=useDismiss(dialog,busy)
  const canvas=useCanvas()
  const {fit,viewport,view}=canvas
  const background=resolveBackground(board?.background,colors)
  const [dimensions,resize]=useState([1,1])
  const [photo,setPhoto]=useState<{id:string,pixels:ImageData}>()
  const imageId=background?.kind==='image'?background.picture.id:undefined
  useEffect(()=>{
    const el=viewport.current
    if(!el)return
    const observer=new ResizeObserver(()=>resize([el.clientWidth||1,el.clientHeight||1]))
    observer.observe(el)
    function loaded(event:Event){
      const image=event.target
      if(imageId&&image instanceof HTMLImageElement&&image.closest('.board-backdrop'))setPhoto({id:imageId,pixels:imageSample(image)})
    }
    el.addEventListener('load',loaded,true)
    return ()=>{observer.disconnect();el.removeEventListener('load',loaded,true)}
  },[viewport,imageId])
  function under(b:Box){
    const [w,h]=dimensions
    return backdropColor(background,(view.x+(b.x+b.width/2)*view.z)/w,(view.y+(b.y+b.height/2)*view.z)/h,w/h,photo?.id===imageId?photo?.pixels:undefined)
  }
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
    setEditor({kind,id:crypto.randomUUID(),title:'',body,description:'',alt:'',paper:colors&&kind!=='freeText'?palettePaper(colors).paper:undefined,category:'',goalId:''})
  }
  useQuickAction(!!board,(action,id)=>{
    const kind=kinds.find(k=>k===action)
    if (kind) create(kind,kind==='quote'&&typeof id==='string'?id:'')
  })
  async function commit(next:Board,file?:File,id?:string,copyPicture=false,direction?:Direction,asset?:Upload,files?:Upload[]) {
    if (busy||!board) return false
    setBusy(true)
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
      const result=await saveStep(store,board,next,files??upload,direction)
      setBoard(result)
      if(direction||tool){

        select(id??'')
        fit(Object.values(result.freeform.boxes))
        setTool(undefined)
      }else if (id!==undefined) {
        select(id)
        if (id) {

          fit(Object.values(result.freeform.boxes))
        }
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
      if(!board||e.defaultPrevented||e.isComposing||e.altKey||document.querySelector('dialog[open]'))return
      const target=e.target as HTMLElement
      if(target.isContentEditable||target.closest?.('input,textarea,select,[role=textbox]'))return
      const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase()
      if(!mod){
        if(k==='escape'){select('');return}
        if(busy)return
        if(k==='delete'&&group.length){
          e.preventDefault()
          if(!e.repeat)void remove()
          return
        }
        const delta:Record<string,number[]>={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}
        const focused=target.closest?.('.vision-card')?.getAttribute('data-item')
        const ids=group.length?group:focused?[focused]:[]
        if(!ids.length||!Object.hasOwn(delta,k))return
        e.preventDefault()
        const movable=ids.filter(id=>!items.get(id)?.locked&&!items.get(id)?.positionLocked)
        if(!movable.length)return
        if(!group.length)select(ids[0])
        const [dx,dy]=delta[k],step=e.shiftKey?10:1
        void commit({...board,freeform:{...board.freeform,boxes:moved(boxes,movable,dx*step,dy*step)}})
        return
      }
      if(e.shiftKey&&k!=='z')return
      if(!['a','c','x','v','d','z','y'].includes(k))return
      if(['c','x','d'].includes(k)&&!group.length)return
      if(k==='v'&&!clipboard.current)return
      e.preventDefault()
      if(busy||e.repeat)return
      if(k==='a')pick(board.freeform.order)
      else if(k==='z'||k==='y')restore(k==='y'||e.shiftKey?'redo':'undo')
      else if(k==='c'||k==='x')void copySelection(k==='x')
      else if(k==='v')void paste()
      else void duplicateGroup()
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editor || !board) return
    const data=new FormData(e.currentTarget)
    const field=(key:string)=>String(data.get(key)??'').trim()
    const item={...editor,designLocked:data.has("designLocked"),positionLocked:data.has("positionLocked"),showQuotes:editor.kind==='quote'?data.has('showQuotes'):undefined,
      boardTitle:data.has('boardTitle'),paper:field('paper')==='random'?e.currentTarget.dataset.paper:field('paper'),ink:data.has('customInk')?field('ink'):undefined,
      font:field('font')||undefined,size:Number(field('size'))||undefined,align:field('align') as VisionItem['align'],
      bold:data.has('bold'),italic:data.has('italic'),title:field('title'),description:field('description'),category:field('category'),
      goalId:field('goalId'),alt:field('alt'),body:field('body')}
    if(editor.designLocked||editor.locked){
      Object.assign(item,{paper:editor.paper,ink:editor.ink,font:editor.font,size:editor.size,bold:editor.bold,italic:editor.italic,align:editor.align})
    }
    if (item.kind==='goalCard' && !item.goalId && !item.title) return setError('needGoal')
    if ((item.kind==='note'||item.kind==='freeText'||item.kind==='quote')&&!item.body) return setError('blankCard')
    const box={x:+field('x'),y:+field('y'),width:+field('width'),height:+field('height'),angle:+field('angle')}
    const items=board.items.filter(i=>i.id!==item.id).map(i=>item.boardTitle&&i.boardTitle?{...i,boardTitle:false}:i)
    void commit(place({...board,items:[...items,item]},item.id,box),data.get('file') as File,item.id)
  }
  const problem=error && <p role="alert">{t(error)}</p>
  const [sample,setSample]=useState<Partial<VisionItem>>()
  function refresh(form:HTMLFormElement){
    const data=new FormData(form)
    const get=(name:string)=>String(data.get(name)??'')
    setSample({body:get('body')||get('title'),paper:get('paper')==='random'?form.dataset.paper:get('paper'),ink:data.has('customInk')?get('ink'):undefined,
      font:get('font'),size:+get('size'),align:get('align') as VisionItem['align'],bold:data.has('bold'),italic:data.has('italic')})
  }
  function restyle(form:HTMLFormElement,reset=false){
    if(!editor)return
    const previous=sample?.paper||editor.paper
    const style=reset?editor:{...randomQuoteStyle(previous),...(colors?.length?palettePaper(colors,previous):{})}
    const input=(key:string)=>form.elements.namedItem(key) as HTMLInputElement
    const quote=editor.kind==='quote'
    if(editor.kind!=='freeText'){
      const extra=form.querySelector<HTMLInputElement>('[data-extra]')!
      input('paper').value=style.paper||''
      if(input('paper').value!==style.paper&&style.paper){form.dataset.paper=style.paper;extra.checked=true}
    }
    input('font').value=style.font??(quote?'Georgia':'Segoe UI')
    input('size').value=String(style.size??(quote?24:editor.kind==='freeText'?36:16))
    input('align').value=style.align??(quote?'center':'left')
    input('bold').checked=!!style.bold
    input('italic').checked=style.italic??quote
    input('customInk').checked=!!style.ink&&(reset||editor.kind!=='freeText')
    input('ink').value=style.ink||'#142d38'
    refresh(form)
  }
  const example=editor?.designLocked||editor?.locked?editor:sample??editor
  const swatches=[...new Set([...(colors??[]),...papers,'transparent',editor?.paper??''])]
  const items=new Map(board?.items.map(i=>[i.id,i]))
  const links=new Map(targets.map(g=>[g.id,g]))
  const {order,boxes}=board?.freeform ?? {order:[],boxes:{} as Record<string,Box>}
  const ids=order
  const lockedSelection=group.some(id=>items.get(id)?.locked)
  async function copySelection(cut:boolean){
    if(!board||busy||!group.length||(cut&&lockedSelection))return
    setBusy(true)
    try{
      const clip=await captureCards(board,group,store,cut)
      if(cut&&!await commit(group.reduce(withoutItem,board),undefined,''))return
      clipboard.current={clip,offset:32}
    }catch{setError('boardError')}
    finally{setBusy(false)}
  }
  async function paste(source=clipboard.current){
    if(!board||!source||busy)return
    const {next,copies,files}=pasteCards(board,source.clip,source.offset)
    if(await commit(next,undefined,undefined,false,undefined,undefined,files)){
      source.offset+=32
      pick(copies)
      setMulti(false)
    }
  }
  async function duplicateGroup(){
    if(!board||busy||!group.length)return
    setBusy(true)
    try{await paste({clip:await captureCards(board,group,store),offset:32})}
    catch{setError('boardError')}
    finally{setBusy(false)}
  }
  const current=items.get(selected)
  const box=editor && (boxes[editor.id] ?? availableBox(canvas.initialBox(),Object.values(boxes)))
  const options=labels.map(c=><option key={c.id} value={c.id}>{categoryName(c,t)}</option>)
  function duplicate(){
    if(!current||!board)return
    const copy={...current,boardTitle:false,locked:false,positionLocked:false,designLocked:false,id:crypto.randomUUID()}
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
    if(current&&board)void commit({...board,items:board.items.map(i=>i.id===selected?{...i,locked:!i.locked,positionLocked:false,designLocked:false}:i)})
  }
  async function remove(){
    if(!board||!group.length||lockedSelection)return
    if(await ask(t(group.length===1?'deleteCard':'deleteGroup')))void commit(group.reduce(withoutItem,board),undefined,'')
  }
  const layer=ids.indexOf(selected)
  const destinations={layerFront:ids.length-1,raiseCard:layer+1,lowerCard:layer-1,layerBack:0}
  type LayerAction=keyof typeof destinations
  function canMove(action:LayerAction){
    const target=destinations[action]
    return !!current&&!current.locked&&!current.positionLocked&&layer>=0&&target!==layer&&target>=0&&target<ids.length
  }
  function move(action:LayerAction){
    if(!board||!canMove(action))return
    const target=ids[destinations[action]]
    void commit(reorder(board,selected,order.indexOf(target)))
  }
  function render(id:string,position:Box) {
    const item=items.get(id)!
    const goal=links.get(item.goalId)
    const picture=item.picture ?? (item.kind==='goalCard'?goal?.cover:undefined)
    const category=labels.find(c=>c.id===item.category)
    const clear=transparentCard(item)
    const ink=cardInk(item,clear?under(position):undefined)
    return <span className={'vision-content '+item.kind+(clear?' clear':'')+(ink?' tinted':'')} style={{
      textShadow:clear&&imageId&&!item.ink?'0 0 3px '+(ink==='#ffffff'?'#000a':'#fffa'):undefined,
      backgroundColor:clear?'transparent':item.paper||undefined,color:ink,fontFamily:item.font,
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
    {!editor && error && <button className="period" onClick={()=>{setBoard(undefined);setError('');select('');retry(reload+1)}}>{t('reloadBoard')}</button>}
    {!board && !error && <p role="status">…</p>}
    <fieldset disabled={busy || !board} className="vision-tools">
      {kinds.map(kind=>{
        const Icon=icons[kind]
        return <button key={kind} className="period" onClick={()=>create(kind)}><Icon/>{t(kind)}</button>
      })}
    </fieldset>
    <fieldset disabled={busy||!board} className="vision-tools card-tools">
      <select className="period" aria-label={t('layer')} value={selected} onChange={e=>{
        if(multi&&e.target.value)pick(group.includes(e.target.value)?group.filter(id=>id!==e.target.value):[...group,e.target.value])
        else select(e.target.value)
        if(!multi&&e.target.value)fit([boxes[e.target.value]],selectionInset)
      }}>
        <option value="">{t('layer')} ({ids.length})</option>
        {ids.map((id,index)=>{
          const i=items.get(id)!
          return <option key={id} value={id}>{index+1} · {(i.title||i.body||i.alt||links.get(i.goalId)?.title||t(i.kind)).slice(0,50)}</option>
        })}
      </select>
      <button className="period" aria-pressed={multi} onClick={()=>setMulti(!multi)}>{t('multiSelect')}</button>
      {multi&&<button className="period" onClick={()=>pick(order)}>{t('selectCards')}</button>}
      {board&&group.length>1&&<CardGroup board={{...board,palette:colors}} ids={group} save={b=>void commit({...b,palette:board.palette})} duplicate={duplicateGroup} clear={()=>select('')}/>}
      {current&&<>
      <button className="period" disabled={!current} title={t(current?.locked?'unlockCard':'lockCard')} aria-label={t(current?.locked?'unlockCard':'lockCard')} onClick={toggleLock}>{current?.locked?<Lock/>:<LockOpen/>}</button>
      <button className="period" disabled={!current} onClick={()=>setEditor(current)}>{t('edit')}</button>
      {(['lowerCard','raiseCard'] as const).map(action=><LayerButton key={action} forward={action==='raiseCard'}
        label={t(action)} disabled={!canMove(action)} move={()=>move(action)}/>)}
      <button className="period" disabled={!current||current.locked} onClick={remove}>{t('remove')}</button>
      <button className="period" onClick={duplicate}>{t('duplicate')}</button></>}
    </fieldset>
    <div className="vision-tools creative-tools">
      <button className="period" disabled={busy||!history?.undo.length} aria-label={t('historyUndo')} title={t('historyUndo')} onClick={()=>restore('undo')}><Undo2/></button>
      <button className="period" disabled={busy||!history?.redo.length} aria-label={t('redo')} title={t('redo')} onClick={()=>restore('redo')}><Redo2/></button>
      <button className="period" disabled={busy||!board?.items.some(i=>!i.locked)} onClick={()=>setTool('designBoard')}><WandSparkles/>{t('designBoard')}</button>
      <button className="period" disabled={busy||!board} onClick={()=>setTool('inspire')}><Dices/>{t('inspire')}</button>
      {board&&palette&&<BoardPalette appColors={appColors} selection={palette} busy={busy} save={({mode,colors})=>commit({...board,
        followPalette:mode==='appColors',palette:mode==='appColors'?undefined:colors,
        paletteKind:mode==='randomColors'||mode==='customColors'?mode:undefined,cardPalette:undefined,toolPalette:undefined})}/>}
      <button className="period" disabled={busy||!board} onClick={()=>setTool('boardBg')}><Palette/>{t('boardBg')}</button>
    </div>
    {board&&tool&&<CreativeTools appColors={appColors} tool={tool} board={{...board,background,palette:colors}} store={store} focus={selected} initial={canvas.initialBox()} cards={order.map(card)}
      close={()=>setTool(undefined)} error={error} busy={busy} apply={(next,asset,id)=>commit({...next,palette:board.palette},undefined,id,false,undefined,asset)}/>}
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
    <BoardCanvas exportControl={
      <ExportBoard key={JSON.stringify([board?.guide,board?.freeform.output])} output={board?.guide?.output??board?.freeform.output} pinned={board?.guide} pin={guide=>board&&commit({...board,guide})} store={store} background={background} viewport={canvas.viewport} view={canvas.view} cards={ids.map(card)}/>
    } group={group} multi={multi} pick={pick} saveGroup={boxes=>board&&commit({...board,freeform:{...board.freeform,boxes}})} backdrop={<Backdrop store={store} bg={background}/>} locked={id=>!!(items.get(id)?.locked||items.get(id)?.positionLocked)} menu={showMenu} edit={id=>setEditor(items.get(id))} canvas={canvas} ids={ids} boxes={boxes} selected={selected} select={select} busy={busy}
      render={render} empty={board?t('boardEmpty'):''} save={(id,b)=>board && commit(place(board,id,b))}/>
    <dialog onCancel={close.cancel} ref={dialog} className="editor goal-editor" aria-labelledby="card-heading"
      onClose={()=>{setEditor(undefined);setSample(undefined);if(error!=='boardError')setError('')}}>
      {editor && box && <form onChange={e=>refresh(e.currentTarget)} onSubmit={submit}>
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
        <fieldset className="style-fields" disabled={editor.designLocked||editor.locked}>
        {editor.kind!=='freeText'&&<fieldset className="papers"><legend>{t('paper')}</legend>{swatches.map(color=>
          <label key={color} style={{backgroundColor:color||'var(--surface)'}}><input type="radio" name="paper" value={color}
          title={color==='transparent'?t('clearPaper'):undefined}
          aria-label={color==='transparent'?t('clearPaper'):papers.includes(color)?t('paper'+papers.indexOf(color)):color} defaultChecked={color===(editor.paper||'')}/></label>)}<input hidden type="radio" data-extra name="paper" value="random"/></fieldset>}
        {example&&<div className="card-sample" aria-label={t('previewCard')} style={{background:(editor.kind==='freeText'||example.paper==='transparent'?under(box):example.paper)||'var(--surface)',color:cardInk({...editor,...example},under(box)),fontFamily:example.font??(editor.kind==='quote'?'Georgia':'Segoe UI'),fontSize:example.size??(editor.kind==='quote'?24:editor.kind==='freeText'?36:16),fontWeight:example.bold?700:400,fontStyle:(example.italic??editor.kind==='quote')?'italic':'normal',textAlign:example.align??(editor.kind==='quote'?'center':'left')}}>{example.body||example.title||t('previewCard')}</div>}
        <div className="format-strip">
          <button type="button" className="period" disabled={editor.designLocked||editor.locked} onClick={e=>restyle(e.currentTarget.form!)}>{t('randomCard')}</button>
          <button type="button" className="period" onClick={e=>restyle(e.currentTarget.form!,true)}>{t('resetCard')}</button>
        </div>
        <details className="more typography" open={editor.kind==='freeText'}><summary>{t('typography')}</summary>
          <div className="horizon-row">
            <label>{t('font')}<select name="font" defaultValue={editor.font??(editor.kind==='quote'?'Georgia':'Segoe UI')}>
              {fonts.map(f=><option key={f} style={{fontFamily:f}}>{f}</option>)}</select></label>
            <label>{t('textSize')}<select name="size" defaultValue={editor.size??(editor.kind==='freeText'?36:editor.kind==='quote'?24:16)}>
              {editor.size&&!sizes.includes(editor.size)&&<option value={editor.size}>{editor.size} px</option>}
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
            <button type="button" className="period" onClick={e=>{
              const form=e.currentTarget.form!
              ;(form.elements.namedItem('customInk') as HTMLInputElement).checked=false
              refresh(form)
            }}>{t('automaticInk')}</button>
            <input aria-label={t('ink')} type="color" name="ink" defaultValue={editor.ink||'#142d38'} onInput={e=>{
              const toggle=e.currentTarget.form?.elements.namedItem('customInk') as HTMLInputElement
              toggle.checked=true
            }}/>
          </div>
        </details>
        </fieldset>
        <details className="more card-options" open={editor.kind==='goalCard'}><summary>{t('additional')}</summary>
        {(['positionLocked','designLocked'] as const).map(key=><label key={key}><input type="checkbox" name={key} defaultChecked={editor[key]}/>{t(key)}</label>)}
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
              <input type="number" readOnly={editor.locked||editor.positionLocked} name={key} required defaultValue={box[key]}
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
