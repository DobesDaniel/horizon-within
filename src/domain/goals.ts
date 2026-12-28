export type Scope = number | 'longTerm'
export type Entry = { id: string, date: string, amount: number, note: string }
export type Goal = {
  id: string
  revision: number
  scope: Scope
  title: string
  description: string
  motivation: string
  category: string
  priority: '' | 'low' | 'medium' | 'high'
  deadline: string
  state: 'active' | 'paused' | 'cancelled'
  type: 'completion' | 'count' | 'numeric' | 'threshold'
  comparison?: Comparison
  unit?: string
  baseline?: number
  target: number
  entries: Entry[]
}

export function localDay(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-')
}

export const comparisons = ['>=', '<=', '>', '<'] as const
export type Comparison = typeof comparisons[number]
export function measured(type: Goal['type']) {
  return type === 'numeric' || type === 'threshold'
}

export function decimal(text: string) {
  return /^[+-]?(?:\d+(?:[.,]\d{1,6})?|[.,]\d{1,6})$/.test(text)
    ? Number(text.replace(',', '.')) : NaN
}

function validDecimal(value: number) {
  return Number.isFinite(value) && Math.abs(value) <= 1e9 && Number(value.toFixed(6)) === value
}

export function measurements(goal: Goal) {
  const op = goal.comparison ?? '>='
  const lower = op === '<' || op === '<='
  let latest: Entry | undefined
  let best: number | undefined
  for (const entry of goal.entries) {
    if (!latest || entry.date >= latest.date) latest = entry
    if (best === undefined || (lower ? entry.amount < best : entry.amount > best)) best = entry.amount
  }
  const current = latest?.amount
  const achieved = best !== undefined && (lower ? best < goal.target : best > goal.target
  ) || (best === goal.target && (op === '>=' || op === '<='))
  const gap = current === undefined ? undefined : Math.abs(
    Math.round(goal.target * 1e6) - Math.round(current * 1e6)) / 1e6
  return { current, best, achieved, gap, op }
}

export function progress(goal: Goal, today: string) {
  const measurement = measured(goal.type) ? measurements(goal) : undefined
  const total = measurement ? 0 : goal.entries.reduce((sum, entry) => sum + entry.amount, 0)
  const completed = measurement ? measurement.achieved : total >= goal.target
  const status = goal.state !== 'active' ? goal.state
    : completed ? 'completed' : goal.entries.length ? 'inProgress' : 'notStarted'
  const overdue = Boolean(goal.deadline && goal.deadline < today && status !== 'completed' && status !== 'cancelled')
  return measurement ? { total, status, overdue, measurement } : { total, status, overdue }
}

function validDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date
}

export function validGoal(goal: Goal, today: string) {
  if (!goal.title.trim() || (goal.deadline && !validDate(goal.deadline))
    || !goal.entries.every(e => validDate(e.date) && e.date <= today)) return false
  if (measured(goal.type)) {
    return validDecimal(goal.target) && (goal.baseline === undefined || validDecimal(goal.baseline))
      && goal.comparison !== undefined && comparisons.includes(goal.comparison)
      && (goal.type !== 'numeric' || goal.comparison === '>=' || goal.comparison === '<=')
      && goal.entries.every(e => validDecimal(e.amount))
  }
  return Number.isSafeInteger(goal.target) && goal.target > 0
    && (goal.type !== 'completion' || (goal.target === 1 && goal.entries.length <= 1))
    && goal.entries.every(e => Number.isSafeInteger(e.amount) && e.amount > 0 && (goal.type !== 'completion' || e.amount === 1))
    && Number.isSafeInteger(progress(goal, today).total)
}
