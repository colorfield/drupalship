import type { Need } from '../../plan/rules'
import type { Eye, Planet, Point, Shot } from './film'

const smooth = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return x * x * (3 - 2 * x)
}
/** Fast, then slower and slower. */
const settle = (t: number, seconds: number, power = 3) =>
  1 - (1 - Math.min(1, Math.max(0, t / seconds))) ** power
const burst = (t: number, at: number, width: number) => Math.exp(-(((t - at) / width) ** 2))

/** Catmull-Rom: no jolt where two parts of the way meet. */
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)

/** A camera that goes through some places: already moving at the first picture, and still at the last. */
function path(seconds: number, keys: Eye[], ease = (x: number) => x) {
  return (t: number): Eye => {
    const x = ease(Math.min(1, Math.max(0, t / seconds))) * (keys.length - 1)
    const i = Math.min(keys.length - 2, Math.floor(x))
    const mix = (read: (eye: Eye) => number) => {
      const [from, to] = [read(keys[i]), read(keys[i + 1])]
      const before = keys[i - 1] ? read(keys[i - 1]) : 2 * from - to
      const after = keys[i + 2] ? read(keys[i + 2]) : 2 * to - from
      return curve(before, from, to, after, x - i)
    }
    const point = (read: (eye: Eye) => Point) => [0, 1, 2].map((k) => mix((eye) => read(eye)[k])) as Point
    return {
      at: point(({ at }) => at),
      on: point(({ on }) => on),
      lens: mix(({ lens }) => lens),
      tilt: mix(({ tilt = 0 }) => tilt),
      place: [mix(({ place = [0.5, 0.5] }) => place[0]), mix(({ place = [0.5, 0.5] }) => place[1])],
    }
  }
}

/** The same shot for the two formats: 4 by 5, then 16 by 9. */
const both = (tall: (t: number) => Eye, wide: (t: number) => Eye) => (t: number, isTall: boolean) =>
  (isTall ? tall : wide)(t)

const WITH: Need[] = ['review', 'shop', 'languages', 'integrations', 'visual', 'ai']
/** The ship before and after the need at this place. */
const upTo = (count: number) => WITH.slice(0, count)
const adds = (count: number, at = 0): Shot['cues'] => [[at, ({ set }) => set('platform', upTo(count))]]

