// How a tent falls and how another goes up. The cloth is Verlet physics like the ropes in rope.ts: a net of points that the poles carry and the pegs hold. Plain maths, no 3D code.
import { hash } from '../../world/terrain'

export const LONG = 2.7, TALL = 1.8, HALF = 1.42
const FLOOR = 0.25 // the boards the tent stands on
/** Points along the ridge and from the ridge down to the pegs, on each side. */
export const [ALONG, DOWN] = [9, 7]
const COUNT = ALONG * DOWN * 2, PEGS = DOWN - 1
/** Which point of the net. `side`: 0 or 1. */
export const point = (side: number, i: number, j: number) => side * ALONG * DOWN + j * ALONG + i

/** Where the cloth of one side (-1 or 1) hangs at rest: it sags between its ridge and its pegs and flares at the foot. `u` runs along the ridge and `down` to the ground, both 0 to 1. */
export function drape(side: number, u: number, down: number): [x: number, y: number, z: number, belly: number] {
  const slack = Math.sin(Math.PI * u), belly = slack * Math.sin(Math.PI * Math.min(1, down * 1.05))
  const ridge = TALL - 0.13 * slack, scallop = down === 1 ? Math.abs(Math.sin(u * Math.PI * 3)) * 0.09 : 0
  return [side * (HALF * down ** 0.93 - belly * 0.1 + (down === 1 ? 0.07 : 0)), FLOOR + ridge * (1 - down) + scallop - belly * 0.03, (u - 0.5) * LONG * (1 + 0.05 * down), belly]
}

const REST = new Float32Array(COUNT * 3)
for (const side of [0, 1]) for (let j = 0; j < DOWN; j++) for (let i = 0; i < ALONG; i++) REST.set(drape(side * 2 - 1, i / (ALONG - 1), j / (DOWN - 1)).slice(0, 3), point(side, i, j) * 3)

/** Threads: to the next point, across, and to the one after that, which only stops a fold from closing on itself. */
const THREADS: [a: number, b: number, long: number, stiff: number][] = []
for (const side of [0, 1]) for (let j = 0; j < DOWN; j++) for (let i = 0; i < ALONG; i++) {
  for (const [di, dj, stiff] of [[1, 0, 1], [0, 1, 1], [1, 1, 0.5], [-1, 1, 0.5], [2, 0, 0.05], [0, 2, 0.05]]) {
    if (i + di < 0 || i + di >= ALONG || j + dj >= DOWN) continue
    const a = point(side, i, j) * 3, b = point(side, i + di, j + dj) * 3
    THREADS.push([a, b, Math.hypot(REST[a] - REST[b], REST[a + 1] - REST[b + 1], REST[a + 2] - REST[b + 2]) * (stiff > 0.1 ? 1 : 0.4), stiff])
  }
}

/** How far the poles lean from upright when the tent stands, and when they lie on the boards. */
export const STAND = 0.655
const FLAT = 1.47
/** Height of the ridge pole over ground level when its crossed poles lean by `lean`. */
export const ridgeAt = (lean: number) => 0.224 + 1.419 / Math.tan(lean)

export type Pod = {
  /** Up, or on its way up. */
  up: boolean
  /** Seconds since it started to move. */
  time: number
  now: Float32Array
  before: Float32Array
  /** Lean of the poles at each end of the ridge. */
  lean: [number, number]
}
export const FALLS = 1.9, RISES = 2.1 // seconds until everything lies or stands still
const STEP = 1 / 60

const ease = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }
/** The poles slip apart faster and faster and bounce once on the boards. Going up, they are pushed, overshoot a little and settle. The back end is always a moment late. */
function leanAt({ up, time }: Pod, end: number) {
  const t = time - end * 0.16
  if (!up) { const u = Math.max(0, t) / 0.62; return u < 1 ? STAND + (FLAT - STAND) * u * u : FLAT - 0.09 * Math.exp(-(u - 1) * 6) * Math.abs(Math.sin((u - 1) * 7)) }
  return FLAT + (STAND - FLAT) * (ease(t / 1.15) + 0.03 * Math.sin(Math.max(0, t - 1.05) * 11) * Math.exp(-Math.max(0, t - 1.05) * 5) * Number(t > 1.05))
}

