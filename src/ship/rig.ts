import { Box3, Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import type { Need, Size } from '../plan/rules'
import { shared } from './material'
import type { Model, Part } from './model'

const { clamp, damp } = MathUtils
const ORDER = 0.2
const DOCKING = 1
const GAP = 2.4
/** Teeth of the wheel and of the pinions that drive it. */
const RATIO = 96 / 9

/** A set of parts that comes and goes as one. */
interface Module {
  parts: Part[]
  wanted: boolean
  clock: number
  length: number
}

const OFFSETS: Record<string, [number, number, number]> = {
  aft: [-5, 0, 0],
  aft_small: [-4, 0, 0],
  pod_starboard: [-2.5, 0.4, 4],
  pod_port: [-2.5, 0.4, -4],
}

/** When a part leaves in the exploded view: shells first, the heart last. */
const LATE: [RegExp, number][] = [
  [/^ring_c|^core/, 0.55],
  [/^ring_b/, 0.45],
  [/^ring_a|^gyro/, 0.35],
  [/^drive|^pinion/, 0.25],
  [/_turbine$/, 0.35],
  [/_coils$/, 0.25],
  [/_cowl$/, 0.15],
  [/^tank/, 0.2],
  [/^satellite|^arm/, 0.05],
]

export const soft = (t: number) => t * t * (3 - 2 * t)
const settle = (t: number) => 1 - (1 - t) ** 3

/** Lamps that carry the power of the heart to the engines at full thrust. */
const CHANNELS = ['beam_top', 'beam_bottom', 'housing_port', 'housing_starboard']

/** Moves the parts of the ship: what docks, what turns, what comes apart. */
export class Rig {
  private modules = new Map<string, Module>()
  private owner = new Map<Part, Module>()
  private late = new Map<Part, number>()
  private targets = new Map<Part, Matrix4>()
  private gap = 0
  private apart = 0
  private paint = 0
  private angles = { a: 0, b: 0.7, c: 0.4 }
  private wanted = { gap: 0, apart: 0, paint: 0 }
  /** How far the parts are spread, from 0 to 1. */
  spread = 0
  /** How far the bow flies from the rest, from 0 to 1. */
  parted = 0

  constructor(readonly model: Model) {
    const roots = ['aft', 'aft_small', 'pod_starboard', 'pod_port']
    for (const [name, part] of model.parts) {
      if (!roots.includes(name) && !name.startsWith('need_')) continue
      this.modules.set(name, { parts: [], wanted: false, clock: 0, length: DOCKING })
      if (OFFSETS[name]) part.dock.set(...OFFSETS[name])
    }
    for (const [name, part] of model.parts) {
      this.late.set(part, LATE.find(([pattern]) => pattern.test(name))?.[1] ?? 0)
      this.targets.set(part, new Matrix4())
      for (let node = part.node; node; node = node.parent!) {
        const module = this.modules.get(node.name)
        if (!module) continue
        module.parts.push(part)
        module.length = Math.max(module.length, DOCKING + part.order * ORDER)
        this.owner.set(part, module)
        break
      }
    }
  }

  part(name: string) {
    return this.model.parts.get(name)!
  }

  set(size: Size, needs: Need[]) {
    const want = (name: string, on: boolean) => (this.modules.get(name)!.wanted = on)
    want('aft', size !== 'few')
    want('aft_small', size === 'few')
    want('pod_starboard', size === 'platform')
    want('pod_port', size === 'platform')
    for (const need of ['languages', 'review', 'integrations', 'shop'] as const)
      want(`need_${need}`, needs.includes(need))
    this.wanted.gap = needs.includes('headless') ? 1 : 0
    this.wanted.paint = needs.includes('visual') ? 1 : 0
  }

  explode(on: boolean) {
    this.wanted.apart = on ? 1 : 0
  }

  /** Starts in pieces, to show the ship being put together. */
  scatter() {
    this.apart = 1
    for (const module of this.modules.values()) module.clock = module.wanted ? module.length : 0
    this.gap = this.wanted.gap
  }

  update(dt: number, power: number, time: number) {
    const step = (value: number, target: number, seconds: number) =>
      value < target ? Math.min(target, value + dt / seconds) : Math.max(target, value - dt / seconds)

    this.gap = damp(this.gap, this.wanted.gap, 2.6, dt)
    this.apart = step(this.apart, this.wanted.apart, 1.9)
    this.paint = step(this.paint, this.wanted.paint, 1.7)
    this.spread = soft(this.apart)
    this.parted = this.gap
    shared.paint.value = soft(this.paint)
    // What leaves goes first, so that what comes finds the place free.
    const leaving =
      Number.isFinite(dt) &&
      [...this.modules].some(([name, { wanted, clock }]) => /^aft/.test(name) && !wanted && clock > 0.35)
    for (const [name, module] of this.modules)
      if (!(leaving && module.wanted && /^aft/.test(name)))
        module.clock = clamp(module.clock + (module.wanted ? dt : -dt * 1.5), 0, module.length)

    for (const [name, part] of this.model.parts) {
      const { node, position, rotation, explode, dock, fold, order, uniforms, mesh } = part
      const module = this.owner.get(part)
      const t = module ? clamp((module.clock - order * ORDER) / DOCKING, 0, 1) : 1
      const late = this.late.get(part)!
      const out = soft(clamp(this.apart * 1.55 - late, 0, 1))
      node.position.copy(position).addScaledVector(explode, out)
      if (t < 1) node.position.addScaledVector(dock, 1 - settle(t))
      node.quaternion.copy(rotation)
      if (t < 1) node.quaternion.multiply(_turn.identity().slerp(fold, 1 - soft(t)))
      if (name === 'head') node.position.x += this.gap * GAP * (1 - out * 0.55)
      if (uniforms && mesh) {
        uniforms.reveal.value = clamp(t * 1.7, 0, 1)
        mesh.visible = t > 0
      }
    }
    for (const name of CHANNELS) this.part(name).uniforms!.pulse.value.set(-1.7, 0, 0, power > 0.5 ? 11 : 0)
    this.turn(dt, power, time)
  }

  /** The wheels of the heart, and the turbines. */
  private turn(dt: number, power: number, time: number) {
    const { angles } = this
    const pace = Number.isFinite(dt) ? dt : 0
    const free = 1 - this.spread
    angles.a += pace * (0.22 + power * 1.6)
    angles.b += pace * (0.42 + power * 2.6) * free
    angles.c += pace * (0.63 + power * 3.4) * free
    if (this.wanted.apart) {
      // Laid flat, the rings show how they fit into each other.
      angles.b = damp(angles.b, Math.round(angles.b / Math.PI) * Math.PI, 3, dt)
      angles.c = damp(angles.c, Math.round(angles.c / Math.PI) * Math.PI, 3, dt)
    }
    this.part('ring_a').node.rotateY(angles.a)
    this.part('ring_b').node.rotateX(angles.b)
    this.part('ring_c').node.rotateZ(angles.c)
    this.part('core_cage').node.rotateY(-angles.a * 1.7)
    for (let i = 1; i < 5; i++) this.part(`pinion_${i}`).node.rotateY(-angles.a * RATIO)
    for (const [name, { node }] of this.model.parts)
      if (name.endsWith('_turbine')) node.rotateX(time * 1.3 + angles.a * 8)
    // The dishes sweep the sky.
    this.part('antenna_dish_1').node.rotateY(Math.sin(time * 0.31) * 0.28)
    this.part('antenna_dish_2').node.rotateY(Math.sin(time * 0.27 + 2) * 0.28)
  }

  /** Where the centre of a part rests, as of the last call to room(). */
  rest(name: string, into: Vector3) {
    const part = this.part(name)
    return into.copy(part.mesh!.geometry.boundingSphere!.center).applyMatrix4(this.targets.get(part)!)
  }

  /**
   * The room the ship takes in the picture once every part has arrived, seen
   * from a distance and with an orientation. In units at the depth of the pivot.
   */
  room(orientation: Quaternion, distance: number, apart = this.wanted.apart) {
    const length = new Box3()
    const corners: Vector3[] = []
    for (const [name, part] of this.model.parts) {
      const target = this.targets.get(part)!
      _at.copy(part.position).addScaledVector(part.explode, apart)
      if (name === 'head') _at.x += this.wanted.gap * GAP * (1 - apart * 0.55)
      target.compose(_at, part.rotation, _one)
      const parent = part.node.parent && this.model.parts.get(part.node.parent.name)
      if (parent) target.premultiply(this.targets.get(parent)!)
      if (!part.mesh || name.startsWith('companion') || this.owner.get(part)?.wanted === false) continue
      const { min, max } = part.mesh.geometry.boundingBox!
      for (let i = 0; i < 8; i++) {
        const corner = new Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)
        corners.push(corner.applyMatrix4(target))
        length.expandByPoint(corner)
      }
    }
    const pivot = length.getCenter(new Vector3())
    if (!apart) pivot.y = pivot.z = 0
    const view = new Box3()
    for (const corner of corners) {
      corner.sub(pivot).applyQuaternion(orientation)
      const scale = distance / (distance - corner.z)
      view.expandByPoint(corner.set(corner.x * scale, corner.y * scale, 0))
    }
    const size = view.getSize(new Vector3())
    const middle = view.getCenter(new Vector3())
    return { pivot, width: size.x, height: size.y, x: middle.x, y: middle.y }
  }
}

/** Heading, tilt towards the viewer, then roll of the picture. */
export function orient(yaw: number, pitch: number, roll = 0, into = new Quaternion()) {
  into.setFromEuler(_euler.set(pitch, yaw, 0, 'XYZ'))
  return roll ? into.premultiply(_turn.setFromAxisAngle(_z, roll)) : into
}

const _euler = new Euler()
const _turn = new Quaternion()
const _at = new Vector3()
const _one = new Vector3(1, 1, 1)
const _z = new Vector3(0, 0, 1)
