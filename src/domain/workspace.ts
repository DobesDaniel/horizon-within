import {customSwatches,library,moduleColors} from '../config/colors'
export type Mode = 'demo' | 'local'
export const accents = ['teal', 'blue', 'violet', 'green', 'amber', 'rose'] as const
export const themes = ['system', 'light', 'dark'] as const
export const languages = ['en', 'cs'] as const
export type Period = 'current' | 'longTerm' | number
export function validYear(year: number) {
  return Number.isInteger(year) && year >= 1 && year <= 9999
}

export const startPages = ['dashboard','calendar','vision-board','goals','challenges','settings'] as const
export const modules=['dashboard','calendar','challenges','goals','vision-board','settings'] as const
export const colors=[...accents,'sky','cyan','indigo','coral','orange','crimson'] as const
export type Colors=Record<typeof modules[number],typeof colors[number]>
export const paletteNames=Object.keys(library) as (keyof typeof library)[]
export const defaultCustom:Colors={dashboard:'teal',calendar:'cyan',challenges:'amber',goals:'green','vision-board':'teal',settings:'teal'}

export function moduleSwatches(prefs:Preferences){
  return prefs.palette==='custom'?modules.map(id=>customSwatches[prefs.custom[id]]):moduleColors(prefs.palette)
}
export function appPalette(prefs:Preferences){
  return prefs.palette==='custom'?moduleSwatches(prefs).slice(0,5):library[prefs.palette]
}
export const originalWidgets = ['overview','quickActions','todayList','priorityGoals','activeList','upcomingList',
  'boardPreview','recentActivity','deadlines','yearProgress','lifeGoals'] as const
