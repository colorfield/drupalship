import {
  Color,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three'
import type { Opinion } from '../plan/rules'
import { NOISE, PAINT } from './sky'

/** The surfaces that BAKE can paint. */
const SURFACE = { inhabited: 0, ice: 1, desert: 2, moon: 3, giant: 4 }

interface World {
  surface: keyof typeof SURFACE
  tint?: string
  air: string
  /** Strength of the air around the planet. */
  haze: number
  clouds: number
  lamps: number
  /** Rings: from, to (in radii), strength, then 1 for a station or 0 for dust. */
  ring?: [number, number, number, number]
  tilt: [number, number]
}

const WORLDS: Record<Opinion, { main: World; second?: World; link?: boolean }> = {
  cms: {
    main: {
      surface: 'inhabited',
      air: '#59c8ff',
      haze: 1,
      clouds: 1,
      lamps: 1,
      ring: [1.27, 1.33, 1, 1],
      tilt: [0.42, -0.3],
    },
  },
  core: {
    main: { surface: 'ice', air: '#7fb8ff', haze: 1, clouds: 0.55, lamps: 0, tilt: [0.2, 0.35] },
    second: {
      surface: 'moon',
      tint: '#ffcf6a',
      air: '#ffc93c',
      haze: 0.12,
      clouds: 0,
      lamps: 0,
      tilt: [0.1, 0],
    },
  },
  headless: {
    main: { surface: 'desert', air: '#ffa25c', haze: 0.8, clouds: 0.35, lamps: 0.7, tilt: [0.25, -0.2] },
    second: { surface: 'ice', air: '#7fc4ff', haze: 0.9, clouds: 0.6, lamps: 0.7, tilt: [0.1, 0.3] },
    link: true,
  },
  wordpress: {
    main: {
      surface: 'moon',
      tint: '#a9c7d8',
      air: '#8fd0ea',
      haze: 0.16,
      clouds: 0,
      lamps: 0.5,
      tilt: [0.15, 0.1],
    },
  },
  medusa: {
    main: {
      surface: 'giant',
      air: '#b59cff',
      haze: 0.85,
      clouds: 0,
      lamps: 0,
      ring: [1.32, 2.15, 1, 0],
      tilt: [0.36, 0.42],
    },
  },
}

const BAKE = /* glsl */ `
varying vec2 vUv;
uniform int surface, layer;
uniform vec3 tint;
${NOISE}
vec3 scatter(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}
float craters(vec3 d, float size) {
  vec3 p = d * size, cell = floor(p);
  float sum = 0.;
  for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) {
    vec3 c = cell + vec3(x, y, z);
    vec3 s = scatter(c);
    float r = .16 + .34 * s.x * s.x;
    float t = length(p - c - .2 - .6 * scatter(c + 5.)) / r;
    if (t < 2.) sum += ((t < 1. ? t * t - 1. : 0.) * .8 + exp(-(t - 1.) * (t - 1.) * 22.) * .38) * r;
  }
  return sum;
}
void main() {
  float lon = (vUv.x - .5) * 6.2831853, lat = (vUv.y - .5) * 3.14159265;
  vec3 d = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
  vec3 warp = vec3(fbm(d * 2.1 + 3.1, 4), fbm(d * 2.1 + 7.7, 4), fbm(d * 2.1 + 12.3, 4)) - .47;
  vec3 color = vec3(.5);
  float height = .5, water = 0., lamp = 0., cloud = 0.;
  if (surface == 0) {
    float h = fbm(d * 1.6 + warp * 1.6 + 4.2, 7);
    float land = smoothstep(.5, .512, h);
    float damp = fbm(d * 3.1 + 20., 5);
    float high = smoothstep(.55, .72, h);
    float cold = smoothstep(.66, .8, abs(d.y) + (damp - .5) * .5 + high * .12);
    vec3 sea = mix(vec3(.004, .035, .15), vec3(.01, .16, .27), smoothstep(.36, .49, h));
    sea = mix(sea, vec3(.03, .42, .42), smoothstep(.478, .5, h));
    vec3 ground = mix(vec3(.05, .2, .085), vec3(.3, .27, .11), smoothstep(.42, .62, damp + abs(abs(d.y) - .3) * -.3 + .08));
    ground = mix(ground, vec3(.26, .2, .16), high);
    ground = mix(ground, vec3(.8, .86, .92), max(cold, smoothstep(.68, .74, h)));
    color = mix(mix(sea, vec3(.62, .75, .85), cold * .9), ground, land);
    height = mix(.42, .42 + (h - .5) * 1.4, land);
    water = (1. - land) * (1. - cold);
    float town = smoothstep(.5, .68, fbm(d * 7. + 31., 3)) * smoothstep(.62, .5, h) * land * (1. - cold);
    lamp = town * (smoothstep(.55, .85, noise(d * 70.)) + .6 * smoothstep(.62, .8, noise(d * 160.)));
    vec3 q = d * vec3(1.6, 2.8, 1.6) + warp * 2.2;
    cloud = smoothstep(.47, .74, fbm(q + fbm(q * 2. + 40., 3) * .55, 7));
  } else if (surface == 1) {
    float h = fbm(d * 1.9 + warp * 2.1 + 14., 7);
    float vein = 1. - abs(fbm(d * 3.2 + warp * 1.4 + 2., 6) - .5) * 9.;
    float sheet = smoothstep(.46, .56, h);
    color = mix(vec3(.006, .1, .36), vec3(.05, .34, .72), smoothstep(.3, .5, h));
    color = mix(color, vec3(.66, .82, .96), sheet);
    color = mix(color, vec3(.02, .24, .62), clamp(vein, 0., 1.) * sheet * .75);
    color = mix(color, vec3(.86, .93, 1.), smoothstep(.62, .82, abs(d.y) + (h - .5) * .7));
    height = .4 + sheet * .1 + (h - .5) * .7 - clamp(vein, 0., 1.) * sheet * .06;
    water = 1. - sheet;
    lamp = smoothstep(.6, .72, fbm(d * 6. + 3., 3)) * smoothstep(.6, .85, noise(d * 80.));
    vec3 q = d * vec3(1.4, 3.2, 1.4) + warp * 2.6;
    cloud = smoothstep(.5, .78, fbm(q, 7));
  } else if (surface == 2) {
    float h = fbm(d * 1.7 + warp * 1.8 + 24., 7);
    float strata = fbm(vec3(d.x * 1.5, d.y * 9. + warp.y * 6., d.z * 1.5), 5);
    color = mix(vec3(.42, .13, .035), vec3(.86, .44, .13), smoothstep(.33, .62, strata));
    color = mix(color, vec3(.96, .72, .34), smoothstep(.52, .66, h));
    color = mix(color, vec3(.2, .055, .03), smoothstep(.44, .34, h) * .85);
    height = h + craters(d + warp * .02, 7.) * .3;
    lamp = smoothstep(.55, .7, fbm(d * 6. + 13., 3)) * smoothstep(.6, .85, noise(d * 80.));
    cloud = smoothstep(.5, .8, fbm(d * vec3(1.5, 4., 1.5) + warp * 2.4 + 9., 6)) * .8;
  } else if (surface == 3) {
    float h = fbm(d * 2.3 + warp + 34., 7);
    float pits = craters(d, 3.2) + craters(d + 3., 7.) * .6 + craters(d + 7., 15.) * .4 + craters(d + 9., 34.) * .22;
    float seas = smoothstep(.54, .4, fbm(d * 1.3 + warp * 1.2 + 50., 4));
    color = tint * (.52 + (h - .5) * 1.1) * mix(1., .5, seas) * (1. + clamp(pits, -.3, .3) * 1.1);
    height = .5 + pits * .55 + (h - .5) * .35;
    lamp = smoothstep(.62, .7, fbm(d * 5. + 3., 3)) * smoothstep(.65, .85, noise(d * 60.));
  } else {
    float lane = d.y * 5.2 + warp.y * 1.5 + (fbm(vec3(d.x * 2., d.y * 14., d.z * 2.) + warp * 3., 6) - .5) * 1.5;
    float t = .5 + .5 * sin(lane * 2.3);
    float fine = fbm(vec3(d.x * 3., d.y * 34., d.z * 3.) + warp * 5., 6);
    color = mix(vec3(.13, .05, .32), vec3(.56, .4, .86), t);
    color = mix(color, vec3(.95, .82, .92), smoothstep(.6, .95, t) * .65);
    color = mix(color, vec3(.3, .1, .42), smoothstep(.5, .7, fine) * .6);
    vec3 eye = normalize(vec3(.35, -.28, .9));
    float storm = length((d - eye) * vec3(1., 1.9, 1.));
    color = mix(color, vec3(.98, .72, .78), smoothstep(.3, .1, storm + (fine - .5) * .16) * .8);
    height = .5;
  }
  gl_FragColor = layer == 0 ? vec4(sqrt(clamp(color, 0., 1.)), clamp(height, 0., 1.)) : vec4(cloud, clamp(lamp, 0., 1.), water, 1.);
}`

const DRAW = /* glsl */ `
varying vec2 vPlane;
uniform sampler2D ground, extra;
uniform vec3 sun, air, axis;
uniform vec4 ring;
uniform mat4 turn;
uniform float haze, clouds, lamps, relief, amount, time, wind, mixIn;
${NOISE}
vec2 place(vec3 d) {
  return vec2(atan(d.x, d.z) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5);
}
vec4 look(sampler2D map, vec2 uv, vec2 shift) {
  // The texture meets itself behind the planet: without this, a seam shows.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= floor(dx.x + .5);
  dy.x -= floor(dy.x + .5);
  return textureGrad(map, uv + shift, dx, dy);
}
/** Colour and cover of the ring at a distance from the centre. */
vec4 band(float rho, vec3 q) {
  float t = (rho - ring.x) / (ring.y - ring.x);
  float edge = fwidth(t);
  float inside = smoothstep(0., edge, t) * (1. - smoothstep(1. - edge, 1., t));
  if (inside <= 0.) return vec4(0.);
  if (ring.w > .5) {
    vec3 across = normalize(cross(axis, vec3(0., 0., 1.)));
    float a = atan(dot(q, cross(axis, across)), dot(q, across)) + time * .03;
    float cell = fract(a * 24. / 6.2831853);
    float rib = smoothstep(.04, .0, abs(cell - .5) - .03);
    float shell = .28 + .6 * smoothstep(.0, .12, min(t, 1. - t));
    vec3 c = mix(vec3(.55, .62, .72), vec3(.2, .25, .34), rib) * shell;
    float lamp = step(.45, abs(t - .5) + .1) * step(.5, fract(a * 190.));
    return vec4(c, inside * .96) + vec4(vec3(1., .8, .45) * lamp * 1.1, 0.);
  }
  float grain = noise(vec3(rho * 34., 1., 2.)) * .6 + noise(vec3(rho * 120., 5., 2.)) * .4;
  float gap = smoothstep(.01, .035, abs(t - .62)) * mix(.35, 1., smoothstep(.0, .3, t));
  return vec4(mix(vec3(.5, .4, .72), vec3(.95, .86, .95), grain), inside * gap * (.25 + .7 * grain) * smoothstep(1., .82, t));
}
void main() {
  vec2 p = vPlane;
  float r = length(p), soft = fwidth(r);
  float disc = 1. - smoothstep(1. - soft, 1. + soft * .3, r);
  vec3 color = vec3(0.);
  vec3 q = vec3(p, 0.);
  vec4 girdle = vec4(0.);
  if (ring.z > 0.) {
    q.z = -dot(axis.xy, p) / axis.z;
    girdle = band(length(q), q);
    // The planet throws its shadow on the ring.
    float side = dot(q, sun);
    float off = length(q - sun * side);
    girdle.rgb *= mix(.06, 1., side > 0. ? 1. : smoothstep(.96, 1.04, off));
  }
  if (r < 1. + soft) {
    vec3 n = vec3(p, sqrt(max(0., 1. - r * r)));
    vec3 d = mat3(turn) * n;
    vec2 uv = place(d);
    vec4 base = look(ground, uv, vec2(0.));
    vec4 more = look(extra, uv, vec2(0.));
    float cloud = look(extra, uv, vec2(wind, 0.)).r * clouds;
    vec3 east = normalize(vec3(d.z, 0., -d.x) + 1e-5), north = cross(d, east);
    float e = .0016;
    float hx = look(ground, uv, vec2(e, 0.)).a - look(ground, uv, vec2(-e, 0.)).a;
    float hy = look(ground, uv, vec2(0., e * 2.)).a - look(ground, uv, vec2(0., -e * 2.)).a;
    vec3 bent = normalize(d - (east * hx + north * hy) * relief * (1. - more.b));
    vec3 m = normalize(bent * mat3(turn));
    float ndl = dot(n, sun), lit = max(0., dot(m, sun)) * smoothstep(-.02, .12, ndl);
    vec3 surface = base.rgb * base.rgb;
    float shade = 1. - .55 * look(extra, uv, vec2(wind, 0.) + vec2(dot(east * mat3(turn), sun), 0.) * .006).r * clouds;
    vec3 warm = mix(vec3(1., .42, .16), vec3(1., .97, .92), smoothstep(-.02, .32, ndl));
    color = surface * (lit * warm * 1.5 * shade + .012);
    vec3 h = normalize(sun + vec3(0., 0., 1.));
    color += more.b * warm * (pow(max(0., dot(n, h)), 90.) * .9 + pow(max(0., dot(n, h)), 12.) * .1) * shade * step(0., ndl);
    float puff = max(0., ndl * 1.1 + .06);
    color = mix(color, warm * puff * 1.02 + .006, cloud * .93);
    float night = 1. - smoothstep(-.16, .1, ndl);
    color += vec3(1., .62, .26) * more.g * lamps * night * (1. - cloud * .8) * 1.4;
    float rim = pow(1. - n.z, 2.6);
    float day = smoothstep(-.28, .5, ndl);
    vec3 glow = mix(vec3(1., .38, .16), air, smoothstep(-.12, .24, ndl));
    color += glow * haze * day * (rim * .95 + .035);
    if (ring.z > 0.) {
      float t = -dot(n, axis) / dot(sun, axis);
      if (t > 0.) {
        vec3 hit = n + sun * t;
        color *= 1. - band(length(hit), hit).a * .72 * smoothstep(0., .1, ndl);
      }
    }
    color *= disc;
  }
  float cover = disc;
  // Light in the air, beyond the edge.
  float out1 = max(0., r - 1.);
  vec2 way = p / max(r, 1e-4);
  float toward = smoothstep(-.55, .85, dot(way, sun.xy));
  vec3 halo = air * haze * toward * (exp(-out1 * 26.) * .62 + exp(-out1 * 7.) * .16) * (1. - disc);
  color += halo;
  if (ring.z > 0.) {
    float front = step(0., q.z);
    float over = girdle.a * max(front, 1. - disc);
    color = color * (1. - over) + girdle.rgb * over;
    cover = max(cover, over);
  }
  color = min(color, vec3(1.));
  float seen = amount * mixIn;
  gl_FragColor = vec4(color * seen, cover * seen);
}`

const LINK = /* glsl */ `
varying vec2 vUv;
uniform float time, amount;
void main() {
  float x = vUv.x, y = (vUv.y - .5) * 2.;
  float body = exp(-y * y * 90.) * .55 + exp(-y * y * 9.) * .07;
  float go = pow(.5 + .5 * sin(x * 60. - time * 7.), 14.), back = pow(.5 + .5 * sin(x * 60. + time * 7. + 2.), 14.);
  vec3 c = vec3(.45, .75, 1.) * body;
  c += vec3(1., .72, .25) * go * exp(-pow(y - .22, 2.) * 160.);
  c += vec3(.4, .85, 1.) * back * exp(-pow(y + .22, 2.) * 160.);
  c *= smoothstep(0., .06, x) * smoothstep(1., .94, x);
  gl_FragColor = vec4(c * amount, 0.);
}`

const REACH = 2.3

function orb() {
  const material = new ShaderMaterial({
    ...PAINT,
    uniforms: {
      ground: { value: null },
      extra: { value: null },
      sun: { value: new Vector3(-0.62, 0.42, 0.66).normalize() },
      air: { value: new Color() },
      axis: { value: new Vector3(0, 1, 0) },
      ring: { value: new Vector4() },
      turn: { value: new Matrix4() },
      haze: { value: 1 },
      clouds: { value: 1 },
      lamps: { value: 0 },
      relief: { value: 5 },
      amount: { value: 0 },
      mixIn: { value: 1 },
      time: { value: 0 },
      wind: { value: 0 },
      box: { value: new Vector4() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPlane;
      uniform vec4 box; // centre and size in the picture
      void main() {
        vPlane = position.xy * ${REACH.toFixed(1)};
        gl_Position = vec4(box.xy + vPlane * box.zw, .9998, 1.);
      }`,
    fragmentShader: DRAW,
  })
  const mesh = new Mesh(new PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  return mesh
}

/** Where a planet stands in the picture: centre from -1 to 1, radius in half heights. */
export interface Spot {
  x: number
  y: number
  radius: number
}

/** The place the opinion leads to: one planet, or two. */
export class Destination extends Group {
  private maps: WebGLRenderTarget[] = []
  private orbs = [orb(), orb()]
  private link: Mesh<PlaneGeometry, ShaderMaterial>
  private painter: Mesh<PlaneGeometry, ShaderMaterial>
  private opinion?: Opinion
  /** Colour of the air of the main planet: it lights the ship from behind. */
  readonly air = new Color('#4f9dff')
  private spin = new Matrix4()
  private tilt = new Matrix4()

  constructor(private detail: number) {
    super()
    this.link = new Mesh(
      new PlaneGeometry(1, 1, 1, 1),
      new ShaderMaterial({
        ...PAINT,
        uniforms: {
          time: { value: 0 },
          amount: { value: 0 },
          from: { value: new Vector2() },
          to: { value: new Vector2() },
          width: { value: 0.05 },
          aspect: { value: 1 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          uniform vec2 from, to;
          uniform float width, aspect;
          void main() {
            vUv = uv;
            vec2 ratio = vec2(aspect, 1.);
            vec2 along = normalize((to - from) * ratio);
            vec2 p = mix(from, to, uv.x) + vec2(-along.y, along.x) * (uv.y - .5) * 2. * width / ratio;
            gl_Position = vec4(p, .9997, 1.);
          }`,
        fragmentShader: LINK,
      }),
    )
    this.link.frustumCulled = false
    this.link.renderOrder = -79
    this.orbs[1].renderOrder = -80
    this.orbs[0].renderOrder = -78
    this.add(...this.orbs, this.link)
    this.painter = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { surface: { value: 0 }, layer: { value: 0 }, tint: { value: new Color() } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
        fragmentShader: BAKE,
        depthTest: false,
      }),
    )
    this.painter.frustumCulled = false
    this.visible = false
  }

  get pair(): 'none' | 'moon' | 'link' {
    const world = this.opinion && WORLDS[this.opinion]
    return world?.link ? 'link' : world?.second ? 'moon' : 'none'
  }

  /** Paints the surfaces once, so that each frame only has to read them. */
  prepare(renderer: WebGLRenderer, opinion: Opinion) {
    if (opinion === this.opinion) return
    this.opinion = opinion
    const { main, second, link } = WORLDS[opinion]
    this.air.set(main.air)
    const camera = new OrthographicCamera()
    const before = renderer.getRenderTarget()
    ;[main, second].forEach((world, i) => {
      const { uniforms } = this.orbs[i].material
      this.orbs[i].visible = !!world
      if (!world) return
      const width = i ? this.detail / 2 : this.detail
      for (const layer of [0, 1]) {
        const at = i * 2 + layer
        this.maps[at] ??= new WebGLRenderTarget(width, width / 2, {
          depthBuffer: false,
          generateMipmaps: true,
          minFilter: LinearMipmapLinearFilter,
          magFilter: LinearFilter,
          wrapS: RepeatWrapping,
          anisotropy: 4,
        })
        const paint = this.painter.material.uniforms
        paint.surface.value = SURFACE[world.surface]
        paint.layer.value = layer
        paint.tint.value.set(world.tint ?? '#ffffff')
        renderer.setRenderTarget(this.maps[at])
        renderer.render(this.painter, camera)
        uniforms[layer ? 'extra' : 'ground'].value = this.maps[at].texture
      }
      uniforms.air.value.set(world.air)
      uniforms.haze.value = world.haze
      uniforms.clouds.value = world.clouds
      uniforms.lamps.value = world.lamps
      uniforms.ring.value.set(...(world.ring ?? [0, 0, 0, 0]))
      uniforms.relief.value = world.surface === 'moon' ? 9 : world.surface === 'giant' ? 0 : 5
    })
    this.link.visible = !!link
    renderer.setRenderTarget(before)
  }

  update(time: number, aspect: number, main: Spot, second: Spot, amount: number) {
    this.visible = amount > 0.002 && !!this.opinion
    if (!this.visible) return
    const worlds = [WORLDS[this.opinion!].main, WORLDS[this.opinion!].second]
    ;[main, second].forEach((spot, i) => {
      const world = worlds[i]
      if (!world) return
      const { uniforms } = this.orbs[i].material
      const [x, z] = world.tilt
      this.tilt.makeRotationX(x).multiply(new Matrix4().makeRotationZ(z))
      uniforms.axis.value.set(0, 1, 0).transformDirection(this.tilt)
      this.spin.makeRotationY(time * 0.012 + 0.6 + i * 2)
      uniforms.turn.value.multiplyMatrices(this.tilt, this.spin).transpose()
      uniforms.box.value.set(spot.x, spot.y, spot.radius / aspect, spot.radius)
      uniforms.time.value = time
      uniforms.wind.value = time * 0.0012
      uniforms.amount.value = amount
    })
    const { uniforms } = this.link.material
    const dx = (second.x - main.x) * aspect
    const dy = second.y - main.y
    const length = Math.hypot(dx, dy) || 1
    const edge = (spot: Spot, sign: number) =>
      new Vector2(
        spot.x + ((dx / length) * spot.radius * sign) / aspect,
        spot.y + (dy / length) * spot.radius * sign,
      )
    uniforms.from.value.copy(edge(main, 0.985))
    uniforms.to.value.copy(edge(second, -0.985))
    uniforms.width.value = main.radius * 0.09
    uniforms.aspect.value = aspect
    uniforms.time.value = time
    uniforms.amount.value = amount
  }

  dispose() {
    this.maps.forEach((map) => map.dispose())
    for (const { geometry, material } of [...this.orbs, this.link, this.painter]) {
      geometry.dispose()
      material.dispose()
    }
  }
}
