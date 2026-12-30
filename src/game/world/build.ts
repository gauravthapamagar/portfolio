// Builds props from simple shapes. Everything static in one place becomes one mesh, so it costs one draw call.
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { KIND, surface, wind, type Kind } from './surface'
import { phone } from '../state/quality'
import { ROPE, cloth, hang, soft } from './cloth'
import { hash, noise } from './terrain'

export { ROPE, wind }

/** The shared colours, from reference/concept-scene.js. */
export const COLOURS = {
  brick: '#c9703f', roof: '#ad5432', wood: '#4a2a22', stone: '#8a827a', gold: '#f4b942',
  grass: '#6f9a4a', moss: '#3f7a56', meadow: '#c79a45', path: '#e4b98a', rock: '#675a76', rockLight: '#857084', snow: '#fff4f0', cloud: '#ffe3da',
}
/** Brighter than white, so only these bloom. */
export const GLOW = { window: [6.5, 2.4, 0.3], lamp: [8, 3.1, 0.45], saved: [0.2, 2.6, 3.4], marker: [6, 2.3, 0.25] } satisfies Record<string, [number, number, number]>

type Vec = [number, number, number]
type Place = { at?: Vec; turn?: Vec; size?: Vec; bone?: number; of?: Kind; push?: Vec }
const spare = new THREE.Object3D()

/** What a colour stands for, unless a piece says otherwise with `of`. */
const MADE_OF: Record<string, Kind> = {
  [COLOURS.wood]: 'wood', '#7a4a33': 'wood', '#8d5533': 'wood', '#6b4436': 'wood', '#5a3b34': 'wood', '#2f6f8f': 'wood', '#2c1a18': 'wood', '#7d3526': 'wood',
  [COLOURS.brick]: 'brick', '#a8604a': 'brick', [COLOURS.roof]: 'tile', '#c4472f': 'tile', '#2f8f83': 'tile',
  [COLOURS.stone]: 'stone', '#948c84': 'stone', '#aea69c': 'stone', '#8f8a82': 'stone', [COLOURS.gold]: 'metal', '#ffc858': 'metal',
  '#f7ead6': 'plaster', '#fff6ea': 'plaster', [COLOURS.cloud]: 'plaster', '#55485c': 'cloth', '#f5e3cf': 'cloth', '#c98f56': 'paper',
}

/** Where each corner lies on the photo of its surface, in metres: up is up on walls and roofs, and along the grain on wood. Corners must not be shared. */
function laid(g: THREE.BufferGeometry, wood: boolean, round: boolean, [sx, sy, sz]: Vec, shift: number) {
  const p = g.getAttribute('position'), out = new Float32Array(p.count * 2), size = new THREE.Vector3(sx, sy, sz)
  g.computeBoundingBox()
  const long = g.boundingBox!.getSize(new THREE.Vector3()).multiply(size), axis = !wood ? 1 : long.x > Math.max(long.y, long.z) ? 0 : long.y > long.z ? 1 : 2
  const corner = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), up = new THREE.Vector3(), across = new THREE.Vector3(), edge = new THREE.Vector3()
  const [i1, i2] = [(axis + 1) % 3, (axis + 2) % 3], wide = (long.getComponent(i1) + long.getComponent(i2)) / 4
  for (let k = 0; k < p.count; k += 3) {
    corner.forEach((c, i) => c.fromBufferAttribute(p, k + i).multiply(size))
    n.subVectors(corner[1], corner[0]).cross(edge.subVectors(corner[2], corner[0])).normalize()
    up.set(0, 0, 0).setComponent(axis, 1)
    if (Math.abs(n.getComponent(axis)) > 0.95) up.set(0, 0, 0).setComponent(axis === 2 ? 0 : 2, 1)
    else if (round) { // wrapped round, so a post or a dome shows no joins between its sides
      let first = 0
      corner.forEach((c, i) => {
        let a = Math.atan2(c.getComponent(i2), c.getComponent(i1))
        if (i) a += Math.PI * 2 * Math.round((first - a) / (Math.PI * 2)); else first = a
        out.set([-a * wide + shift, c.getComponent(axis) + shift * 3], (k + i) * 2)
      })
      continue
    }
    up.addScaledVector(n, -up.dot(n)).normalize()
    across.crossVectors(up, n)
    corner.forEach((c, i) => out.set([c.dot(across) + shift, c.dot(up) + shift * 3], (k + i) * 2))
  }
  g.boundingBox = null
  return out
}
const PHOTO: Kind[] = ['wood', 'brick', 'tile', 'plaster', 'wall', 'room']

