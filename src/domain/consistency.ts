import type { Entry } from './goals'

export type Schedule = {
  start: string
  end: string
  weekStart: 0 | 1
  successPercent: number
}

// UTC is used only for calendar arithmetic, independent of DST.
const day = (date: string) => Date.parse(date) / 86400000

export function weeklyProgress(schedule: Schedule, frequency: number, entries: Entry[], today: string) {
  const start = day(schedule.start)
  const end = schedule.end ? day(schedule.end) : Infinity
  const now = day(today)
  const first = start - (new Date(schedule.start).getUTCDay() - schedule.weekStart + 7) % 7
  const week = (date: number) => Math.floor((date - first) / 7)
  const required = (index: number) => {
    const from = first + 7 * index
    const days = Math.min(end, from + 6) - Math.max(start, from) + 1
    return Math.ceil(frequency * days / 7)
  }
  const ended = now > end
  const closed = ended ? week(end) + 1 : Math.max(0, week(now))
  const counts = new Map<number, number>()
  for (const entry of entries) {
    const date = day(entry.date)
    if (date < start || date > end || date > now) continue
    const index = week(date)
    counts.set(index, (counts.get(index) ?? 0) + 1)
  }
  let successful = 0
  for (const [index, count] of counts) {
    if (index < closed && count >= required(index)) successful++
  }
  const current = now < start || ended ? undefined : {
    count: counts.get(week(now)) ?? 0, required: required(week(now)),
  }
  const iso = (index: number) => new Date(index * 86400000).toISOString().slice(0,10)
  function weekAt(index: number) {
    const from = first + 7 * index
    const count = counts.get(index) ?? 0
    const target = required(index)
    return { from: iso(Math.max(from,start)), to: iso(Math.min(from+6,end)), count, target,
      result: index >= closed ? 'openWeek' : count >= target ? 'metWeek' : 'missedWeek' }
  }
  return { closed, successful, current, ended, weekAt,
    achieved: ended && successful * 100 >= closed * schedule.successPercent }
}
