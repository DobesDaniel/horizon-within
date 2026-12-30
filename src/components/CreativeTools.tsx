import {derivedBackground,fixedBackground} from '../domain/boardColors'
import {designFlags,type Tone} from '../domain/vision'
import {PalettePicker,usePalette} from './PalettePicker'
import {contrastInk, palettePaper} from '../domain/palettes'
import {useEffect,useMemo,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Pencil,Shuffle,X} from 'lucide-react'
import {bounds,render,type Card} from '../application/boardExport'
import type {BoardStore} from '../application/BoardStore'
import {design,initialDesign,layouts} from '../domain/design'
import {quotes,quoteCard,drawQuote,randomQuoteStyle,topics} from '../domain/inspiration'
import {displayBody,availableBox,validOutput,type Output,type Board,type Box,type Upload,type Background} from '../domain/vision'
import {encodeImage,formats,PictureView} from './PictureView'

type Props={appColors:string[],board:Board,store:BoardStore,cards:Card[],focus:string,initial:Box,close:()=>void,
  apply:(next:Board,upload?:Upload,selected?:string)=>Promise<boolean>,busy:boolean,error:string}

export function Backdrop({bg,store}:{bg?:Background,store:BoardStore}){
  if(!bg)return null
  return <div className="board-backdrop" style={{background:bg.kind==='solid'?bg.color:bg.kind==='gradient'?
    'linear-gradient(to bottom right,'+bg.color+','+bg.end+')':undefined}}>
    {bg.kind==='image'&&<PictureView store={store} picture={bg.picture} alt=""/>}
  </div>
}

function DesignPanel({appColors,board,cards,store,focus,apply,busy}:Props){
  const {t}=useTranslation()
  const manual=!!board.background&&(board.background.kind==='image'||!board.background.auto)
  const [options,set]=useState({...initialDesign,autoFit:true,focus,positions:true,recolor:true,matchBackground:!manual,...board.designPrefs})
  const [explicit,remember]=useState({rotate:board.designPrefs?.rotate!==undefined,overlap:board.designPrefs?.overlap!==undefined})
  const prefs=Object.fromEntries(designFlags.filter(k=>k!=='rotate'&&k!=='overlap'||explicit[k]).map(k=>[k,options[k]]))
  const [preset,pick]=useState<Output['preset']|'boardRatio'>('boardRatio')
  const [custom,resize]=useState([1920,1080])
  const palette=usePalette(board.palette)
  const colors=palette.selection.colors
  const [variant,setVariant]=useState(()=>Math.floor(Math.random()*1_000_000_000))
  const rect=bounds(cards)
  const [width,height]=preset==='printA4'?[2480,3508]:preset==='phone'?[1440,2560]:preset==='desktop'?[3840,2160]:custom
  const output:Output|undefined=preset==='boardRatio'?undefined:{preset,width,height}
  const ratio=output?width/height:rect.width/rect.height
  const valid=!output||validOutput(output)
  const metrics=useMemo(()=>{
    const ctx=document.createElement('canvas').getContext('2d')!
    const details=Object.fromEntries(cards.map(({item,goal,category})=>[item.id,{
      category,goal:goal?goal.title+' · '+t('completed')+' '+goal.target+' / '+goal.target:undefined,
      image:!!(item.picture||item.kind==='goalCard'&&goal?.cover)
    }]))
    return {details,measure:(text:string,font:string)=>{ctx.font=font;return ctx.measureText(text).width}}
  },[cards,t])
  const {draft,overflow}=useMemo(()=>{
    let overflow=false
    const draft=valid?design(board,{...options,ratio,variant,palette:colors,metrics,onOverflow:()=>{overflow=true}}):null
    return {draft,overflow}
  },[board,options,ratio,variant,valid,colors,metrics])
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
  const choices=cards.filter(c=>!c.item.locked&&!c.item.positionLocked&&!c.item.boardTitle)
  const error=!valid?t('limitSize'):!draft?t('noSpace'):failed===draft?t('exportFailed'):''
  return <>
    <div className="layout-tabs">{layouts.map(layout=><button key={layout} aria-pressed={layout===options.layout}
      onClick={()=>{set({...options,layout,rotate:explicit.rotate?options.rotate:options.positions&&layout==='collage'&&options.arrangement!=='structured',overlap:explicit.overlap?options.overlap:layout==='collage'&&options.arrangement==='playful'})}}>{t(layout)}</button>)}</div>
    <div className="creative-fields">
      <label>{t('ratioLabel')}<select value={preset} onChange={e=>pick(e.target.value as typeof preset)}>
        {['boardRatio','printA4','desktop','phone','custom'].map(key=><option key={key} value={key}>{t(key)}</option>)}
      </select></label>
      <PalettePicker appColors={appColors} board={board.palette} fallback="originalColors" selection={palette.selection} onChange={palette.select}/>
      {options.layout==='collage'&&<label>{t('arrangement')}<select value={options.arrangement??'natural'} onChange={e=>{
        const arrangement=e.target.value as typeof options.arrangement
        set({...options,arrangement,rotate:explicit.rotate?options.rotate:options.positions&&arrangement!=='structured',overlap:explicit.overlap?options.overlap:arrangement==='playful'})
      }}>{['structured','natural','playful'].map(v=><option key={v} value={v}>{t(v)}</option>)}</select></label>}
      {options.layout==='focusLayout'&&<label>{t('mainCard')}<select value={choices.some(c=>c.item.id===options.focus)?options.focus:''}
        onChange={e=>set({...options,focus:e.target.value})}><option value="">{t('autoPick')}</option>
        {choices.map(({item,goal})=><option key={item.id} value={item.id}>{(item.title||item.body||item.alt||goal?.title||t(item.kind)).slice(0,48)}</option>)}
      </select></label>}
    </div>
    {preset==='custom'&&<div className="creative-fields">{custom.map((v,i)=><label key={i}>{t(i?'heightBox':'widthBox')}
      <input type="number" min="64" max="8192" value={v||''} onChange={e=>resize(custom.map((n,j)=>i===j?Number(e.target.value):n))}/></label>)}</div>}
    <div className="layout-preview" aria-busy={!error&&ready!==draft}>
      <div ref={previewRef} role="img" aria-label={t('preview')} hidden={!!error}/>
      {error&&<small role="status">{error}</small>}
    </div>
    <button className="shuffle-design" onClick={()=>{palette.refresh();setVariant(n=>n+1)}}><Shuffle size={16}/>{t('shuffle')}</button>
    <small>{t('designHint')}</small>
    {overflow&&<small role="status">{t('fitWarning')}</small>}
    <details className="more"><summary>{t('additional')}</summary>
      {colors&&<label><input type="checkbox" checked={!!options.matchBackground}
        onChange={e=>set({...options,matchBackground:e.target.checked})}/>{t('matchBackground')}</label>}
      {(['autoFit','positions','recolor'] as const).map(key=><label key={key}><input type="checkbox" checked={key==='recolor'&&!colors?false:options[key]} disabled={key==='recolor'&&!colors}
        onChange={e=>set({...options,[key]:e.target.checked,...(key==='positions'&&!e.target.checked?{rotate:false,resize:false}:{})})}/>{t(key)}</label>)}
      {(['keepText','resize','rotate','overlap'] as const).map(key=><label key={key}>
        <input type="checkbox" checked={options[key]} disabled={!options.positions&&key!=='keepText'} onChange={e=>{if(key==='rotate'||key==='overlap')remember({...explicit,[key]:true});set({...options,[key]:e.target.checked})}}/>
        {t(key==='resize'?'resizeCards':key==='rotate'?'rotateCards':key==='overlap'?'overlapPhotos':key)}</label>)}
    </details>
    <button className="primary" disabled={busy||!draft||ready!==draft} onClick={()=>draft&&apply({...draft,background:colors&&options.matchBackground&&palette.selection.mode!=='boardColors'?fixedBackground(draft.background):draft.background,designPrefs:prefs,freeform:{...draft.freeform,output}})}>{t('applyLayout')}</button>
  </>
}

