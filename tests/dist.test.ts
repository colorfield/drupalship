// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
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
