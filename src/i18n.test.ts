import { expect, test } from 'vitest'
import i18n from './i18n'

test('English is the default and Czech covers every label', () => {
  expect(i18n.language).toBe('en')
  const labels = (language: string) => Object.keys(i18n.getResourceBundle(language, 'translation')).sort()
  expect(labels('cs')).toEqual(labels('en'))
  expect(i18n.t('dashboard', { lng: 'cs' })).toBe('Přehled')
})
