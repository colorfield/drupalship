import { spread } from './places'

const overlaps = (left: number[], width: number, gap: number) =>
  [...left].sort((a, b) => a - b).some((x, i, all) => i > 0 && x - all[i - 1] < width + gap - 0.01)

test('a label stands above its part when there is room', () => {
  expect(spread([300, 800], 200, 40, 1400, 20)).toEqual([200, 700])
})

test.each([
  ['crowded in the middle', [700, 705, 710, 720, 730]],
  ['against the right edge', [1390, 1380, 1395, 1300]],
  ['against the left edge', [20, 0, 60, -40]],
  ['out of order', [900, 100, 905, 110]],
])('labels stay apart and in the window: %s', (_, wanted) => {
  const left = spread(wanted, 230, 40, 1400, 28)
  expect(overlaps(left, 230, 28)).toBe(false)
  expect(Math.min(...left)).toBeGreaterThanOrEqual(40)
  expect(Math.max(...left) + 230).toBeLessThanOrEqual(1400)
})

test('labels keep the order of their parts, so that no two lines cross', () => {
  const wanted = [900, 100, 905, 110]
  const left = spread(wanted, 230, 40, 1400, 28)
  const order = (values: number[]) => values.map((_, i) => i).sort((a, b) => values[a] - values[b])
  expect(order(left)).toEqual(order(wanted))
})
