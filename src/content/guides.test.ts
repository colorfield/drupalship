// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { LOCALES, type Locale } from '../i18n/locale'
import { GUIDE_IDS } from '../lib/guides'

const ROOT = join(import.meta.dirname, 'guides')

/** The longest reading, in words. The same text takes about a fifth more of them in French. */
const LONGEST = { en: 600, fr: 720 }

// Products the site does not name: closed source, or brands of AI and hosting
// (see "Open source first" in the design).
const BANNED =
  /\b(shopify|squarespace|wix|webflow|contentful|sitecore|adobe|phpstorm|acquia|pantheon|upsun|openai|chatgpt|gemini|anthropic|claude|copilot|cursor)\b|platform\.sh/i

const words = (text: string) =>
  text
    .replace(/^import .*$/gm, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\]\([^)]*\)/g, ' ')
    .match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0

const read = (locale: Locale) =>
  readdirSync(join(ROOT, locale), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const [, front, body] = readFileSync(join(ROOT, locale, file), 'utf8').match(
        /^---\n(.*?)\n---\n(.*)$/s,
      )!
      return { locale, id: file.replace(/\.mdx$/, ''), front: parse(front), body }
    })
const guides = LOCALES.flatMap(read)
const english = new Map(read('en').map((guide) => [guide.id, guide]))

/** The home page and the start of the other addresses, after their first slash. */
const HOME = { en: '', fr: 'fr' }
const PREFIX = { en: '', fr: 'fr/' }

const readings = (body: string) =>
  [...body.matchAll(/<Reading for="(\w+)">(.*?)<\/Reading>/gs)].map(([, role, text]) => ({ role, text }))

test.each(LOCALES)('every planned guide is there: %s', (locale) => {
  const ids = guides.filter((guide) => guide.locale === locale).map(({ id }) => id)
  expect(ids.sort()).toEqual([...GUIDE_IDS].sort())
})

describe.each(guides)('$locale/$id', ({ locale, id, front, body }) => {
  test('is one of the planned guides', () => expect(GUIDE_IDS).toContain(id))

  test('points to other planned guides only', () => {
    const links = [...body.matchAll(/\]\(\/([\w/-]*)/g)]
      .map((m) => m[1])
      .filter((path) => path !== HOME[locale])
    const ids = links.map((path) => path.replace(PREFIX[locale], ''))
    for (const path of links) expect(path.startsWith(PREFIX[locale]), path).toBe(true)
    for (const target of [...front.related, ...ids]) {
      expect(GUIDE_IDS).toContain(target)
      expect(target).not.toBe(id)
    }
  })

  test('has one reading per role, or none when it addresses one role', () => {
    const expected = (front.roles ?? ['decide', 'build']).length === 2 ? ['decide', 'build'] : []
    expect(readings(body).map((r) => r.role)).toEqual(expected)
  })

  test('keeps each reading short', () => {
    const common = words(body.replace(/<Reading.*<\/Reading>/s, ''))
    const longest = Math.max(0, ...readings(body).map((r) => words(r.text)))
    expect(common + longest).toBeLessThanOrEqual(LONGEST[locale])
  })

  test('names no closed source product', () => {
    const text = [front.title, front.short, body.replace(/\]\([^)]*\)/g, ']')].join('\n')
    expect(text.match(BANNED)?.[0]).toBeUndefined()
  })
  // A guide that changes in English has to change here too: what is not text gives it away.
  test.runIf(locale !== 'en')('says the same as in English', () => {
    const original = english.get(id)!
    const shape = (guide: typeof original) => ({
      ...{ related: guide.front.related, roles: guide.front.roles, projects: guide.front.projects },
      checked: guide.front.checked,
      sources: guide.front.sources.map(({ url, vendor }: { url: string; vendor?: boolean }) => [url, vendor]),
      titles: guide.body.match(/^#+ /gm),
      items: guide.body.match(/^(- |\d+\. )/gm),
      rows: guide.body.match(/^\|/gm)?.length,
      code: guide.body.match(/^```[\s\S]*?^```$/gm),
      data: guide.body.match(/<(Version|EndOfLife|Maturity|RunsOn) [^>]*>/g),
      links: guide.body.match(/\]\(https?:[^)]*\)/g),
    })
    expect(shape({ ...original, front, body })).toEqual(shape(original))
  })
})