/** One coloured piece. `bone` ties it to a joint of the trekker. `push`: see `soft` in cloth.ts, or for a room its half width, half height and seed: below zero with a lattice, above two for a tent. */
export function part(shape: THREE.BufferGeometry, colour: string | Vec, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], bone, of, push }: Place = {}) {
  const g = shape.index ? shape.toNonIndexed() : shape.clone()
  const { radialSegments = 9 } = (shape as THREE.CylinderGeometry).parameters ?? {}
  if (shape.type !== 'TubeGeometry' && shape.type !== 'BufferGeometry' && radialSegments <= 4) g.computeVertexNormals() // four-sided roofs have edges, round posts do not
  shape.dispose()
  const kind = of ?? (typeof colour === 'string' ? MADE_OF[colour] : Math.max(...colour) > 1.5 ? undefined : 'cloth') ?? 'plain'
  const round = radialSegments > 4 && /Cylinder|Cone|Sphere|Lathe/.test(shape.type)
  const at2 = shape.type === 'TubeGeometry' ? Float32Array.from(g.getAttribute('uv').array, (v, i) => (i % 2 ? v : v * 60)) : PHOTO.includes(kind) ? laid(g, kind === 'wood', round, size, kind === 'room' ? 0 : hash(at[0] * 7 + at[2], at[1] * 5 + size[0]) * 4) : new Float32Array(g.getAttribute('position').count * 2)
  g.setAttribute('laid', new THREE.BufferAttribute(at2, 2))
  g.deleteAttribute('uv')
  spare.position.set(...at)
  spare.rotation.set(...turn)
  spare.scale.set(...size)
  spare.updateMatrix()
  g.applyMatrix4(spare.matrix)
  const made = KIND[kind === 'wood' ? 'woodY' : kind]
  const count = g.getAttribute('position').count
  const c = new THREE.Color()
  if (typeof colour === 'string') c.set(colour)
  else c.setRGB(...colour)
  const colours = new Float32Array(count * 3)
  // A lit window is brightest low down, where the lamp stands, and no two rooms are lit the same
  const lit = typeof colour !== 'string' && Math.max(...colour) > 1.5, y = g.getAttribute('position'), room = 0.75 + hash(at[0] * 9 + at[2], at[1] * 9) * 0.35
  for (let i = 0; i < count; i++) {
    c.toArray(colours, i * 3)
    if (lit) for (let k = 0; k < 3; k++) colours[i * 3 + k] *= room * (y.getY(i) > at[1] ? 0.42 : 1)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  g.setAttribute('push', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => push?.[i % 3] ?? 0), 3))
  g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(count).fill(made), 1))
  if (bone !== undefined) {
    const index = new Uint16Array(count * 4), weight = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) { index[i * 4] = bone; weight[i * 4] = 1 }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4))
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4))
  }
  return g
}

export function merge(parts: THREE.BufferGeometry[], place?: Place) {
  const g = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  if (place) {
    spare.position.set(...(place.at ?? [0, 0, 0]))
    spare.rotation.set(...(place.turn ?? [0, 0, 0]))
    spare.scale.set(...(place.size ?? [1, 1, 1]))
    spare.updateMatrix()
    g.applyMatrix4(spare.matrix)
  }
  return g
}
/** A weathered stone: a ball with flat breaks in it and rounded edges between them, never a cut gem. */
export function stone(size: number, seed: number, detail = phone() ? 1 : 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), v = new THREE.Vector3(), flat = new THREE.Vector3()
  for (let k = 0; k < p.count; k++) {
    v.fromBufferAttribute(p, k)
    let r = 1
    for (let i = 0; i < 9; i++) { // each break cuts a little off one side
      const along = v.dot(flat.set(hash(i, seed) - 0.5, hash(i, seed + 1) - 0.5, hash(i, seed + 2) - 0.5).normalize())
      const reach = 0.66 + hash(i, seed + 3) * 0.24
      if (along > reach) r = Math.min(r, reach / along)
    }
    r *= 0.94 + 0.16 * noise(v.x * 2.3 + seed, (v.y + v.z * 1.3) * 2.3 + 5)
    v.multiplyScalar(r * size).toArray(p.array, k * 3)
  }
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  const round = mergeVertices(g)
  round.computeVertexNormals()
  g.dispose()
  return round
}
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)

/**
 * Props whose flags blow in the wind and whose lights glow, in one material so each place stays one draw call.
 * With `unfurl`, in seconds, flags start rolled up and open from the top down.
 */
