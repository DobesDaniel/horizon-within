export type Mode = 'demo' | 'local'
export const accents = ['teal', 'blue', 'violet', 'green', 'amber', 'rose'] as const
export const themes = ['system', 'light', 'dark'] as const
export const languages = ['en', 'cs'] as const
export type Period = 'current' | 'longTerm' | number
export function validYear(year: number) {
  return Number.isInteger(year) && year >= 1 && year <= 9999
}

export const startPages = ['dashboard','calendar','vision-board','goals','challenges','settings'] as const
export const modules=['dashboard','calendar','challenges','goals','vision-board'] as const
export const colors=[...accents,'sky','cyan','indigo','coral','orange','crimson'] as const
export type Colors=Record<typeof modules[number],typeof colors[number]>
export const palettes={
  horizon:{dashboard:'teal',calendar:'cyan',challenges:'amber',goals:'blue','vision-board':'violet'},
  ocean:{dashboard:'blue',calendar:'sky',challenges:'cyan',goals:'indigo','vision-board':'teal'},
  sunset:{dashboard:'coral',calendar:'amber',challenges:'crimson',goals:'orange','vision-board':'rose'},
} as const
export const widgets = ['overview','quickActions','todayList','priorityGoals','activeList','upcomingList',
  'boardPreview','recentActivity','deadlines','yearProgress','lifeGoals'] as const
export type Widget = typeof widgets[number]
export type Preferences = {
  palette:keyof typeof palettes|'custom'
  custom:Colors
  goalView:'grid'|'table'
  challengeView:'grid'|'table'
  lastYear:number|'current'
  weekStart:0|1
  startup: typeof startPages[number]
  order: Widget[]
  hidden: Widget[]
  period: Period
  accent: typeof accents[number]
  theme: typeof themes[number]
  language: typeof languages[number]
}
export type Workspace = { mode: Mode, preferences: Preferences }

export function defaults(): Preferences {
  return { goalView:'grid',challengeView:'grid',palette:'horizon',custom:{...palettes.horizon},lastYear:'current',weekStart:1, startup:'dashboard', order:[...widgets], hidden:[], accent: 'teal', theme: 'system', language: 'en', period: 'current' }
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
  const legacy=source.palette===undefined && accent!=='teal'
  const palette=legacy || source.palette==='custom'?'custom':Object.hasOwn(palettes,source.palette)?source.palette:'horizon'
  const custom:Colors={...palettes.horizon}
  for(const key of modules){
    if(legacy) custom[key]=accent
    else if(colors.includes(source.custom?.[key]))custom[key]=source.custom[key]
  }
  const lastYear=period!=='longTerm'?period:typeof source.lastYear==='number'&&validYear(source.lastYear)?source.lastYear:'current'
  return {goalView:source.goalView==='table'?'table':'grid',challengeView:source.challengeView==='table'?'table':'grid',palette,custom,lastYear, accent, theme, language, period, weekStart:weekStart===0?0:1, startup:startPages.includes(startup)?startup:'dashboard',
    order:[...new Set([...known(order),...widgets])], hidden:known(hidden) }
}
