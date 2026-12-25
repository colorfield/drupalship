// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { ALL_PLANS } from '../plan/all-plans'
import { PLACES } from '../plan/places'
import { NEEDS, SIZES } from '../plan/rules'
import { loadModel } from './model'
import { orient, Rig } from './rig'

const FILE = join(import.meta.dirname, '../../public/ship/drupalship.glb.gz')

const load = async (data: Uint8Array) => {
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array(data)))
  return new Rig(await loadModel('/ship/drupalship.glb.gz'))
}
let rig: Rig
beforeAll(async () => {
  rig = await load(readFileSync(FILE))
})
afterAll(() => vi.unstubAllGlobals())

const shown = () =>
  new Set([...rig.model.parts].filter(([, { mesh }]) => mesh?.visible).map(([name]) => name))

test('the model stays light', () => {
  expect(readFileSync(FILE).byteLength).toBeLessThan(800_000)
})

test('reads the model even when the server has already unpacked it', async () => {
  const other = await load(gunzipSync(readFileSync(FILE)))
  expect([...other.model.parts.keys()]).toEqual([...rig.model.parts.keys()])
})

test.each(Object.entries(PLACES))('the note "%s" points at a part of the model', (_, { part, lights }) => {
  expect(rig.model.parts.get(part)?.mesh).toBeDefined()
  for (const start of lights)
    expect(
      [...rig.model.parts.keys()].some((name) => name.startsWith(start)),
      start,
    ).toBe(true)
})

test.each([
  ['languages', 'antenna_dish_1'],
  ['review', 'signals_port'],
  ['integrations', 'satellite_port'],
  ['shop', 'crate_6'],
] as const)('the need "%s" brings its part, and takes it away', (need, part) => {
  rig.set('editorial', [need])
  rig.update(Infinity, 0, 0)
  expect(shown()).toContain(part)
  rig.set('editorial', [])
  rig.update(Infinity, 0, 0)
  expect(shown()).not.toContain(part)
})

test('each size has its own stern, and only the largest has pods', () => {
  const sterns = SIZES.map((size) => {
    rig.set(size, [])
    for (let i = 0; i < 3; i++) rig.update(Infinity, 0, 0)
    return ['aft_small_body', 'aft_top', 'pod_port_shell'].filter((name) => shown().has(name))
  })
  expect(sterns).toEqual([['aft_small_body'], ['aft_top'], ['aft_top', 'pod_port_shell']])
})

test('a separate frontend moves the bow away from the rest', () => {
  const bow = () => rig.part('head').node.position.x
  rig.set('editorial', [])
  rig.update(Infinity, 0, 0)
  const attached = bow()
  rig.set('editorial', ['headless'])
  rig.update(Infinity, 0, 0)
  expect(bow()).toBeGreaterThan(attached + 2)
})

test('there is room for the whole ship, whatever the plan, assembled or taken apart', () => {
  const rooms = new Set<string>()
  for (const { size, needs } of ALL_PLANS)
    for (const apart of [0, 1]) {
      const key = `${size} ${needs} ${apart}`
      if (rooms.has(key)) continue
      rooms.add(key)
      rig.set(size, needs)
      const { width, height } = rig.room(orient(-0.66, 0.27), 27, apart)
      expect(width).toBeGreaterThan(8)
      expect(width).toBeLessThan(40)
      expect(height).toBeGreaterThan(3)
      expect(height).toBeLessThan(20)
    }
  expect(rooms.size).toBe(SIZES.length * 2 ** NEEDS.length * 2)
})

test('the ship taken apart is longer and higher', () => {
  rig.set('platform', [])
  const [whole, apart] = [0, 1].map((spread) => rig.room(orient(0, 0), 27, spread))
  expect(apart.width).toBeGreaterThan(whole.width + 3)
  expect(apart.height).toBeGreaterThan(whole.height + 2)
})
