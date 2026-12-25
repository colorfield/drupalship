import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type MeshStandardMaterial,
  type Object3D,
} from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { partMaterial, type PartUniforms } from './material'

/** Surfaces that take the livery. */
const PAINTED = ['hull', 'plate']

/** A named node of the model, with where it rests, where it goes and how it arrives. */
export interface Part {
  node: Object3D
  mesh?: Mesh<BufferGeometry, MeshStandardMaterial>
  uniforms?: PartUniforms
  position: Vector3
  rotation: Quaternion
  explode: Vector3
  dock: Vector3
  fold: Quaternion
  order: number
}

export interface Model {
  ship: Object3D
  companion: Object3D
  parts: Map<string, Part>
}

/** Blender points up along Z, the page along Y. */
const vector = (value?: number[]) => (value ? new Vector3(value[0], value[2], -value[1]) : new Vector3())

function angles(value?: number[]): Quaternion {
  if (!value) return new Quaternion()
  const [x, y, z] = value.map((degrees) => (degrees * Math.PI) / 180)
  const q = new Quaternion().setFromEuler(new Euler(x, y, z, 'ZYX'))
  return new Quaternion(q.x, q.z, -q.y, q.w)
}

/** Joins the surfaces of a part, one per material in the file, into one geometry. */
function join(meshes: Mesh[], owner: Object3D): BufferGeometry {
  const count = meshes.reduce((sum, { geometry }) => sum + geometry.attributes.position.count, 0)
  const position = new Float32Array(count * 3)
  const normal = new Int8Array(count * 4)
  const color = new Uint16Array(count * 4)
  const surface = new Uint8Array(count * 4)
  const index: number[] = []
  const toOwner = new Matrix4()
  const inverse = owner.matrixWorld.clone().invert()
  const p = new Vector3()
  let offset = 0
  for (const mesh of meshes) {
    const { attributes, index: order } = mesh.geometry
    const material = mesh.material as MeshStandardMaterial
    const light = Math.max(...material.emissive.toArray()) > 0
    const base = (light ? material.emissive : material.color).toArray()
    toOwner.multiplyMatrices(inverse, mesh.matrixWorld)
    for (let i = 0; i < attributes.position.count; i++) {
      const at = offset + i
      p.fromBufferAttribute(attributes.position, i)
        .applyMatrix4(toOwner)
        .toArray(position, at * 3)
      normal[at * 4] = Math.round(attributes.normal.getX(i) * 127)
      normal[at * 4 + 1] = Math.round(attributes.normal.getY(i) * 127)
      normal[at * 4 + 2] = Math.round(attributes.normal.getZ(i) * 127)
      const shade = light || !attributes.color ? 1 : attributes.color.getX(i)
      for (let c = 0; c < 3; c++) color[at * 4 + c] = Math.min(65535, Math.round(base[c] * shade * 65535))
      color[at * 4 + 3] = 65535
      surface[at * 4] = Math.round(material.metalness * 255)
      surface[at * 4 + 1] = Math.round(material.roughness * 255)
      surface[at * 4 + 2] = light ? Math.round((material.emissiveIntensity / 16) * 255) : 0
      surface[at * 4 + 3] = PAINTED.includes(material.name) ? 255 : 0
    }
    for (let i = 0; i < order!.count; i++) index.push(order!.getX(i) + offset)
    offset += attributes.position.count
  }
  const result = new BufferGeometry()
  result.setAttribute('position', new BufferAttribute(position, 3))
  result.setAttribute('normal', new BufferAttribute(normal, 4, true))
  result.setAttribute('color', new BufferAttribute(color, 4, true))
  result.setAttribute('surface', new BufferAttribute(surface, 4, true))
  result.setIndex(new BufferAttribute(count > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1))
  result.computeBoundingBox()
  result.computeBoundingSphere()
  return result
}

/** Unpacks a gzip file. Some servers have the browser do it on the way: nothing is left to do then. */
async function unpack(data: ArrayBuffer): Promise<ArrayBuffer> {
  const [first, second] = new Uint8Array(data, 0, 2)
  if (first !== 0x1f || second !== 0x8b) return data
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

export async function loadModel(url: string, signal?: AbortSignal): Promise<Model> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene, parser } = await loader.parseAsync(await unpack(await response.arrayBuffer()), '')
  scene.updateMatrixWorld(true)

  const names = new Set((parser.json.nodes as { name?: string }[]).flatMap(({ name }) => name ?? []))
  const joined = new Map<BufferGeometry, BufferGeometry>()
  const parts = new Map<string, Part>()
  const nodes: Object3D[] = []
  scene.traverse((node) => {
    if (names.has(node.name)) nodes.push(node)
  })

  for (const node of nodes) {
    const surfaces: Mesh[] = []
    const gather = (child: Object3D) => {
      if (names.has(child.name)) return
      if (child instanceof Mesh) surfaces.push(child)
      child.children.forEach(gather)
    }
    node.children.forEach(gather)
    const { explode, dock, fold, order = 0 } = node.userData
    const part: Part = {
      node,
      position: node.position.clone(),
      rotation: node.quaternion.clone(),
      explode: vector(explode),
      dock: vector(dock),
      fold: angles(fold),
      order,
    }
    if (surfaces.length) {
      // Engines share their meshes: so do their joined geometries.
      const key = surfaces[0].geometry
      if (!joined.has(key)) joined.set(key, join(surfaces, node))
      const material = partMaterial()
      const mesh = new Mesh(joined.get(key)!, material)
      const { min, max } = mesh.geometry.boundingBox!
      material.uniforms.span.value.set(min.x, max.x - min.x, 0, 0)
      mesh.name = `${node.name}_mesh`
      mesh.castShadow = mesh.receiveShadow = true
      part.mesh = mesh
      part.uniforms = material.uniforms
    }
    parts.set(node.name, part)
  }

  for (const { node, mesh } of parts.values()) {
    node.children.filter((child) => !names.has(child.name)).forEach((child) => node.remove(child))
    if (mesh) node.add(mesh)
  }
  return { ship: scene.getObjectByName('ship')!, companion: scene.getObjectByName('companion')!, parts }
}
