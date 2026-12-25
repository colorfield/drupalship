// Takes the pictures of the site out of the 3D model of the ship, and writes
// them in public/. Needs Google Chrome, and `pnpm dev` in another terminal.
//   pnpm pictures           takes them all
//   pnpm pictures og need-  only those whose names start like this
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
import type { Need, Size } from '../src/plan/rules'
import type { Frame, Shot, Studio } from '../src/ship/studio'

const STUDIO = `${process.env.BASE ?? 'http://localhost:4321'}/studio`
const PUBLIC = join(import.meta.dirname, '..', 'public')
/** Where the parts of ANATOMY are in their picture, from 0 to 1. */
const PLACES = join(import.meta.dirname, '..', 'src/data/anatomy.json')
const LANES = 4

type Picture = Shot & Partial<Frame>

/** A sky as wide as the page, with room for a title on its left. */
const banner = { width: 1920, height: 640, quality: 0.82 }
const both = (name: string, shot: Picture): [string, Picture][] => [
  [`ship/${name}-day.webp`, { ...banner, ...shot }],
  [`ship/${name}-night.webp`, { ...banner, ...shot, dark: true }],
]
/** The planet in the corner, clear of the ship and of the robot. */
const CORNER: Shot['planet'] = [0.95, 0.29, 0.21]
/** The parts that would hide the heart of the ship. */
const aft = ['aft', 'engine', 'pod', 'tank', 'satellite', 'arm']

/** The part that a need adds, on its own. */
const part = (need: Need, only: string[], view: Shot['view'], needs = [need]): [string, Picture] => [
  `ship/need-${need}.webp`,
  { width: 288, height: 192, cut: true, size: 'editorial', needs, only, view },
]
/** The three sizes on one scale. */
const whole = (size: Size): [string, Picture] => [
  `ship/size-${size}.webp`,
  {
    ...{ width: 480, height: 200, cut: true, size },
    ...{ view: { part: 'core', span: 6.3, yaw: -0.35, pitch: 0.16 }, at: [0.485, 0.53] },
  },
]

/** What stands for each part of `system`, in src/i18n/en.ts, when the ship is taken apart. */
const ANATOMY = [
  { part: 'core' },
  { part: 'housing_port', offset: [-1.1, -1.12, 0.2] },
  { part: 'crate_2' },
  { part: 'satellite_starboard' },
  { part: 'head_bottom' },
  { part: 'head_top', offset: [-0.2, 0.42, 0] },
  { part: 'companion_body', offset: [0, -0.85, 0] },
] satisfies Frame['locate']

