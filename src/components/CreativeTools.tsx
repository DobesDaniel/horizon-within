import {useEffect,useMemo,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {ChevronLeft,ChevronRight,Shuffle,X} from 'lucide-react'
import {bounds,render,type Card} from '../application/boardExport'
import type {BoardStore} from '../application/BoardStore'
import {design,initialDesign,layouts} from '../domain/design'
import {quotes,quoteCard,drawQuote,randomQuoteStyle,topics} from '../domain/inspiration'
import {availableBox,validOutput,type Output,type Board,type Box,type Upload,type Background} from '../domain/vision'
import {encodeImage,formats,PictureView} from './PictureView'

type Props={board:Board,store:BoardStore,cards:Card[],focus:string,initial:Box,close:()=>void,
  apply:(next:Board,upload?:Upload,selected?:string)=>Promise<boolean>,busy:boolean,error:string}

export function Backdrop({bg,store}:{bg?:Background,store:BoardStore}){
  if(!bg)return null
  return <div className="board-backdrop" style={{background:bg.kind==='solid'?bg.color:bg.kind==='gradient'?
    'linear-gradient(to bottom right,'+bg.color+','+bg.end+')':undefined}}>
    {bg.kind==='image'&&<PictureView store={store} picture={bg.picture} alt=""/>}
  </div>
}

function DesignPanel({board,cards,store,focus,apply,busy}:Props){
  const {t}=useTranslation()
  const [options,set]=useState({...initialDesign,focus})
  const [preset,pick]=useState<Output['preset']|'boardRatio'>('boardRatio')
  const [custom,resize]=useState([1920,1080])
  const [index,show]=useState(0)
  const [batch,shuffle]=useState(0)
  const rect=bounds(cards)
  const [width,height]=preset==='printA4'?[2480,3508]:preset==='phone'?[1440,2560]:preset==='desktop'?[3840,2160]:custom
  const output:Output|undefined=preset==='boardRatio'?undefined:{preset,width,height}
  const ratio=output?width/height:rect.width/rect.height
  const valid=!output||validOutput(output)
  const draft=useMemo(()=>valid?design(board,{...options,ratio,variant:batch*5+index}):null,[board,options,ratio,batch,index,valid])
  const previewRef=useRef<HTMLDivElement>(null)
  const [ready,setReady]=useState<Board>()
  const [failed,setFailed]=useState<Board>()
  useEffect(()=>{
    const el=previewRef.current
    if(!draft||!el)return
    let active=true
    const map=new Map(draft.items.map(item=>[item.id,item]))
    const preview=cards.map(card=>({...card,item:map.get(card.item.id)!,box:draft.freeform.boxes[card.item.id]}))
    const width=Math.max(1,Math.round(1100*Math.min(1,ratio)))
    const height=Math.max(1,Math.round(1100*Math.min(1,1/ratio)))
    void render(preview,store,width,height,10,bounds(preview),'#f4f6f7',true,t,draft.background).then(canvas=>{
      if(active){el.replaceChildren(canvas);setReady(draft)}
    }).catch(()=>{if(active)setFailed(draft)})
    return ()=>{active=false}
  },[draft,cards,store,ratio,t])
  const choices=cards.filter(c=>!c.item.locked&&!c.item.boardTitle)
  return <>
    <div className="layout-tabs">{layouts.map(layout=><button key={layout} aria-pressed={layout===options.layout}
      onClick={()=>{set({...options,layout,rotate:layout==='collage',overlap:layout==='collage'});show(0)}}>{t(layout)}</button>)}</div>
    <div className="creative-fields">
      <label>{t('ratioLabel')}<select value={preset} onChange={e=>pick(e.target.value as typeof preset)}>
        {['boardRatio','printA4','desktop','phone','custom'].map(key=><option key={key} value={key}>{t(key)}</option>)}
      </select></label>
      {options.layout==='focusLayout'&&<label>{t('mainCard')}<select value={choices.some(c=>c.item.id===options.focus)?options.focus:''}
        onChange={e=>set({...options,focus:e.target.value})}><option value="">{t('autoPick')}</option>
        {choices.map(({item,goal})=><option key={item.id} value={item.id}>{(item.title||item.body||item.alt||goal?.title||t(item.kind)).slice(0,48)}</option>)}
      </select></label>}
    </div>
    {preset==='custom'&&<div className="creative-fields">{custom.map((v,i)=><label key={i}>{t(i?'heightBox':'widthBox')}
      <input type="number" min="64" max="8192" value={v||''} onChange={e=>resize(custom.map((n,j)=>i===j?Number(e.target.value):n))}/></label>)}</div>}
    <div className="layout-preview" ref={previewRef} role="img" aria-label={t('preview')} hidden={!draft||ready!==draft}/>
    {(!draft||ready!==draft)&&<small role="status">{!valid?t('limitSize'):!draft?t('noSpace'):failed===draft?t('exportFailed'):'…'}</small>}
    <div className="creative-fields pager">
      <button aria-label={t('prevDesign')} onClick={()=>show((index+4)%5)}><ChevronLeft/></button>
      <span aria-live="polite">{index+1} / 5</span>
      <button aria-label={t('nextDesign')} onClick={()=>show((index+1)%5)}><ChevronRight/></button>
      <button onClick={()=>{shuffle(batch+1);show(0)}}><Shuffle size={16}/>{t('shuffle')}</button>
    </div>
    <small>{t('designHint')}</small>
    <details className="more"><summary>{t('additional')}</summary>
      {(['keepColors','keepText','resize','rotate','overlap'] as const).map(key=><label key={key}>
        <input type="checkbox" checked={options[key]} onChange={e=>set({...options,[key]:e.target.checked})}/>
        {t(key==='resize'?'resizeCards':key==='rotate'?'rotateCards':key==='overlap'?'overlapPhotos':key)}</label>)}
    </details>
    <button className="primary" disabled={busy||!draft||ready!==draft} onClick={()=>draft&&apply({...draft,freeform:{...draft.freeform,output}})}>{t('applyLayout')}</button>
  </>
}

function InspirePanel({board,initial,apply,busy}:Props){
  const {t,i18n}=useTranslation()
  const [topic,choose]=useState('')
  const [language,translate]=useState(i18n.language==='cs'?1:0)
  const [number,pick]=useState(()=>drawQuote(''))
  const [appearance,setAppearance]=useState(()=>randomQuoteStyle())
  const [edited,edit]=useState<string>()
  const body=edited??quotes[number].text[language]
  const item=quoteCard(body.trim(),appearance,'preview')
  function next(value:string){
    choose(value);pick(drawQuote(value));edit(undefined)
  }
  function add(){
    const id=crypto.randomUUID()
    const width=Math.max(410,Math.ceil(Math.sqrt(item.body.length)*appearance.size*1.25))
    const columns=Math.floor((width-36)/(appearance.size*0.68))
    const lines=('“'+item.body+'”').split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/columns)),0)
    const box=availableBox({...initial,width,height:Math.min(1600,Math.max(220,Math.ceil((lines+1)*appearance.size*1.5)+40))},Object.values(board.freeform.boxes))
    void apply({...board,items:[...board.items,{...item,id}],freeform:{...board.freeform,order:[...board.freeform.order,id],boxes:{...board.freeform.boxes,[id]:box}}},undefined,id)
  }
  return <>
    <div className="creative-fields">
      <label>{t('category')}<select value={topic} onChange={e=>next(e.target.value)}>
        <option value="">{t('anyTopic')}</option>{topics.map(key=><option key={key} value={key}>{t(key)}</option>)}</select></label>
      <label>{t('quoteLanguage')}<select value={language} onChange={e=>{translate(Number(e.target.value));edit(undefined)}}>
        <option value="0">English</option><option value="1">Čeština</option></select></label>
    </div>
    <div className="inspiration" style={{background:item.paper||'transparent',color:item.ink,fontFamily:item.font,
      fontWeight:item.bold?700:400,fontStyle:item.italic?'italic':'normal',fontSize:item.size,textAlign:item.align,justifyItems:'stretch'}}>{'“'+body+'”'}</div>
    <div className="creative-fields">
      <button onClick={()=>next(topic)}>{t('newQuote')}</button>
      <button onClick={()=>setAppearance(randomQuoteStyle(appearance.paper))}>{t('newStyle')}</button>
    </div>
    <details className="more"><summary>{t('editQuote')}</summary><textarea aria-label={t('cardText')} maxLength={300} value={body} onChange={e=>edit(e.target.value)}/></details>
    <button className="primary" disabled={busy||!item.body} onClick={add}>{t('addBoard')}</button>
  </>
}

