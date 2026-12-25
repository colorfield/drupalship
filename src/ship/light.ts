import {
  BackSide,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import { shared } from './material'

interface Mood {
  sun: string
  sunPower: number
  rim: string
  rimPower: number
  sky: string
  ground: string
  fill: number
  reflections: number
  lamps: number
  exposure: number
}

const MOODS: Record<'day' | 'night' | 'space', Mood> = {
  day: {
    sun: '#ffeed4',
    sunPower: 3.3,
    rim: '#d6ecff',
    rimPower: 1.2,
    sky: '#8fc2ff',
    ground: '#c9dcf5',
    fill: 0.62,
    reflections: 0.6,
    lamps: 0.72,
    exposure: 0.86,
  },
  night: {
    sun: '#dfe9ff',
    sunPower: 2.7,
    rim: '#4f9dff',
    rimPower: 3.2,
    sky: '#4a78d8',
    ground: '#172550',
    fill: 0.75,
    reflections: 0.7,
    lamps: 0.8,
    exposure: 0.95,
  },
  space: {
    sun: '#fff3e2',
    sunPower: 3.6,
    rim: '#4f9dff',
    rimPower: 3,
    sky: '#2f4f9c',
    ground: '#0b1330',
    fill: 0.5,
    reflections: 0.6,
    lamps: 0.85,
    exposure: 0.95,
  },
}

/** What the metal reflects: a sky, a ground and a few panels of light, as in a photo studio. */
function studio(renderer: WebGLRenderer, day: boolean): WebGLRenderTarget {
  const scene = new Scene()
  const dome = new Mesh(
    new SphereGeometry(50, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      uniforms: {
        high: { value: new Color(day ? '#5aa9f5' : '#0b1b4a') },
        horizon: { value: new Color(day ? '#f2f9ff' : '#2c5bb8') },
        low: { value: new Color(day ? '#bcd9f5' : '#050a1a') },
      },
      vertexShader:
        'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 high, horizon, low;
        void main() {
          float y = normalize(vDir).y;
          vec3 c = mix(horizon, high, smoothstep(0., .55, y));
          c = mix(c, low, smoothstep(0., -.28, y));
          gl_FragColor = vec4(c * ${day ? '1.1' : '.7'}, 1.);
        }`,
    }),
  )
  scene.add(dome)
  const panel = (
    width: number,
    height: number,
    at: [number, number, number],
    color: string,
    power: number,
  ) => {
    const mesh = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }),
    )
    mesh.position.set(...at)
    mesh.lookAt(0, 0, 0)
    scene.add(mesh)
  }
  panel(26, 7, [-6, 26, 14], '#ffffff', day ? 5 : 6)
  panel(5, 22, [-28, 6, 10], '#fff2df', day ? 3 : 3.5)
  panel(4, 26, [26, 2, 12], '#bfe0ff', day ? 2 : 4)
  panel(30, 4, [4, -20, 18], '#ffb27a', day ? 0.6 : 1.1)
  panel(20, 5, [8, 10, -28], '#6fb4ff', day ? 1.5 : 5)
  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(scene, 0.015)
  generator.dispose()
  scene.traverse((child) => {
    if (!(child instanceof Mesh)) return
    child.geometry.dispose()
    child.material.dispose()
  })
  return target
}

/** Sun, sky and reflections. They follow the hour, then the trip. */
export class Lighting {
  readonly sun = new DirectionalLight()
  private rim = new DirectionalLight()
  private fill = new HemisphereLight()
  private studios: Record<'day' | 'night', WebGLRenderTarget>
  exposure = 1

  constructor(
    renderer: WebGLRenderer,
    private scene: Scene,
    shadows: number,
  ) {
    this.studios = { day: studio(renderer, true), night: studio(renderer, false) }
    this.sun.position.set(-9, 15, 13)
    this.rim.position.set(10, 5, -14)
    scene.add(this.sun, this.sun.target, this.rim, this.fill)
    if (shadows) {
      this.sun.castShadow = true
      this.sun.shadow.mapSize.set(shadows, shadows)
      this.sun.shadow.bias = -0.0006
      this.sun.shadow.normalBias = 0.018
      this.sun.shadow.radius = 2.5
      this.reach(9)
    }
  }

  /** Room that the shadows cover around the ship. */
  reach(radius: number) {
    const { camera } = this.sun.shadow
    if (camera.right === radius) return
    camera.left = camera.bottom = -radius
    camera.right = camera.top = radius
    camera.near = 1
    camera.far = 50
    camera.updateProjectionMatrix()
  }

  /** night and space go from 0 to 1. The planet lends its colour to the rim. */
  update(night: number, space: number, planet: Color) {
    const weights = { day: (1 - night) * (1 - space), night: night * (1 - space), space }
    const mix = (key: 'sunPower' | 'rimPower' | 'fill' | 'reflections' | 'lamps' | 'exposure') =>
      MOODS.day[key] * weights.day + MOODS.night[key] * weights.night + MOODS.space[key] * weights.space
    const blend = (key: 'sun' | 'rim' | 'sky' | 'ground', into: Color) => {
      into.setRGB(0, 0, 0)
      for (const name of ['day', 'night', 'space'] as const) {
        _color.set(MOODS[name][key])
        into.r += _color.r * weights[name]
        into.g += _color.g * weights[name]
        into.b += _color.b * weights[name]
      }
    }
    blend('sun', this.sun.color)
    blend('rim', this.rim.color)
    blend('sky', this.fill.color)
    blend('ground', this.fill.groundColor)
    this.rim.color.lerp(planet, space * 0.6)
    this.sun.intensity = mix('sunPower')
    this.rim.intensity = mix('rimPower')
    this.fill.intensity = mix('fill')
    this.scene.environment = (weights.day > 0.5 ? this.studios.day : this.studios.night).texture as Texture
    this.scene.environmentIntensity = mix('reflections')
    shared.lights.value = mix('lamps')
    this.exposure = mix('exposure')
  }

  dispose() {
    this.studios.day.dispose()
    this.studios.night.dispose()
    this.sun.shadow.map?.dispose()
  }
}

const _color = new Color()
