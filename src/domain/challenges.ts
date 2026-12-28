import { validDate, validDecimal, type Scope } from './goals'

export type DailyLog = { date: string, value: boolean | number, note: string }
export type Challenge = {
  id: string, revision: number, title: string, description: string, motivation: string, category: string
  type: 'dailyCompletion' | 'dailyNumeric'
  target: number, unit: string, percent: number
  start: string, end: string, cancelled: boolean, logs: DailyLog[]
}

export function inScope(item: Challenge, scope: Scope) {
  if (!item.start || scope === 'longTerm') return true
  const year = String(scope).padStart(4,'0')
  return item.start <= year+'-12-31' && item.end >= year+'-01-01'
}

export function validChallenge(item: Challenge, today: string) {
  if (!item.title.trim() || !Number.isInteger(item.percent) || item.percent < 1 || item.percent > 100) return false
  if (item.type === 'dailyNumeric' && (!validDecimal(item.target) || item.target <= 0)) return false
  if (!item.start && !item.end) return !item.logs.length
  return validDate(item.start) && validDate(item.end) && item.start <= item.end
    && new Set(item.logs.map(log => log.date)).size === item.logs.length
    && item.logs.every(({date,value}) => validDate(date) && date >= item.start && date <= item.end && date <= today
      && (item.type === 'dailyCompletion' ? typeof value === 'boolean'
        : value === false || (typeof value === 'number' && validDecimal(value) && value >= 0)))
}

export function dayResult(item: Challenge, log?: DailyLog) {
  if (!log) return 'noEntry'
  const met = typeof log.value === 'number' ? log.value >= item.target : log.value
  return met ? 'completed' : 'missed'
}

export function challengeProgress(item: Challenge, today: string) {
  const days = item.start ? (Date.parse(item.end) - Date.parse(item.start)) / 86400000 + 1 : 0
  const required = Math.ceil(days * item.percent / 100)
  const successes = item.logs.filter(log => dayResult(item,log) === 'completed').length
  const status = item.cancelled ? 'cancelled' : !item.start ? 'idea' : today < item.start ? 'upcoming'
    : today <= item.end ? 'active' : successes >= required ? 'successful' : 'unsuccessful'
  const elapsed = item.start ? Math.max(0, Math.min(days, (Date.parse(today)-Date.parse(item.start))/86400000)) : 0
  const missing = elapsed - item.logs.filter(log => log.date < today).length
  return {status, days, required, successes, missing, missed:item.logs.length-successes}
}