/** Everything people made, in one shader, so walking up to a stop never waits for a new one. The trekker and the rooms have their own, because every pixel pays for every surface in its shader. */
const WORN = Object.values(KIND).filter((k) => ![KIND.skin, KIND.dhaka, KIND.room, KIND.metal].includes(k))
export function alive(material: THREE.Material | null, unfurl?: { value: number }, kinds = WORN) {
  surface(material, `alive${!!unfurl}`, kinds, soft(unfurl ? `smoothstep(0., .7, unfurl - (${FURLED_TOP.toFixed(1)} - position.y - push.z * high) * .16)` : '1.'), { cloth, ...(unfurl && { unfurl }) })
}
/** What mirrors the sky: gold, and the glass of windows with the rooms behind it. */
export const SHINY: number[] = [KIND.metal, KIND.room]
export const shiny = (material: THREE.Material | null) => surface(material, 'shiny', SHINY)
/** Height of the highest flag that unfurls, on the summit. */
const FURLED_TOP = 52.3

const FLAGS = ['#2f6fd0', '#e9e2dc', '#e0342f', '#2fa65a', '#ffc62e'] // blue, white, red, green, yellow, in that order
/** Marks every corner of a bare rope with its place on it, so it moves with row `row` of cloth.ts. `t`: how far along each corner is, 0 to 1. */
export function strung(g: THREE.BufferGeometry, row: number, links: number, t: (k: number) => number) {
  const push = g.getAttribute('push')
  for (let k = 0; k < push.count; k++) push.setXYZ(k, row + 1, Math.min(links - 0.001, Math.max(0, t(k)) * links), 0)
  return g
}
/** Prayer flags side by side on a sagging rope from `a` to `b`. `row`: its place in `ROPE`. */
export function flagRope(row: number, a: THREE.Vector3, b: THREE.Vector3, count: number, sag: number, high: number) {
  const points = Array.from({ length: count + 1 }, (_, i) => a.clone().lerp(b, i / count).setY(a.y + ((b.y - a.y) * i) / count - Math.sin((Math.PI * i) / count) * sag))
  hang(row, points, high)
  const wide = Math.hypot(b.x - a.x, b.z - a.z), out: Vec = [-(b.z - a.z) / wide, 0, (b.x - a.x) / wide]
  const curve = new THREE.CatmullRomCurve3(points), tube = new THREE.TubeGeometry(curve, count * 2, 0.018, 4)
  const along = Array.from(tube.index!.array, (k) => Math.floor(k / 5) / (count * 2)), rope = strung(part(tube, '#d8c3a0', { of: 'rope' }), row, count, (k) => along[k])
  const flags = Array.from({ length: count }, (_, i) => {
    const p = points[i], q = points[i + 1], gap = 0.06, size = p.distanceTo(q) * (1 - gap * 2)
    const front = new THREE.PlaneGeometry(1, 1, 3, 2), corners = Array.from(front.index!.array)
    front.setIndex([...corners, ...corners.toReversed()]) // both sides, so the material can skip back faces
    const flag = part(front, FLAGS[i % 5], { of: 'flag' }), at = flag.getAttribute('position'), push = flag.getAttribute('push'), normal = flag.getAttribute('normal'), lay = flag.getAttribute('laid')
    for (let k = 0; k < at.count; k++) {
      const u = gap + (at.getX(k) + 0.5) * (1 - gap * 2), v = 0.5 - at.getY(k)
      lay.setXY(k, (u - 0.5) * size, -v * high)
      at.setXYZ(k, p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u - v * high, p.z + (q.z - p.z) * u)
      push.setXYZ(k, row + 1, i + u, v)
      normal.setXYZ(k, ...out)
    }
    return flag
  })
  return [rope, ...flags]
}

/** A three-sided roof or tent, `depth` long. */
export function gable(width: number, high: number, depth: number) {
  const shape = new THREE.Shape([new THREE.Vector2(-width / 2, 0), new THREE.Vector2(width / 2, 0), new THREE.Vector2(0, high)])
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}

/** Lamp flames flicker, each in its own time. */
export function flickers(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = `uniform float wind;\nvarying float flame;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float own = instanceMatrix[3].x * 3. + instanceMatrix[3].z;
      flame = .82 + .12 * sin(wind * 5. + own) + .08 * sin(wind * 13. + own * 2.);`)}`
    shader.fragmentShader = `varying float flame;\n${shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= flame;')}`
  }
  material.customProgramCacheKey = () => 'flickers'
}
