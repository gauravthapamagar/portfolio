// Ropes and the flags on them, by Verlet physics: every point keeps going as it went, gravity and wind pull it, then its links pull it back to length. Plain maths, no 3D code.
import { hash } from './terrain'

type Vec = { x: number; y: number; z: number }
/** Rows of points: the rope itself, then the middle and the hem of each flag. `CORD` points fit in a row. */
export const CORD = 28
export type Rope = {
  links: number
  /** Height of its flags, or 0 for a bare rope. */
  high: number
  /** Three rows of `CORD` points, x y z each: where they hang at rest, are now, and were a step ago. */
  rest: Float32Array
  now: Float32Array
  before: Float32Array
  /** Length of each link of the rope. */
  long: Float32Array
  /** What holds the rope up from below at each point, and how far away: the bridge's rail stands on its deck. */
  ties?: { at: Vec[]; long: number[] }
  /** The way the flags face, level. */
  face: [number, number]
  /** Tied at its first point only, such as a scarf or the hem of a jacket: where that point was, and time not stepped yet. `clear` moves a point out of whatever it hangs against. */
  loose?: { at: Vec; left: number; clear?: (now: Float32Array, k: number) => void }
}

/** Much faster than Math.hypot, and this runs thousands of times a frame. */
const size = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z)
const between = (a: Float32Array, i: number, j: number) => size(a[i] - a[j], a[i + 1] - a[j + 1], a[i + 2] - a[j + 2])

/** A rope through `points`, tied at both ends. `high`: height of the flags that fill it, one per link. */
export function newRope(points: Vec[], high = 0, ties?: Vec[]): Rope {
  const links = points.length - 1, rest = new Float32Array(CORD * 9)
  if (links >= CORD) throw new Error(`A rope has at most ${CORD - 1} links`)
  points.forEach(({ x, y, z }, i) => rest.set([x, y, z], i * 3))
  if (high) for (let i = 0; i < links; i++) for (const row of [1, 2]) {
    for (let c = 0; c < 3; c++) rest[(row * CORD + i) * 3 + c] = (rest[i * 3 + c] + rest[i * 3 + 3 + c]) / 2
    rest[(row * CORD + i) * 3 + 1] -= (high * row) / 2
  }
  const dx = points[links].x - points[0].x, dz = points[links].z - points[0].z, wide = Math.hypot(dx, dz) || 1
  return {
    links, high, rest, now: rest.slice(), before: rest.slice(),
    long: Float32Array.from({ length: links }, (_, i) => between(rest, i * 3, i * 3 + 3)),
    ties: ties && { at: ties, long: ties.map((t, i) => Math.hypot(t.x - points[i].x, t.y - points[i].y, t.z - points[i].z)) },
    face: [-dz / wide, dx / wide],
  }
}

export const STEP = 1 / 60
const DOWN = 9.8 * STEP * STEP, KEEP = 0.985, FLAG_KEEP = 0.95, TAIL_KEEP = 0.962 // the last is for level movement only, or a scarf would stand straight up in a fall
/** Which way the wind blows, level. Smoke drifts the same way. */
export const WIND = { x: 0.93, z: -0.36 }
/** Strength of the wind, 0 to about 1: it swells and dies down, and gusts travel with it. */
export const gust = (seconds: number, x: number) => 0.52 + 0.3 * Math.sin(seconds * 0.7 - x * 0.12) + 0.18 * Math.sin(seconds * 1.9 - x * 0.3)

/** Something soft that hangs from one moving point, such as a scarf. */
export function newTail(links: number, long: number, clear?: (now: Float32Array, k: number) => void): Rope {
  const rope = newRope(Array.from({ length: links + 1 }, (_, i) => ({ x: 0, y: -(long * i) / links, z: 0 })))
  return { ...rope, face: [-WIND.z, WIND.x], loose: { at: { x: 0, y: 0, z: 0 }, left: 0, clear } }
}
/** Carries the tied end to a new place over `delta` seconds, and the rest follows. Each step puts it where it was at that moment, so the cloth moves the same at any frame rate. */
export function tow(rope: Rope, x: number, y: number, z: number, delta: number, seconds: number) {
  const { now, before, loose } = rope, { at } = loose!, dx = x - at.x, dy = y - at.y, dz = z - at.z
  at.x = x; at.y = y; at.z = z
  if (size(dx, dy, dz) > 1) { // back at a checkpoint: it comes along as it hangs
    for (let k = 0; k <= rope.links * 3; k += 3) { now[k] += dx; now[k + 1] += dy; now[k + 2] += dz }
    before.set(now)
    return
  }
  for (loose!.left = Math.min(loose!.left + delta, STEP * 3); loose!.left >= STEP;) {
    loose!.left -= STEP
    const late = Math.min(1, loose!.left / delta)
    before[0] = now[0] = x - dx * late; before[1] = now[1] = y - dy * late; before[2] = now[2] = z - dz * late
    stepRope(rope, seconds - loose!.left)
  }
}

