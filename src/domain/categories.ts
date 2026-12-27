import type { accents } from './workspace'

export const icons = ['heart', 'plane', 'book', 'people', 'work', 'house', 'wallet', 'leaf'] as const
export type Category = {
  id: string
  name: string | null
  icon: typeof icons[number]
  color: typeof accents[number]
}

export function defaultCategories(): Category[] {
  const colors: Category['color'][] = ['rose','blue','violet','teal','amber','green','blue','teal']
  return icons.map((icon, index) => ({ id: icon, name: null, icon, color: colors[index] }))
}

export function categoryName(category: Category, translate: (key: string) => string) {
  return category.name ?? translate('category_' + category.id)
}
