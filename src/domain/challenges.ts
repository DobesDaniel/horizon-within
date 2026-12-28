import { comparisons, meetsBoundary, validDate, validDecimal, type Comparison, type Scope } from './goals'
import { weeklyProgress } from './consistency'

export type ChallengeLog = { id?: string, date: string, value: boolean | number, note: string }
export type Challenge = {
  goalId?: string
  id: string, revision: number, title: string, description: string, motivation: string, category: string
  type: 'dailyCompletion' | 'dailyNumeric' | 'frequency' | 'cumulative' | 'threshold' | 'avoidance'
  comparison?: Comparison
  readingType?: 'number' | 'time'
  weekStart?: 0 | 1
  target: number, unit: string, percent: number
  start: string, end: string, cancelled: boolean, logs: ChallengeLog[]
}

export function individualLogs(item: Challenge) {
  return item.type === 'frequency' || item.type === 'cumulative'
}

export function parseClock(text: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) return NaN
  return Number(text.slice(0,2))*60 + Number(text.slice(3))
}

export function clockText(minutes: number) {
  return [Math.floor(minutes/60), minutes%60].map(n => String(n).padStart(2,'0')).join(':')
}

function validReading(item: Challenge, value: number) {
  return item.readingType === 'time'
    ? Number.isInteger(value) && value >= 0 && value < 1440
    : item.readingType === 'number' && validDecimal(value)
}

const scale = 1_000_000
function sumUnits(logs: ChallengeLog[]) {
  return logs.reduce((sum, log) => sum + Math.round(Number(log.value)*scale), 0)
}

export function inScope(item: Challenge, scope: Scope) {
  if (!item.start || scope === 'longTerm') return true
  const year = String(scope).padStart(4,'0')
  return item.start <= year+'-12-31' && item.end >= year+'-01-01'
}

export function validChallenge(item: Challenge, today: string) {
  if (!item.title.trim() || !Number.isInteger(item.percent) || item.percent < 1 || item.percent > 100) return false
  if (item.type === 'threshold' && (!item.comparison || !comparisons.includes(item.comparison)
    || !validReading(item,item.target))) return false
  if ((item.type === 'dailyNumeric' || item.type === 'cumulative') && (!validDecimal(item.target) || item.target <= 0)) return false
  if (item.type === 'frequency' && (!Number.isSafeInteger(item.target) || item.target < 1
    || item.target > Number.MAX_SAFE_INTEGER / 7 || (item.weekStart !== 0 && item.weekStart !== 1))) return false
  if (!item.start && !item.end) return !item.logs.length
  if (!validDate(item.start) || !validDate(item.end) || item.start > item.end) return false
  if (!item.logs.every(({date}) => validDate(date) && date >= item.start && date <= item.end && date <= today)) return false
  if (individualLogs(item)) {
    if (new Set(item.logs.map(log => log.id)).size !== item.logs.length) return false
    return item.logs.every(({id,value}) => !!id && (item.type === 'frequency' ? value === true
      : typeof value === 'number' && validDecimal(value) && value > 0))
      && (item.type !== 'cumulative' || Number.isSafeInteger(sumUnits(item.logs)))
  }
  return new Set(item.logs.map(log => log.date)).size === item.logs.length
    && item.logs.every(({value}) => {
      if (item.type === 'dailyCompletion' || item.type === 'avoidance') return typeof value === 'boolean'
      if (value === false) return true
      if (typeof value !== 'number') return false
      return item.type === 'threshold' ? validReading(item,value) : validDecimal(value) && value >= 0
    })
}

export function dayResult(item: Challenge, log?: ChallengeLog) {
  if (!log) return 'noEntry'
  if (item.type === 'threshold') {
    return typeof log.value === 'number' && item.comparison && meetsBoundary(log.value,item.comparison,item.target)
      ? 'completed' : 'missed'
  }
  if (item.type === 'avoidance') return log.value === true ? 'completed' : 'missed'
  const met = typeof log.value === 'number' ? log.value >= item.target : log.value
  return met ? 'completed' : 'missed'
}

export function challengeProgress(item: Challenge, today: string) {
  const days = item.start ? (Date.parse(item.end) - Date.parse(item.start)) / 86400000 + 1 : 0
  const required = Math.ceil(days * item.percent / 100)
  const weekly = item.type === 'frequency' && item.start ? weeklyProgress({
    start:item.start,end:item.end,weekStart:item.weekStart ?? 1,successPercent:item.percent,
  },item.target,item.logs,today) : undefined
  const units = item.type === 'cumulative' ? sumUnits(item.logs) : 0
  const targetUnits = Math.round(item.target * scale)
  const cumulative = item.type === 'cumulative' ? {
    total:units/scale, remaining:Math.max(0,targetUnits-units)/scale, achieved:units >= targetUnits,
  } : undefined
  const successes = individualLogs(item) ? 0 : item.logs.filter(log => dayResult(item,log) === 'completed').length
  const achieved = weekly?.achieved ?? cumulative?.achieved ?? (successes >= required)
  const status = item.cancelled ? 'cancelled' : !item.start ? 'idea' : today < item.start ? 'upcoming'
    : today <= item.end ? 'active' : achieved ? 'successful' : 'unsuccessful'
  const elapsed = item.start ? Math.max(0, Math.min(days, (Date.parse(today)-Date.parse(item.start))/86400000)) : 0
  const missing = individualLogs(item) ? 0 : elapsed - item.logs.filter(log => log.date < today).length
  return {status, days, required, successes, missing, missed:individualLogs(item) ? 0 : item.logs.length-successes, weekly, cumulative}
}