/** One step of `STEP` seconds. */
export function stepRope(rope: Rope, seconds: number) {
  const { now, before, links, long, ties, high, face, loose } = rope
  const facing = WIND.x * face[0] + WIND.z * face[1]
  for (let row = 0; row < (high ? 3 : 1); row++) for (let i = row ? 0 : 1; i < links + Number(!!loose); i++) {
    const k = (row * CORD + i) * 3, blow = gust(seconds, now[k]) * DOWN, keep = row ? FLAG_KEEP : loose ? TAIL_KEEP : KEEP
    // Flags take the wind on their flat side, and shake most at the hem
    const push = row ? facing * 0.7 + Math.sin(seconds * (5 + hash(i, 5) * 3) + i * 1.9 - row) * 0.28 * row : loose ? Math.sin(seconds * 6.5 - i * 0.9) * 0.4 : Math.sin(seconds * 2.1 + i * 0.3) * 0.12
    const pull = row ? 0.22 : loose ? 0.5 : 0.14
    const ax = (face[0] * push + WIND.x * pull) * blow, az = (face[1] * push + WIND.z * pull) * blow
    for (let c = 0; c < 3; c++) {
      const at = now[k + c]
      now[k + c] = at + (at - before[k + c]) * (loose && c === 1 ? KEEP : keep) + (c === 0 ? ax : c === 1 ? -DOWN : az)
      before[k + c] = at
    }
  }
  for (let turn = 0; turn < 8; turn++) {
    for (let i = 0; i < links; i++) {
      const a = i * 3, b = a + 3, d = between(now, a, b) || 1, off = (d - long[i]) / d
      const [left, right] = i === 0 ? [0, 1] : i === links - 1 && !loose ? [1, 0] : [0.5, 0.5] // the ends are tied
      for (let c = 0; c < 3; c++) { const pull = (now[b + c] - now[a + c]) * off; now[a + c] += pull * left; now[b + c] -= pull * right }
    }
    if (ties) for (let i = 1; i < links; i++) hold(now, i * 3, ties.at[i].x, ties.at[i].y, ties.at[i].z, ties.long[i])
    if (loose?.clear) for (let i = 1; i <= links; i++) {
      const k = i * 3, x = now[k], y = now[k + 1], z = now[k + 2]
      loose.clear(now, k)
      if (now[k] !== x || now[k + 1] !== y || now[k + 2] !== z) for (let c = 0; c < 3; c++) before[k + c] = now[k + c] // it lies there, and is not thrown back
    }
  }
  // Flags weigh nothing next to their rope, so they only follow it
  if (high) for (let i = 0; i < links; i++) {
    const a = i * 3, mid = (CORD + i) * 3, hem = (CORD * 2 + i) * 3
    hold(now, mid, (now[a] + now[a + 3]) / 2, (now[a + 1] + now[a + 4]) / 2, (now[a + 2] + now[a + 5]) / 2, high / 2)
    for (let c = 0; c < 3; c++) now[hem + c] += (now[mid + c] * 2 - (now[a + c] + now[a + 3 + c]) / 2 - now[hem + c]) * 0.3 // cloth bends, it does not fold
    hold(now, hem, now[mid], now[mid + 1], now[mid + 2], high / 2)
  }
}
/** Moves point `k` until it is `long` from a fixed one. */
function hold(p: Float32Array, k: number, x: number, y: number, z: number, long: number) {
  const dx = p[k] - x, dy = p[k + 1] - y, dz = p[k + 2] - z, scale = long / (size(dx, dy, dz) || 1)
  p[k] = x + dx * scale; p[k + 1] = y + dy * scale; p[k + 2] = z + dz * scale
}

/** Shakes the rope sideways near a point, as a hand on the rail does. */
export function shake(rope: Rope, x: number, z: number, strength: number) {
  for (let i = 1; i < rope.links; i++) {
    const k = i * 3, near = Math.max(0, 1 - Math.hypot(rope.now[k] - x, rope.now[k + 2] - z) / 3)
    rope.before[k] -= rope.face[0] * strength * near
    rope.before[k + 2] -= rope.face[1] * strength * near
  }
}
