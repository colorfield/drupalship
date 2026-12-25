import { Color, MeshStandardMaterial, Vector4, type IUniform } from 'three'

/**
 * One material draws the whole ship. Colour, metal, roughness and light come
 * from the vertices (see model.ts), so each part is a single draw call.
 */
export interface PartUniforms extends Record<string, IUniform> {
  /** How much of the part is there: it builds itself from 0 to 1. */
  reveal: IUniform<number>
  /** Size of the part along X, to sweep the reveal from end to end. */
  span: IUniform<Vector4>
  /** 1 lights the part that the visitor points at, -1 leaves it in the shade of another. */
  highlight: IUniform<number>
  /** Waves of light through the lamps: direction, then speed. No waves at 0. */
  pulse: IUniform<Vector4>
}

/** Shared by every part. */
export const shared = {
  time: { value: 0 },
  /** Strength of windows, lamps and engines. */
  lights: { value: 1 },
  /** How far the livery has been painted, from the bow (0) to the stern (1). */
  paint: { value: 0 },
  glowColor: { value: new Color('#6cc8ff') },
}

const VERTEX = /* glsl */ `
attribute vec4 surface;
varying vec4 vSurface;
varying vec3 vLocal;
`

const FRAGMENT = /* glsl */ `
varying vec4 vSurface;
varying vec3 vLocal;
uniform float reveal, highlight, time, lights, paint;
uniform vec4 span, pulse;
uniform vec3 glowColor;
float edgeGlow;

float hash3(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

// 1 between a and b, with an edge as wide as a pixel.
float band(float d, float a, float b) {
  float w = fwidth(d) * .75;
  return smoothstep(a - w, a + w, d) * (1. - smoothstep(b - w, b + w, d));
}

// Diagonal stripes around both hulls. Written once here, they stay sharp at any distance.
vec3 livery(vec3 base, float shade, vec3 p) {
  float d = p.x + p.y * .55;
  vec3 sun = vec3(1., .58, .045), flame = vec3(1., .19, .028), blue = vec3(.012, .125, .5);
  vec3 c = base;
  c = mix(c, blue, band(d, 5.42, 8.));
  c = mix(c, sun, band(d, 5.26, 5.34));
  c = mix(c, flame, band(d, 2.5, 2.95));
  c = mix(c, sun, band(d, 3.02, 3.32));
  c = mix(c, blue, band(d, 3.38, 3.46));
  c = mix(c, blue, band(d, -3.9, -3.2));
  c = mix(c, sun, band(d, -3.13, -2.95));
  c = mix(c, flame, band(d, -2.9, -2.84));
  c = mix(c, flame, band(abs(p.x), -1., .34) * step(1.9, abs(p.y)));
  return c * mix(1., shade, .85);
}
`

export function partMaterial(): MeshStandardMaterial & { uniforms: PartUniforms } {
  const uniforms: PartUniforms = {
    reveal: { value: 1 },
    span: { value: new Vector4(0, 1, 0, 0) },
    highlight: { value: 0 },
    pulse: { value: new Vector4(0, 0, 0, 0) },
  }
  const material = new MeshStandardMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, shared)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface = surface;\nvLocal = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        edgeGlow = 0.;
        if (reveal < 1.) {
          float along = (vLocal.x - span.x) / max(span.y, .01);
          float front = reveal * 1.25 - .05;
          float grain = hash3(floor(vLocal * 26.)) * .2;
          float gone = along + grain - front;
          if (gone > 0.) discard;
          edgeGlow = smoothstep(-.1, 0., gone) * 5. + (1. - reveal) * .5;
        }
        if (vSurface.w > .5 && paint > 0.) {
          float front = 7.4 - paint * 13.;
          float shade = clamp(max(diffuseColor.r, diffuseColor.g) / .72, 0., 1.);
          float done = smoothstep(front - .02, front + .02, vLocal.x + hash3(floor(vLocal * 18.)) * .25);
          diffuseColor.rgb = mix(diffuseColor.rgb, livery(diffuseColor.rgb, shade, vLocal), done);
          edgeGlow += (1. - smoothstep(0., .3, abs(vLocal.x - front))) * step(paint, .999) * 1.5;
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurface.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.x;')
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        if (vSurface.z > 0.) {
          float power = vSurface.z * 16. * lights;
          if (pulse.w != 0.) {
            float wave = .5 + .5 * sin(dot(vLocal, pulse.xyz) - time * pulse.w);
            power *= .12 + 1.5 * wave * wave * wave;
          }
          totalEmissiveRadiance += diffuseColor.rgb * power;
          diffuseColor.rgb = vec3(0.);
        }
        totalEmissiveRadiance += glowColor * edgeGlow;
        if (highlight > 0.) {
          float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5);
          totalEmissiveRadiance += (diffuseColor.rgb * .14 + glowColor * rim * .5) * highlight;
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight *= 1. + min(highlight, 0.) * .62;\n#include <opaque_fragment>',
      )
  }
  material.customProgramCacheKey = () => 'ship'
  return Object.assign(material, { uniforms })
}