const onBoards = (x: number, z: number) => Math.abs(x) < 1.6 && Math.abs(z) < 1.6
export function stepPod(pod: Pod) {
  const { now, before, up } = pod
  pod.time += STEP
  pod.lean = [leanAt(pod, 0), leanAt(pod, 1)]
  const tight = up ? ease((pod.time - 0.75) / 1.1) : 0 // the pegs pull the cloth into its shape
  for (let k = 0; k < COUNT * 3; k += 3) for (let c = 0; c < 3; c++) {
    const at = now[k + c]
    now[k + c] += (at - before[k + c]) * 0.965 - (c === 1 ? 9.8 * STEP * STEP : 0)
    before[k + c] = at
    if (tight) now[k + c] += (REST[k + c] - now[k + c]) * tight * 0.22
  }
  const ridge = [0, 1].map((end) => ridgeAt(pod.lean[end]) - ridgeAt(STAND))
  for (let round = 0; round < 5; round++) {
    for (const [a, b, long, stiff] of THREADS) {
      const x = now[b] - now[a], y = now[b + 1] - now[a + 1], z = now[b + 2] - now[a + 2], far = Math.sqrt(x * x + y * y + z * z) || 1e-6
      if (stiff > 0.1 ? far < long : far > long) continue // cloth folds and does not push, until a fold is nearly shut
      const pull = ((far - long) / far) * 0.5 * stiff
      now[a] += x * pull; now[a + 1] += y * pull; now[a + 2] += z * pull
      now[b] -= x * pull; now[b + 1] -= y * pull; now[b + 2] -= z * pull
    }
    for (const side of [0, 1]) for (let i = 0; i < ALONG; i++) {
      const top = point(side, i, 0) * 3, drop = ridge[0] + (ridge[1] - ridge[0]) * (i / (ALONG - 1))
      now[top] = REST[top]; now[top + 1] = Math.max(FLOOR + 0.07, REST[top + 1] + drop); now[top + 2] = REST[top + 2]
      // The rope you loosen frees the pegs on the path's side. The others hold.
      const foot = point(side, i, PEGS) * 3
      if (side === 0 && !up) continue
      const hold = up && side === 0 ? tight : 1
      for (let c = 0; c < 3; c++) now[foot + c] += (REST[foot + c] - now[foot + c]) * hold
    }
    for (let k = 0; k < COUNT * 3; k += 3) {
      const low = (onBoards(now[k], now[k + 2]) ? FLOOR + 0.03 : 0.12) + hash(k, 5) * 0.1 + (Math.floor(k / 3 / ALONG) % 2) * 0.08 // folds lie on folds
      if (now[k + 1] > low || (up && tight > 0.5)) continue
      now[k + 1] = low
      before[k] += (now[k] - before[k]) * 0.5; before[k + 2] += (now[k + 2] - before[k + 2]) * 0.5 // cloth drags on wood
    }
  }
  if (up && pod.time >= RISES) { now.set(REST); before.set(REST); pod.lean = [STAND, STAND] }
}
export const still = (pod: Pod) => pod.time >= (pod.up ? RISES : FALLS)

export function newPod(up: boolean): Pod {
  const pod: Pod = { up, time: up ? 99 : 0, now: REST.slice(), before: REST.slice(), lean: [STAND, STAND] }
  if (!up) settle(pod)
  return pod
}
/** Starts the fall or the rise. */
export const turn = (pod: Pod, up: boolean) => Object.assign(pod, { up, time: 0 })
/** Straight to the end, for reduced motion and for the tent that waits on its boards. */
export function settle(pod: Pod) { while (!still(pod)) stepPod(pod) }

/** How far a point of the net is from where it hangs at rest. */
export const shift = (pod: Pod, k: number, c: number) => pod.now[k * 3 + c] - REST[k * 3 + c]
