import { expect, test } from 'vitest'
import {calendarDate,parseCalendarDate} from './components/calendarDate'
import i18n from './i18n'

test('English is the default and Czech covers every label', () => {
  expect(i18n.language).toBe('en')
  const labels = (language: string) => Object.keys(i18n.getResourceBundle(language, 'translation')).sort()
  expect(labels('cs')).toEqual(labels('en'))
  expect(i18n.t('dashboard', { lng: 'cs' })).toBe('Přehled')
})

test('calendar dates show the day before the month in both languages',()=>{
  expect(calendarDate('2026-04-07','en')).toBe('07/04/2026')
  expect(calendarDate('2026-04-07','en',true)).toBe('07/04')
  expect(calendarDate('2026-04-07','cs')).toBe('7. 4. 2026')
  expect(calendarDate('2024-02-29','en-US')).toBe('29/02/2024')
  expect(parseCalendarDate('29/02/2024')).toBe('2024-02-29')
})

test('day-first input preserves ISO storage and checks leap days',()=>{
  expect(parseCalendarDate('29-02-2024')).toBe('2024-02-29')
  expect(parseCalendarDate('7. 4. 2026')).toBe('2026-04-07')
  expect(parseCalendarDate('2026-04-07')).toBe('2026-04-07')
  expect(parseCalendarDate('29-02-2025')).toBe('')
  expect(parseCalendarDate('12-31-2027')).toBe('')
})