function BackgroundPanel({board,store,apply,busy}:Props){
  const {t}=useTranslation()
  const bg=board.background
  const [kind,pick]=useState<string>(bg?.kind??'default')
  const [color,start]=useState(bg&&bg.kind!=='image'?bg.color:'#d9f3e5')
  const [end,stop]=useState(bg?.kind==='gradient'?bg.end:'#ddeeff')
  const [upload,set]=useState<Upload>()
  const [loading,wait]=useState(false)
  const [error,fail]=useState(false)
  const picture=upload?.picture??(bg?.kind==='image'?bg.picture:undefined)
  const background:Background|undefined=kind==='image'&&picture?{kind,picture}:kind==='solid'?{kind,color}:kind==='gradient'?{kind,color,end}:undefined
  const source=useMemo(()=>upload?{...store,image:async()=>upload.blob}:store,[store,upload])
  return <>
    <div className="layout-tabs">{['default','solid','gradient','image'].map((value,i)=>
      <button key={value} aria-pressed={value===kind} onClick={()=>pick(value)}>{t(['bgDefault','solid','gradient','bgImage'][i])}</button>)}</div>
    <div className="bg-preview"><Backdrop bg={background} store={source}/></div>
    {(kind==='solid'||kind==='gradient')&&<div className="creative-fields">
      <label>{t('startColor')}<input type="color" value={color} onChange={e=>start(e.target.value)}/></label>
      {kind==='gradient'&&<label>{t('endColor')}<input type="color" value={end} onChange={e=>stop(e.target.value)}/></label>}
    </div>}
    {kind==='image'&&<label>{t('bgImage')}<input type="file" accept={formats} disabled={loading} onChange={async e=>{
      const file=e.target.files?.[0]
      if(!file)return
      wait(true);fail(false)
      try{set(await encodeImage(file))}catch{fail(true)}finally{wait(false)}
    }}/></label>}
    {kind==='image'&&error&&<p role="alert">{t('imageError')}</p>}
    <button className="primary" disabled={busy||loading||(kind==='image'&&(!picture||error))}
      onClick={()=>apply({...board,background},kind==='image'?upload:undefined)}>{t('save')}</button>
  </>
}

export type Tool='designBoard'|'inspire'|'boardBg'
export function CreativeTools(props:Props&{tool:Tool}){
  const {t}=useTranslation()
  const modal=useRef<HTMLDialogElement>(null)
  useEffect(()=>{modal.current?.showModal()},[])
  const Panel={designBoard:DesignPanel,inspire:InspirePanel,boardBg:BackgroundPanel}[props.tool]
  return <dialog className={"editor creative "+props.tool} ref={modal} aria-labelledby="creative-heading" onCancel={e=>{e.preventDefault();if(!props.busy)props.close()}}>
    <h2 id="creative-heading">{t(props.tool)}<button aria-label={t('closeWindow')} disabled={props.busy} onClick={props.close}><X/></button></h2>
    <fieldset disabled={props.busy}><Panel {...props}/></fieldset>
    {props.error&&<p role="alert">{t(props.error)}</p>}
    <button disabled={props.busy} onClick={props.close}>{t('cancel')}</button>
  </dialog>
}
