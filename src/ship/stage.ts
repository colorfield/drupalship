import {
  Color,
  Group,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Mesh,
} from 'three'
import type { Need, Opinion, Size } from '../plan/rules'
import { Companion } from './companion'
import { beam, plume, thrust } from './effects'
import { Lighting } from './light'
import { shared } from './material'
import { loadModel, type Part } from './model'
import { Destination, type Spot } from './planet'
import { Post } from './post'
import { orient, Rig, soft } from './rig'
import { Backdrop, Clouds, Dust, Stars } from './sky'
import { Spring } from './spring'

const { clamp, damp, lerp, smoothstep } = MathUtils

/** How far the camera is. The zoom does the rest, so the perspective never changes. */
const DISTANCE = 27

/** Along the ship, up, then to starboard or away from the viewer. */
type Point = [number, number, number]

const HERO = { yaw: -0.66, pitch: 0.27 }
const INSIDE = { yaw: -0.3, pitch: 0.24 }
/** Bow to the horizon, engines to the viewer. */
const AWAY = { yaw: 1.3, pitch: 0.12 }
const ARRIVED = { yaw: 0.52, pitch: 0.2 }

/** Turns the ship a little, to show the part that has just been added. */
const LOOK: Partial<Record<Need, { yaw: number; pitch: number }>> = {
  languages: { yaw: -0.5, pitch: 0.4 },
  review: { yaw: -0.92, pitch: 0.32 },
  headless: { yaw: -0.38, pitch: 0.2 },
  integrations: { yaw: -0.34, pitch: 0.5 },
  visual: { yaw: -0.95, pitch: 0.34 },
  shop: { yaw: -0.52, pitch: -0.12 },
}

/** Where the robot goes to watch, from the middle of the ship. */
const WATCH: Record<Need | 'size', Point> = {
  languages: [1.3, 3.3, 2.2],
  review: [2.1, 2.5, 2.6],
  headless: [2.6, 1.7, 2.6],
  integrations: [-1.2, 2.4, 3.4],
  visual: [3.6, 1.4, 3],
  shop: [1.6, -1.6, 3.6],
  ai: [2.2, 2.3, 2.6],
  size: [-3.4, 2.4, 3],
}

/** Seconds of the trip: ignition, departure, cut to space, arrival. */
const GO = 0.9
const CUT = 2.1
const LAND = 5

export interface Scenery {
  size: Size
  needs: Need[]
  opinion: Opinion
}

/** A part seen from nearby. */
export interface View {
  part: string
  /** From the centre of the part. */
  offset?: Point
  /** Height of the picture, in the units of the ship: the ring is 4 of them wide. */
  span: number
  yaw?: number
  pitch?: number
}

/** A rectangle of the canvas, in CSS pixels. */
export interface Area {
  x: number
  y: number
  width: number
  height: number
}

export interface Options {
  /** Folder of the model and of the clouds. */
  files: string
  /** No motion: each change shows its result at once. */
  still: boolean
  context: WebGL2RenderingContext
  /** Called once, when the sky has become too dark for dark text. */
  onSpace?: () => void
}

export class Stage {
  private followers = new Set<() => void>()
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(30, 1, 6, 400)
  private post: Post
  private light: Lighting
  private backdrop = new Backdrop()
  private clouds: Clouds
  private stars: Stars
  private dust: Dust
  private destination: Destination
  private rig?: Rig
  private crew?: Companion
  private holder = new Group()
  private heart = new PointLight('#a8dcff', 0, 7, 1.6)
  private exhaust = new PointLight('#4f8dff', 0, 12, 1.6)
  private plumes: { jet: Mesh; nozzle: Part }[] = []
  private link = beam(0.46)

  private scenery: Scenery = { size: 'editorial', needs: [], opinion: 'cms' }
  /** Whether the visitor has seen the ship: only then does a change deserve a look. */
  private shown = false
  private area: Area = { x: 0, y: 0, width: 1, height: 1 }
  /** Whether the canvas is a strip across the page, which has the sky above and the text below. */
  private strip = false
  private join = 0
  /** The parts that the visitor points at, by the start of their names. */
  private lit: string[] = []
  private inside?: { area: Area; upright: boolean }
  /** In the ship taken apart: the part seen from nearby, and what the visitor adds to the zoom. */
  private near?: View
  private zoom = 1
  private width = 1
  private height = 1
  private ratio = 1
  private dark = 0
  private night = { value: 0, target: 0 }
  /** Colours of the page, at the top and at the bottom of its sky. */
  private top = new Color()
  private bottom = new Color()

