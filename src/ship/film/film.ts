import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  HalfFloatType,
  Mesh,
  NoBlending,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import type { Need, Opinion, Size } from '../../plan/rules'
import { thrust } from '../effects'
import type { Rig } from '../rig'
import { Stage } from '../stage'
import { Air } from './air'
import { SHOTS } from './shots'
import { Words, type Word } from './words'

/** Along the ship, up, then towards its port side. The middle of the ship is at 0. */
export type Point = [number, number, number]

/** Where the camera is, what it looks at, its angle from top to bottom, and its tilt. */
export interface Eye {
  at: Point
  on: Point
  lens: number
  tilt?: number
  /** Where in the picture is what it looks at. In the middle when there is none. */
  place?: [x: number, y: number]
}

/** What happens around the ship. */
export interface Flow {
  /** How fast the clouds pass, in the units of the ship by second. */
  speed: number
  /** Of the engines, from 0 to 1. */
  power: number
  /** 0 over the clouds, 1 in space. */
  space: number
  /** Streaks of light, on the way from one to the other. */
  rush: number
  flash: number
  /** How much the camera shakes. */
  shake: number
}

/** The middle of a planet and its radius, as parts of the picture. */
export type Planet = [x: number, y: number, radius: number]

export interface Shot {
  seconds: number
  size: Size
  needs: Need[]
  opinion?: Opinion
  /** Seconds that the ship lives before the first picture. */
  before?: number
  /** Starts in pieces, which come together. */
  apart?: boolean
  /** Seconds of the ship by second of film. */
  pace?: number | ((t: number) => number)
  /** Turns the ship under the sun. */
  yaw?: number
  eye: (t: number, tall: boolean) => Eye
  flow?: (t: number) => Partial<Flow>
  planets?: (t: number, tall: boolean) => [Planet, Planet?]
  /** Where the robot goes. */
  robot?: (t: number, tall: boolean) => Point
  /** How much of the clouds around the ship to keep, from 0 to 1, and where they start. */
  wisps?: number
  from?: number
  /** What changes on the way, by second. */
  cues?: [number, (film: Reel) => void][]
  /** Drawings for each picture: more of them for what moves fast. */
  samples?: number
  words?: (tall: boolean) => Word[]
}

/** What a cue can do. */
export interface Reel {
  rig: Rig
  set: (size: Size, needs: Need[]) => void
  /** Closes the eyes of the robot, for a blink. */
  blink: () => void
}

const STILL: Flow = { speed: 26, power: 0.3, space: 0, rush: 0, flash: 0, shake: 0.0016 }
/** Long enough since the departure for the ship to have arrived. */
const ARRIVED = 100

