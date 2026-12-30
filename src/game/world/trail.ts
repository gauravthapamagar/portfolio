// The approved trail, ported from reference/concept-scene.js. Plain maths, no scene objects.
import { CatmullRomCurve3, Vector3 } from 'three'

const POINTS = [[-43, 2.6, 33], [-34, 3.2, 35], [-22, 4.6, 34], [-10, 6.2, 31.5], [2, 7.6, 31], [10, 8, 30], [26, 8.4, 28], [34, 10, 24], [35, 12.6, 17], [27, 15, 14], [15, 17, 14.5], [2, 19, 13.5], [-10, 21, 12], [-20, 23.2, 8], [-22, 25.6, 1], [-14, 28, -2], [-3, 30.8, -1.5], [8, 34, -3.5], [11, 38, -9], [6, 42, -13], [0, 45.5, -15]]

const curve = new CatmullRomCurve3(POINTS.map(([x, y, z]) => new Vector3(x, y, z)), false, 'catmullrom', 0.4)
const N = 700
const points = curve.getSpacedPoints(N)
/** Metres from the first point to the summit. */
export const TRAIL_LENGTH = curve.getLength()
const STEP = TRAIL_LENGTH / N

export const SUMMIT = curve.getPoint(1)
export const GORGE = { x: 18, halfWidth: 6.2 }
/** The gorge winds: how far its middle is from `GORGE.x`. */
export const bend = (z: number) => Math.sin(z * 0.16) * 1.4
export const inGorge = (x: number, z: number, room = 0.4) => Math.abs(x - GORGE.x) < GORGE.halfWidth + room && z > 24

export const BRIDGE = { from: new Vector3(10.6, 8.05, 29.85), to: new Vector3(25.4, 8.4, 28.1), halfWidth: 1.1, landing: 0.1 }
const deckX = BRIDGE.to.x - BRIDGE.from.x
const deckZ = BRIDGE.to.z - BRIDGE.from.z
/** Deck height at `t`, 0 to 1 across the gorge. */
export const deckHeight = (t: number) => BRIDGE.from.y + (BRIDGE.to.y - BRIDGE.from.y) * t - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 1.5
const deckLength = Math.hypot(deckX, deckZ)
/** How far over the gorge a point is: 0 at the near posts, 1 at the far ones. */
export const crossed = (x: number, z: number) => ((x - BRIDGE.from.x) * deckX + (z - BRIDGE.from.z) * deckZ) / deckLength ** 2
// The deck starts a little early (`landing`), because the ground dips before the gorge.
/** Deck height under a point, or null when the point is not over the bridge. */
export function deckAt(x: number, z: number, room = 0) {
  const dx = x - BRIDGE.from.x
  const dz = z - BRIDGE.from.z
  const t = crossed(x, z)
  const side = Math.abs(dx * deckZ - dz * deckX) / deckLength
  return t >= -BRIDGE.landing && t <= 1 && side <= BRIDGE.halfWidth + room ? deckHeight(t) : null
}

export type NearTrail = { distance: number; y: number }
/** Nearest solid ground on the trail, seen from above. The gorge is skipped, so terrain never fills it. */
export function nearTrail(x: number, z: number, out: NearTrail) {
  let best = Infinity
  for (const p of points) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < best && !inGorge(p.x, p.z)) { best = d; out.y = p.y }
  }
  out.distance = Math.sqrt(best)
  return out
}

// The trail crosses the gorge on the bridge deck
const walk = points.map((p) => p.clone().setY(deckAt(p.x, p.z) ?? p.y))

export type TrailPoint = { x: number; y: number; z: number }
/** The point `s` metres along the trail. Before the start and after the end it goes on in a straight line. */
export function trailAt<T extends TrailPoint>(s: number, out: T) {
  const i = Math.min(N - 1, Math.max(0, Math.floor(s / STEP)))
  const f = s / STEP - i
  const a = walk[i]
  const b = walk[i + 1]
  out.x = a.x + (b.x - a.x) * f
  out.y = a.y + (b.y - a.y) * (f < 0 || f > 1 ? 0 : f)
  out.z = a.z + (b.z - a.z) * f
  return out
}