function InspirePanel({appColors,board,initial,apply,busy}:Props){
  const {t,i18n}=useTranslation()
  const [topic,choose]=useState('')
  const [language,translate]=useState(i18n.language==='cs'?1:0)
  const [number,pick]=useState(()=>drawQuote(''))
  const [appearance,setAppearance]=useState(()=>({...randomQuoteStyle(),...(board.palette?palettePaper(board.palette):{})}))
  const palette=usePalette(board.palette)
  function restyle(){
    const colors=palette.refresh()
    const style=randomQuoteStyle(appearance.paper)
    setAppearance(colors?{...style,...palettePaper(colors,appearance.paper)}:style)
  }
  const [edited,edit]=useState<string>()
  const body=edited??quotes[number].text[language]
  const [showQuotes,setShowQuotes]=useState(true)
  const item={...quoteCard(body.trim(),appearance,'preview'),showQuotes}
  function next(value:string){
    choose(value);pick(drawQuote(value));edit(undefined)
  }
  function add(){
    const id=crypto.randomUUID()
    const width=Math.max(410,Math.ceil(Math.sqrt(item.body.length)*appearance.size*1.25))
    const columns=Math.floor((width-36)/(appearance.size*0.68))
    const lines=displayBody(item).split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/columns)),0)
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
    <PalettePicker appColors={appColors} board={board.palette} fallback="anyColors" selection={palette.selection} onChange={value=>{
      palette.select(value)
      const colors=value.colors?palettePaper(value.colors):randomQuoteStyle(appearance.paper)
      setAppearance({...appearance,paper:colors.paper,ink:colors.ink})
    }}/>
    <label className="inspiration" style={{background:item.paper||'transparent',color:item.ink,fontFamily:item.font,
      fontWeight:item.bold?700:400,fontStyle:item.italic?'italic':'normal',fontSize:item.size,textAlign:item.align}}>
      <Pencil size={16} aria-hidden="true"/>
      <span aria-hidden="true">{displayBody({...item,body})}{'\u200b'}</span>
      <textarea rows={1} aria-label={t('cardText')} lang={language?'cs':'en'} maxLength={300}
        value={body} onChange={e=>edit(e.target.value)}/>
    </label>
    <label><input type="checkbox" checked={showQuotes} onChange={e=>setShowQuotes(e.target.checked)}/>{t('showQuotes')}</label>
    <div className="creative-fields">
      <button onClick={()=>next(topic)}>{t('newQuote')}</button>
      <button onClick={restyle}>{t('newStyle')}</button>
    </div>
    <button className="primary" disabled={busy||!item.body} onClick={add}>{t('addBoard')}</button>
  </>
}