const PICTURES: Record<string, Picture> = Object.fromEntries([
  [
    'og.jpeg',
    {
      ...{ width: 1200, height: 630, type: 'image/jpeg', quality: 0.88, signed: true },
      ...{ needs: ['languages', 'integrations', 'visual', 'ai', 'review'], space: 'cms' },
      ...{ at: [0.42, 0.57], room: [0.8, 0.72], planet: CORNER },
    },
  ],
  // What the home page shows when the ship itself cannot be drawn.
  [
    'ship/ship.webp',
    { width: 1200, height: 585, cut: true, size: 'editorial', needs: ['languages', 'review', 'ai'] },
  ],
  ...both('decide', {
    needs: ['languages', 'integrations', 'visual'],
    ...{ yaw: 0.95, pitch: 0.13, at: [0.735, 0.55], room: [0.48, 0.86] },
  }),
  ...both('understand', {
    ...{ needs: ['visual'], apart: true, without: [...aft, 'beam', 'head', 'fin', 'nose', 'neck'] },
    ...{ view: { part: 'core', span: 5.3, yaw: -0.62, pitch: 0.2 }, at: [0.72, 0.52] },
  }),
  ...both('ai', {
    ...{ needs: ['ai', 'visual'], without: aft, robot: [-2.1, 0.7, 2.4] },
    ...{ view: { part: 'core', span: 4.75, yaw: -0.56, pitch: 0.17 }, at: [0.78, 0.57] },
  }),
  ...both('try', {
    needs: ['visual'],
    ...{ since: 1.2, view: { part: 'aft_frame', span: 6.1, yaw: 2.28, pitch: 0.12 }, at: [0.79, 0.5] },
  }),
  [
    'ship/about.webp',
    {
      ...{ ...banner, dark: true, space: 'cms' },
      ...{ needs: ['languages', 'integrations', 'visual', 'ai', 'review'] },
      ...{ at: [0.66, 0.56], room: [0.4, 0.74], planet: CORNER },
    },
  ],
  [
    'ship/lost.webp',
    {
      ...{ ...banner, dark: true, needs: ['ai'], only: ['companion'] },
      ...{ view: { part: 'companion_body', span: 3.2, yaw: -0.6, pitch: 0.2 }, at: [0.74, 0.52] },
    },
  ],
  [
    'ship/anatomy.webp',
    {
      ...{ width: 1600, height: 640, cut: true, apart: true, locate: ANATOMY },
      ...{ needs: ['languages', 'integrations', 'visual', 'ai', 'shop'], room: [0.98, 0.98] },
    },
  ],
  part('languages', ['antenna_'], {
    ...{ part: 'antenna_masts', span: 1.95, yaw: -0.55, pitch: 0.2, offset: [0, 0.45, 0] },
  }),
  part('review', ['signals_port'], { part: 'signals_port', span: 0.95, yaw: -0.75, pitch: 0.25 }),
  part(
    'headless',
    ['head_', 'fin_', 'nose'],
    { part: 'head_deck', span: 3.7, yaw: -0.7, pitch: 0.25, offset: [-0.3, 0, 0] },
    ['visual'],
  ),
  part('integrations', ['satellite_port', 'arm_upper_port', 'arm_fore_port'], {
    ...{ part: 'satellite_port', span: 2.2, yaw: -0.5, pitch: 0.35, offset: [0.2, -0.3, 0] },
  }),
  part('ai', ['companion'], { part: 'companion_body', span: 2, offset: [0, 0.18, 0] }),
  part('visual', ['aft_top'], { part: 'aft_top', span: 3, yaw: -0.8, pitch: 0.42 }),
  part('shop', ['crate_', 'cargo_'], {
    ...{ part: 'crate_2', span: 2.3, yaw: -0.75, pitch: 0.32, offset: [0, 0.2, 0] },
  }),
  whole('few'),
  whole('editorial'),
  whole('platform'),
] as [string, Picture][])

const wanted = process.argv.slice(2)
const list = Object.entries(PICTURES).filter(
  ([file]) => !wanted.length || wanted.some((start) => file.replace('ship/', '').startsWith(start)),
)

const browser = await puppeteer.launch({
  channel: 'chrome',
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
})

async function take([file, { width, height, ...rest }]: [string, Picture]) {
  const { cut, signed, type, quality, locate, ...shot } = rest
  const frame = { width, height, cut, signed, type, quality, locate } as Frame
  const page = await browser.newPage()
  // The stage draws less on a small screen.
  await page.evaluateOnNewDocument(() => {
    for (const side of ['width', 'height']) Object.defineProperty(screen, side, { value: 2000 })
  })
  await page.setViewport({ width: frame.width, height: frame.height, deviceScaleFactor: 2 })
  await page.goto(STUDIO)
  await page.waitForFunction(() => 'studio' in window)
  const { picture, places } = await page.evaluate(
    async (shot, frame) =>
      (await (window as unknown as { studio: Promise<Studio> }).studio).take(shot, frame),
    shot as Shot,
    frame,
  )
  await page.close()
  const data = Buffer.from(picture.split(',')[1], 'base64')
  writeFileSync(join(PUBLIC, file), data)
  console.log(`${file}  ${Math.round(data.length / 1024)} KB`)
  if (!places.length) return
  const lines = places.map((at) => `  [${at.join(', ')}]`)
  writeFileSync(PLACES, `[\n${lines.join(',\n')}\n]\n`)
}

try {
  await Promise.all(
    Array.from({ length: LANES }, async () => {
      for (let next = list.shift(); next; next = list.shift()) await take(next)
    }),
  )
} finally {
  await browser.close()
}
