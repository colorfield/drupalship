import {
  AddEquation,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Matrix3,
  Mesh,
  NoBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  RepeatWrapping,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  ZeroFactor,
} from 'three'

/** Blends like paint, but leaves alpha alone: only the ship goes through the film curve. */
export const PAINT = {
  transparent: true,
  premultipliedAlpha: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const

export const NOISE = /* glsl */ `
float hash(vec3 p) {
  p = fract(p * .3183099 + .1);
  p *= 17.;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p, int octaves) {
  float sum = 0., size = .5;
  for (int i = 0; i < 7; i++) {
    if (i >= octaves) break;
    sum += noise(p) * size;
    p = p * 2.03 + 11.3;
    size *= .5;
  }
  return sum;
}
`

/** Repeatable random numbers: the sky is the same at every visit. */
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The background, in the colours of the page. */
export class Backdrop extends Mesh<BufferGeometry, ShaderMaterial> {
  constructor() {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    const material = new ShaderMaterial({
      uniforms: {
        top: { value: new Color('#101d44') },
        bottom: { value: new Color('#24407e') },
        night: { value: 1 },
        /** 0 in the sky, 1 in space. */
        space: { value: 0 },
        /** 1 when the text stands beside the ship, less when it is below. */
        wide: { value: 1 },
        warp: { value: 0 },
        /** 1 when the sky of the page goes on above the picture: its upper edge must not show. */
        join: { value: 0 },
        aspect: { value: 1 },
        time: { value: 0 },
        drift: { value: new Vector2() },
        /** Where the ship goes, in the picture (0 to 1). */
        goal: { value: new Vector2(0.7, 0.6) },
        sun: { value: new Vector2(0.2, 1.1) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform vec3 top, bottom;
        uniform float night, space, wide, warp, join, aspect, time;
        uniform vec2 drift, goal, sun;
        ${NOISE}
        void main() {
          vec3 c = mix(bottom, top, smoothstep(-.05, 1., vUv.y));
          vec2 p = (vUv - .5) * vec2(aspect, 1.) + drift;
          if (night > 0.) {
            // A band of dust and faint colour, away from the text.
            float slant = p.y - p.x * .32 + .02;
            vec3 q = vec3(p * 1.7, 3.);
            float cloud = fbm(q + fbm(q * 1.6, 3) * 1.1, 5);
            float band = exp(-slant * slant * 9.);
            float right = smoothstep(.25, .8, vUv.x);
            vec3 haze = mix(vec3(.02, .1, .3), vec3(.22, .08, .3), smoothstep(.35, .7, cloud));
            haze = mix(haze, vec3(.03, .26, .34), smoothstep(.5, .8, fbm(q * 1.3 + 7., 4)));
            c += haze * band * smoothstep(.32, .78, cloud) * (.18 + .5 * right) * night;
            c *= mix(1., mix(.55, 1., smoothstep(1.25, .2, length((vUv - vec2(.62, .5)) * vec2(1.1, 1.2)))), night * .8);
          }
          if (night < 1.) {
            // A deeper blue around the ship; the side of the text stays as pale as the page.
            float deep = smoothstep(.12, .95, vUv.x + (vUv.y - .6) * .25) * smoothstep(.15, .85, vUv.y);
            vec3 day = mix(c, vec3(.1, .36, .8), deep * .72 * wide);
            float near = length((vUv - sun) * vec2(aspect, 1.));
            day += vec3(1., .95, .82) * (exp(-near * 3.4) * .3 + exp(-near * 10.) * .4);
            c = mix(day, c, night);
          }
          if (warp > 0.) {
            vec2 away = (vUv - goal) * vec2(aspect, 1.);
            float r = length(away);
            float rays = fbm(vec3(normalize(away + 1e-4) * 9., time * 1.5), 3);
            c += vec3(.25, .5, 1.) * warp * (exp(-r * 5.) * .9 + exp(-r * 1.6) * rays * .35);
          }
          c = mix(c, top, join * smoothstep(.55, 1., vUv.y));
          gl_FragColor = vec4(min(c, vec3(1.)), 0.);
        }`,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
    })
    super(geometry, material)
    this.frustumCulled = false
    this.renderOrder = -100
  }
}

const BANDS = [
  // Part of the picture that the band covers, from its base; repeats across; speed.
  { map: 'far', base: 0.1, height: 0.44, ratio: 24 / 6, drift: 0.0011, haze: 0.42 },
  { map: 'near', base: -0.1, height: 0.5, ratio: 24 / 7.5, drift: 0.0034, haze: 0.08 },
]

/** The sea of clouds under the ship: two bands made in Blender, lit here for the hour. */
export class Clouds extends Group {
  private bands: Mesh<BufferGeometry, ShaderMaterial>[] = []

  constructor(private folder: string) {
    super()
    BANDS.forEach((band, i) => {
      const geometry = new BufferGeometry()
      geometry.setAttribute(
        'position',
        new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
      )
      const mesh = new Mesh(
        geometry,
        new ShaderMaterial({
          ...PAINT,
          uniforms: {
            map: { value: null },
            place: { value: new Vector4() },
            shift: { value: 0 },
            day: { value: 1 },
            amount: { value: 0 },
            haze: { value: band.haze },
            quiet: { value: 0 },
            sky: { value: new Color() },
            foot: { value: new Color() },
          },
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, .9996, 1.); }`,
          fragmentShader: /* glsl */ `
            varying vec2 vUv;
            uniform sampler2D map;
            uniform vec4 place; // base, height, repeats, focus of the zoom
            uniform float shift, day, amount, haze, quiet;
            uniform vec3 sky, foot;
            void main() {
              float v = (vUv.y - place.x) / place.y;
              if (v > 1. || amount <= 0.) discard;
              float u = (vUv.x - place.w) * place.z + shift;
              float y = clamp(v, .004, .996) / 3.;
              // From top to bottom: sun, sky, cloud. Square roots of the light.
              vec3 s = vec3(texture2D(map, vec2(u, y + 2. / 3.)).r, texture2D(map, vec2(u, y + 1. / 3.)).r, texture2D(map, vec2(u, y)).r);
              float sun = s.x * s.x, dome = s.y * s.y, cloud = smoothstep(.02, .98, s.z) * smoothstep(1., .93, v);
              vec3 lit = sun * vec3(.86, .74, .6) + dome * vec3(.32, .5, .72) + cloud * vec3(.12, .17, .24);
              vec3 moon = sun * vec3(.07, .15, .4) + dome * vec3(.026, .07, .235);
              vec3 c = mix(moon, lit, day);
              // Behind the text the clouds fade into the page.
              c = mix(c, foot * cloud, quiet * (1. - smoothstep(.34, .6, vUv.x)));
              // The distance takes the colour of the sky, the foot that of the page below.
              c = mix(c, sky * cloud, haze);
              c = mix(foot * cloud, c, smoothstep(-.02, .62, v));
              cloud = max(cloud, 1. - smoothstep(-.05, .3, v));
              c = mix(foot, c, smoothstep(-.05, .34, v));
              gl_FragColor = vec4(min(c, vec3(1.)) * amount, cloud * amount);
            }`,
        }),
      )
      mesh.frustumCulled = false
      mesh.renderOrder = -70 + i
      this.bands.push(mesh)
      this.add(mesh)
    })
    this.visible = false
  }

  async load() {
    const loader = new TextureLoader()
    await Promise.all(
      BANDS.map(async ({ map }, i) => {
        const texture = await loader.loadAsync(`${this.folder}/clouds-${map}.webp`)
        texture.wrapS = RepeatWrapping
        texture.generateMipmaps = false
        texture.minFilter = LinearFilter
        this.bands[i].material.uniforms.map.value = texture
      }),
    )
    this.visible = true
  }

  /** climb goes from 0, over the clouds, to 1, far above them. */
  update(
    travel: number,
    turn: number,
    aspect: number,
    day: number,
    climb: number,
    sky: Color,
    foot: Color,
    quiet: number,
  ) {
    BANDS.forEach((band, i) => {
      const { uniforms } = this.bands[i].material
      const height = band.height * Math.min(1, Math.max(0.62, aspect / 1.5))
      const zoom = 1 + climb * climb * (1.5 + i)
      uniforms.place.value.set(
        band.base - climb ** 1.6 * (0.75 + i * 0.35),
        height * zoom,
        aspect / (height * zoom * band.ratio),
        0.66,
      )
      uniforms.shift.value = 0.31 * i + travel * band.drift + turn * (0.012 + i * 0.016)
      uniforms.day.value = day
      uniforms.quiet.value = quiet
      uniforms.amount.value = 1 - Math.max(0, climb - 0.6) / 0.4
      uniforms.sky.value.copy(sky)
      uniforms.foot.value.copy(foot)
    })
    for (const band of this.bands) band.visible = climb < 1
  }

  dispose() {
    for (const { geometry, material } of this.bands) {
      material.uniforms.map.value?.dispose()
      geometry.dispose()
      material.dispose()
    }
  }
}