  private yaw = new Spring(HERO.yaw, 0.7)
  private pitch = new Spring(HERO.pitch, 0.7)
  private roll = new Spring(0, 0.7)
  private unit = new Spring(40, 0.7)
  private x = new Spring(0, 0.6)
  private y = new Spring(0, 0.6)
  private pivot = [new Spring(0.5, 0.7), new Spring(0, 0.7), new Spring(0, 0.7)]
  private drag = { yaw: 0, pitch: 0, speed: 0, idle: 0 }
  /** The mouse or the fingers that hold the ship. */
  private fingers = new Map<number, { x: number; y: number }>()
  private pointer = new Vector2()
  private glance = new Vector2()
  private attention?: { yaw: number; pitch: number; until: number }

  /** Seconds since the departure. Undefined before it. */
  private trip?: number
  /** The destination of a trip that has not reached space yet. */
  private arriving?: Opinion
  private space = 0
  private travel = 0

  private clock = 0
  private last = 0
  private frame = 0
  private visible = true
  private slow = 0
  private stop = new AbortController()

  constructor(
    private canvas: HTMLCanvasElement,
    private options: Options,
  ) {
    const small = Math.min(screen.width, screen.height) < 700
    this.renderer = new WebGLRenderer({ canvas, context: options.context, antialias: false })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.ratio = Math.min(devicePixelRatio, small ? 2 : 1.75)
    this.post = new Post(this.renderer, devicePixelRatio > 1.4 ? 2 : 4)
    this.light = new Lighting(this.renderer, this.scene, small ? 1024 : 2048)
    this.clouds = new Clouds(options.files)
    this.stars = new Stars(small ? 320 : 1500)
    this.dust = new Dust(small ? 160 : 420)
    this.destination = new Destination(small ? 1024 : 2048)
    this.camera.position.z = DISTANCE
    this.holder.add(this.heart, this.exhaust)
    this.exhaust.position.set(-7, 0, 0)
    this.scene.add(this.backdrop, this.stars, this.clouds, this.destination, this.dust, this.holder)
    this.backdrop.material.uniforms.sun.value.set(0.3, 1.16)

    const { signal } = this.stop
    document.addEventListener('visibilitychange', () => this.wake(), { signal })
    window.addEventListener(
      'pointermove',
      ({ clientX, clientY, pointerType }) => {
        if (pointerType === 'touch') return
        const box = canvas.getBoundingClientRect()
        this.pointer.set(
          ((clientX - box.left) / box.width) * 2 - 1,
          1 - ((clientY - box.top) / box.height) * 2,
        )
        if (options.still) this.wake()
      },
      { signal, passive: true },
    )
    const watcher = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
      this.wake()
    })
    watcher.observe(canvas)
    signal.addEventListener('abort', () => watcher.disconnect())
  }

  async load() {
    // The ship can fly without clouds: it does not wait for them.
    this.clouds.load().then(
      () => this.wake(),
      () => {},
    )
    const model = await loadModel(`${this.options.files}/drupalship.glb.gz`, this.stop.signal)
    if (this.stop.signal.aborted) return
    this.rig = new Rig(model)
    this.crew = new Companion(model.companion, model.parts)
    this.holder.add(model.ship)
    this.scene.add(model.companion)
    model.ship.add(this.link)
    for (const [name, nozzle] of model.parts) {
      if (!/engine.*_nozzle$/.test(name)) continue
      for (const jet of plume(0.43)) {
        jet.rotation.y = Math.PI
        jet.position.x = 1.42
        nozzle.node.add(jet)
        this.plumes.push({ jet, nozzle })
      }
    }
    this.rig.set(this.scenery.size, this.scenery.needs)
    this.rig.scatter()
    this.compose()
    for (const spring of [this.unit, this.x, this.y, ...this.pivot]) spring.snap()
    this.yaw.snap(HERO.yaw - 0.9)
    this.yaw.target = HERO.yaw
    this.wake()
  }

  /** What the visitor asks for. */
  set(scenery: Scenery) {
    const before = this.scenery
    this.scenery = scenery
    if (!this.rig) return
    this.rig.set(scenery.size, scenery.needs)
    const added = scenery.needs.find((need) => !before.needs.includes(need))
    const changed = added ?? (scenery.size === before.size ? undefined : 'size')
    if (this.shown && !this.options.still) {
      if (changed) this.crew!.visit(new Vector3(...WATCH[changed]), this.clock)
      const look = added && LOOK[added]
      if (look && !this.inside) this.attention = { ...look, until: this.clock + 2.6 }
    }
    this.shown = true
    if (this.trip !== undefined && scenery.opinion !== before.opinion) this.depart(true)
    this.compose()
    this.wake()
  }

  /** The colours of the page, by day (0) or by night (1). */
  theme(dark: boolean, top: string, bottom: string) {
    this.dark = dark ? 1 : 0
    this.top.set(top)
    this.bottom.set(bottom)
    if (!this.clock) this.night.value = this.dark
    this.wake()
  }

  /** Where the page leaves room for the ship. A strip crosses the page, text above and below. */
  place(area: Area, strip = false) {
    this.area = area
    this.strip = strip
    if (!this.clock) this.join = strip ? 1 : 0
    this.resize()
    this.compose()
    this.wake()
  }

  /**
   * Takes the ship apart, in an area of its own. It stands on its tail where
   * that makes it larger: returns whether it does.
   */
  open(area: Area): boolean {
    const size = (upright: boolean) => {
      this.inside = { area, upright }
      return this.rig ? this.frameOf(undefined).unit : 0
    }
    const upright = size(true) > size(false)
    this.inside = { area, upright }
    this.fingers.clear()
    this.attention = undefined
    this.rig?.explode(true)
    this.resize()
    this.compose()
    this.wake()
    return upright
  }

  /** Puts the ship back together, in its area of the page. */
  close(area: Area) {
    this.inside = undefined
    this.area = area
    this.fingers.clear()
    this.near = undefined
    this.zoom = 1
    this.lit = []
    this.rig?.explode(false)
    this.compose()
    this.wake()
  }

  /** Flies to a part of the ship taken apart, or back to the whole. */
  approach(view?: View) {
    if (view === this.near) return
    this.near = view
    this.zoom = 1
    this.drag.idle = Infinity
    this.drag.speed = 0
    this.compose()
    this.wake()
  }

  /** Brings the ship taken apart closer, from 1 to 4 times. */
  magnify(factor: number) {
    if (!this.inside) return
    this.zoom = clamp(this.zoom * factor, 1, this.near ? 2 : 4)
    this.compose()
    this.wake()
  }

  /** Keeps the ship where the visitor sees it when the canvas itself moves in the page. */
  shift(x: number, y: number) {
    this.resize()
    for (const [spring, by] of [
      [this.x, x],
      [this.y, y],
    ] as const) {
      spring.value += by
      spring.target += by
    }
  }

  /** Leaves for the destination. */
  depart(again = false) {
    this.arriving = this.scenery.opinion
    this.trip = again ? GO + 0.25 : 0
    this.attention = undefined
    this.compose()
    this.wake()
  }

  get departed() {
    return this.trip !== undefined
  }

  // The visitor turns the ship.

  grab(id: number, x: number, y: number) {
    this.fingers.set(id, { x, y })
    this.drag.speed = 0
  }

  /** What holds the ship has moved: one finger turns it, two bring it closer. */
  follow(id: number, x: number, y: number) {
    const finger = this.fingers.get(id)
    if (!finger) return
    const other = [...this.fingers.values()].find((one) => one !== finger)
    if (!other) this.turn(x - finger.x, y - finger.y)
    else
      this.magnify(
        Math.hypot(x - other.x, y - other.y) /
          Math.max(1, Math.hypot(finger.x - other.x, finger.y - other.y)),
      )
    finger.x = x
    finger.y = y
  }

  turn(dx: number, dy: number) {
    const { drag } = this
    const pace = this.near ? 0.6 : 1 / this.zoom ** 0.5
    const [across, along] = (this.inside?.upright && !this.near ? [dy, dx] : [dx, dy]).map((by) => by * pace)
    drag.yaw += across * 0.0065
    drag.pitch = clamp(drag.pitch + along * 0.005, -0.9, 0.9)
    drag.speed = across * 0.0065 * 60
    drag.idle = 0
    this.attention = undefined
    this.wake()
  }

  release(id?: number) {
    if (id !== undefined) this.fingers.delete(id)
    if (this.options.still) this.drag.speed = 0
  }

  /** Calls back after each picture. Returns what stops it. */
  watch(follower: () => void) {
    this.followers.add(follower)
    return () => void this.followers.delete(follower)
  }

  /** The centre of a part in the canvas, in CSS pixels. */
  locate(name: string, offset: Point = [0, 0, 0]): { x: number; y: number } {
    const part = this.rig?.model.parts.get(name)
    if (!part) return { x: 0, y: 0 }
    _spot.copy(part.mesh!.geometry.boundingSphere!.center).add(_offset.set(...offset))
    part.node.localToWorld(_spot).project(this.camera)
    return { x: ((_spot.x + 1) / 2) * this.width, y: ((1 - _spot.y) / 2) * this.height }
  }

  /** Where parts will be once the whole ship is at rest, in CSS pixels. */
  foresee(places: Pick<View, 'part' | 'offset'>[]): { x: number; y: number }[] {
    if (!this.rig) return places.map(() => ({ x: 0, y: 0 }))
    const { unit, x, y, pivot, yaw, pitch, roll } = this.frameOf(undefined)
    const turn = orient(yaw, pitch, roll)
    return places.map((place) => {
      this.rest(place, _spot).sub(pivot).applyQuaternion(turn)
      const scale = (unit * DISTANCE) / (DISTANCE - _spot.z)
      return { x: x + _spot.x * scale, y: y - _spot.y * scale }
    })
  }

  /** Lights some parts, by the start of their names, and leaves the others in the shade. */
  highlight(names: string[] = []) {
    this.lit = names
    this.wake()
  }

  private resize() {
    const { clientWidth, clientHeight } = this.canvas
    if (!clientWidth || !clientHeight) return
    if (clientWidth === this.width && clientHeight === this.height) return
    this.width = clientWidth
    this.height = clientHeight
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.post.setSize(Math.round(clientWidth * this.ratio), Math.round(clientHeight * this.ratio))
  }

  /** Where the robot waits, from the middle of the ship. */
  private home(): Point {
    return this.inside ? [10.3, -2.4, 1] : [4.4, 2.5, 1.2]
  }

  private pose(near = this.near) {
    if (near) return { yaw: near.yaw ?? INSIDE.yaw, pitch: near.pitch ?? INSIDE.pitch, roll: 0 }
    if (this.inside) return { ...INSIDE, roll: this.inside.upright ? 1.12 : 0 }
    if (this.trip !== undefined) return { ...ARRIVED, roll: 0.06 }
    return { ...HERO, roll: 0 }
  }

  /** How to aim the camera so that a part, or the whole ship, fits in the area. */
  private frameOf(near: View | undefined) {
    const pose = this.pose(near)
    const area = this.inside?.area ?? this.area
    const room = this.rig!.room(orient(pose.yaw, pose.pitch, pose.roll), DISTANCE)
    const x = area.x + area.width / 2
    const y = area.y + area.height / 2
    if (near) {
      const unit = Math.min(area.height, area.width / 1.1) / near.span
      return { ...pose, unit, x, y, pivot: this.rest(near, room.pivot) }
    }
    const unit = Math.min(area.width / room.width, area.height / room.height)
    return { ...pose, unit, x: x - room.x * unit, y: y + room.y * unit, pivot: room.pivot }
  }

  private compose() {
    if (!this.rig) return
    const { unit, x, y, pivot, roll } = this.frameOf(this.near)
    this.unit.target = unit * this.zoom
    this.x.target = x
    this.y.target = y
    pivot.toArray().forEach((value, i) => (this.pivot[i].target = value))
    this.roll.target = roll
  }

  /** Where a part will be in the ship once it has arrived. */
  private rest({ part, offset = [0, 0, 0] }: Pick<View, 'part' | 'offset'>, into: Vector3) {
    if (part.startsWith('companion')) return into.set(...this.home())
    return this.rig!.rest(part, into).add(_offset.set(...offset))
  }

  private wake() {
    if (this.stop.signal.aborted) return
    if (this.options.still) {
      if (!this.frame)
        this.frame = requestAnimationFrame(() => {
          this.frame = 0
          this.update(Infinity)
          this.draw()
        })
      return
    }
    const run = this.visible && !document.hidden
    if (run && !this.frame) {
      this.last = 0
      this.frame = requestAnimationFrame(this.tick)
    } else if (!run && this.frame) {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    }
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    const spent = this.last ? (now - this.last) / 1000 : 1 / 60
    this.last = now
    this.spare(spent)
    this.update(Math.min(spent, 0.05))
    this.draw()
  }

  /** Draws fewer pixels when the machine cannot follow. */
  private spare(spent: number) {
    this.slow = clamp(this.slow + (spent > 0.024 && spent < 0.2 ? 1 : -1.5), 0, 60)
    if (this.slow < 45 || this.ratio <= 0.8) return
    this.slow = 0
    this.ratio = Math.max(0.8, this.ratio * 0.8)
    this.width = 0
    this.resize()
  }

  private update(dt: number) {
    const moving = Number.isFinite(dt)
    if (moving) this.clock += dt
    const time = this.clock
    const { rig, crew, drag } = this
    this.night.value = damp(this.night.value, this.dark, 4, dt)

    // The trip: speed, light and heading along the way.
    let power = 0.12
    let ahead = 0
    let rush = 0
    let flash = 0
    let approach = 1
    let heading: { yaw: number; pitch: number } | undefined
    if (this.trip !== undefined) {
      this.trip = moving ? this.trip + dt : LAND
      const t = this.trip
      if (this.arriving && t >= CUT) {
        this.destination.prepare(this.renderer, this.arriving)
        this.arriving = undefined
        this.yaw.snap(ARRIVED.yaw + 0.3)
        this.pitch.snap(ARRIVED.pitch)
      }
      if (t < GO) power = lerp(0.12, 0.75, soft(t / GO))
      else if (t < CUT) power = lerp(0.75, 1, smoothstep(t, GO, CUT))
      else power = lerp(1, 0.34, smoothstep(t, CUT + 0.6, LAND))
      if (t < GO) ahead = -0.5 * soft(t / GO)
      else if (t < CUT) ahead = -0.5 + 150 * ((t - GO) / (CUT - GO)) ** 3.4
      else ahead = -44 * (1 - Math.min(1, (t - CUT) / (LAND - CUT))) ** 3.2
      rush = t < CUT ? smoothstep(t, GO, CUT) ** 2 : 1 - smoothstep(t, CUT, LAND - 0.6)
      flash = Math.exp(-(((t - CUT) / (t < CUT ? 0.14 : 0.2)) ** 2))
      const before = this.space
      this.space = Math.max(before, smoothstep(t, GO + 0.1, CUT - 0.05))
      if (before < 0.4 && this.space >= 0.4) this.options.onSpace?.()
      approach = 1 - (1 - clamp((t - CUT) / (LAND - CUT + 0.6), 0, 1)) ** 3
      if (t < CUT) heading = AWAY
    }

    // Heading of the ship: the pose of the moment, then what the visitor does.
    if (this.attention && time > this.attention.until) this.attention = undefined
    const pose = { ...this.pose(), ...(this.attention ?? heading) }
    this.yaw.target = pose.yaw
    this.pitch.target = pose.pitch
    if (!this.fingers.size) {
      drag.idle += moving ? dt : 0
      drag.yaw += moving ? drag.speed * dt : 0
      drag.speed = damp(drag.speed, 0, 2.2, dt)
      if (drag.idle > 5 || (this.trip !== undefined && this.trip < LAND)) {
        // The short way back.
        drag.yaw = MathUtils.euclideanModulo(drag.yaw + Math.PI, Math.PI * 2) - Math.PI
        drag.yaw = damp(drag.yaw, 0, 1.4, dt)
        drag.pitch = damp(drag.pitch, 0, 1.4, dt)
      }
    }
    this.glance.x = damp(this.glance.x, this.options.still ? 0 : this.pointer.x, 3, dt)
    this.glance.y = damp(this.glance.y, this.options.still ? 0 : this.pointer.y, 3, dt)
    const calm = this.inside ? 0.6 : 1
    const yaw =
      this.yaw.update(dt) + drag.yaw + this.glance.x * 0.07 * calm + Math.sin(time * 0.23) * 0.02 * calm
    const pitch =
      this.pitch.update(dt) + drag.pitch - this.glance.y * 0.05 * calm + Math.sin(time * 0.31) * 0.012 * calm
    const roll = this.roll.update(dt) + Math.sin(time * 0.37) * 0.012 * calm
    orient(yaw, pitch, roll, this.holder.quaternion)

    const unit = this.unit.update(dt)
    const shake = rush * (1 - this.space) * 0.05 + (power > 0.5 && this.space < 1 ? 0.012 : 0)
    _pivot.set(this.pivot[0].update(dt), this.pivot[1].update(dt), this.pivot[2].update(dt))
    this.holder.position.copy(_pivot).negate().applyQuaternion(this.holder.quaternion)
    _ahead.set(1, 0, 0).applyQuaternion(this.holder.quaternion)
    this.holder.position.addScaledVector(_ahead, ahead)
    this.holder.position.y += Math.sin(time * 0.8) * 0.07 * calm + (Math.random() - 0.5) * shake
    this.holder.position.x += (Math.random() - 0.5) * shake
    this.holder.updateMatrixWorld()

    // Camera.
    const { camera, width, height } = this
    camera.fov = 2 * MathUtils.radToDeg(Math.atan(height / (2 * unit * DISTANCE)))
    camera.aspect = width / height
    const px = this.x.update(dt)
    const py = this.y.update(dt)
    camera.setViewOffset(width, height, width / 2 - px, height / 2 - py, width, height)
    camera.updateMatrixWorld()

    // Light and sky.
    const { night, space } = this
    this.light.update(night.value, space, this.destination.air)
    shared.time.value = thrust.time.value = time
    thrust.power.value = power
    thrust.day.value = (1 - night.value) * (1 - space)
    const sky = this.backdrop.material.uniforms
    fade(this.top, night.value, space, HIGH, sky.top.value)
    fade(this.bottom, night.value, space, LOW, sky.bottom.value)
    sky.night.value = Math.max(night.value, space)
    sky.space.value = space
    sky.warp.value = rush
    this.join = damp(this.join, this.strip && !this.inside ? 1 : 0, 5, dt)
    sky.join.value = this.join
    sky.time.value = time
    sky.aspect.value = width / height
    // Where the ship is going, in the picture.
    const depth = Math.max(0.2, -_ahead.z)
    sky.goal.value.set(
      (px + (_ahead.x / depth) * DISTANCE * unit) / width,
      1 - (py - (_ahead.y / depth) * DISTANCE * unit) / height,
    )
    sky.drift.value.set(-yaw * 0.05, pitch * 0.05)
    const wide = width > height
    sky.wide.value = wide ? 1 : 0.6
    // Only on a wide page does the text stand in front of the sky.
    const text = wide && !this.strip
    const day = 1 - night.value
    _air.copy(_haze[1]).lerp(_haze[0], day)
    this.clouds.update(
      time * 2.2 + this.travel * 60,
      yaw,
      width / height,
      day,
      space,
      _air,
      sky.bottom.value,
      text ? 0.6 * (1 - (rig?.spread ?? 0)) : 0,
    )
    const stars = this.stars.material.uniforms
    stars.time.value = time
    stars.scale.value = this.ratio
    stars.amount.value = Math.max(night.value * 0.8, space) * (1 - rush * 0.7)
    stars.drift.value.set(-yaw * 0.16, pitch * 0.16)
    stars.quiet.value = text ? 1 : 0

    const dust = this.dust.material.uniforms
    this.dust.head(_ahead)
    this.travel += moving ? dt * (0.012 + rush * 1.5) : 0
    dust.travel.value = this.travel
    dust.stretch.value = 0.05 + rush * 16
    dust.amount.value = Math.max(night.value, space) * (0.5 + rush * 1.2)
    dust.thin.value.set(1.1 / width, 1.1 / height)

    // Destination.
    const aspect = width / height
    const spots = this.spots(aspect)
    const from = { x: (px / width) * 2 - 1 + 0.1, y: 1 - (py / height) * 2 + 0.12 }
    const near = ({ x, y, radius }: Spot): Spot => ({
      x: lerp(from.x, x, approach) - this.glance.x * 0.012,
      y: lerp(from.y, y, approach) - this.glance.y * 0.012,
      radius: radius * lerp(0.012, 1, approach ** 1.6),
    })
    this.destination.update(
      time,
      aspect,
      near(spots[0]),
      near(spots[1]),
      space * smoothstep(this.trip ?? 0, CUT, CUT + 0.5),
    )

    // The ship itself.
    if (rig && crew) {
      rig.update(dt, power, time)
      for (const [name, { uniforms }] of rig.model.parts) {
        if (!uniforms) continue
        const aim = !this.lit.length ? 0 : this.lit.some((start) => name.startsWith(start)) ? 1 : -1
        uniforms.highlight.value = damp(uniforms.highlight.value, aim, 9, dt)
      }
      this.light.reach(lerp(9, 14, rig.spread))
      const beat = 0.86 + 0.14 * Math.sin(time * 2.1)
      this.heart.intensity = 26 * beat * (1 + power) * (1 - rig.spread * 0.45)
      this.exhaust.intensity = 60 * power * power * (1 - rig.spread)
      for (const { jet, nozzle } of this.plumes)
        jet.visible = nozzle.uniforms!.reveal.value === 1 && rig.spread < 0.3
      this.link.visible = rig.parted > 0.02
      const from = 2.34
      this.link.position.x = from
      this.link.scale.x = Math.max(
        0.001,
        rig.parted * 2.4 * (1 - rig.spread * 0.55) - 0.12 + rig.spread * 0.8,
      )
      ;(this.link.material as unknown as { uniforms: { amount: { value: number } } }).uniforms.amount.value =
        smoothstep(rig.parted, 0.15, 0.9) * (1 - rig.spread * 0.5)
      const home = this.holder.localToWorld(_home.set(...this.home()))
      const away = _away.set(-14, 9, 6)
      const look = _look.set(this.pointer.x * 12, this.pointer.y * 7, 18)
      crew.update(dt, time, this.scenery.needs.includes('ai'), home, look, away, 1.5, this.holder)
    }

    const final = this.post.final.uniforms
    final.exposure.value = this.light.exposure
    final.flash.value = flash > 0.01 ? flash : 0
    final.goal.value.copy(sky.goal.value)
    final.dazzle.value.copy(_dazzle[1]).lerp(_dazzle[0], day)
    final.bloomAmount.value = lerp(0.16, 0.5, Math.max(night.value, space)) * (1 + rush * 0.6)
  }

  /** Where the planets stand, for a wide or a tall picture. */
  private spots(aspect: number): [Spot, Spot] {
    const wide = aspect > 1
    const two = this.destination.pair
    const main = wide ? { x: 0.9, y: 0.42, radius: 0.42 } : { x: 0.5, y: 0.45, radius: 0.42 }
    if (two === 'none') return [main, main]
    if (two === 'link')
      return wide
        ? [
            { x: 0.9, y: 0.5, radius: 0.33 },
            { x: 0.4, y: 0.62, radius: 0.12 },
          ]
        : [
            { x: 0.72, y: 0.55, radius: 0.32 },
            { x: -0.6, y: 0.72, radius: 0.13 },
          ]
    return [main, wide ? { x: 0.5, y: 0.66, radius: 0.045 } : { x: -0.5, y: 0.75, radius: 0.05 }]
  }

  private draw() {
    if (this.width < 2) return
    this.post.render(this.scene, this.camera)
    for (const follower of this.followers) follower()
  }

  dispose() {
    this.stop.abort()
    cancelAnimationFrame(this.frame)
    this.destination.dispose()
    this.clouds.dispose()
    this.light.dispose()
    this.post.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}

const _pivot = new Vector3()
const _spot = new Vector3()
const _offset = new Vector3()
const _ahead = new Vector3()
const _home = new Vector3()
const _away = new Vector3()
const _look = new Vector3()

/** Colours of the sky on the way to space: a deep blue, then the night. */
const HIGH = [new Color('#1a5fc9'), new Color('#040816')]
const LOW = [new Color('#6aaef5'), new Color('#0c1a42')]

function fade(from: Color, night: number, space: number, [middle, end]: Color[], into: Color) {
  // By night the sky is dark enough to skip the blue.
  const half = space * (2 - night)
  into.copy(from)
  if (night < 0.5) into.lerp(middle, Math.min(1, half))
  into.lerp(end, night < 0.5 ? Math.max(0, half - 1) : space)
}

/** The burst of light of the departure: white by day, a softer blue by night. */
const _dazzle = [new Color(0.93, 0.97, 1), new Color(0.4, 0.62, 1)]
const _air = new Color()
const _haze = [new Color('#a9d3fb'), new Color('#1d3672')]