export const previousWidgets=[...originalWidgets,'week','streaks','dailyQuote','trend','heatmap','ring','stats'] as const
export const widgets=['welcome',...previousWidgets] as const
export const layouts=['balanced','focus','insights','custom'] as const
export const widths=['standard','compact','wide'] as const
export type Widget = typeof widgets[number]
export type View=typeof layouts[number]
export const quickActions=['addGoal','newChallenge','newIdea','newVision','logProgress','checkIn'] as const
const limits=[3,5,0] as const
export const choices={
  welcomeStyle:['branded','simple','themed'],showDate:[true,false],showMessage:[true,false],showRing:[true,false],
  showYear:[true,false],showCompleted:[true,false],yearChart:['bar','months'],streakChart:['list','bars'],
  goalDates:[true,false],lateDates:[true,false],startDates:[false,true],endDates:[false,true],range:[30,7,1,0],
  activeList:limits,upcomingList:limits,priorityGoals:limits,lifeGoals:limits,recentActivity:limits,streaks:limits,
  addGoal:[true,false],newChallenge:[true,false],newIdea:[true,false],newVision:[true,false],logProgress:[true,false],checkIn:[true,false]
} as const
export type Settings={-readonly [K in keyof typeof choices]:typeof choices[K][number]}
export type ViewConfig={
  order:Widget[],hidden:Widget[],widths:Partial<Record<Widget,typeof widths[number]>>,settings:Settings
}
export const designOptions={
  palette:['app',...paletteNames],fixed:['#098f81'] as string[],surface:['simple','tinted','accent'],color:['module','dashboard','fixed',0,1,2,3,4],
  overviewStyle:['branded','simple','themed'],date:[true,false],tagline:[true,false],weeks:[8,4,12]
} as const
export type Design={-readonly [K in keyof typeof designOptions]?:typeof designOptions[K][number]}
export type Appearance={defaults:Design}&Partial<Record<View,Partial<Record<Widget,Design>>>>
function readDesign(value:Design){
  const valid:Design={}
  for(const key of Object.keys(value??{}) as (keyof Design)[]){
    if(key==='fixed'?typeof value.fixed==='string'&&/^#[a-f0-9]{6}$/i.test(value.fixed):Object.hasOwn(designOptions,key)&&designOptions[key].some(v=>v===value[key]))Object.assign(valid,{[key]:value[key]})
  }
  return valid
}
export const cardStyles=['simple','accent','tinted','colored'] as const
export type TrackerCards={style:typeof cardStyles[number],color:'module'|'category'}
export function trackerCards(value?:TrackerCards):TrackerCards {
  return {
    style:value && cardStyles.includes(value.style)?value.style:'accent',
    color:value?.color==='category'?'category':'module',
  }
}

export const backgrounds=['plain','subtle','balanced','vivid'] as const
export type AppBackground=typeof backgrounds[number]
export const defaultBackground:AppBackground='vivid'
export type Preferences = {
  appBackground:AppBackground
  goalCards:TrackerCards
  challengeCards:TrackerCards
  appearance:Appearance
  views:Partial<Record<View,ViewConfig>>
  disabledViews:View[]
  palette:keyof typeof library|'custom'
  custom:Colors
  goalView:'grid'|'table'
  challengeView:'grid'|'table'
  lastYear:number|'current'
  weekStart:0|1
  startup: typeof startPages[number]
  layout:typeof layouts[number]
  widths:Partial<Record<Widget,typeof widths[number]>>
  greetingName:string
  order: Widget[]
  hidden: Widget[]
  period: Period
  accent: typeof accents[number]
  theme: typeof themes[number]
  language: typeof languages[number]
}
export type Workspace = { mode: Mode, preferences: Preferences }

export function defaults(): Preferences {
  return { appBackground:defaultBackground,goalCards:trackerCards(),challengeCards:trackerCards(),appearance:{defaults:{}},views:{},disabledViews:[],layout:'balanced',widths:{},greetingName:'',goalView:'grid',challengeView:'grid',palette:'horizon',custom:{...defaultCustom},lastYear:'current',weekStart:1, startup:'dashboard', order:[...widgets], hidden:[], accent: 'teal', theme: 'system', language: 'en', period: 'current' }
}

export function readPreferences(value: unknown): Preferences {
  if (typeof value !== 'object' || !value) throw new Error('Invalid preferences')
  const { accent, theme, language, period } = value as Preferences
  if (period !== 'current' && period !== 'longTerm' && !validYear(period)) {
    throw new Error('Unsupported period')
  }
  if (!accents.includes(accent) || !themes.includes(theme) || !languages.includes(language)) {
    throw new Error('Unsupported preference')
  }
  const {startup,order,hidden,weekStart} = value as Preferences
  const known = (list:unknown):Widget[] => Array.isArray(list)
    ? [...new Set(list.filter(id => widgets.includes(id)))] : []
  const source=value as Preferences
  const beforeWelcome=known(order).length===previousWidgets.length&&!known(order).includes('welcome')
  const migrated=source.layout===undefined && (known(hidden).length>0 ||
    (known(order).length>0 && known(order).join()!==originalWidgets.join()))
  const sizes:Preferences['widths']={}
  for(const id of Object.keys(source.widths??{}) as Widget[]){
    if(widgets.includes(id)&&widths.includes(source.widths[id]!))sizes[id]=source.widths[id]
  }
  const legacy=source.palette===undefined && accent!=='teal'
  const palette=legacy || source.palette==='custom'?'custom':Object.hasOwn(library,source.palette)?source.palette:'horizon'
  const custom:Colors={...defaultCustom}
  for(const key of modules){
    if(legacy) custom[key]=accent
    else if(colors.includes(source.custom?.[key]))custom[key]=source.custom[key]
  }
  if(source.custom?.settings===undefined&&source.custom?.dashboard)custom.settings=custom.dashboard
  const lastYear=period!=='longTerm'?period:typeof source.lastYear==='number'&&validYear(source.lastYear)?source.lastYear:'current'
  const layout=layouts.includes(source.layout)?source.layout:migrated?'custom':'balanced'
  const disabledViews=Array.isArray(source.disabledViews)?[...new Set(source.disabledViews.filter(v=>layouts.includes(v)&&v!==layout))]:[]
  const views:Preferences['views']={}
  for(const view of layouts){
    const config=source.views?.[view]
    if(!config||known(config.order).length!==widgets.length||!Array.isArray(config.hidden)||!config.widths||!config.settings)continue
    const settings={...config.settings}
    const keys=Object.keys(choices) as (keyof Settings)[]
    if(Object.keys(settings).length!==keys.length||keys.some(k=>!choices[k].some(v=>v===settings[k])))continue
    const sizes:ViewConfig['widths']={}
    for(const id of Object.keys(config.widths) as Widget[]){
      if(widgets.includes(id)&&widths.includes(config.widths[id]!))sizes[id]=config.widths[id]
    }
    views[view]={order:known(config.order),hidden:known(config.hidden),widths:sizes,settings}
  }
  const appearance:Appearance={defaults:readDesign(source.appearance?.defaults??{})}
  for(const v of Object.keys(source.appearance??{}) as View[]){
    if(!layouts.includes(v))continue
    const saved=source.appearance[v]!
    const entries:Partial<Record<Widget,Design>>={}
    for(const id of Object.keys(saved??{}) as Widget[]){
      if(widgets.includes(id))entries[id]=readDesign(saved[id]!)
    }
    appearance[v]=entries
  }
  return {appearance,layout,views,disabledViews,
    appBackground:backgrounds.includes(source.appBackground)?source.appBackground:defaultBackground,
    greetingName:typeof source.greetingName==='string'?source.greetingName.trim().slice(0,40):'',widths:sizes,
    goalCards:trackerCards(source.goalCards),challengeCards:trackerCards(source.challengeCards),
    goalView:source.goalView==='table'?'table':'grid',challengeView:source.challengeView==='table'?'table':'grid',palette,custom,lastYear, accent, theme, language, period, weekStart:weekStart===0?0:1, startup:startPages.includes(startup)?startup:'dashboard',
    order:[...new Set([...known(order),...widgets])], hidden:migrated?[...known(hidden),...previousWidgets.slice(originalWidgets.length),'welcome']:beforeWelcome?[...new Set<Widget>([...known(hidden),'welcome'])]:known(hidden) }
}
