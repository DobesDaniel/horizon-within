import { weeklyProgress, type Schedule } from './consistency'

export type Scope = number | 'longTerm'
export type Step = { id: string, title: string }
export type Entry = { id: string, date: string, amount: number, note: string, stepId?: string }
export type Goal = {
  criteria?:string
  cover?: import('./vision').Picture
  id: string
  revision: number
  scope: Scope
  longTermId?: string
  title: string
  description: string
  motivation: string
  category: string
  priority: '' | 'low' | 'medium' | 'high'
  deadline: string
  state: 'active' | 'paused' | 'cancelled'
  type: 'completion' | 'count' | 'numeric' | 'threshold' | 'milestone' | 'consistency'
  steps?: Step[]
  schedule?: Schedule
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
export function meetsBoundary(value: number, op: Comparison, target: number) {
  switch (op) {
    case '<': return value < target
    case '<=': return value <= target
    case '>': return value > target
    case '>=': return value >= target
  }
}
export function measured(type: Goal['type']) {
  return type === 'numeric' || type === 'threshold'
}

export function decimal(text: string) {
  return /^[+-]?(?:\d+(?:[.,]\d{1,6})?|[.,]\d{1,6})$/.test(text)
    ? Number(text.replace(',', '.')) : NaN
}

export function validDecimal(value: number) {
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
  const achieved = best !== undefined && meetsBoundary(best, op, goal.target)
  const gap = current === undefined ? undefined : Math.abs(
    Math.round(goal.target * 1e6) - Math.round(current * 1e6)) / 1e6
  return { current, best, achieved, gap, op }
}

export function progress(goal: Goal, today: string) {
  const measurement = measured(goal.type) ? measurements(goal) : undefined
  const total = measurement ? 0 : goal.entries.reduce((sum, entry) => sum + entry.amount, 0)
  const weekly = goal.schedule && goal.type === 'consistency'
    ? weeklyProgress(goal.schedule, goal.target, goal.entries, today) : undefined
  const completed = weekly ? weekly.achieved : measurement ? measurement.achieved : total >= goal.target
  const status = goal.state !== 'active' ? goal.state
    : completed ? 'completed' : weekly?.ended ? 'endedBelowTarget'
    : weekly && goal.schedule && goal.schedule.start > today ? 'upcoming'
    : goal.entries.length ? 'inProgress' : 'active'
  const overdue = Boolean(goal.deadline && goal.deadline < today && status !== 'completed' && status !== 'cancelled')
  return { total, status, overdue, ...(measurement && {measurement}), ...(weekly && {weekly}) }
}

export function validDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date
}

export function validGoal(goal: Goal, today: string) {
  if (!goal.title.trim() || (goal.deadline && !validDate(goal.deadline))
    || !goal.entries.every(e => validDate(e.date) && e.date <= today)) return false
  if (goal.type === 'milestone') {
    const steps = goal.steps ?? []
    const ids = new Set(steps.map(step => step.id))
    return steps.length > 0 && goal.target === steps.length && ids.size === steps.length
      && steps.every(step => step.id && step.title.trim())
      && new Set(goal.entries.map(e => e.stepId)).size === goal.entries.length
      && goal.entries.every(e => e.amount === 1 && e.stepId && ids.has(e.stepId))
  }
  if (goal.type === 'consistency') {
    const s = goal.schedule
    return !!s && validDate(s.start) && (!s.end || (validDate(s.end) && s.end >= s.start))
      && (s.weekStart === 0 || s.weekStart === 1)
      && Number.isInteger(s.successPercent) && s.successPercent >= 1 && s.successPercent <= 100
      && Number.isSafeInteger(goal.target) && goal.target > 0 && goal.target <= Number.MAX_SAFE_INTEGER / 7
      && goal.entries.every(e => e.amount === 1 && e.date >= s.start && (!s.end || e.date <= s.end))
  }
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
