// The mountain as shapes to draw. Physics uses the plain grid from terrain.ts; what you see also has ledges and bulges in its cliffs.
import * as THREE from 'three'
import { phone } from '../state/quality'
import { CLOUDS } from './Sky'
import { CELLS, cellTriangles, corners, noise, ridge, smooth, terrainAt, trailDistance } from './terrain'
import { TRAIL_LENGTH, deckAt, progressAt, trailAt } from './trail'

const CHUNKS = 5, ROW = CELLS + 1
/** Cliffs this near the trail get four times the triangles, on a laptop. */
const NEAR = 9
/** Ground this far from the trail gets a quarter of them. */
const FAR = 12

const facing = new THREE.Vector3(), one = new THREE.Vector3(), two = new THREE.Vector3()
const face = (x: number, z: number) => facing.set(terrainAt(x - 0.6, z) - terrainAt(x + 0.6, z), 1.2, terrainAt(x, z - 0.6) - terrainAt(x, z + 0.6)).normalize()

/** How rocky a place is, 0 to 1. The trail's edge, the bridge and gentle slopes stay as they are. */
const rocky = (x: number, z: number, away: number) => away < 2.4 || deckAt(x, z, 1.6) !== null ? 0 : smooth(0.84, 0.66, face(x, z).y) * smooth(2.4, 5, away)
/** How far the rock stands out, in metres: beds that jut out over the ones below, and broken bulges between. Never inwards, so no tree is left hanging. */
export const jut = (x: number, y: number, z: number) => {
  const bed = y * 0.42 + noise(x * 0.15, z * 0.15) * 1.6, part = bed - Math.floor(bed)
  return 0.55 * part * part + 0.75 * Math.max(0, ridge(x * 0.27 + y * 0.16, z * 0.27 - y * 0.16) - 0.4) + 0.16 * noise(x * 1.7 + y, z * 1.7 - y * 1.3)
}

const here = { x: 0, y: 0, z: 0 }, next = { x: 0, y: 0, z: 0 }
/** Metres to the side of the trail, and metres along it. */
function beside(x: number, y: number, z: number) {
  const s = progressAt(x, y, z)
  trailAt(s, here); trailAt(s + 0.3, next)
  const dx = next.x - here.x, dz = next.z - here.z
  return [((x - here.x) * dz - (z - here.z) * dx) / Math.hypot(dx, dz), s]
}
/** Soft banks of snow on both sides of the path near the top, up to 0.8 m high. They end before the ring of stones on the summit. */
const bank = (x: number, y: number, z: number, away: number) => {
  if (y < 26 || away < 1 || away > 4.6) return 0
  const s = progressAt(x, y, z)
  return smooth(1, 2.3, away) * smooth(4.6, 2.5, away) * smooth(27, 32, y) * smooth(TRAIL_LENGTH - 6, TRAIL_LENGTH - 9, s) * (0.34 + 0.46 * noise(x * 0.9, z * 0.9))
}