/** Distant stars. They fade in front of the text and with daylight. */
export class Stars extends Points<BufferGeometry, ShaderMaterial> {
  constructor(count: number) {
    const next = random(7)
    const place = new Float32Array(count * 3)
    const look = new Float32Array(count * 4)
    const tints = ['#ffffff', '#cfe3ff', '#a9ccff', '#ffe9c4', '#ffd2a8'].map((c) => new Color(c))
    for (let i = 0; i < count; i++) {
      place.set([next() * 2.6 - 1.3, next() * 2.6 - 1.3, 0.35 + next() * 0.65], i * 3)
      const bright = next() ** 9
      const tint = tints[Math.floor(next() * tints.length)]
      look.set([tint.r, tint.g, tint.b, 0.16 + bright], i * 4)
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(place, 3))
    geometry.setAttribute('look', new BufferAttribute(look, 4))
    const material = new ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        scale: { value: 1 },
        amount: { value: 1 },
        drift: { value: new Vector2() },
        quiet: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 look;
        uniform float time, scale, amount, quiet;
        uniform vec2 drift;
        varying vec4 vLook;
        void main() {
          vec2 p = position.xy + drift * position.z;
          p = mod(p + 1.3, 2.6) - 1.3;
          gl_Position = vec4(p, .9999, 1.);
          float size = .9 + look.a * 3.4;
          gl_PointSize = size * scale * 1.6;
          float twinkle = .78 + .22 * sin(time * (.6 + position.z * 2.) + position.x * 90.);
          // The left of a wide page belongs to the text.
          float calm = mix(1., .32, quiet * (1. - smoothstep(-.3, .15, p.x)));
          vLook = vec4(look.rgb, (.25 + look.a * 1.3) * twinkle * amount * calm);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vLook;
        void main() {
          float r = length(gl_PointCoord - .5) * 2.;
          float a = exp(-r * r * 4.5) * (1. - smoothstep(.8, 1., r));
          gl_FragColor = vec4(vLook.rgb * vLook.a * a * 1.9, 0.);
        }`,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    super(geometry, material)
    this.frustumCulled = false
    this.renderOrder = -90
  }
}

/** Dust around the ship. It shows speed: specks at rest, long streaks at full thrust. */
export class Dust extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  private frame = new Matrix3()

  constructor(count: number) {
    const next = random(21)
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3),
    )
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    const seed = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      const angle = next() * Math.PI * 2
      const radius = 0.1 + 0.9 * Math.sqrt(next())
      seed.set([Math.cos(angle) * radius, Math.sin(angle) * radius, next(), next()], i * 4)
    }
    geometry.setAttribute('seed', new InstancedBufferAttribute(seed, 4))
    geometry.instanceCount = count
    const material = new ShaderMaterial({
      uniforms: {
        travel: { value: 0 },
        stretch: { value: 0.02 },
        amount: { value: 1 },
        thin: { value: new Vector2(0.001, 0.001) },
        frame: { value: new Matrix3() },
        origin: { value: new Vector3() },
        size: { value: new Vector2(26, 60) },
        color: { value: new Color('#bcd9ff') },
      },
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        uniform float travel, stretch, amount;
        uniform vec2 thin, size;
        uniform mat3 frame;
        uniform vec3 origin;
        varying float vLight, vAlong;
        void main() {
          float w = fract(seed.z - travel * (.6 + .4 * seed.w));
          vec3 head = origin + frame * vec3(seed.xy * size.x, (w * 2. - 1.) * size.y);
          vec3 tail = head + frame * vec3(0., 0., stretch * (.5 + seed.w));
          vec4 a = projectionMatrix * viewMatrix * vec4(head, 1.);
          vec4 b = projectionMatrix * viewMatrix * vec4(tail, 1.);
          vAlong = position.x;
          // Fades at both ends of its course, so nothing pops in.
          vLight = amount * smoothstep(0., .12, w) * (1. - smoothstep(.86, 1., w)) * (.25 + seed.w * seed.w);
          if (a.w < 1. || b.w < 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          vec2 pa = a.xy / a.w, pb = b.xy / b.w;
          vec2 ratio = vec2(thin.y / thin.x, 1.);
          vec2 along = (pb - pa) * ratio;
          float len = length(along);
          along = len > 1e-5 ? along / len : vec2(1., 0.);
          vec2 side = vec2(-along.y, along.x);
          float width = thin.y * (1. + min(3., 26. / a.w)) * (.6 + .7 * seed.w);
          vec2 p = mix(pa, pb, position.x) + (side * position.y + along * (position.x - .5) * 2.) * width / ratio;
          gl_Position = vec4(p, mix(a.z / a.w, b.z / b.w, position.x), 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        varying float vLight, vAlong;
        void main() {
          gl_FragColor = vec4(color * vLight * sin(3.1416 * clamp(vAlong, .04, .96)), 0.);
        }`,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    super(geometry, material)
    this.frustumCulled = false
    this.renderOrder = 5
  }

  /** Points the course of the dust along a direction. */
  head(direction: Vector3) {
    const z = direction.clone().normalize()
    const x = new Vector3(0, 1, 0).cross(z).normalize()
    const y = z.clone().cross(x)
    this.frame.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z)
    this.material.uniforms.frame.value.copy(this.frame)
  }
}
