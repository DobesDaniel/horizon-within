import {useEffect,useRef,type ReactNode} from 'react'
import {Link,useLocation} from 'react-router'
import {useTranslation} from 'react-i18next'
import {ArrowLeft,ChevronRight,Flag,HardDrive,Info,LayoutGrid,Palette,SlidersHorizontal,Tags,Target} from 'lucide-react'
import './settings.css'

const groups = [
  ['prefGroup', [['general','generalSettings',SlidersHorizontal],['appearance','appearanceTitle',Palette]]],
  ['workspace', [['categories','categories',Tags],['data','dataSection',HardDrive]]],
  ['moduleGroup', [['widgets','dashboard',LayoutGrid],['goals','goals',Target],['challenges','challenges',Flag]]],
  ['infoGroup', [['about','aboutApp',Info]]]
] as const
type Section = typeof groups[number][1][number][0]

export function SettingsFrame({busy,switching,local,workspaceCard,children}:{
  workspaceCard:ReactNode
  busy:boolean, switching:boolean, local:boolean, children:Record<Section,ReactNode>
}) {
  const {t}=useTranslation()
  const {hash}=useLocation()
  const visible=groups.map(([group,items])=>({group,available:items.filter(([id])=>id!=='data'||local)}))
  const entries=visible.flatMap(({available})=>available)
  const selected=entries.find(([id])=>hash==='#'+id)
  const [active,label]=selected??groups[0][1][0]
  const heading=useRef<HTMLHeadingElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const previous=useRef<Section>('general')
  useEffect(()=>{
    if(selected){
      previous.current=active
      heading.current?.focus({preventScroll:true})
      window.scrollTo(0,0)
    }else if(menu.current){
      menu.current.querySelector<HTMLAnchorElement>('[data-section="'+previous.current+'"]')?.focus()
    }
  },[active,selected])
  return <div className="settings-layout" data-detail={!!selected}>
    <div className="settings-menu panel" role="navigation" aria-label={t('backSettings')} ref={menu}>
      {workspaceCard}
      {visible.map(({group,available})=>{
        return available.length>0&&<div key={group}>
          <h2>{t(group)}</h2>
          {available.map(([id,key,Icon])=>
            <Link key={id} data-section={id} to={'/settings#'+id} aria-current={active===id?'page':undefined}>
              <Icon size={18} aria-hidden/>{t(key)}<ChevronRight size={16} aria-hidden/>
            </Link>)}
        </div>
      })}
    </div>
    <section className="panel preferences" aria-labelledby="settings-heading" aria-busy={busy} inert={switching}>
      <Link to="/settings" className="settings-back"><ArrowLeft size={18}/>{t('backSettings')}</Link>
      <h2 ref={heading} tabIndex={-1} id="settings-heading" className="settings-title">{t(label)}</h2>
      {children[active]}
    </section>
  </div>
}