/** In the order of the film. */
export const SHOTS: Record<string, Shot> = {
  question: {
    seconds: 3,
    size: 'platform',
    needs: upTo(5),
    wisps: 0.7,
    // The first picture stands for the whole film: a clear sky behind the words.
    from: 80,
    eye: both(
      path(3, [
        { at: [-10.2, 0.4, 5], on: [-3.4, 0.2, 0.9], lens: 60, tilt: 0.05, place: [0.52, 0.62] },
        { at: [-3.4, 1.9, 7], on: [-0.2, 0.3, 0.4], lens: 60, place: [0.5, 0.67] },
        { at: [6.4, 1.7, 7.4], on: [2.9, 0.5, 0], lens: 58, tilt: -0.05, place: [0.5, 0.67] },
      ]),
      path(3, [
        { at: [-10.4, 0.3, 4.8], on: [-3.4, 0.2, 0.9], lens: 43, tilt: 0.05, place: [0.64, 0.62] },
        { at: [-3.4, 1.6, 7.2], on: [-0.2, 0.3, 0.4], lens: 54, place: [0.75, 0.71] },
        { at: [7, 1.7, 7.6], on: [2.7, 0.5, 0], lens: 50, tilt: -0.05, place: [0.7, 0.7] },
      ]),
    ),
    flow: () => ({ speed: 52, power: 0.62 }),
    words: () => [
      { as: 'title', text: 'Is Drupal right', from: -1 },
      { as: 'title', text: 'for your project?', from: -1 },
    ],
  },
  describe: {
    seconds: 1.8,
    size: 'platform',
    needs: [],
    apart: true,
    pace: (t) => 1.5 - 0.35 * smooth(t, 0.6, 1.4),
    wisps: 0.4,
    from: 90,
    eye: both(
      path(1.8, [
        { at: [6.4, 1.6, 10.4], on: [0, 0, 0], lens: 54, tilt: -0.06, place: [0.5, 0.63] },
        { at: [-1, 2.6, 12.4], on: [0, 0.1, 0], lens: 52, place: [0.5, 0.63] },
        { at: [-9.4, 3, 11.6], on: [-0.4, 0.2, 0], lens: 50, tilt: 0.03, place: [0.5, 0.63] },
      ]),
      path(1.8, [
        { at: [6.4, 1.6, 9.8], on: [0, 0, 0], lens: 44, tilt: -0.06, place: [0.57, 0.6] },
        { at: [-1, 2.6, 11.4], on: [0, 0.1, 0], lens: 43, place: [0.58, 0.6] },
        { at: [-9.4, 3, 10], on: [-0.4, 0.2, 0], lens: 42, tilt: 0.03, place: [0.6, 0.6] },
      ]),
    ),
    words: () => [{ as: 'title', text: 'Describe it.' }],
  },
  review: {
    seconds: 1.05,
    size: 'platform',
    needs: upTo(0),
    pace: 1.5,
    from: 210,
    eye: both(
      path(1.05, [
        { at: [5.7, 0.7, 4.6], on: [2.95, 0.72, 0.9], lens: 38, tilt: 0.05, place: [0.48, 0.6] },
        { at: [4.1, 1.9, 5], on: [2.95, 0.72, 0.9], lens: 32, place: [0.52, 0.6] },
      ]),
      path(1.05, [
        { at: [5.9, 0.7, 4.5], on: [2.95, 0.72, 0.9], lens: 34, tilt: 0.05, place: [0.6, 0.62] },
        { at: [4.9, 1.9, 5], on: [2.95, 0.72, 0.9], lens: 31, place: [0.62, 0.66] },
      ]),
    ),
    cues: adds(1),
    words: () => [{ as: 'tick', text: 'Review before publishing', at: 0.12 }],
  },
  shop: {
    seconds: 1.15,
    size: 'platform',
    needs: upTo(1),
    pace: 1.75,
    wisps: 0.5,
    from: 380,
    eye: both(
      path(1.15, [
        { at: [5, -3.6, 6], on: [0, -1.8, 0], lens: 54, tilt: -0.05, place: [0.5, 0.74] },
        { at: [2.4, -2.4, 7], on: [0, -1.8, 0], lens: 52, place: [0.5, 0.74] },
      ]),
      path(1.15, [
        { at: [5.6, -3.6, 5.6], on: [0, -1.8, 0], lens: 44, tilt: -0.05, place: [0.64, 0.72] },
        { at: [3.8, -2.6, 6.8], on: [0, -1.8, 0], lens: 43, place: [0.66, 0.74] },
      ]),
    ),
    cues: adds(2),
    words: () => [{ as: 'tick', text: 'Online sales', at: 0.12 }],
  },
  languages: {
    seconds: 1.2,
    size: 'platform',
    needs: upTo(2),
    pace: 1.6,
    from: 150,
    eye: both(
      path(1.2, [
        { at: [3.6, 2, 5], on: [0, 2.7, 0], lens: 44, tilt: 0.03, place: [0.5, 0.62] },
        { at: [1.2, 3.5, 5.4], on: [0, 2.7, 0], lens: 43, place: [0.5, 0.62] },
      ]),
      path(1.2, [
        { at: [3.6, 2, 5], on: [0, 2.6, 0], lens: 38, tilt: 0.03, place: [0.62, 0.56] },
        { at: [1.2, 3.5, 5.4], on: [0, 2.6, 0], lens: 37, place: [0.62, 0.56] },
      ]),
    ),
    cues: adds(3),
    words: () => [{ as: 'tick', text: 'Several languages', at: 0.12 }],
  },
  integrations: {
    seconds: 1.2,
    size: 'platform',
    needs: upTo(3),
    pace: 1.7,
    from: 260,
    eye: both(
      path(1.2, [
        { at: [-7.2, 2.6, 7.2], on: [-2.4, 1.6, 1], lens: 50, tilt: -0.03, place: [0.5, 0.6] },
        { at: [-4.6, 4.2, 8], on: [-2, 1.6, 1], lens: 48, place: [0.5, 0.6] },
      ]),
      path(1.2, [
        { at: [-7.2, 2.6, 7.2], on: [-2.4, 1.6, 1], lens: 40, tilt: -0.03, place: [0.6, 0.58] },
        { at: [-4.6, 4.2, 8], on: [-2, 1.6, 1], lens: 38, place: [0.6, 0.58] },
      ]),
    ),
    cues: adds(4),
    words: () => [{ as: 'tick', text: 'Exchange data', at: 0.12 }],
  },
  visual: {
    seconds: 1.75,
    size: 'platform',
    needs: upTo(4),
    pace: 1.2,
    wisps: 0.5,
    from: 320,
    eye: both(
      path(1.75, [
        { at: [9.4, 1.4, 5.4], on: [5, 0.4, 0], lens: 50, tilt: 0.06, place: [0.5, 0.62] },
        { at: [6, 2.4, 11.4], on: [1.8, 0.3, 0], lens: 52, place: [0.5, 0.62] },
        { at: [-2.4, 3.8, 18.6], on: [0.5, 0.3, 0], lens: 53, place: [0.5, 0.61] },
      ]),
      path(1.75, [
        { at: [9.4, 1.4, 5.4], on: [5, 0.4, 0], lens: 42, tilt: 0.06, place: [0.6, 0.6] },
        { at: [6, 2.2, 9], on: [1.8, 0.3, 0], lens: 42, place: [0.58, 0.62] },
        { at: [-2.4, 3.2, 13.6], on: [0.5, 0.3, 0], lens: 42, place: [0.55, 0.62] },
      ]),
    ),
    cues: adds(5),
    words: () => [{ as: 'tick', text: 'Pages composed visually', at: 0.12 }],
  },
  ai: {
    seconds: 1.6,
    size: 'platform',
    needs: upTo(5),
    before: 0.45,
    pace: 1.1,
    wisps: 0.5,
    from: 430,
    eye: both(
      path(1.6, [
        { at: [6.4, 2.2, 8], on: [4, 1.9, 2.2], lens: 44, place: [0.5, 0.58] },
        { at: [5.2, 2.3, 6.6], on: [3.9, 1.95, 2.2], lens: 42, place: [0.5, 0.58] },
      ]),
      path(1.6, [
        { at: [6.4, 2.2, 8], on: [4, 1.9, 2.2], lens: 36, place: [0.62, 0.55] },
        { at: [5.2, 2.3, 6.6], on: [3.9, 1.95, 2.2], lens: 34, place: [0.62, 0.55] },
      ]),
    ),
    robot: () => [3.9, 1.9, 2.4],
    cues: [
      [-0.4, ({ set }) => set('platform', WITH)],
      [1.05, ({ blink }) => blink()],
    ],
    words: () => [{ as: 'tick', text: 'Help from AI', at: 0.12 }],
  },
  engines: {
    seconds: 1.25,
    size: 'platform',
    needs: WITH,
    wisps: 0.4,
    from: 480,
    eye: both(
      path(1.25, [
        { at: [-9.6, -0.5, 3], on: [-5.5, 0, 1.4], lens: 52, tilt: -0.06, place: [0.5, 0.62] },
        { at: [-8.9, 0.5, 3.9], on: [-5.5, 0, 1.4], lens: 56, place: [0.5, 0.62] },
      ]),
      path(1.25, [
        { at: [-9.6, -0.5, 3], on: [-5.5, 0, 1.4], lens: 42, tilt: -0.06, place: [0.62, 0.58] },
        { at: [-8.9, 0.5, 3.9], on: [-5.5, 0, 1.4], lens: 46, place: [0.62, 0.58] },
      ]),
    ),
    flow: (t) => ({
      power: 0.1 + 0.9 * smooth(t, 0.42, 0.95),
      speed: 26 + 60 * smooth(t, 0.42, 1.25),
      shake: 0.0016 + 0.006 * smooth(t, 0.42, 0.8),
    }),
    words: () => [{ as: 'button', text: 'Lift off', at: 0.38 }],
  },
  departure: {
    seconds: 1.9,
    size: 'platform',
    needs: WITH,
    samples: 12,
    from: 560,
    eye: both(
      path(1.9, [
        { at: [-15.5, 2.6, 4.4], on: [0, 0.6, 0], lens: 52, tilt: 0.07, place: [0.5, 0.6] },
        { at: [-20, 1.6, 2], on: [0, 0.6, 0], lens: 60, place: [0.5, 0.6] },
        { at: [-54, -0.6, 0.6], on: [0, 0.6, 0], lens: 76, tilt: -0.08, place: [0.5, 0.58] },
      ]),
      path(1.9, [
        { at: [-14, 2.4, 4.4], on: [0, 0.6, 0], lens: 44, tilt: 0.07, place: [0.58, 0.6] },
        { at: [-18, 1.4, 2], on: [0, 0.6, 0], lens: 52, place: [0.56, 0.58] },
        { at: [-50, -0.6, 0.6], on: [0, 0.6, 0], lens: 68, tilt: -0.08, place: [0.54, 0.56] },
      ]),
    ),
    flow: (t) => ({
      power: 1,
      speed: 90 + 300 * smooth(t, 0, 1.4),
      space: smooth(t, 0.5, 1.45),
      rush: smooth(t, 0.7, 1.8),
      flash: burst(t, 1.92, 0.13),
      shake: 0.006,
    }),
    words: () => [
      { as: 'title', text: 'Get an honest' },
      { as: 'title', text: 'opinion.', from: 0.1 },
    ],
  },
  cms: {
    seconds: 1.4,
    size: 'platform',
    needs: WITH,
    opinion: 'cms',
    eye: both(
      path(1.4, [
        { at: [20, 2, 17], on: [1, 0.4, 0], lens: 44, place: [0.42, 0.68] },
        { at: [12.4, 2.4, 14], on: [0.6, 0.4, 0], lens: 44, place: [0.5, 0.68] },
        { at: [10, 2.4, 13.2], on: [0.4, 0.4, 0], lens: 44, place: [0.52, 0.68] },
      ]),
      path(1.4, [
        { at: [20, 2, 17], on: [1, 0.4, 0], lens: 34, place: [0.5, 0.66] },
        { at: [12.4, 2.2, 13], on: [0.6, 0.4, 0], lens: 36, place: [0.55, 0.66] },
        { at: [10, 2.2, 12], on: [0.4, 0.4, 0], lens: 36, place: [0.56, 0.66] },
      ]),
    ),
    flow: (t) => ({
      space: 1,
      power: 0.5,
      rush: 0.8 * (1 - smooth(t, 0, 0.7)),
      flash: burst(t, -0.02, 0.17),
    }),
    planets: (t, tall) => {
      const near = settle(t + 0.35, 2.2)
      return tall
        ? [[0.6 + 0.18 * near, 0.52 - 0.04 * near, 0.26 * near]]
        : [[0.62 + 0.2 * near, 0.46 - 0.08 * near, 0.4 * near]]
    },
    robot: () => [3.4, 2.6, 2.2],
    words: () => [
      { as: 'line', text: 'Heading for' },
      { as: 'title', text: 'Drupal CMS', from: 0.06 },
    ],
  },
  core: {
    seconds: 1.05,
    size: 'editorial',
    needs: ['languages', 'review', 'integrations'],
    opinion: 'core',
    eye: both(
      path(1.05, [
        { at: [-15, 3.4, 8], on: [0.6, 0.4, 0], lens: 46, tilt: 0.06, place: [0.42, 0.68] },
        { at: [-10.4, 2.8, 11.6], on: [0.6, 0.4, 0], lens: 44, place: [0.48, 0.68] },
      ]),
      path(1.05, [
        { at: [-15, 3.4, 7], on: [0.6, 0.4, 0], lens: 36, tilt: 0.06, place: [0.46, 0.66] },
        { at: [-10.4, 2.8, 10], on: [0.6, 0.4, 0], lens: 36, place: [0.5, 0.66] },
      ]),
    ),
    flow: (t) => ({ space: 1, power: 0.6, rush: 0.5 * (1 - smooth(t, 0, 0.6)) }),
    planets: (t, tall) => {
      const near = settle(t + 0.6, 2.4)
      return tall
        ? [
            [0.62 + 0.16 * near, 0.5 - 0.04 * near, 0.25 * near],
            [0.3 - 0.06 * near, 0.4 - 0.02 * near, 0.045 * near],
          ]
        : [
            [0.66 + 0.18 * near, 0.44 - 0.06 * near, 0.36 * near],
            [0.5, 0.3 - 0.04 * near, 0.06 * near],
          ]
    },
    words: () => [
      { as: 'line', text: 'Heading for', from: -1 },
      { as: 'title', text: 'Drupal core' },
    ],
  },
  wordpress: {
    seconds: 1.5,
    size: 'few',
    needs: ['visual'],
    opinion: 'wordpress',
    eye: both(
      path(1.5, [
        { at: [15, -0.6, 10], on: [0, 0.2, 0], lens: 44, tilt: -0.06, place: [0.46, 0.68] },
        { at: [9.6, 0.8, 13.4], on: [0, 0.2, 0], lens: 44, place: [0.5, 0.68] },
      ]),
      path(1.5, [
        { at: [15, -0.6, 9], on: [0, 0.2, 0], lens: 35, tilt: -0.06, place: [0.5, 0.66] },
        { at: [9.6, 0.8, 11.6], on: [0, 0.2, 0], lens: 35, place: [0.55, 0.66] },
      ]),
    ),
    flow: (t) => ({ space: 1, power: 0.55, rush: 0.5 * (1 - smooth(t, 0, 0.6)) }),
    planets: (t, tall) => {
      const near = settle(t + 0.6, 2.8)
      return tall
        ? [[0.58 + 0.16 * near, 0.5 - 0.05 * near, 0.24 * near]]
        : [[0.62 + 0.18 * near, 0.44 - 0.06 * near, 0.35 * near]]
    },
    words: () => [
      { as: 'line', text: 'Another destination:' },
      { as: 'title', text: 'WordPress', from: 0.06 },
    ],
  },
  inside: {
    seconds: 2.7,
    size: 'platform',
    // Without what would fly in front of the words.
    needs: ['review', 'shop', 'visual'],
    opinion: 'cms',
    before: 0.25,
    pace: (t) => (t < 0 ? 1 : 1.15),
    eye: both(
      path(2.7, [
        { at: [7.4, 1.4, 14.5], on: [0, 0, 0], lens: 50, tilt: 0.05, place: [0.5, 0.64] },
        { at: [3.6, 1.6, 11.6], on: [0, 0, 0], lens: 50, place: [0.5, 0.64] },
        { at: [1.8, 1.2, 8.8], on: [0, 0, 0], lens: 48, tilt: -0.04, place: [0.5, 0.66] },
      ]),
      path(2.7, [
        { at: [7.4, 1, 13.5], on: [0, 0, 0], lens: 42, tilt: 0.05, place: [0.62, 0.58] },
        { at: [4.4, 1, 10.8], on: [0, 0, 0], lens: 45, place: [0.67, 0.62] },
        { at: [2.8, 0.8, 8], on: [0, 0, 0], lens: 48, tilt: -0.04, place: [0.71, 0.64] },
      ]),
    ),
    flow: () => ({ space: 1, power: 0.2 }),
    planets: () => [[0.5, 1.9, 0.5]] as [Planet],
    cues: [[-0.25, ({ rig }) => rig.explode(true)]],
    words: () => [
      { as: 'title', text: 'Then look inside.' },
      { as: 'line', text: '19 guides, in English and French', from: 0.7 },
    ],
  },
  address: {
    seconds: 3,
    size: 'platform',
    needs: WITH,
    opinion: 'cms',
    before: 1,
    eye: both(
      path(3, [
        { at: [13.4, 1.8, 13], on: [0.5, 0.3, 0], lens: 46, tilt: 0.03, place: [0.5, 0.66] },
        { at: [8.2, 2.4, 16], on: [0.5, 0.3, 0], lens: 46, place: [0.5, 0.66] },
      ]),
      path(3, [
        { at: [13.4, 1.8, 11.4], on: [0.5, 0.3, 0], lens: 36, tilt: 0.03, place: [0.55, 0.64] },
        { at: [8.2, 2.2, 13.6], on: [0.5, 0.3, 0], lens: 36, place: [0.55, 0.64] },
      ]),
    ),
    flow: () => ({ space: 1, power: 0.34 }),
    planets: (t, tall) => (tall ? [[0.79 - 0.012 * t, 0.46, 0.255]] : [[0.84 - 0.01 * t, 0.36, 0.38]]),
    robot: () => [3.4, 2.7, 2.4],
    cues: [[1.7, ({ blink }) => blink()]],
    words: () => [{ as: 'address', text: 'drupalship.org' }],
  },
}
