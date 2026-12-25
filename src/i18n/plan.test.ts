import { ALL_PLANS } from '../plan/all-plans'
import { opinionFor } from '../plan/rules'
import { LOCALES } from './locale'
import { planTexts } from './plan'

const each = (check: (plan: (typeof ALL_PLANS)[number], opinion: ReturnType<typeof opinionFor>) => void) =>
  ALL_PLANS.forEach((plan) => check(plan, opinionFor(plan)))

/** What the tests look for in the texts of each language. */
const WORDS = {
  en: {
    modules: /contributed modules/,
    applications: /two applications/i,
    license: /commercial license/,
    migration: /migration to a new site, not an update/,
    inventory: /inventory of the content/,
    anyMigration: /migration/,
    previews: /previews/i,
    titles: [
      'Another destination: Medusa',
      'Another destination: WordPress',
      'Heading for Drupal core, headless',
      'Heading for Drupal CMS',
      'Heading for Drupal core',
    ],
  },
  fr: {
    modules: /modules contribués/,
    applications: /deux applications/i,
    license: /licence commerciale/,
    migration: /migration vers un nouveau site, pas une mise à jour/,
    inventory: /inventaire du contenu/,
    anyMigration: /migration/,
    previews: /aperçus/i,
    titles: [
      'Autre destination\u00a0: Medusa',
      'Autre destination\u00a0: WordPress',
      'Cap sur Drupal core, en headless',
      'Cap sur Drupal CMS',
      'Cap sur Drupal core',
    ],
  },
}

describe.each(LOCALES)('%s', (locale) => {
  const { also, expectations, gainsFor, labels, notesFor, opinions, why } = planTexts[locale]
  const words = WORDS[locale]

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
      if (opinion === 'cms') expect(text).toMatch(words.modules)
      if (opinion === 'headless') expect(text).toMatch(words.applications)
      if (opinion === 'medusa') expect(text).toMatch(words.license)
    })
  })

  test('coming from Drupal 7 is a migration', () => {
    each((plan) => {
      const text = expectations(plan).join(' ')
      if (plan.from === 'drupal7') expect(text).toMatch(words.migration)
      if (plan.from === 'existing') expect(text).toMatch(words.inventory)
      if (plan.from === 'scratch') expect(text).not.toMatch(words.anyMigration)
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
    expect(Object.values(opinions)).toEqual(words.titles)
  })

  test('headless: Drupal does not draw the pages, Canvas can still arrange them', () => {
    each((plan, opinion) => {
      if (opinion !== 'headless') return
      expect(expectations(plan).join(' ')).toMatch(words.previews)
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

  test('no sentence is left with a gap in it', () => {
    each((plan) => {
      const all = [
        why(plan),
        ...expectations(plan),
        ...also(plan),
        ...notesFor(plan, 'build').map((n) => n.name),
      ]
      expect(all.filter((text) => !text || /undefined| {2}|\.\./.test(text))).toEqual([])
    })
  })
})
