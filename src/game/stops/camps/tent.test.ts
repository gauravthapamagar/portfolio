import { expect, it } from 'vitest'
import { ALONG, DOWN, FALLS, HALF, RISES, TALL, newPod, point, settle, stepPod, turn } from './tent'

const high = (pod: ReturnType<typeof newPod>) => Math.max(...pod.now.filter((_, k) => k % 3 === 1))
/** The longest thread against its length at rest. */
const stretch = (pod: ReturnType<typeof newPod>) => {
  const rest = newPod(true).now, long = (p: Float32Array, a: number, b: number) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])
  return Math.max(...[0, 1].flatMap((side) => Array.from({ length: DOWN - 1 }, (_, j) => Array.from({ length: ALONG }, (_, i) => { const a = point(side, i, j) * 3, b = point(side, i, j + 1) * 3; return long(pod.now, a, b) / long(rest, a, b) })).flat()))
}

it('a tent falls flat onto its boards, and stays whole and near', () => {
  const pod = newPod(true)
  turn(pod, false)
  for (let t = 0; t < FALLS; t += 1 / 60) {
    stepPod(pod)
    expect(pod.now.some(Number.isNaN)).toBe(false)
    expect(Math.min(...pod.now.filter((_, k) => k % 3 === 1)), 'never through the ground').toBeGreaterThan(0.05)
  }
  expect(high(pod)).toBeLessThan(TALL * 0.4)
  expect(Math.max(...pod.now.filter((_, k) => k % 3 === 0).map(Math.abs))).toBeLessThan(HALF * 2)
  expect(stretch(pod)).toBeLessThan(1.25)
})
it('a packed tent goes up into exactly the shape of a standing one, without a jump at the end', () => {
  const pod = newPod(false), standing = newPod(true)
  turn(pod, true)
  for (let t = 0; t < RISES - 0.05; t += 1 / 60) stepPod(pod)
  expect(Math.max(...pod.now.map((v, k) => Math.abs(v - standing.now[k])))).toBeLessThan(0.05)
  settle(pod)
  expect(pod.now).toEqual(standing.now)
})
