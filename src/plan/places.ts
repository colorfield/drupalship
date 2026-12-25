import type { Note } from '../i18n/en.plan'
import type { View } from '../ship/stage'

interface Place extends View {
  /** The row of labels that it goes to on a wide screen. */
  row: 'above' | 'below'
  /** What lights up with it, by the start of the names. */
  lights: string[]
}

const BOW = ['head_', 'fin_', 'nose']

/** Where each note points at in the ship taken apart, and how to look at it from nearby. */
export const PLACES: Record<Note['id'], Place> = {
  engine: {
    part: 'core',
    span: 3.4,
    yaw: -0.62,
    row: 'below',
    lights: ['core', 'ring_', 'pinion_', 'drive'],
  },
  cms: {
    part: 'housing_port',
    offset: [-1.1, -1.12, 0.2],
    span: 4.6,
    yaw: 0.35,
    row: 'below',
    lights: ['housing_', 'beam_', 'neck'],
  },
  look: { part: 'head_bottom', span: 4.6, yaw: -0.6, pitch: 0.1, row: 'below', lights: BOW },
  languages: { part: 'antenna_dish_2', span: 2.6, yaw: -0.5, row: 'above', lights: ['antenna_'] },
  review: { part: 'signals_port', span: 1.9, yaw: -0.5, row: 'above', lights: ['signals_'] },
  headless: { part: 'head_bottom', span: 4.6, yaw: -0.6, pitch: 0.1, row: 'below', lights: BOW },
  integrations: {
    part: 'satellite_port',
    span: 2.8,
    yaw: -0.5,
    row: 'above',
    lights: ['satellite_', 'arm_'],
  },
  ai: { part: 'companion_body', span: 2.4, row: 'below', lights: ['companion'] },
  visual: {
    part: 'head_top',
    offset: [0.4, 0.5, 0.4],
    span: 4,
    yaw: -0.7,
    pitch: 0.36,
    row: 'above',
    lights: ['head_top', 'head_bottom', 'aft_top', 'aft_bottom'],
  },
  shop: { part: 'crate_2', span: 2.8, yaw: -0.6, pitch: 0.1, row: 'below', lights: ['crate_', 'cargo_'] },
}

/** Puts labels side by side, each as near as possible to its part. Returns their left edges. */
export function spread(wanted: number[], width: number, from: number, to: number, gap: number): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b])
  const left = wanted.map((x) => x - width / 2)
  // Neighbours that overlap share the way, a few times over.
  for (let turn = 0; turn < 24; turn++)
    order.slice(1).forEach((i, k) => {
      const over = left[order[k]] + width + gap - left[i]
      if (over <= 0) return
      left[order[k]] -= over / 2
      left[i] += over / 2
    })
  // Then one pass from each side, so that the row stays in the window.
  let edge = from
  for (const i of order) {
    left[i] = Math.max(left[i], edge)
    edge = left[i] + width + gap
  }
  edge = to
  for (const i of order.reverse()) {
    left[i] = Math.min(left[i], edge - width)
    edge = left[i] - gap
  }
  return left
}
