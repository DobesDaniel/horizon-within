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
  type: 'completion' | 'count'
  target: number
  entries: Entry[]
}

export function localDay(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-')
}

export function progress(goal: Goal, today: string) {
  const total = goal.entries.reduce((sum, entry) => sum + entry.amount, 0)
  const status = goal.state !== 'active' ? goal.state
    : total >= goal.target ? 'completed' : total ? 'inProgress' : 'notStarted'
  const overdue = Boolean(goal.deadline && goal.deadline < today && status !== 'completed' && status !== 'cancelled')
  return { total, status, overdue }
}

function validDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date
}

export function validGoal(goal: Goal, today: string) {
  return Boolean(goal.title.trim()) && Number.isSafeInteger(goal.target) && goal.target > 0
    && (!goal.deadline || validDate(goal.deadline))
    && (goal.type !== 'completion' || (goal.target === 1 && goal.entries.length <= 1))
    && goal.entries.every(e => validDate(e.date) && e.date <= today
      && Number.isSafeInteger(e.amount) && e.amount > 0 && (goal.type !== 'completion' || e.amount === 1))
    && Number.isSafeInteger(progress(goal, today).total)
}
