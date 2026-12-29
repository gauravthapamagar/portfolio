// Builds props from simple shapes. Everything static in one place becomes one mesh, so it costs one draw call.
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { KIND, surface, wind, type Kind } from './surface'
import { phone } from '../state/quality'
import { hash, noise } from './terrain'

export { wind }

/** The shared colours, from reference/concept-scene.js. */
export const COLOURS = {
  brick: '#c9703f', roof: '#ad5432', wood: '#4a2a22', stone: '#8a827a', gold: '#f4b942',
  grass: '#6f9a4a', moss: '#3f7a56', meadow: '#c79a45', path: '#e4b98a', rock: '#675a76', rockLight: '#857084', snow: '#fff4f0', cloud: '#ffe3da',
}
/** Brighter than white, so only these bloom. */
export const GLOW = { window: [6.5, 2.4, 0.3], lamp: [8, 3.1, 0.45], saved: [0.2, 2.6, 3.4], marker: [6, 2.3, 0.25] } satisfies Record<string, [number, number, number]>

type Vec = [number, number, number]
type Place = { at?: Vec; turn?: Vec; size?: Vec; bone?: number; of?: Kind }
const spare = new THREE.Object3D()

/** What a colour stands for, unless a piece says otherwise with `of`. */
const MADE_OF: Record<string, Kind> = {
  [COLOURS.wood]: 'wood', '#7a4a33': 'wood', '#8d5533': 'wood', '#6b4436': 'wood', '#5a3b34': 'wood', '#2f6f8f': 'wood', '#2c1a18': 'wood', '#7d3526': 'wood',
  [COLOURS.brick]: 'brick', '#a8604a': 'brick', [COLOURS.roof]: 'tile', '#c4472f': 'tile', '#2f8f83': 'tile',
  [COLOURS.stone]: 'stone', '#948c84': 'stone', '#aea69c': 'stone', '#8f8a82': 'stone', [COLOURS.gold]: 'metal', '#ffc858': 'metal',
  '#f7ead6': 'plaster', '#fff6ea': 'plaster', [COLOURS.cloud]: 'plaster', '#55485c': 'cloth', '#f5e3cf': 'cloth', '#c98f56': 'paper',
}

/** One coloured piece. `bone` ties it to a joint of the trekker. */
export function part(shape: THREE.BufferGeometry, colour: string | Vec, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], bone, of }: Place = {}) {
  const g = shape.index ? shape.toNonIndexed() : shape.clone()
  const { radialSegments = 9 } = (shape as THREE.CylinderGeometry).parameters ?? {}
  if (shape.type !== 'TubeGeometry' && shape.type !== 'BufferGeometry' && radialSegments <= 4) g.computeVertexNormals() // four-sided roofs have edges, round posts do not
  shape.dispose()
  g.deleteAttribute('uv')
  spare.position.set(...at)
  spare.rotation.set(...turn)
  spare.scale.set(...size)
  spare.updateMatrix()
  g.applyMatrix4(spare.matrix)
  g.computeBoundingBox()
  const long = g.boundingBox!.getSize(new THREE.Vector3()), kind = of ?? (typeof colour === 'string' ? MADE_OF[colour] : Math.max(...colour) > 1.5 ? undefined : 'cloth') ?? 'plain'
  g.boundingBox = null
  const made = kind === 'wood' ? (long.x > Math.max(long.y, long.z) ? KIND.woodX : long.y > long.z ? KIND.woodY : KIND.woodZ) : KIND[kind]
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
  g.setAttribute('push', new THREE.BufferAttribute(new Float32Array(count * 3), 3)) // see `alive`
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
 * The `push` attribute is the way a flag's loose edge blows, and zero for everything else. With `unfurl`, in seconds, flags start rolled up and open from the top down.
 */
/** Everything people made, in one shader, so walking up to a stop never waits for a new one. */
const WORN = Object.values(KIND)
export function alive(material: THREE.Material | null, unfurl?: { value: number }) {
  surface(material, `alive${!!unfurl}`, WORN, `float loose = length(push);
      if (loose > 0.) {
        float along = position.x * 7. + position.z * 4., gust = .7 + .3 * sin(wind * .8 + position.x * .4);
        float open = ${unfurl ? `smoothstep(0., .7, unfurl - (${FURLED_TOP.toFixed(1)} - position.y - loose) * .16)` : '1.'};
        transformed += normalize(push) * (.15 * sin(along - wind * 5.) + .1) * gust * open;
        transformed.y += .05 * sin(along - wind * 6.) * open + loose * .84 * (1. - open);
      }`, unfurl && { unfurl })
}
/** Height of the highest flag that unfurls, on the summit. */
const FURLED_TOP = 52.3

const FLAGS = ['#2f6fd0', '#e9e2dc', '#e0342f', '#2fa65a', '#ffc62e'] // blue, white, red, green, yellow, in that order
/** Prayer flags on a sagging rope from `a` to `b`. */
export function flagRope(a: THREE.Vector3, b: THREE.Vector3, count: number, sag: number, size: number) {
  const ropeAt = (t: number) => a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * sag)
  const yaw = -Math.atan2(b.z - a.z, b.x - a.x), high = size * 1.15
  const rope = part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => ropeAt(i / 12))), 16, 0.025, 4), '#f5e3cf')
  const flags = Array.from({ length: count }, (_, i) => {
    const p = ropeAt((i + 0.5) / count)
    const front = new THREE.PlaneGeometry(size, high, 5, 1)
    const corners = Array.from(front.index!.array)
    front.setIndex([...corners, ...corners.toReversed()]) // both sides, so the material can skip back faces
    const flag = part(front, FLAGS[i % 5], { of: 'cloth', at: [p.x, p.y - high / 2, p.z], turn: [0, yaw, 0] })
    const y = flag.getAttribute('position'), push = flag.getAttribute('push')
    for (let k = 0; k < y.count; k++) if (y.getY(k) < p.y - high / 2) push.setXYZ(k, Math.sin(yaw) * high, 0, Math.cos(yaw) * high)
    return flag
  })
  return { rope, flags }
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
