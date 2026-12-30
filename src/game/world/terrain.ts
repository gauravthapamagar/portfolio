// The mountain's height, ported from reference/concept-scene.js, sampled once into a grid.
import { GORGE, bend, deckAt, nearTrail, type NearTrail } from './trail'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g)
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}
export const ridge = (x: number, y: number) => {
  let sum = 0, a = 0.5, f = 1
  for (let k = 0; k < 4; k++) { sum += a * (1 - Math.abs(noise(x * f, y * f) * 2 - 1)); a *= 0.5; f *= 2.1 }
  return sum
}

function mountain(x: number, z: number) {
  const f = Math.max(0, 1 - Math.hypot(x * 0.92, (z + 14) * 0.98) / 64)
  if (f <= 0) return -8
  return 50 * f ** 1.28 - 5 + (ridge(x * 0.055 + 3, z * 0.055) - 0.5) * 15 * smooth(0, 0.25, f) * (1 - 0.35 * smooth(0.75, 1, f)) + (noise(x * 0.35, z * 0.35) - 0.5) * 1.5
}

const near: NearTrail = { distance: 0, y: 0 }
/** Exact height. Slow, because it searches the whole trail: use `groundAt` while playing. */
export function height(x: number, z: number) {
  nearTrail(x, z, near)
  const h = mix(near.y, mountain(x, z), smooth(1.7, 8.5, near.distance))
  const across = Math.abs(x - GORGE.x - bend(z))
  const cut = mix(h, Math.min(h, -3.2), (1 - smooth(2.2, GORGE.halfWidth + 0.6, across)) * smooth(16, 25, z))
  // the rock never pokes up through the bridge
  return Math.min(cut, (deckAt(x, z, 0.9) ?? Infinity) - 0.12)
}
/** The ground beside a thing, over the ground under its middle. `x` and `z` turn with the thing. */
export const beside = (at: { x: number; z: number; turn: number }, x: number, z: number) =>
  height(at.x + Math.cos(at.turn) * x + Math.sin(at.turn) * z, at.z - Math.sin(at.turn) * x + Math.cos(at.turn) * z) - height(at.x, at.z)


export const SIZE = 150
export const CELLS = 200
const CELL = SIZE / CELLS
const ROW = CELLS + 1

/** Corner positions (x, y, z) and each corner's distance from the trail. Corners are nudged, so the triangles look cut by hand. */
export const corners = new Float32Array(ROW * ROW * 3)
export const trailDistance = new Float32Array(ROW * ROW)
for (let i = 0; i < ROW * ROW; i++) {
  const x = (i % ROW) * CELL - SIZE / 2 + (hash(i, 1) - 0.5) * 0.32
  const z = Math.floor(i / ROW) * CELL - SIZE / 2 + (hash(i, 2) - 0.5) * 0.32
  corners.set([x, height(x, z), z], i * 3)
  trailDistance[i] = near.distance
}

/** Terrain height, read from the grid. */
export function terrainAt(x: number, z: number) {
  const gx = Math.min(CELLS - 0.001, Math.max(0, (x + SIZE / 2) / CELL))
  const gz = Math.min(CELLS - 0.001, Math.max(0, (z + SIZE / 2) / CELL))
  const i = Math.floor(gx), j = Math.floor(gz)
  const y = (a: number, b: number) => corners[((j + b) * ROW + i + a) * 3 + 1]
  return mix(mix(y(0, 0), y(1, 0), gx - i), mix(y(0, 1), y(1, 1), gx - i), gz - j)
}
/** Height of whatever you would stand on: the bridge deck or the terrain. */
export const groundAt = (x: number, z: number) => Math.max(deckAt(x, z) ?? -Infinity, terrainAt(x, z))

/** Corner numbers for the two triangles of a cell. */
export const cellTriangles = (i: number, j: number) => {
  const a = j * ROW + i
  return [a, a + ROW, a + 1, a + ROW, a + ROW + 1, a + 1]
}