function BackgroundColor({label,value,change}:{label:string,value:string,change:(value:string)=>void}){
  return <label className="background-color" style={{backgroundColor:value,color:contrastInk(value)}}>
    {label}
    <input type="color" value={value} onChange={e=>change(e.target.value)}/>
  </label>
}

function BackgroundPanel({appColors,board,store,apply,busy}:Props){
  const {t}=useTranslation()
  const palette=usePalette(board.palette)
  const bg=board.background
  const [kind,pick]=useState<string>(bg?.kind!=='image'&&bg?.auto?bg.auto:bg?.kind??'default')
  const tones:Tone[]=['soft','deep','blend','deepBlend']
  const automatic=tones.includes(kind as Tone)
  const [color,start]=useState(bg&&bg.kind!=='image'?bg.color:'#d9f3e5')
  const [end,stop]=useState(bg?.kind==='gradient'?bg.end:'#ddeeff')
  const [upload,set]=useState<Upload>()
  const [loading,wait]=useState(false)
  const [error,fail]=useState(false)
  const picture=upload?.picture??(bg?.kind==='image'?bg.picture:undefined)
  const background:Background|undefined=automatic&&palette.selection.colors?derivedBackground(palette.selection.colors,kind as Tone):kind==='image'&&picture?{kind,picture}:kind==='solid'?{kind,color}:kind==='gradient'?{kind,color,end}:undefined
  const source=useMemo(()=>upload?{...store,image:async()=>upload.blob}:store,[store,upload])
  return <>
    <div className="layout-tabs">{['default','solid','gradient','image'].map((value,i)=>
      <button key={value} aria-pressed={value===kind} onClick={()=>pick(value)}>{t(['bgDefault','solid','gradient','bgImage'][i])}</button>)}</div>
    <PalettePicker appColors={appColors} board={board.palette} fallback="noPalette" selection={palette.selection} onChange={palette.select}/>
    {palette.selection.colors&&<div className="tone-options">{tones.map(tone=>{
      const sample=derivedBackground(palette.selection.colors!,tone)
      return <button key={tone} aria-pressed={kind===tone} onClick={()=>pick(tone)}>
        <span aria-hidden="true" style={{background:sample.kind==='gradient'?'linear-gradient(120deg,'+sample.color+','+sample.end+')':sample.kind==='solid'?sample.color:undefined}}/>{t('tone'+tone)}
      </button>
    })}</div>}
    <div className="bg-preview"><Backdrop bg={background} store={source}/></div>
    {(kind==='solid'||kind==='gradient')&&<div className="creative-fields">
      {palette.selection.colors&&<button onClick={()=>{
        const colors=palette.selection.colors!
        start(colors[0]);stop(colors[colors.length-1])
      }}>{t('matchBackground')}</button>}
      <BackgroundColor label={t(kind==='solid'?'solidColorLabel':'startColor')} value={color} change={start}/>
      {kind==='gradient'&&<BackgroundColor label={t('endColor')} value={end} change={stop}/>}
    </div>}
    {kind==='image'&&<label>{t('bgImage')}<input type="file" accept={formats} disabled={loading} onChange={async e=>{
      const file=e.target.files?.[0]
      if(!file)return
      wait(true);fail(false)
      try{set(await encodeImage(file))}catch{fail(true)}finally{wait(false)}
    }}/></label>}
    {kind==='image'&&error&&<p role="alert">{t('imageError')}</p>}
    <button className="primary" disabled={busy||loading||automatic&&!palette.selection.colors||(kind==='image'&&(!picture||error))}
      onClick={()=>apply({...board,designPrefs:{...board.designPrefs,matchBackground:automatic||kind==='default'},background:palette.selection.mode==='boardColors'?background:fixedBackground(background)},kind==='image'?upload:undefined)}>{t('save')}</button>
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
