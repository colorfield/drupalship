import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  AdditiveBlending,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Scene,
  type WebGLRenderer,
} from 'three'

const LEVELS = 5

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * .5 + .5;
  gl_Position = vec4(position.xy, 0., 1.);
}`

/** Keeps what is brighter than white, then blurs it in steps, half the size each time. */
const DOWN = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
uniform float threshold;
vec3 tap(vec2 offset) {
  vec3 c = texture2D(source, vUv + offset * texel).rgb;
  if (threshold > 0.) {
    float level = max(c.r, max(c.g, c.b));
    c *= max(0., level - threshold) / max(level, 1e-4);
    c = min(c, vec3(24.));
    c /= 1. + max(c.r, max(c.g, c.b)) * .12;
  }
  return c;
}
void main() {
  vec3 c = tap(vec2(0.)) * .125;
  c += (tap(vec2(-1., -1.)) + tap(vec2(1., -1.)) + tap(vec2(-1., 1.)) + tap(vec2(1., 1.))) * .125;
  c += (tap(vec2(-2., 0.)) + tap(vec2(2., 0.)) + tap(vec2(0., -2.)) + tap(vec2(0., 2.))) * .0625;
  c += (tap(vec2(-2., -2.)) + tap(vec2(2., -2.)) + tap(vec2(-2., 2.)) + tap(vec2(2., 2.))) * .03125;
  gl_FragColor = vec4(c, 1.);
}`

const UP = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
uniform float amount;
void main() {
  vec3 c = texture2D(source, vUv).rgb * .25;
  c += (texture2D(source, vUv + texel * vec2(1., 0.)).rgb + texture2D(source, vUv - texel * vec2(1., 0.)).rgb
      + texture2D(source, vUv + texel * vec2(0., 1.)).rgb + texture2D(source, vUv - texel * vec2(0., 1.)).rgb) * .125;
  c += (texture2D(source, vUv + texel).rgb + texture2D(source, vUv - texel).rgb
      + texture2D(source, vUv + texel * vec2(1., -1.)).rgb + texture2D(source, vUv + texel * vec2(-1., 1.)).rgb) * .0625;
  gl_FragColor = vec4(c * amount, 1.);
}`

/**
 * The alpha of the picture tells the ship (1) from the sky (0). Only the ship
 * goes through the film curve: the sky keeps the exact colours of the page.
 */
const FINAL = /* glsl */ `
varying vec2 vUv;
uniform sampler2D picture, bloom;
uniform float bloomAmount, flash, exposure;
uniform vec2 resolution, goal;
uniform vec3 dazzle;
vec3 film(vec3 x) {
  x *= exposure;
  return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.);
}
float noise(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
}
void main() {
  vec4 c = texture2D(picture, vUv);
  vec3 glow = texture2D(bloom, vUv).rgb * bloomAmount;
  vec3 rgb = mix(min(c.rgb, vec3(1.)), film(c.rgb), c.a);
  rgb = 1. - (1. - rgb) * (1. - clamp(1. - exp(-glow), 0., 1.));
  if (flash > 0.) {
    // Light bursts from where the ship is going: as bright as the hour allows, then blue around.
    float away = length((vUv - goal) * vec2(resolution.x / resolution.y, 1.));
    float burst = flash * exp(-away * mix(5., .55, flash));
    vec3 light = mix(vec3(.02, .13, .6), dazzle, smoothstep(.3, .95, burst));
    rgb = mix(rgb, light, smoothstep(0., .75, burst));
  }
  gl_FragColor = vec4(rgb, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (noise(gl_FragCoord.xy) - .5) / 255.;
}`

const pass = (
  fragmentShader: string,
  uniforms: Record<string, unknown>,
  blending: typeof NoBlending | typeof AdditiveBlending = NoBlending,
) =>
  new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([name, value]) => [name, { value }])),
    blending,
    depthTest: false,
    depthWrite: false,
  })

/** Draws the scene to a large buffer, adds the glow of what shines, then shows it. */
export class Post {
  private picture: WebGLRenderTarget
  private small: WebGLRenderTarget[] = []
  private down = pass(DOWN, { source: null, texel: new Vector2(), threshold: 0 })
  private up = pass(UP, { source: null, texel: new Vector2(), amount: 1 }, AdditiveBlending)
  readonly final = pass(FINAL, {
    picture: null,
    bloom: null,
    bloomAmount: 0.5,
    flash: 0,
    dazzle: new Color(),
    exposure: 1,
    resolution: new Vector2(),
    goal: new Vector2(),
  })
  private triangle: Mesh
  private camera = new Camera()

  constructor(
    private renderer: WebGLRenderer,
    samples: number,
  ) {
    this.picture = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples })
    for (let i = 0; i < LEVELS; i++)
      this.small.push(
        new WebGLRenderTarget(1, 1, {
          type: HalfFloatType,
          depthBuffer: false,
          minFilter: LinearFilter,
          magFilter: LinearFilter,
        }),
      )
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    this.triangle = new Mesh(geometry, this.final)
    this.triangle.frustumCulled = false
  }

  setSize(width: number, height: number) {
    this.picture.setSize(width, height)
    this.small.forEach((target, i) =>
      target.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))),
    )
    this.final.uniforms.resolution.value.set(width, height)
  }

  private draw(material: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.triangle.material = material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.triangle, this.camera)
  }

  render(scene: Scene, camera: PerspectiveCamera) {
    const { renderer, picture, small, down, up, final } = this
    renderer.setRenderTarget(picture)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.autoClear = false
    let source = picture
    small.forEach((target, i) => {
      down.uniforms.source.value = source.texture
      down.uniforms.texel.value.set(1 / source.width, 1 / source.height)
      down.uniforms.threshold.value = i ? 0 : 1.05
      this.draw(down, target)
      source = target
    })
    for (let i = LEVELS - 1; i > 0; i--) {
      up.uniforms.source.value = small[i].texture
      up.uniforms.texel.value.set(1 / small[i].width, 1 / small[i].height)
      up.uniforms.amount.value = 0.85
      this.draw(up, small[i - 1])
    }
    final.uniforms.picture.value = picture.texture
    final.uniforms.bloom.value = small[0].texture
    this.draw(final, null)
    renderer.autoClear = true
  }

  dispose() {
    this.picture.dispose()
    this.small.forEach((target) => target.dispose())
    for (const material of [this.down, this.up, this.final]) material.dispose()
    this.triangle.geometry.dispose()
  }
}
