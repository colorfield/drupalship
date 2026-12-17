// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { GUIDE_IDS } from '../lib/guides'

const ROOT = join(import.meta.dirname, 'guides', 'en')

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

const guides = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.mdx'))
  .map((file) => {
    const [, front, body] = readFileSync(join(ROOT, file), 'utf8').match(/^---\n(.*?)\n---\n(.*)$/s)!
    return { id: file.replace(/\.mdx$/, ''), front: parse(front), body }
  })

const readings = (body: string) =>
  [...body.matchAll(/<Reading for="(\w+)">(.*?)<\/Reading>/gs)].map(([, role, text]) => ({ role, text }))

test('there are guides', () => expect(guides.length).toBeGreaterThan(0))

describe.each(guides)('$id', ({ id, front, body }) => {
  test('is one of the planned guides', () => expect(GUIDE_IDS).toContain(id))

  test('points to other planned guides only', () => {
    const links = [...body.matchAll(/\]\(\/((?:decide|understand|ai|try)\/[\w-]+)/g)].map((m) => m[1])
    for (const target of [...front.related, ...links]) {
      expect(GUIDE_IDS).toContain(target)
      expect(target).not.toBe(id)
    }
  })

  test('has one reading per role, or none when it addresses one role', () => {
    const expected = (front.roles ?? ['decide', 'build']).length === 2 ? ['decide', 'build'] : []
    expect(readings(body).map((r) => r.role)).toEqual(expected)
  })

  test('keeps each reading under 600 words', () => {
    const common = words(body.replace(/<Reading.*<\/Reading>/s, ''))
    const longest = Math.max(0, ...readings(body).map((r) => words(r.text)))
    expect(common + longest).toBeLessThanOrEqual(600)
  })

  test('names no closed source product', () => {
    const text = [front.title, front.short, body.replace(/\]\([^)]*\)/g, ']')].join('\n')
    expect(text.match(BANNED)?.[0]).toBeUndefined()
  })
})