/** Terrain pieces, so whatever is behind the camera or outside the shadow is not drawn. */
export function buildLand() {
  const place: number[] = Array.from(corners), bare: number[] = [], away: number[] = Array.from(trailDistance), drift: number[] = []
  /** Pushes a point out of the cliff. */
  const push = (v: number, x: number, y: number, z: number) => {
    const far = bare[v] * jut(x, y, z)
    face(x, z)
    place[v * 3] = x + facing.x * far
    place[v * 3 + 1] = y + facing.y * far * 0.25
    place[v * 3 + 2] = z + facing.z * far
  }
  for (let v = 0; v < ROW * ROW; v++) {
    const x = corners[v * 3], y = corners[v * 3 + 1], z = corners[v * 3 + 2]
    bare[v] = y < CLOUDS - 2 ? 0 : rocky(x, z, trailDistance[v])
    if (bare[v]) push(v, x, y, z)
    place[v * 3 + 1] += drift[v] = bank(x, y, z, trailDistance[v])
  }

  // Far ground is drawn in blocks of two by two cells. Points halfway along their edges sit on the line, or a gap would open
  const wide = new Uint8Array((CELLS / 2) ** 2)
  for (let j = 0; j < CELLS; j += 2) for (let i = 0; i < CELLS; i += 2) {
    const a = j * ROW + i
    if (trailDistance[a + ROW + 1] < FAR + 1.5) continue // the middle; no corner is further than that from it
    wide[(j / 2) * (CELLS / 2) + i / 2] = 1
    for (const [v, p, q] of [[a + 1, a, a + 2], [a + ROW, a, a + 2 * ROW], [a + 2 * ROW + 1, a + 2 * ROW, a + 2 * ROW + 2], [a + ROW + 2, a + 2, a + 2 * ROW + 2]]) for (let k = 0; k < 3; k++) place[v * 3 + k] = (place[p * 3 + k] + place[q * 3 + k]) / 2
  }

  const fine = new Uint8Array(CELLS * CELLS)
  if (!phone()) for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const four = [j * ROW + i, j * ROW + i + 1, (j + 1) * ROW + i, (j + 1) * ROW + i + 1]
    if (four.some((v) => bare[v] > 0.5) && four.some((v) => trailDistance[v] < NEAR)) fine[j * CELLS + i] = 1
  }
  const halves = new Map<number, number>()
  /** The point halfway between two corners. It only moves by itself when the cells on both sides have it, or a gap would open. */
  const half = (a: number, b: number) => {
    const [p, q] = a < b ? [a, b] : [b, a], key = p * ROW * ROW + q
    let v = halves.get(key)
    if (v !== undefined) return v
    v = place.length / 3
    halves.set(key, v)
    const i = p % ROW, j = Math.floor(p / ROW), across = q === p + 1, down = q === p + ROW
    const shared = across ? fine[(j - 1) * CELLS + i] && fine[j * CELLS + i] : down ? fine[j * CELLS + i - 1] && fine[j * CELLS + i] : 1
    const mid = (list: ArrayLike<number>, k: number) => (list[p * 3 + k] + list[q * 3 + k]) / 2
    away[v] = (away[p] + away[q]) / 2
    bare[v] = (bare[p] + bare[q]) / 2
    place.push(mid(place, 0), mid(place, 1), mid(place, 2))
    drift[v] = (drift[p] + drift[q]) / 2
    if (!shared) return v
    const x = mid(corners, 0), y = mid(corners, 1), z = mid(corners, 2)
    if (bare[v]) push(v, x, y, z)
    if (drift[v]) place[v * 3 + 1] += (drift[v] = bank(x, y, z, away[v])) - (bare[v] ? 0 : (drift[p] + drift[q]) / 2)
    return v
  }

  const all: number[] = [] // for physics
  const chunks = Array.from({ length: CHUNKS ** 2 }, () => [] as number[])
  const chunkOf = (i: number, j: number) => Math.floor((j / CELLS) * CHUNKS) * CHUNKS + Math.floor((i / CELLS) * CHUNKS)
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const cell = cellTriangles(i, j), block = wide[Math.floor(j / 2) * (CELLS / 2) + Math.floor(i / 2)]
    if (block && i % 2 === 0 && j % 2 === 0) {
      const a = j * ROW + i, four = [a, a + 2 * ROW, a + 2, a + 2 * ROW + 2]
      if (four.some((v) => corners[v * 3 + 1] >= CLOUDS)) chunks[chunkOf(i, j)].push(four[0], four[1], four[2], four[1], four[3], four[2])
    }
    for (const [a, b, c] of [cell.slice(0, 3), cell.slice(3)]) {
      if ([a, b, c].every((v) => corners[v * 3 + 1] < CLOUDS)) continue
      all.push(a, b, c)
      if (block) continue
      if (!fine[j * CELLS + i]) { chunks[chunkOf(i, j)].push(a, b, c); continue }
      const ab = half(a, b), bc = half(b, c), ca = half(c, a)
      chunks[chunkOf(i, j)].push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
    }
  }

  // The way each point faces: the smooth hill on open ground, the real shape where rock juts out
  const turned = new Float32Array(place.length)
  for (const chunk of chunks) for (let k = 0; k < chunk.length; k += 3) {
    const [a, b, c] = [chunk[k] * 3, chunk[k + 1] * 3, chunk[k + 2] * 3]
    one.set(place[b] - place[a], place[b + 1] - place[a + 1], place[b + 2] - place[a + 2])
    two.set(place[c] - place[a], place[c + 1] - place[a + 1], place[c + 2] - place[a + 2])
    one.cross(two)
    for (const v of [a, b, c]) { turned[v] += one.x; turned[v + 1] += one.y; turned[v + 2] += one.z }
  }

  /** The lowest ground near a corner, so the coarse shape that throws shadows never darkens the real surface. */
  const lowest = new Float32Array(ROW * ROW).fill(NaN)
  const low = (v: number) => {
    if (!Number.isNaN(lowest[v])) return lowest[v]
    const i = v % ROW, j = Math.floor(v / ROW)
    let y = Infinity
    for (let b = Math.max(0, j - 1); b <= Math.min(CELLS, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(CELLS, i + 1); a++) y = Math.min(y, corners[(b * ROW + a) * 3 + 1])
    return (lowest[v] = y)
  }
  const shade = chunks.map(() => [] as number[])
  for (let j = 0; j < CELLS; j += 2) for (let i = 0; i < CELLS; i += 2) {
    const a = j * ROW + i, four = [a, a + 2 * ROW, a + 2, a + 2 * ROW + 2]
    if (Math.max(...four.map(low)) < CLOUDS) continue
    shade[chunkOf(i, j)].push(four[0], four[1], four[2], four[1], four[3], four[2])
  }

  const pieces = chunks.map((chunk, n) => ({ chunk, shade: shade[n] })).filter(({ chunk }) => chunk.length).map(({ chunk, shade }) => {
    const position: number[] = [], normal: number[] = [], trail: number[] = [], index: number[] = []
    const seen = new Map<number, number>()
    for (const v of chunk) {
      let at = seen.get(v)
      if (at === undefined) {
        seen.set(v, (at = seen.size))
        const x = place[v * 3], y = place[v * 3 + 1], z = place[v * 3 + 2]
        const steep = Math.max(smooth(0.84, 0.66, face(x, z).y), Math.min(1, drift[v] * 6)) // leaves the smooth hill in `facing`
        one.fromArray(turned, v * 3).normalize().lerp(facing, 1 - steep).normalize()
        position.push(x, y, z)
        normal.push(one.x, one.y, one.z)
        const [side, along] = y > 24 && away[v] < 4 ? beside(x, y, z) : [0, 0]
        trail.push(away[v], noise(x * 0.12, z * 0.12), side, along) // how far the trail is, a slow change from patch to patch, and the place on the path for boot tracks
      }
      index.push(at)
    }
    const dark = new Map<number, number>()
    for (const v of shade) {
      let at = dark.get(v)
      if (at === undefined) {
        dark.set(v, (at = position.length / 3))
        position.push(corners[v * 3], low(v), corners[v * 3 + 2])
        normal.push(0, 1, 0)
        trail.push(0, 0, 0, 0)
      }
      index.push(at)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
    geometry.setAttribute('trail', new THREE.Float32BufferAttribute(trail, 4))
    geometry.setIndex(index)
    return { geometry, fine: chunk.length, coarse: shade.length }
  })
  return { pieces, index: new Uint32Array(all) }
}