/**
 * How far along the trail a point is, in metres.
 * Looks near `hint` first, because the trail passes over itself as it coils up the mountain.
 */
export function progressAt(x: number, y: number, z: number, hint?: number) {
  const search = (from: number, to: number) => {
    let best = Infinity
    let at = 0
    for (let i = Math.max(0, from); i <= Math.min(N, to); i++) {
      const p = walk[i]
      const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2
      if (d < best) { best = d; at = i }
    }
    return [at, best]
  }
  let [i, d] = hint === undefined ? [0, Infinity] : search(Math.round(hint / STEP) - 20, Math.round(hint / STEP) + 20)
  if (d > 36) [i, d] = search(0, N)
  const a = walk[Math.max(0, i - 1)]
  const b = walk[Math.min(N, i + 1)]
  const ex = b.x - a.x
  const ez = b.z - a.z
  const along = ((x - walk[i].x) * ex + (z - walk[i].z) * ez) / Math.hypot(ex, ez)
  return Math.min(TRAIL_LENGTH, Math.max(0, i * STEP + Math.min(STEP, Math.max(-STEP, along))))
}

const centre = { x: 0, y: 0, z: 0 }
/** Direction to the middle of the trail at `progress`, and how far away it is on the ground. */
export function toCentre(x: number, z: number, progress: number, out: Direction) {
  trailAt(progress, centre)
  const distance = Math.hypot(centre.x - x, centre.z - z)
  out.x = distance && (centre.x - x) / distance
  out.z = distance && (centre.z - z) / distance
  return distance
}

const REACH = 2.2, ON_BRIDGE = 0.6
/**
 * Where a tap at (x, y, z) sends the trekker: `s` metres along the trail, then to (x, z).
 * A tap on the trail goes there, however far. Any other tap goes to the nearest bit of trail close by, so a tap never leads off the mountain.
 */
export function tapTarget(x: number, y: number, z: number, progress: number) {
  const apart = (s: number) => { trailAt(s, centre); return Math.hypot(centre.x - x, centre.y - y, centre.z - z) }
  let s = progressAt(x, y, z)
  if (apart(s) > REACH) {
    s = progress
    for (let k = Math.max(0, progress - 25); k <= Math.min(TRAIL_LENGTH, progress + 25); k += 0.5) if (apart(k) < apart(s)) s = k
  }
  trailAt(s, centre)
  const reach = Math.abs(centre.x - GORGE.x) < 9 && centre.z > 24 ? ON_BRIDGE : REACH
  const k = Math.min(1, reach / (Math.hypot(centre.x - x, centre.z - z) || 1))
  return { s, x: centre.x + (x - centre.x) * k, z: centre.z + (z - centre.z) * k }
}

export type Direction = { x: number; z: number }
/**
 * Bends the way the visitor is walking so the trail is easy to follow.
 * Going roughly along the trail turns with it. Straying pulls back, always weaker than the visitor.
 */
export function steer(want: Direction, tangent: Direction, toTrail: Direction, distance: number, out: Direction) {
  const along = want.x * tangent.x + want.z * tangent.z
  const follow = Math.max(0, Math.abs(along) - 0.5) * 3 * Math.sign(along)
  const pull = Math.min(0.6, Math.max(0, distance - 0.2) * (Math.abs(along) > 0.5 ? 0.5 : 0.12)) * (1 + Math.abs(follow))
  out.x = want.x + tangent.x * follow + toTrail.x * pull
  out.z = want.z + tangent.z * follow + toTrail.z * pull
  const length = Math.hypot(out.x, out.z)
  if (length > 0) { out.x /= length; out.z /= length }
  return out
}
