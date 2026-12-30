import { describe, expect, it } from 'vitest'
import { CORD, STEP, newRope, shake, stepRope, newTail, tow } from './rope'

const line = (links: number, sag: number, wide = 8) => Array.from({ length: links + 1 }, (_, i) => ({ x: (i / links) * wide, y: 5 - Math.sin((i / links) * Math.PI) * sag, z: 0 }))
const far = (p: Float32Array, a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2])
const run = (rope: ReturnType<typeof newRope>, seconds: number, each = () => {}) => { for (let t = 0; t < seconds; t += STEP) { stepRope(rope, t); each() } }

describe('ropes and flags', () => {
  it('stay tied, in one piece and near where they hang, through a minute of wind', () => {
    const rope = newRope(line(26, 1.3), 0.5)
    let most = 0
    run(rope, 60, () => {
      for (let i = 0; i <= 26; i++) most = Math.max(most, Math.hypot(rope.now[i * 3] - rope.rest[i * 3], rope.now[i * 3 + 1] - rope.rest[i * 3 + 1], rope.now[i * 3 + 2]))
    })
    expect([...rope.now.slice(0, 3)]).toEqual([...rope.rest.slice(0, 3)])
    expect([...rope.now.slice(78, 81)]).toEqual([...rope.rest.slice(78, 81)])
    expect(most).toBeGreaterThan(0.02)
    expect(most).toBeLessThan(0.8)
    for (let i = 0; i < 26; i++) {
      expect(far(rope.now, i, i + 1) / rope.long[i]).toBeCloseTo(1, 0)
      expect(far(rope.now, CORD + i, CORD * 2 + i)).toBeCloseTo(0.25, 3)
    }
  })
  it('swing: a flag never stands still in the wind, and hangs below its rope', () => {
    const rope = newRope(line(9, 0.5), 0.5), hem = (CORD * 2 + 4) * 3, seen: number[] = []
    run(rope, 10, () => { seen.push(rope.now[hem + 2]) })
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.1)
    expect(rope.now[hem + 1]).toBeLessThan(rope.now[4 * 3 + 1])
  })
  it('a rail that stands on the deck keeps its height, and a hand on it shakes it', () => {
    const points = line(20, 0.6, 15), rope = newRope(points, 0, points.map(({ x, y }) => ({ x, y: y - 1.2, z: 0 })))
    run(rope, 5)
    const height = () => Math.hypot(rope.now[30] - points[10].x, rope.now[31] - points[10].y + 1.2, rope.now[32])
    expect(height()).toBeCloseTo(1.2, 3)
    const before = rope.now[32]
    shake(rope, rope.now[30], rope.now[32], 0.02)
    stepRope(rope, 5)
    expect(Math.abs(rope.now[32] - before)).toBeGreaterThan(0.005)
    run(rope, 5)
    expect(height()).toBeCloseTo(1.2, 3)
    expect(Math.abs(rope.now[32])).toBeLessThan(0.7)
  })
})

describe('a scarf', () => {
  const swept = (speed: number, fps: number) => {
    const tail = newTail(8, 0.9)
    for (let i = 1; i <= fps * 2; i++) tow(tail, 0, 0, (-speed * i) / fps, 1 / fps, 0)
    return tail
  }
  it('keeps its length, hangs down when still and streams out behind a runner', () => {
    const still = swept(0, 60).now, run = swept(5, 60).now, e = 24
    expect(still[e + 1] - still[1]).toBeLessThan(-0.7)
    expect(run[e + 2] - run[2], 'behind').toBeGreaterThan(0.45)
    for (let k = 0; k < e; k += 3) expect(Math.hypot(run[k + 3] - run[k], run[k + 4] - run[k + 1], run[k + 5] - run[k + 2])).toBeCloseTo(0.9 / 8, 1)
  })
  it('looks the same at 30, 60 and 144 frames a second', () => {
    const [a, b, c] = [30, 60, 144].map((fps) => { const { now } = swept(5, fps); return now[26] - now[2] })
    expect(Math.abs(a - b)).toBeLessThan(0.03)
    expect(Math.abs(c - b)).toBeLessThan(0.03)
  })
  it('comes along when the trekker is put back at a checkpoint', () => {
    const tail = swept(5, 60), before = tail.now[25] - tail.now[1]
    tow(tail, 50, 9, 50, 1 / 60, 0)
    expect(tail.now[0]).toBeCloseTo(50); expect(tail.now[25] - tail.now[1]).toBeCloseTo(before, 3)
  })
})
