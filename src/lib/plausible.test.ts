import { serializePlan } from '../plan/url'
import { ALL_PLANS } from '../plan/all-plans'
import { cleanUrl, count, transformRequest } from './plausible'

const HOME = 'https://www.drupalship.org/'

test('the plan and the role never leave the page', () => {
  expect(cleanUrl(`${HOME}?size=few&needs=ai&start=ready&from=drupal7&role=build&utm_source=x#opinion`)).toBe(
    `${HOME}?utm_source=x`,
  )
  for (const plan of ALL_PLANS) expect(cleanUrl(HOME + serializePlan(plan, 'build'))).toBe(HOME)
})

test('keeps only what says where the visit comes from', () => {
  const kept = `${HOME}fr/decide?utm_source=a&utm_campaign=b&ref=c&source=d`
  expect(cleanUrl(`${kept}&email=x&preference=y`)).toBe(kept)
  expect(cleanUrl(`${HOME}decide/hosting`)).toBe(`${HOME}decide/hosting`)
})

test('cleans the page before too, when it is one of ours', () => {
  const sent = (r: string | null) => transformRequest({ u: HOME, r }).r
  expect(sent(`${HOME}?needs=ai`)).toBe(HOME)
  expect(sent('https://example.org/?q=drupal')).toBe('https://example.org/?q=drupal')
  expect(sent('nonsense')).toBe('nonsense')
  expect(sent(null)).toBe(null)
})

/** Only what `count` touches. */
const page = (host: string) =>
  Object.assign(new EventTarget(), {
    location: { host },
    document: document.implementation.createHTMLDocument(),
  }) as unknown as Window

test('counts on the site only, not on a preview', () => {
  for (const host of ['localhost:4321', 'drupalship-abc.vercel.app']) {
    const win = page(host)
    count(win)
    win.dispatchEvent(new CustomEvent('plancompleted'))
    expect(win.document.scripts).toHaveLength(0)
    expect(win.plausible).toBeUndefined()
  }
})

test('says that a plan is completed or a guide opened, and nothing of the choices', () => {
  const win = page('www.drupalship.org')
  count(win)
  expect(win.document.scripts[0].src).toMatch(/^https:\/\/plausible\.colorfield\.dev\/js\//)
  win.dispatchEvent(new CustomEvent('plancompleted'))
  const waiting = win.plausible!.q
  expect(waiting).toEqual([['Flight plan completed']])

  const arrived = vi.fn()
  win.plausible = arrived
  win.dispatchEvent(new CustomEvent('planguide', { detail: 'decide/hosting' }))
  expect(arrived).toHaveBeenCalledWith('Guide opened from plan', { props: { guide: 'decide/hosting' } })
})
