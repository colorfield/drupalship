import { GUIDE_IDS } from '../lib/guides'
import { ALL_PLANS } from './all-plans'
import { opinionFor, readingList, type Opinion, type Plan } from './rules'

const p = (o: Partial<Plan>): Plan => ({
  size: 'editorial',
  needs: [],
  start: 'ready',
  from: 'scratch',
  ...o,
})

test.each<[string, Plan, Opinion]>([
  ['shop alone', p({ needs: ['shop'] }), 'medusa'],
  ['shop alone, whatever the size', p({ size: 'platform', start: 'custom', needs: ['shop'] }), 'medusa'],
  ['shop alone beats few pages', p({ size: 'few', needs: ['shop'] }), 'medusa'],
  ['shop with another need is Drupal', p({ needs: ['shop', 'languages'] }), 'cms'],
  ['few pages, no need', p({ size: 'few' }), 'wordpress'],
  ['few pages, visual only', p({ size: 'few', needs: ['visual'], start: 'custom' }), 'wordpress'],
  ['few pages with a real need', p({ size: 'few', needs: ['visual', 'languages'] }), 'cms'],
  ['few pages, headless', p({ size: 'few', needs: ['headless'] }), 'headless'],
  ['headless beats the starting point', p({ needs: ['headless', 'ai'], start: 'ready' }), 'headless'],
  ['ready to use', p({}), 'cms'],
  ['ready to use stays CMS for a platform', p({ size: 'platform' }), 'cms'],
  ['made to measure', p({ start: 'custom' }), 'core'],
])('%s', (_, plan, expected) => expect(opinionFor(plan)).toBe(expected))

test.each(['decide', 'build'] as const)('3 to 5 distinct known guides for every plan (%s)', (role) => {
  for (const plan of ALL_PLANS) {
    const list = readingList(plan, role)
    expect(list.length).toBeGreaterThanOrEqual(3)
    expect(list.length).toBeLessThanOrEqual(5)
    expect(new Set(list).size).toBe(list.length)
    expect(list.filter((id) => !GUIDE_IDS.includes(id))).toEqual([])
  }
})

test('developer-only guides are never suggested to someone who decides', () => {
  const developersOnly = ['ai/building-with-ai', 'try/developer-tools', 'try/development-concepts']
  for (const plan of ALL_PLANS)
    expect(readingList(plan, 'decide').some((id) => developersOnly.includes(id))).toBe(false)
})

test('the list opens on the opinion, then follows the needs', () => {
  expect(readingList(p({ needs: ['languages', 'ai'] }), 'decide')).toEqual([
    'decide/drupal-cms-or-core',
    'try/try-drupal',
    'understand/languages-and-review',
    'ai/ai-in-drupal',
  ])
})

test('someone coming from Drupal 7 reads about versions and content', () => {
  const list = readingList(p({ from: 'drupal7' }), 'decide')
  expect(list).toContain('decide/versions-and-security')
  expect(list).toContain('understand/content-modeling')
})

test('a short list is filled according to the role', () => {
  expect(readingList(p({}), 'build')).toContain('try/developer-tools')
  expect(readingList(p({}), 'decide')).toContain('decide/cost-and-team')
})
