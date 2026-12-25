import type { Need, Opinion, Size } from '../plan/rules'
import { Stage, type View } from './stage'

/** A picture of the ship for another page. scripts/pictures.ts lists them. */
export interface Shot {
  size?: Size
  needs?: Need[]
  dark?: boolean
  /** Middle of the subject, as parts of the picture. */
  at?: [x: number, y: number]
  /** What the camera is on. The whole ship when there is none. */
  view?: View
  /** Share of the picture that the whole ship may take. */
  room?: [width: number, height: number]
  apart?: boolean
  /** Turns the whole ship away from its usual pose. */
  yaw?: number
  pitch?: number
  roll?: number
  /** Near the planet of this opinion. */
  space?: Opinion
  /** The middle of this planet and its radius, as parts of the picture. Off the bow when there is none. */
  planet?: [x: number, y: number, radius: number]
  /** Seconds since the departure, to see the engines at work under the sky. */
  since?: number
  /** Only these parts, by the start of their names. */
  only?: string[]
  /** Leaves out these parts. */
  without?: string[]
  /** Where the robot waits, from the middle of the ship. */
  robot?: [along: number, up: number, across: number]
}

export interface Frame {
  width: number
  height: number
  /** Without the sky: what is not the ship is transparent. */
  cut?: boolean
  /** Signs the picture with the logo. */
  signed?: boolean
  type?: 'image/webp' | 'image/jpeg'
  quality?: number
  /** Places of the ship to find in the picture. */
  locate?: Pick<View, 'part' | 'offset'>[]
}

const among = (names: string[], name: string) => names.some((start) => name.startsWith(start))

/** Draws the ship as a shot asks, without motion. Only `pnpm dev` serves it, at /studio. */
export async function openStudio(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
  })!
  const stage = new Stage(canvas, { context, files: '/ship', still: true })
  await stage.load()
  const rig = stage['rig']!
  const ground = stage['backdrop'].material
  const sky = ground.fragmentShader
  let shot: Shot = {}

  // The shot has the last word on the pose, on what shows and on the places of the robot and of the planet.
  const pose = stage['pose'].bind(stage)
  stage['pose'] = (near) => {
    const { yaw, pitch, roll } = pose(near)
    return { yaw: shot.yaw ?? yaw, pitch: shot.pitch ?? pitch, roll: shot.roll ?? roll }
  }
  const home = stage['home'].bind(stage)
  stage['home'] = () => shot.robot ?? home()
  const spots = stage['spots'].bind(stage)
  stage['spots'] = () => {
    if (!shot.planet) return spots()
    const [x, y, radius] = shot.planet
    const spot = { x: x * 2 - 1, y: 1 - y * 2, radius: radius * 2 }
    return [spot, spot]
  }
  const hides = (name: string) => (shot.only ? !among(shot.only, name) : among(shot.without ?? [], name))
  const move = rig.update.bind(rig)
  rig.update = (...step) => {
    move(...step)
    for (const [name, { mesh }] of rig.model.parts) if (mesh && hides(name)) mesh.visible = false
  }

  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
  }

  /** The sky, or a flat background: black (0) or white (1). */
  const paint = async (flat?: 0 | 1) => {
    for (const name of ['stars', 'dust', 'clouds'] as const) stage[name].visible = flat === undefined
    ground.fragmentShader =
      flat === undefined ? sky : `void main() { gl_FragColor = vec4(vec3(${flat}.), 0.); }`
    ground.needsUpdate = true
    stage.highlight()
    await settle()
    if (shot.since === undefined) return
    stage['trip'] = shot.since
    stage['update'](0)
    stage['draw']()
  }

  const develop = (width: number, height: number) => {
    const print = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
    print.imageSmoothingQuality = 'high'
    print.drawImage(canvas, 0, 0, width, height)
    return print
  }

  /** What changes between a black and a white background is not the ship. */
  const cutOut = async (width: number, height: number) => {
    await paint(0)
    const print = develop(width, height)
    const image = print.getImageData(0, 0, width, height)
    await paint(1)
    const white = develop(width, height).getImageData(0, 0, width, height).data
    const { data } = image
    for (let i = 0; i < data.length; i += 4) {
      const through = (white[i] + white[i + 1] + white[i + 2] - data[i] - data[i + 1] - data[i + 2]) / 765
      const solid = Math.min(1, Math.max(0, (1 - through - 0.012) / 0.976))
      for (let k = 0; k < 3; k++) data[i + k] = solid ? Math.min(255, data[i + k] / solid) : 0
      data[i + 3] = solid * 255
    }
    print.putImageData(image, 0, 0)
    return print
  }

  const sign = async (print: OffscreenCanvasRenderingContext2D) => {
    const logo = new Image()
    const source = await (await fetch('/favicon.svg')).text()
    logo.src = `data:image/svg+xml,${encodeURIComponent(source.replaceAll('#1a90ff', '#ffffff').replace('<svg', '<svg width="644" height="644"'))}`
    await logo.decode()
    await document.fonts.load('600 46px "Saira Wide"')
    print.drawImage(logo, 50, 44, 68, 68)
    print.fillStyle = '#ffffff'
    print.font = '600 46px "Saira Wide"'
    print.letterSpacing = '-0.5px'
    print.fillText('Drupalship', 134, 94)
  }

  return {
    async take(next: Shot, frame: Frame) {
      shot = next
      const { size = 'platform', needs = [], dark = false, at = [0.5, 0.5] } = shot
      const [across, along] = shot.view ? [1, 1] : (shot.room ?? [0.9, 0.9])
      const area = {
        x: (at[0] - across / 2) * innerWidth,
        y: (at[1] - along / 2) * innerHeight,
        width: across * innerWidth,
        height: along * innerHeight,
      }
      stage.theme(dark, dark ? '#101d44' : '#bfe0ff', dark ? '#24407e' : '#eaf5ff')
      stage.set({ size, needs, opinion: shot.space ?? 'cms' })
      if (shot.apart) stage.open(area)
      else stage.close(area)
      stage.place(area)
      if (shot.space) stage.depart()
      stage.approach(shot.view)
      for (const { jet, nozzle } of stage['plumes']) jet.scale.setScalar(hides(nozzle.node.name) ? 0 : 1)

      const { width, height, cut, signed, type = 'image/webp', quality = 0.8, locate = [] } = frame
      if (!cut) await paint()
      const print = cut ? await cutOut(width, height) : develop(width, height)
      if (signed) await sign(print)
      const file = await print.canvas.convertToBlob({ type, quality })
      const picture = await new Promise<string>((done) => {
        const reader = new FileReader()
        reader.onload = () => done(reader.result as string)
        reader.readAsDataURL(file)
      })
      const places = locate.map(({ part, offset }) => {
        const { x, y } = stage.locate(part, offset)
        return [x / innerWidth, y / innerHeight].map((part) => +part.toFixed(4))
      })
      return { picture, places }
    },
  }
}

export type Studio = Awaited<ReturnType<typeof openStudio>>
