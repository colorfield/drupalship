import { MathUtils, Quaternion, Vector3, type Object3D } from 'three'
import type { Part } from './model'

const { damp, clamp } = MathUtils

/** The robot: it flies to what changes, follows the pointer with its eyes, and blinks. */
export class Companion {
  /** 0 away, 1 beside the ship. */
  presence = 0
  private at = new Vector3(-9, 5, 6)
  private speed = new Vector3()
  private goal = new Vector3()
  private facing = new Quaternion()
  private errand?: { place: Vector3; until: number }
  private blink = 3
  private nod = 0
  private eyes: Object3D[]
  private rest: Vector3[]

  constructor(
    readonly node: Object3D,
    parts: Map<string, Part>,
  ) {
    this.eyes = ['companion_eye_left', 'companion_eye_right'].map((name) => parts.get(name)!.node)
    this.rest = this.eyes.map((eye) => eye.position.clone())
    node.visible = false
  }

  /** Sends the robot near a place, to look at it for a while. */
  visit(place: Vector3, time: number) {
    this.errand = { place, until: time + 3 }
    this.nod = 1
  }

  update(
    dt: number,
    time: number,
    on: boolean,
    home: Vector3,
    look: Vector3,
    away: Vector3,
    scale: number,
    ship: Object3D,
  ) {
    this.presence = damp(this.presence, on ? 1 : 0, on ? 2.4 : 3.2, dt)
    this.node.visible = this.presence > 0.01
    if (!this.node.visible) {
      this.at.copy(away)
      this.speed.set(0, 0, 0)
      return
    }
    if (this.errand && time > this.errand.until) this.errand = undefined
    const { goal, at, speed } = this
    if (on && this.errand) ship.localToWorld(goal.copy(this.errand.place))
    else goal.copy(on ? home : away)
    goal.x += Math.sin(time * 0.7) * 0.16
    goal.y += Math.sin(time * 1.3) * 0.13
    goal.z += Math.cos(time * 0.9) * 0.12
    if (dt > 0.5) at.copy(goal)
    else {
      // A spring with little damping: it overshoots, then settles.
      speed.addScaledVector(goal.sub(at), 9 * dt).multiplyScalar(Math.exp(-4.4 * dt))
      at.addScaledVector(speed, dt)
    }

    const target = this.errand && on ? _center : look
    _aim.copy(target).sub(at).normalize()
    // The model looks along +X.
    const yaw = Math.atan2(-_aim.z, _aim.x)
    const pitch = Math.asin(clamp(_aim.y, -0.7, 0.7))
    this.nod = damp(this.nod, 0, 2.2, dt)
    _turn.setFromAxisAngle(_y, yaw)
    _tip.setFromAxisAngle(_z, pitch * 0.7 + Math.sin(this.nod * 14) * this.nod * 0.25)
    _turn.multiply(_tip)
    this.facing.slerp(_turn, 1 - Math.exp(-7 * dt))
    _lean.setFromAxisAngle(_front, clamp(-speed.x * 0.09, -0.5, 0.5))
    this.node.quaternion.copy(_lean).multiply(this.facing)
    this.node.position.copy(at)
    this.node.scale.setScalar(scale * (0.4 + 0.6 * this.presence))

    this.blink -= dt > 0.5 ? 0 : dt
    if (this.blink < -0.16) this.blink = 1.6 + ((time * 7.3) % 3.4)
    const open = this.blink < 0 ? Math.abs(this.blink + 0.08) / 0.08 : 1
    // What the head has not turned to yet, the eyes already look at.
    _local.copy(_aim).applyQuaternion(_inverse.copy(this.node.quaternion).invert())
    this.eyes.forEach((eye, i) => {
      eye.position.copy(this.rest[i])
      eye.position.y += clamp(_local.y, -0.4, 0.4) * 0.16
      eye.position.z += clamp(_local.z, -0.4, 0.4) * 0.16
      eye.scale.set(1, Math.max(0.08, open), 1)
    })
  }
}

const _center = new Vector3(0, 0, 0)
const _aim = new Vector3()
const _local = new Vector3()
const _turn = new Quaternion()
const _tip = new Quaternion()
const _lean = new Quaternion()
const _inverse = new Quaternion()
const _y = new Vector3(0, 1, 0)
const _z = new Vector3(0, 0, 1)
const _front = new Vector3(0, 0, 1)
