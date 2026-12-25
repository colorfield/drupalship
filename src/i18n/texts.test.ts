import { drupalData } from '../data/drupal'
import * as en from './en'
import * as fr from './fr'

const day = (text: string) => new Date(`${text}T00:00:00Z`)

test('dates and numbers', () => {
  expect(en.formatDate(day('2026-12-17'))).toBe('17 December 2026')
  expect(fr.formatDate(day('2026-12-17'))).toBe('17 décembre 2026')
  expect(fr.formatDate(day('2026-08-01'))).toBe('1er août 2026')
  expect(en.formatNumber(750000)).toBe('750,000')
  expect(fr.formatNumber(750000)).toBe('750\u00a0000')
})

test('lists', () => {
  expect([[], [11], [10, 11], [10, 11, 12]].map(en.list)).toEqual(['', '11', '10 and 11', '10, 11 and 12'])
  expect([[], [11], [10, 11], [10, 11, 12]].map(fr.list)).toEqual(['', '11', '10 et 11', '10, 11 et 12'])
})

test.each([
  ['Early December 2028', 'early December 2028', 'début décembre 2028'],
  ['Mid August 2027', 'mid August 2027', 'mi-août 2027'],
  ['Late June 2030', 'late June 2030', 'fin juin 2030'],
  ['December 11, 2026', 'December 11, 2026', '11 décembre 2026'],
  ['June 2031', 'June 2031', 'juin 2031'],
])('the dates of drupal.org: %s', (text, english, french) => {
  expect(en.roughDate(text)).toBe(english)
  expect(fr.roughDate(text)).toBe(french)
})

test('French knows every date of the data, and refuses the others', () => {
  for (const { endOfLife } of drupalData.majors) expect(fr.roughDate(endOfLife)).toMatch(/\d{4}$/)
  expect(() => fr.roughDate('Q4 2028')).toThrow(/Q4 2028/)
})

test('both languages name the same parts, in the same order', () => {
  const keys = (system: typeof en.system) => system.map(({ id, guide }) => [id, guide])
  expect(keys(fr.system)).toEqual(keys(en.system))
})
