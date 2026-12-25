import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OneMinusSrcAlphaFactor,
  RepeatWrapping,
  ShaderMaterial,
  TextureLoader,
  Vector3,
  ZeroFactor,
  type PerspectiveCamera,
} from 'three'
import { PAINT, random } from '../sky'
import sheet from './puffs.webp?url'

/** The hour of the film: high above the clouds, in the morning. */
const LIGHT = {
  zenith: new Color('#0d3fa8'),
  middle: new Color('#2f7fe0'),
  horizon: new Color('#b9dcfb'),
  foot: new Color('#8fbdea'),
  sun: new Vector3(-9, 15, 13).normalize(),
}

/** The sky all around: the camera of the film looks where it wants. */
class Dome extends Mesh<BufferGeometry, ShaderMaterial> {
  constructor() {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    super(
      geometry,
      new ShaderMaterial({
        ...PAINT,
        uniforms: {
          map: { value: null },
          across: { value: new Vector3() },
          up: { value: new Vector3() },
          ahead: { value: new Vector3() },
          zenith: { value: LIGHT.zenith },
          middle: { value: LIGHT.middle },
          horizon: { value: LIGHT.horizon },
          foot: { value: LIGHT.foot },
          sun: { value: LIGHT.sun },
          shift: { value: 0 },
          amount: { value: 1 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vAt;
          void main() { vAt = position.xy; gl_Position = vec4(position.xy, .9998, 1.); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vAt;
          uniform sampler2D map;
          uniform vec3 across, up, ahead, zenith, middle, horizon, foot, sun;
          uniform float shift, amount;
          void main() {
            vec3 d = normalize(ahead + across * vAt.x + up * vAt.y);
            float e = asin(clamp(d.y, -1., 1.));
            vec3 c = mix(horizon, middle, smoothstep(-.02, .3, e));
            c = mix(c, zenith, smoothstep(.16, .95, e));
            c = mix(c, foot, smoothstep(0., -.3, e));
            float near = max(dot(d, normalize(sun)), 0.);
            c += vec3(1., .94, .8) * (pow(near, 5.) * .1 + pow(near, 40.) * .22 + pow(near, 700.) * 1.4);
            // The clouds at the edge of the world, wound around it.
            float v = (e + .2) / .36;
            if (v < 1.) {
              float u = atan(d.z, d.x) / 6.2831853 * 5. + shift;
              float y = clamp(v, .004, .996) / 3.;
              vec3 s = vec3(textureLod(map, vec2(u, y + 2. / 3.), 0.).r, textureLod(map, vec2(u, y + 1. / 3.), 0.).r, textureLod(map, vec2(u, y), 0.).r);
              float cloud = smoothstep(.02, .98, s.z) * smoothstep(1., .93, v);
              vec3 lit = s.x * s.x * vec3(.86, .74, .6) + s.y * s.y * vec3(.32, .5, .72) + cloud * vec3(.12, .17, .24);
              lit = mix(lit, horizon * cloud, .46);
              lit = mix(lit, foot * cloud, smoothstep(.5, .05, v));
              c = c * (1. - cloud) + lit;
            }
            gl_FragColor = vec4(min(c, vec3(1.)) * amount, amount);
          }`,
      }),
    )
    this.frustumCulled = false
    this.renderOrder = -76
  }
}

interface Bounds {
  count: number
  seed: number
  /** Along the way of the ship, then up, then across: from, to. */
  x: [number, number]
  y: [number, number]
  z: [number, number]
  /** Nothing closer than this to the way of the ship. */
  clear?: number
  size: [number, number]
  /** How far from the camera a cloud melts away. */
  melt: [number, number]
  strength?: number
}

/** Clouds on their own, made in Blender (see puffs.py), that the ship flies over and through. */
class Puffs extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  private list: { x: number; y: number; z: number; size: number; cell: number; flip: number; far: number }[] =
    []
  private place: InstancedBufferAttribute
  private look: InstancedBufferAttribute

  constructor(private bounds: Bounds) {
    const next = random(bounds.seed)
    const between = ([from, to]: [number, number]) => from + (to - from) * next()
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    )
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    geometry.instanceCount = bounds.count
    super(
      geometry,
      new ShaderMaterial({
        ...PAINT,
        uniforms: {
          map: { value: null },
          horizon: { value: LIGHT.horizon },
          foot: { value: LIGHT.foot },
          melt: { value: bounds.melt },
          amount: { value: 1 },
        },
        vertexShader: /* glsl */ `
          attribute vec4 place;
          attribute vec4 look;
          varying vec2 vCell, vUv;
          varying float vHaze, vFade, vLow;
          uniform vec2 melt;
          void main() {
            vec4 view = viewMatrix * vec4(place.xyz, 1.);
            vec2 up = (viewMatrix * vec4(0., 1., 0., 0.)).xy;
            up = length(up) > .05 ? normalize(up) : vec2(0., 1.);
            vec2 corner = position.xy * place.w * .5;
            view.xy += vec2(up.y, -up.x) * corner.x + up * corner.y;
            vUv = vec2(position.x * look.y, position.y) * .5 + .5;
            vCell = vec2(mod(look.x, 4.), floor(look.x / 4.));
            float away = length(view.xyz);
            vHaze = 1. - exp(-max(0., away - 14.) * .0105);
            vFade = look.z * smoothstep(melt.x, melt.y, -view.z);
            vLow = position.y;
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vCell, vUv;
          varying float vHaze, vFade, vLow;
          uniform sampler2D map;
          uniform vec3 horizon, foot;
          uniform float amount;
          void main() {
            vec2 at = (vCell + clamp(vUv, .01, .99)) / vec2(4., 6.);
            float cloud = texture2D(map, at).r;
            if (cloud < .004) discard;
            float dome = texture2D(map, at + vec2(0., 1. / 3.)).r, sun = texture2D(map, at + vec2(0., 2. / 3.)).r;
            vec3 c = sun * sun * vec3(1.18, 1.02, .82) + dome * dome * vec3(.26, .42, .66) + cloud * vec3(.09, .14, .21);
            c = mix(c, mix(foot, horizon, smoothstep(-1., .6, vLow)) * cloud, vHaze);
            gl_FragColor = vec4(min(c, vec3(1.)), cloud) * vFade * amount;
          }`,
        depthTest: true,
        // Only the ship goes through the film curve: what a cloud hides of it does not.
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneMinusSrcAlphaFactor,
      }),
    )
    this.place = new InstancedBufferAttribute(new Float32Array(bounds.count * 4), 4)
    this.look = new InstancedBufferAttribute(new Float32Array(bounds.count * 4), 4)
    geometry.setAttribute('place', this.place)
    geometry.setAttribute('look', this.look)
    this.frustumCulled = false
    for (let i = 0; i < bounds.count; i++) {
      let y = between(bounds.y)
      let z = between(bounds.z)
      for (let tries = 0; tries < 40 && Math.hypot(y, z) < (bounds.clear ?? 0); tries++) {
        y = between(bounds.y)
        z = between(bounds.z)
      }
      this.list.push({
        x: next() * (bounds.x[1] - bounds.x[0]),
        y,
        z,
        size: between(bounds.size),
        cell: Math.floor(next() * 8),
        flip: next() < 0.5 ? -1 : 1,
        far: 0,
      })
    }
  }

  update(travel: number, camera: PerspectiveCamera) {
    const { x: along, strength = 1 } = this.bounds
    const length = along[1] - along[0]
    const spots = this.list.map((puff) => {
      const x = along[0] + ((((puff.x - travel) % length) + length) % length)
      const ends = Math.min(x - along[0], along[1] - x)
      _at.set(x, puff.y, puff.z).applyMatrix4(camera.matrixWorldInverse)
      return { puff, x, far: -_at.z, light: strength * Math.min(1, Math.max(0, ends / 14)) }
    })
    spots.sort((a, b) => b.far - a.far)
    spots.forEach(({ puff, x, light }, i) => {
      this.place.setXYZW(i, x, puff.y, puff.z, puff.size)
      this.look.setXYZW(i, puff.cell, puff.flip, light, 0)
    })
    this.place.needsUpdate = this.look.needsUpdate = true
  }
}

/** The sky of the film, by day: a dome, a sea of clouds, and a few of them on the way of the ship. */
export class Air extends Group {
  private dome = new Dome()
  readonly sea = new Puffs({
    ...{ count: 300, seed: 3, x: [-110, 230], y: [-17, -10.5], z: [-130, 130] },
    ...{ size: [20, 44], melt: [3, 14] },
  })
  readonly wisps = new Puffs({
    ...{ count: 26, seed: 12, x: [-50, 110], y: [-8, 11], z: [-22, 24], clear: 7.5 },
    ...{ size: [7, 15], melt: [3, 11], strength: 0.85 },
  })

  constructor() {
    super()
    this.sea.renderOrder = -72
    this.wisps.renderOrder = 6
    this.add(this.dome, this.sea, this.wisps)
  }

  async load(folder: string) {
    const loader = new TextureLoader()
    const [far, near] = await Promise.all([
      loader.loadAsync(`${folder}/clouds-far.webp`),
      loader.loadAsync(sheet),
    ])
    far.wrapS = RepeatWrapping
    far.generateMipmaps = false
    far.minFilter = LinearFilter
    near.minFilter = LinearMipmapLinearFilter
    near.anisotropy = 4
    this.dome.material.uniforms.map.value = far
    for (const { material } of [this.sea, this.wisps]) material.uniforms.map.value = near
  }

  /** `space` goes from 0, over the clouds, to 1, where there is no air left. */
  update(travel: number, space: number, wisps: number, camera: PerspectiveCamera) {
    this.visible = space < 1
    if (!this.visible) return
    const { across, up, ahead, shift, amount } = this.dome.material.uniforms
    // What each corner of the picture looks at, even when the lens is off its middle.
    const lens = camera.projectionMatrix.elements
    camera.matrixWorld.extractBasis(across.value, up.value, ahead.value)
    across.value.divideScalar(lens[0])
    up.value.divideScalar(lens[5])
    ahead.value.negate().addScaledVector(across.value, lens[8]).addScaledVector(up.value, lens[9])
    shift.value = travel * 0.0002
    amount.value = 1 - space
    for (const puffs of [this.sea, this.wisps]) {
      puffs.material.uniforms.amount.value = Math.max(0, 1 - space * 1.6) * (puffs === this.wisps ? wisps : 1)
      puffs.update(travel, camera)
    }
  }
}

const _at = new Vector3()
