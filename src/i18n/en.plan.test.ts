import { ALL_PLANS } from '../plan/all-plans'
import { opinionFor } from '../plan/rules'
import { also, expectations, gainsFor, labels, opinions, why } from './en.plan'

const each = (check: (plan: (typeof ALL_PLANS)[number], opinion: ReturnType<typeof opinionFor>) => void) =>
  ALL_PLANS.forEach((plan) => check(plan, opinionFor(plan)))

test('why() names the size or at least one need of the visitor', () => {
  each((plan) => {
    const text = why(plan).toLowerCase()
    const chosen = [labels.inText.size[plan.size], ...plan.needs.map((need) => labels.inText.needs[need])]
    expect(chosen.some((words) => text.includes(words.toLowerCase()))).toBe(true)
  })
})

test('there is always something honest to expect', () => {
  each((plan, opinion) => {
    const text = expectations(plan).join(' ')
    expect(text).not.toBe('')
    if (opinion === 'cms') expect(text).toMatch(/contributed modules/)
    if (opinion === 'headless') expect(text).toMatch(/two applications/i)
    if (opinion === 'medusa') expect(text).toMatch(/commercial license/)
  })
})

test('coming from Drupal 7 is a migration', () => {
  each((plan) => {
    const text = expectations(plan).join(' ')
    if (plan.from === 'drupal7') expect(text).toMatch(/migration to a new site, not an update/)
    if (plan.from === 'existing') expect(text).toMatch(/inventory of the content/)
    if (plan.from === 'scratch') expect(text).not.toMatch(/migration/)
  })
})

test('the other open source options are named where they matter', () => {
  each((plan, opinion) => {
    const text = also(plan).join(' ')
    if (opinion === 'medusa') expect(text).toMatch(/Drupal Commerce/)
    if (opinion === 'headless') expect(text).toMatch(/Payload/)
    if (opinion !== 'medusa' && plan.needs.includes('shop')) {
      expect(text).toMatch(/Drupal Commerce/)
      expect(text).toMatch(/Medusa/)
    }
  })
})

test('titles', () => {
  expect(Object.values(opinions)).toEqual([
    'Another destination: Medusa',
    'Another destination: WordPress',
    'Heading for Drupal core, headless',
    'Heading for Drupal CMS',
    'Heading for Drupal core',
  ])
})

test('headless: Drupal does not draw the pages, Canvas can still arrange them', () => {
  each((plan, opinion) => {
    if (opinion !== 'headless') return
    expect(expectations(plan).join(' ')).toMatch(/previews/i)
    const canvas = gainsFor(plan, 'build').filter((text) => text.includes('Canvas'))
    expect(canvas).toHaveLength(plan.needs.includes('visual') ? 1 : 0)
    if (canvas.length) expect(canvas[0]).toMatch(/Canvas Headless/)
  })
})

test('what you get lists each need once, and nothing when Drupal is not the answer', () => {
  each((plan, opinion) => {
    const count = gainsFor(plan, 'decide').length
    if (opinion === 'medusa' || opinion === 'wordpress') expect(count).toBe(0)
    else expect(count).toBe(plan.needs.length)
  })
})
