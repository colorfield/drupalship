// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'node-html-parser'

const DIST = join(import.meta.dirname, '..', 'dist')
const ALLOWED_HOSTS = ['plausible.colorfield.dev']

const pages = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.html') && !file.startsWith('pagefind'))
  .map((file) => ({ file, root: parse(readFileSync(join(DIST, file), 'utf8')) }))

const hostOf = (url: string) => (/^(https?:)?\/\//.test(url) ? new URL(url, 'https://x').host : null)

test('the site has pages', () => expect(pages.length).toBeGreaterThan(0))

test.each(pages)('$file has one h1, a title, a description and a canonical on www', ({ root }) => {
  expect(root.querySelectorAll('h1')).toHaveLength(1)
  expect(root.querySelector('title')?.text.trim()).toBeTruthy()
  expect(root.querySelector('meta[name=description]')?.getAttribute('content')).toBeTruthy()
  const canonical = root.querySelector('link[rel=canonical]')?.getAttribute('href') ?? ''
  expect(canonical).toMatch(/^https:\/\/www\.drupalship\.org\/(.*[^/])?$/)
  expect(canonical).not.toMatch(/\.html$/)
})

test.each(pages)('$file loads nothing from another host', ({ root }) => {
  const loaded = [
    ...root
      .querySelectorAll('script[src], img[src], iframe[src], source[src]')
      .map((e) => e.getAttribute('src')!),
    ...root
      .querySelectorAll('link[href]')
      .filter((e) => /stylesheet|icon|preload|modulepreload|manifest/.test(e.getAttribute('rel') ?? ''))
      .map((e) => e.getAttribute('href')!),
  ]
  expect(loaded.filter((url) => hostOf(url) && !ALLOWED_HOSTS.includes(hostOf(url)!))).toEqual([])
})

test.each(pages)('$file is counted by Plausible', ({ root }) => {
  const scripts = root.querySelectorAll('script[type=module]').map((e) => {
    const src = e.getAttribute('src')
    return src ? readFileSync(join(DIST, src), 'utf8') : e.text
  })
  expect(scripts.filter((code) => code.includes('https://plausible.colorfield.dev/js/'))).toHaveLength(1)
})

test('no stylesheet loads anything from another host', () => {
  const css = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css'))
  for (const file of css)
    expect(readFileSync(join(DIST, file), 'utf8')).not.toMatch(/url\(["']?(https?:)?\/\//)
})

/** What the pages are dressed with, as the minifier leaves it. */
const css = [
  ...readdirSync(join(DIST, '_astro'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(join(DIST, '_astro', file), 'utf8')),
  ...pages.flatMap(({ root }) => root.querySelectorAll('style').map((e) => e.text)),
].join('\n')

test('nothing is underlined', () => {
  expect(css).not.toContain('underline')
})

// The minifier moves `animation-timeline` into the `animation` beside it, which browsers then refuse.
test('what follows the scroll says so outside of the animation shorthand', () => {
  expect(css).toMatch(/[;{]animation-timeline:scroll\(/)
  expect(css).not.toMatch(/[;{]animation:[^;}]*(scroll|view)\(/)
})

test('every picture of the ship that a page names exists', () => {
  const named = pages.flatMap(({ root }) => root.toString().match(/\/ship\/[\w-]+\.webp/g) ?? [])
  expect(named.length).toBeGreaterThan(0)
  expect([...new Set(named)].filter((url) => !existsSync(join(DIST, url)))).toEqual([])
})

const guides = pages.filter(({ file }) => /^(fr\/)?(decide|understand|ai|try)\//.test(file))

test.each(guides)('$file holds both readings, or is marked for developers', ({ root }) => {
  const readings = root.querySelectorAll('section[data-for]').map((e) => e.getAttribute('data-for'))
  const developersOnly = root.querySelector('.only') !== null
  expect(readings).toEqual(developersOnly ? [] : ['decide', 'build'])
})

test.each(pages)('$file sets the role and the theme before the first stylesheet', ({ root }) => {
  const head = root.querySelector('head')!.toString()
  const script = head.indexOf('dataset.role')
  expect(script).toBeGreaterThan(0)
  expect(script).toBeLessThan(head.search(/<link[^>]+rel="?stylesheet|<style/))
})

/** The address of a page, out of the name of its file. */
const addressOf = (file: string) => `/${file.replace(/(^|\/)index\.html$|\.html$/, '')}`
const addresses = new Map(pages.map(({ file, root }) => [addressOf(file), root]))
const isFrench = (address: string) => /^\/fr(\/|$)/.test(address)

test('every page exists in both languages', () => {
  const [french, english] = [true, false].map((wanted) =>
    [...addresses.keys()].filter((address) => isFrench(address) === wanted),
  )
  expect(french.sort()).toEqual(english.map((address) => (address === '/' ? '/fr' : `/fr${address}`)).sort())
})

test.each([...addresses])('%s says its language, and where the other one is', (address, root) => {
  const lang = root.querySelector('html')!.getAttribute('lang')
  expect(lang).toBe(isFrench(address) ? 'fr' : 'en')
  const other = root.querySelector('header a.language')!
  expect(other.getAttribute('lang')).toBe(lang === 'fr' ? 'en' : 'fr')
  expect(addresses.has(other.getAttribute('href')!)).toBe(true)

  const alternates = Object.fromEntries(
    root
      .querySelectorAll('link[rel=alternate]')
      .map((e) => [e.getAttribute('hreflang'), new URL(e.getAttribute('href')!).pathname]),
  )
  if (address.endsWith('/404')) return expect(alternates).toEqual({})
  expect(alternates[lang!]).toBe(address)
  expect(alternates[lang === 'fr' ? 'en' : 'fr']).toBe(other.getAttribute('href'))
  expect(alternates['x-default']).toBe(alternates.en)
})

test.each([...addresses])('%s only leads to pages that exist, in its language', (address, root) => {
  const links = root
    .querySelectorAll('a[href^="/"]')
    .filter((e) => !e.classList.contains('language'))
    .map((e) => e.getAttribute('href')!)
  expect(links.length).toBeGreaterThan(5)
  expect(links.filter((href) => !addresses.has(href) || isFrench(href) !== isFrench(address))).toEqual([])
})
