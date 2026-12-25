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

const guides = pages.filter(({ file }) => /^(decide|understand|ai|try)\//.test(file))

test.each(guides)('$file holds both readings, or is marked for developers', ({ root }) => {
  const readings = root.querySelectorAll('section[data-for]').map((e) => e.getAttribute('data-for'))
  const developersOnly = root.querySelector('.only')?.text.trim() === 'Written for developers'
  expect(readings).toEqual(developersOnly ? [] : ['decide', 'build'])
})

test.each(pages)('$file sets the role and the theme before the first stylesheet', ({ root }) => {
  const head = root.querySelector('head')!.toString()
  const script = head.indexOf('dataset.role')
  expect(script).toBeGreaterThan(0)
  expect(script).toBeLessThan(head.search(/<link[^>]+rel="?stylesheet|<style/))
})
