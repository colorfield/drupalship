// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LOCALES, localeOf, localize } from './i18n/locale'
import { GUIDE_IDS, guideUrl, SECTIONS } from './lib/guides'
import { vercelRedirects } from './redirects'

const redirects = vercelRedirects()

/** As Vercel does: the first one that matches. Only knows the patterns used here. */
function follow(path: string): string | undefined {
  for (const { source, destination } of redirects) {
    const pattern = source
      .replace(/[.]/g, '\\.')
      .replace(/\/:\w+\*/g, '(?:/(.+))?')
      .replace(/:\w+/g, '[^/]+')
    const match = new RegExp(`^${pattern}$`).exec(path)
    if (match) return destination.replace(/\/:\w+\*/, match[1] ? `/${match[1]}` : '') || '/'
  }
}

const PAGES = new Set(
  LOCALES.flatMap((locale) => [
    ...['/', '/about', ...SECTIONS.map((id) => `/${id}`)].map((path) => localize(path, locale)),
    ...GUIDE_IDS.map((id) => guideUrl(id, locale)),
  ]),
)

/** Taken from `git ls-tree main pages/` before the redesign. */
const PAGES_2023 = `
  about build/ai build/concepts build/installation build/modules-themes-distributions build/site-building
  build/site-building/configuration build/site-building/content-model build/site-building/normalize-naming
  build/site-building/security-updates build/update build/when-to-use-drupal contribute/contribute-to-drupal
  credits deploy/continuous-integration-and-delivery deploy/drupal-hosting-for-evaluation-and-production
  deploy/production-checklist develop/create-a-drupal-module develop/create-a-drupal-theme
  develop/drupal-development-concepts develop/patch-a-drupal-project develop/toolkit-for-drupal-developers
  drupal-core-updates index learn/drupal learn/php meet/events roadmap work/work-with-drupal
`
  .trim()
  .split(/\s+/)

test.each(PAGES_2023)('/%s leads to a page in its language, however it was written', (name) => {
  for (const path of [`/${name}`, `/${name}.en`, `/en/${name}`, `/en/${name}.en`]) {
    const target = follow(path) ?? path
    expect(PAGES, path).toContain(target)
    expect(localeOf(target)).toBe('en')
  }
  for (const path of [`/fr/${name}`, `/fr/${name}.fr`]) {
    const target = follow(path) ?? path
    expect(PAGES, path).toContain(target)
    expect(localeOf(target)).toBe('fr')
  }
})

test.each([
  ['/en', '/'],
  ['/en/decide/hosting', '/decide/hosting'],
  ['/projects', '/understand/modules-and-project-browser'],
  ['/project/module/webform', '/understand/modules-and-project-browser'],
  ['/project/distribution/thunder', '/understand/recipes-and-site-templates'],
  ['/fr/project/distribution/commerce', '/fr/understand/recipes-and-site-templates'],
  ['/article/decoupling-drupal-gatsby', '/try/going-further'],
  ['/develop/snippet/basic-caching', '/try/development-concepts'],
  ['/fr/host/drupal-hosting-for-evaluation-and-production', '/fr/decide/hosting'],
])('%s leads to %s', (from, to) => expect(follow(from)).toBe(to))

test('every target is a page, reached at once', () => {
  for (const { destination } of redirects.filter(({ destination }) => !destination.includes(':'))) {
    expect(PAGES).toContain(destination)
    expect(follow(destination), destination).toBeUndefined()
  }
})

test('no page of the site is redirected', () => {
  expect([...PAGES].filter(follow)).toEqual([])
})

test('no address is there twice', () => {
  const sources = redirects.map(({ source }) => source)
  expect(sources.filter((source, i) => sources.indexOf(source) !== i)).toEqual([])
})

// Run `pnpm redirects` when this fails.
test('vercel.json is up to date', () => {
  const file = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'vercel.json'), 'utf8'))
  expect(file.redirects).toEqual(redirects)
})
