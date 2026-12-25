// Films the ship, to announce the site: draws the pictures one by one, then has
// ffmpeg put them together. Needs Google Chrome, ffmpeg, and `pnpm dev` in
// another terminal.
//   pnpm film              both formats, in ../drupalship-promo
//   pnpm film tall         only this one: tall (4 by 5) or wide (16 by 9)
//   pnpm film wide ai cms  films these shots again, and keeps the others
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'
import type { Film } from '../src/ship/film/film'

const PAGE = `${process.env.BASE ?? 'http://localhost:4321'}/film`
const OUT = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'drupalship-promo')
const FORMATS = { tall: [1080, 1350], wide: [1920, 1080] } as const
const LANES = 3

type Format = keyof typeof FORMATS
type Page = Window & { film: Promise<Film>; reel: Film }

const wanted = process.argv.slice(2)
const formats = (Object.keys(FORMATS) as Format[]).filter(
  (format) => wanted.includes(format) || !wanted.some((name) => name in FORMATS),
)
const chosen = wanted.filter((name) => !(name in FORMATS))

const rushes = (format: Format) => join(OUT, 'rushes', format)
for (const format of formats) mkdirSync(rushes(format), { recursive: true })

function ffmpeg(...options: string[]) {
  const { status } = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...options], { stdio: 'inherit' })
  if (status) throw new Error('ffmpeg failed')
}

async function open(format: Format) {
  const browser = await puppeteer.launch({
    channel: 'chrome',
    args: [
      ...['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--force-color-profile=srgb'],
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
    ],
  })
  const page = await browser.newPage()
  // The stage draws less on a small screen.
  await page.evaluateOnNewDocument(() => {
    for (const side of ['width', 'height']) Object.defineProperty(screen, side, { value: 2000 })
  })
  const [width, height] = FORMATS[format]
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.goto(PAGE)
  await page.waitForFunction(() => 'film' in window)
  const lengths = await page.evaluate(async () => {
    const here = window as unknown as Page
    here.reel = await here.film
    return here.reel.names
  })
  return { browser, page, lengths }
}

/** One file for each shot, almost without loss, so that a shot can be filmed again on its own. */
async function film(format: Format, name: string, { page, lengths }: Awaited<ReturnType<typeof open>>) {
  const encoder = spawn(
    'ffmpeg',
    [
      ...['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'png', '-i', '-'],
      ...['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-pix_fmt', 'yuv444p'],
      ...['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '6', join(rushes(format), `${name}.mkv`)],
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const done = new Promise((resolve) => encoder.on('close', resolve))
  await page.evaluate((name) => (window as unknown as Page).reel.start(name), name)
  for (let left = Math.round(lengths[name] * 60); left > 0; left--) {
    await page.evaluate(() => (window as unknown as Page).reel.picture())
    const picture = await page.screenshot({ type: 'png', optimizeForSpeed: true })
    if (!encoder.stdin.write(picture)) await new Promise((resolve) => encoder.stdin.once('drain', resolve))
  }
  encoder.stdin.end()
  if (await done) throw new Error(`ffmpeg failed on ${name}`)
}

/** Puts the shots together: a file to keep, and a light one for the networks that limit the size. */
function assemble(format: Format, names: string[]) {
  const list = join(rushes(format), 'list.txt')
  writeFileSync(list, names.map((name) => `file '${name}.mkv'\n`).join(''))
  const colours = [
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-colorspace',
    'bt709',
    '-color_range',
    'tv',
  ]
  for (const [suffix, ...quality] of [
    ['', '-crf', '15', '-preset', 'slow'],
    ['-light', '-crf', '23', '-preset', 'slow'],
  ])
    ffmpeg(
      ...['-f', 'concat', '-safe', '0', '-i', list, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', ...quality],
      // No more references than phones can decode at this size.
      ...['-profile:v', 'high', '-refs', '4', '-tune', 'film', ...colours, '-movflags', '+faststart'],
      join(OUT, `drupalship-${format}${suffix}.mp4`),
    )
}

const started = Date.now()
const first = await open(formats[0])
const all = Object.keys(first.lengths)
await first.browser.close()
const unknown = chosen.filter((name) => !all.includes(name))
if (unknown.length) throw new Error(`No such shot: ${unknown.join(', ')}. There are: ${all.join(', ')}`)
const queue = formats.flatMap((format) => (chosen.length ? chosen : all).map((name) => ({ format, name })))

await Promise.all(
  Array.from({ length: Math.min(LANES, queue.length) }, async () => {
    let lane: (Awaited<ReturnType<typeof open>> & { format: Format }) | undefined
    try {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { format, name } = next
        if (lane?.format !== format) {
          await lane?.browser.close()
          lane = { ...(await open(format)), format }
        }
        const from = Date.now()
        await film(format, name, lane)
        console.log(`${format} ${name}  ${((Date.now() - from) / 1000).toFixed(1)} s`)
      }
    } finally {
      await lane?.browser.close()
    }
  }),
)
for (const format of formats) {
  const missing = all.filter((name) => !existsSync(join(rushes(format), `${name}.mkv`)))
  if (missing.length) console.log(`${format}: still to film: ${missing.join(', ')}`)
  else assemble(format, all)
}
console.log(`${((Date.now() - started) / 1000).toFixed(0)} s`)
// Chrome leaves its updater behind, still connected to this script, which would wait for it.
process.exit()
