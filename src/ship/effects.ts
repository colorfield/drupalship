import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  type IUniform,
} from 'three'

const additive = {
  transparent: true,
  premultipliedAlpha: true,
  depthWrite: false,
  blending: AdditiveBlending,
  side: DoubleSide,
} as const

/** Shared by all the engines. */
export const thrust: Record<'time' | 'power' | 'day', IUniform<number>> = {
  time: { value: 0 },
  /** 0 off, 0.12 at rest, 1 at full thrust. */
  power: { value: 0 },
  day: { value: 0 },
}

const PLUME_VERTEX = /* glsl */ `
varying float vAlong;
varying vec3 vNormalView, vPointView;
uniform float power, time, radius, girth;
void main() {
  vAlong = uv.y;
  float reach = mix(.55, 9.5, power * power) * mix(1., .72, step(.9, girth));
  float bulge = 1. + power * .28 * sin(min(1., vAlong * 2.4) * 3.1416) - vAlong * mix(.75, .45, power);
  float r = radius * girth * bulge * (1. + .02 * sin(time * 61. + vAlong * 30.));
  vec3 p = vec3(-vAlong * reach, position.x * r, position.z * r);
  vec3 n = normalize(vec3(.12, position.x, position.z));
  vec4 view = modelViewMatrix * vec4(p, 1.);
  vNormalView = normalMatrix * n;
  vPointView = view.xyz;
  gl_Position = projectionMatrix * view;
}`

const PLUME_FRAGMENT = /* glsl */ `
varying float vAlong;
varying vec3 vNormalView, vPointView;
uniform float power, time, girth, day;
uniform vec3 inner, outer;
void main() {
  float facing = clamp(abs(dot(normalize(vNormalView), normalize(vPointView))), 0., 1.);
  float body = pow(facing, mix(2.6, 1.5, power));
  float fade = pow(clamp(1. - vAlong, 0., 1.), mix(2.2, 1.35, power)) * smoothstep(0., .02, vAlong);
  // Bright knots along the jet at full thrust.
  float knots = 1. + power * 1.5 * pow(.5 + .5 * cos(vAlong * 46. - .6), 5.) * (1. - vAlong) * (1. - vAlong);
  float flicker = .9 + .1 * sin(time * 47. + vAlong * 21.) * sin(time * 31.);
  vec3 c = mix(outer, inner, pow(facing, 3.) * (1. - vAlong * .8));
  gl_FragColor = vec4(c * body * fade * knots * flicker * (.5 + power * 2.2) * mix(1., .8, day), day * body * fade * .5 * girth);
}`

/** The jet of one engine, along -X from its nozzle. Two of them, one in the other, make a plume. */
export function plume(radius: number) {
  const geometry = new CylinderGeometry(1, 1, 1, 40, 24, true)
  return [
    { girth: 1, inner: '#6fc0ff', outer: '#1a4dff' },
    { girth: 0.5, inner: '#ffffff', outer: '#8fd4ff' },
  ].map(({ girth, inner, outer }) => {
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        ...additive,
        uniforms: {
          ...thrust,
          radius: { value: radius },
          girth: { value: girth },
          inner: { value: new Color(inner) },
          outer: { value: new Color(outer) },
        },
        vertexShader: PLUME_VERTEX,
        fragmentShader: PLUME_FRAGMENT,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    return mesh
  })
}

/** Light that carries the content to a bow flying on its own, along +X from 0 to 1. */
export function beam(radius: number) {
  const geometry = new CylinderGeometry(1, 1, 1, 72, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0)
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      ...additive,
      uniforms: { time: thrust.time, amount: { value: 0 }, radius: { value: radius } },
      vertexShader: /* glsl */ `
        varying float vAlong, vAround;
        varying vec3 vNormalView, vPointView;
        uniform float radius;
        void main() {
          vAlong = position.x;
          vAround = atan(position.z, position.y);
          vec4 view = modelViewMatrix * vec4(position.x, position.y * radius, position.z * radius, 1.);
          vNormalView = normalMatrix * vec3(0., position.y, position.z);
          vPointView = view.xyz;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlong, vAround;
        varying vec3 vNormalView, vPointView;
        uniform float time, amount;
        float strand(float count, float twist, float speed, float phase) {
          float a = fract((vAround + phase) / 6.2831853 * count + vAlong * twist);
          float line = smoothstep(.16, 0., abs(a - .5));
          float pack = smoothstep(.55, 1., sin((vAlong * 2. - time * speed + floor((vAround + phase) / 6.2831853 * count + vAlong * twist) * .37) * 6.2831853));
          return line * (.18 + 2.4 * pack);
        }
        void main() {
          float facing = abs(dot(normalize(vNormalView), normalize(vPointView)));
          float ends = 1. + 1.6 * (exp(-vAlong * 14.) + exp(-(1. - vAlong) * 14.));
          vec3 c = vec3(.18, .5, 1.) * (.16 + .3 * pow(1. - facing, 2.)) * ends;
          c += vec3(.5, .85, 1.) * strand(12., .35, 1.1, 0.);
          c += vec3(1., .66, .22) * strand(5., -.5, -.8, .4);
          gl_FragColor = vec4(c * amount * 1.15, amount * .1);
        }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return mesh
}
