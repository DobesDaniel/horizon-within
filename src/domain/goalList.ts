import { progress, type Goal } from './goals'

export const initialFilters = { search:'', category:'', type:'', priority:'', status:'', sort:'smart' }
export type Filters = typeof initialFilters
const priority = { high:0, medium:1, low:2, '':3 }
const due = (g: Goal) => g.deadline || g.schedule?.end || '9999-99-99'
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()

export function goalList(rows: Goal[], filters: Filters, today: string, language: string) {
  const query = normalize(filters.search)
  const collator = new Intl.Collator(language, { numeric:true, sensitivity:'base' })
  return rows.map(item => ({item, result: progress(item,today)}))
    .filter(({item,result}) =>
      (!query || normalize(item.title).includes(query))
      && (!filters.category || (item.category || 'none') === filters.category)
      && (!filters.type || item.type === filters.type)
      && (!filters.priority || (item.priority || 'none') === filters.priority)
      && (!filters.status || (filters.status === 'overdue' ? result.overdue : filters.status === result.status)))
    .sort(({item:a,result:x},{item:b,result:y}) => {
      if(filters.sort==='smart') return Number(y.overdue)-Number(x.overdue)
        || priority[a.priority]-priority[b.priority]
        || due(a).localeCompare(due(b))
        || Number(y.status==='inProgress')-Number(x.status==='inProgress')
        || collator.compare(a.title,b.title)
      const order = filters.sort === 'priority' ? priority[a.priority] - priority[b.priority]
        : filters.sort === 'deadline' ? due(a).localeCompare(due(b)) : 0
      return order || collator.compare(a.title,b.title)
    })
}