/** The film, one picture after the other. Only `pnpm dev` serves it, at /film. */
export async function openFilm(canvas: HTMLCanvasElement, sheet: HTMLElement) {
  const context = canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })!
  const stage = new Stage(canvas, { context, files: '/ship', still: false })
  // The film decides when a picture is drawn.
  stage['wake'] = () => {}
  const air = new Air()
  await Promise.all([stage.load(), air.load('/ship'), document.fonts.ready])
  const { renderer, scene, camera, post, rig, stars, dust, light, exhaust, backdrop, destination } = {
    renderer: stage['renderer'],
    scene: stage['scene'],
    camera: stage['camera'],
    post: stage['post'],
    rig: stage['rig']!,
    stars: stage['stars'],
    dust: stage['dust'],
    light: stage['light'],
    exhaust: stage['exhaust'],
    backdrop: stage['backdrop'],
    destination: stage['destination'],
  }
  scene.remove(stage['clouds'])
  scene.add(air)
  const words = new Words(sheet)

  let shot: Shot
  let tall = true
  let t = 0
  let travel = 0
  let dusty = 0
  let flow = STILL
  let next = 0

  // The shot has the last word on the pose, on the engines and on the places of the robot and of the planets.
  stage['pose'] = () => ({ yaw: shot.yaw ?? 0, pitch: 0, roll: 0 })
  stage['home'] = () => shot.robot?.(t, tall) ?? [4.4, 2.5, 1.2]
  stage['spots'] = () => {
    const [main, second = main] = shot.planets?.(t, tall) ?? [[0.9, 0.25, 0.3] as Planet]
    const spot = ([x, y, radius]: Planet) => ({ x: x * 2 - 1, y: 1 - y * 2, radius: radius * 2 })
    return [spot(main), spot(second)]
  }
  const move = rig.update.bind(rig)
  rig.update = (dt, _, time) => move(dt, flow.power, time)

  // Several drawings add up in one picture, as light does on film while the shutter is open.
  const exposed = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false })
  const { final } = post
  final.fragmentShader = final.fragmentShader.replace(/gl_FragColor\.rgb \+= \(noise.*\n/, '\n')
  final.blending = AdditiveBlending
  final.transparent = final.premultipliedAlpha = true
  const paint = post['draw'].bind(post)
  post['draw'] = (material, target) => paint(material, target ?? exposed)
  const print = new ShaderMaterial({
    vertexShader:
      'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D light;
      uniform float share;
      float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main() {
        gl_FragColor = vec4(texture2D(light, vUv).rgb * share, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (noise(gl_FragCoord.xy) - .5) / 255.;
      }`,
    uniforms: { light: { value: exposed.texture }, share: { value: 1 } },
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  })
  const corners = new BufferGeometry()
  corners.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const page = new Mesh(corners, print)
  page.frustumCulled = false
  const flat = new Camera()

  /** Moves everything on, by some seconds of film. Infinity puts each thing in its place. */
  const advance = (step: number, shift: [number, number] = [0, 0]) => {
    const still = !Number.isFinite(step)
    const pace = typeof shot.pace === 'function' ? shot.pace(t) : (shot.pace ?? 1)
    const dt = still ? Infinity : step * pace
    if (!still) t += step
    while (shot.cues && next < shot.cues.length && t >= shot.cues[next][0] && !still)
      shot.cues[next++][1](reel)
    flow = { ...STILL, ...shot.flow?.(t) }
    const { innerWidth: width, innerHeight: height } = window
    const eye = shot.eye(t, tall)

    stage['space'] = flow.space
    stage['attention'] = undefined
    stage['glance'].set(0, 0)
    // The robot looks at the camera.
    const robot = stage['home']()
    const reach = (18 - robot[2]) / Math.max(0.5, eye.at[2] - robot[2])
    stage['pointer'].set(
      (robot[0] + (eye.at[0] - robot[0]) * reach) / 12,
      (robot[1] + (eye.at[1] - robot[1]) * reach) / 7,
    )
    stage['yaw'].snap(shot.yaw ?? 0)
    for (const name of ['pitch', 'roll'] as const) stage[name].snap(0)
    for (const spring of stage['pivot']) spring.snap(0)
    stage['unit'].snap(40)
    stage['x'].snap(width / 2)
    stage['y'].snap(height / 2)
    // The same shake at each take: none.
    const { random } = Math
    Math.random = () => 0.5
    stage['update'](dt)
    Math.random = random

    const { power, space, rush, flash, speed, shake } = flow
    const [x, y] = eye.place ?? [0.5, 0.5]
    camera.position.set(...eye.at)
    camera.up.set(0, 1, 0)
    camera.lookAt(...eye.on)
    camera.rotateX(hand(t, 1) * shake)
    camera.rotateY(hand(t, 2) * shake)
    camera.rotateZ((eye.tilt ?? 0) + hand(t, 3) * shake * 0.6)
    camera.near = 0.08
    camera.far = 700
    camera.fov = eye.lens
    camera.aspect = width / height
    camera.setViewOffset(
      width,
      height,
      (0.5 - x) * width + shift[0],
      (0.5 - y) * height + shift[1],
      width,
      height,
    )
    camera.updateMatrixWorld()

    if (!still) {
      travel += step * speed
      dusty += step * (0.012 + rush * 1.5)
    }
    air.update(travel, space, shot.wisps ?? 1, camera)
    thrust.power.value = power
    exhaust.intensity = 60 * power * power * (1 - rig.spread)
    _way.set(1, 0, 0).applyQuaternion(stage['holder'].quaternion).multiplyScalar(500).add(camera.position)
    const behind = _way.clone().applyMatrix4(camera.matrixWorldInverse).z > 0
    _way.project(camera)
    const goal = backdrop.material.uniforms.goal.value.set(
      behind ? 0.5 - Math.sign(_way.x) * 2 : (_way.x + 1) / 2,
      behind ? 0.5 : (_way.y + 1) / 2,
    )
    backdrop.material.uniforms.warp.value = rush
    camera.getWorldDirection(_look)
    const degrees = Math.tan((camera.fov * Math.PI) / 360)
    const sky = stars.material.uniforms
    sky.amount.value = space * (1 - rush * 0.7)
    sky.quiet.value = 0
    sky.drift.value.set(
      -Math.atan2(_look.x, -_look.z) / (degrees * camera.aspect),
      -Math.asin(_look.y) / degrees,
    )
    const { travel: way, stretch, amount } = dust.material.uniforms
    way.value = dusty
    stretch.value = 0.05 + rush * 16
    amount.value = space * (0.5 + rush * 1.2)
    final.uniforms.flash.value = flash
    final.uniforms.goal.value.copy(goal)
    final.uniforms.exposure.value = light.exposure
    final.uniforms.bloomAmount.value = (0.16 + 0.34 * space) * (1 + rush * 0.6)
  }

  const reel: Reel = {
    rig,
    set: (size, needs) => {
      stage.set({ size, needs, opinion: shot.opinion ?? 'cms' })
      stage['crew']!['errand'] = undefined
    },
    blink: () => void (stage['crew']!['blink'] = 0),
  }

  return {
    names: Object.fromEntries(Object.entries(SHOTS).map(([name, { seconds }]) => [name, seconds])),

    /** Gets everything in place for the first picture of a shot. */
    start(name: string) {
      shot = SHOTS[name]
      tall = innerHeight > innerWidth
      t = 0
      travel = shot.from ?? 40
      dusty = 0
      next = 0
      const { size, needs, opinion = 'cms' } = shot
      stage['trip'] = undefined
      stage['resize']()
      rig.explode(false)
      stage.theme(false, '#bfe0ff', '#eaf5ff')
      stage.set({ size, needs, opinion })
      stage['crew']!['errand'] = undefined
      flow = { ...STILL, ...shot.flow?.(0) }
      if (flow.space) {
        destination.prepare(renderer, opinion)
        stage['trip'] = ARRIVED
      }
      advance(Infinity)
      if (flow.space) stage['trip'] = ARRIVED
      if (shot.apart) rig.scatter()
      const { width, height } = renderer.getDrawingBufferSize(final.uniforms.resolution.value.clone())
      exposed.setSize(width, height)
      // Seconds without a picture: a cue may already come then.
      if (shot.before) {
        t = -shot.before
        this.skip(shot.before)
        t = 0
      }
      words.show(shot.words?.(tall) ?? [], tall, flow.space > 0)
      words.update(0)
    },

    /** Goes on without a drawing. */
    skip(seconds: number) {
      for (let i = 0; i < Math.round(seconds * 60); i++) advance(1 / 60)
    },

    /** Draws the picture of the next sixtieth of a second. */
    async picture(samples = shot.samples ?? 8) {
      renderer.setRenderTarget(exposed)
      renderer.setClearColor(0, 0)
      renderer.clear()
      for (let i = 0; i < samples; i++) {
        // Each drawing is a little aside from the others: the edges come out smooth.
        advance(1 / 60 / samples, [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5])
        stage['draw']()
      }
      print.uniforms.share.value = 1 / samples
      renderer.setRenderTarget(null)
      renderer.render(page, flat)
      words.update(t, flow.flash)
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    },
  }
}

/** The hand that holds the camera: slow and quick at once, never twice the same. */
const hand = (t: number, axis: number) =>
  Math.sin(t * 2.3 + axis * 1.7) + Math.sin(t * 5.9 + axis * 4.1) * 0.5 + Math.sin(t * 31 + axis * 9.3) * 0.35

/** Numbers that spread evenly between 0 and 1. */
function halton(index: number, base: number) {
  let sum = 0
  for (let share = 1 / base; index > 0; index = Math.floor(index / base), share /= base)
    sum += (index % base) * share
  return sum
}

const _way = new Vector3()
const _look = new Vector3()

export type Film = Awaited<ReturnType<typeof openFilm>>
