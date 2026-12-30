import type {Board} from '../domain/vision'
import {ChevronDown} from 'lucide-react'
import {useId,useLayoutEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {branding} from '../config/branding'
import {library} from '../config/colors'
import {generatePalette} from '../domain/palettes'

type Selection={mode:string,colors?:string[]}

export function usePalette(initial?:string[]){
  const [selection,select]=useState<Selection>(initial?{mode:'boardColors',colors:initial}:{mode:'default'})
  function refresh(){
    if(selection.mode!=='randomColors')return selection.colors
    const colors=generatePalette()
    select({...selection,colors})
    return colors
  }
  return {selection,select,refresh}
}

type Props={
  toolbar?:boolean,disabled?:boolean,
  appColors:string[],board?:string[],fallback:string,selection:Selection,onChange:(value:Selection)=>void
}

export function PalettePicker({toolbar,disabled,appColors,board,fallback,selection,onChange}:Props){
  const {t}=useTranslation()
  const {mode,colors}=selection
  const [custom,setCustom]=useState(board??branding.palette)
  const [random,setRandom]=useState(()=>generatePalette())
  const options=[
    {mode:'default',label:t(fallback),colors:undefined},
    ...(board?[{mode:'boardColors',label:t('boardColors'),colors:board}]:[]),
    {mode:'appColors',label:t('appPalette'),colors:appColors},
    ...Object.entries(library).map(([mode,colors])=>({mode,label:t(mode),colors})),
    {mode:'randomColors',label:t('randomColors'),colors:mode==='randomColors'?colors:random},
    {mode:'customColors',label:t('customColors'),colors:toolbar?colors??branding.palette:custom},
  ]
  const id=useId()
  const root=useRef<HTMLDivElement>(null)
  const selected=options.findIndex(option=>option.mode===mode)
  const [active,highlight]=useState<number|null>(null)
  const open=active!==null
  useLayoutEffect(()=>{
    if(!open)return
    function outside(e:PointerEvent){
      if(!root.current?.contains(e.target as Node))highlight(null)
    }
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  useLayoutEffect(()=>{
    if(active!==null)document.getElementById(id+'-'+active)?.scrollIntoView({block:'nearest'})
  },[active,id])
  function choose(index:number){
    const option=options[index]
    highlight(null)
    if(option.mode===mode){
      if(toolbar&&mode==='customColors')onChange(selection)
      if(toolbar&&mode==='randomColors')onChange({mode,colors:generatePalette()})
      return
    }
    if(option.mode==='randomColors')setRandom(generatePalette())
    onChange({mode:option.mode,colors:option.colors})
  }
  function update(colors:string[]){
    setCustom(colors)
    onChange({mode:'customColors',colors})
  }
  return <div className="palette-picker">
    <div className="palette-control" ref={root}>
      <span id={id+'-label'}>{t(toolbar?'boardColors':'palette')}</span>
      <button type="button" disabled={disabled} title={options[selected].label} className={toolbar?'period':undefined} role="combobox" aria-labelledby={id+'-label'} aria-expanded={open}
        aria-controls={open?id:undefined} aria-activedescendant={open?id+'-'+active:undefined}
        onBlur={()=>highlight(null)} onClick={()=>highlight(open?null:selected)}
        onKeyDown={e=>{
          if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();highlight(null);return}
          if(e.key==='Enter'||e.key===' '){
            e.preventDefault()
            if(open)choose(active)
            else highlight(selected)
            return
          }
          if(e.key==='Home'||e.key==='End'||e.key==='ArrowDown'||e.key==='ArrowUp'){
            e.preventDefault()
            highlight(e.key==='Home'?0:e.key==='End'?options.length-1:active===null?selected:
              Math.min(options.length-1,Math.max(0,active+(e.key==='ArrowDown'?1:-1))))
          }else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
            const index=options.findIndex(o=>o.label.toLowerCase().startsWith(e.key.toLowerCase()))
            if(index>=0)highlight(index)
          }
        }}>
        <span>{options[selected].label}</span><Swatches colors={colors}/><ChevronDown size={16}/>
      </button>
      {open&&<div role="listbox" id={id} aria-labelledby={id+'-label'} onMouseDown={e=>e.preventDefault()}>
        {options.map((option,i)=><div key={option.mode} role="option" id={id+'-'+i}
          aria-selected={i===selected} data-active={active===i} onClick={()=>choose(i)}>
          <span>{option.label}</span><Swatches colors={option.colors}/>
        </div>)}
      </div>}
    </div>
    {!toolbar&&mode==='customColors'?<CustomColors custom={custom} update={update}/>:null}
  </div>
}

function Swatches({colors}:{colors?:string[]}){
  return colors&&<span className="palette-strip" aria-hidden="true" title={colors.join(', ')}>
    {colors.map((color,i)=><span key={i} style={{backgroundColor:color}}/>)}
  </span>
}

function CustomColors({custom,update}:{custom:string[],update:(colors:string[])=>void}){
  const {t}=useTranslation()
  return <div className="palette-custom">
      <select aria-label={t('paletteSize')} value={custom.length} onChange={e=>update(
        Array.from({length:Number(e.target.value)},(_,i)=>custom[i]??branding.palette[i]))}>
        {[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}
      </select>
      {custom.map((color,i)=><input key={i} type="color" aria-label={t('paletteColor')+' '+(i+1)}
        value={color} onChange={e=>update(custom.map((c,j)=>i===j?e.target.value:c))}/>)}
    </div>
}

export function boardSelection(board:Board,appColors:string[]):Selection{
  if(board.followPalette||(!board.palette&&board.followPalette===undefined))return {mode:'appColors',colors:appColors}
  if(!board.palette)return {mode:'default'}
  const preset=Object.entries(library).find(([,colors])=>colors.join()===board.palette!.join())
  return {mode:board.paletteKind??preset?.[0]??'customColors',colors:board.palette}
}

export function BoardPalette({appColors,selection,busy,save}:{
  appColors:string[],selection:Selection,busy:boolean,save:(value:Selection)=>Promise<boolean>
}){
  const {t}=useTranslation()
  const modal=useRef<HTMLDialogElement>(null)
  const [draft,setDraft]=useState<string[]>([])
  return <>
    <PalettePicker toolbar disabled={busy} appColors={appColors} fallback="noPalette" selection={selection} onChange={value=>{
      if(value.mode!=='customColors'){void save(value);return}
      setDraft(selection.colors??branding.palette)
      modal.current?.showModal()
    }}/>
    <dialog ref={modal} onClose={()=>setDraft([])} className="editor custom-board-colors" aria-label={t('customColors')}>
      {draft.length>0&&<><h2>{t('customColors')}</h2>
      <CustomColors custom={draft} update={setDraft}/>
      <button className="primary" disabled={busy} onClick={async()=>{
        await save({mode:'customColors',colors:draft})
        modal.current?.close()
      }}>{t('save')}</button>
      <button disabled={busy} onClick={()=>modal.current?.close()}>{t('cancel')}</button></>}
    </dialog>
  </>
}
