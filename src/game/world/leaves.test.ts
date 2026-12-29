import { expect, test } from 'vitest'
import { shrink } from './leaves'

test('leaves cover as much of every smaller copy as of the full picture', () => {
  const side = 256, data = new Uint8Array(side * side * 4)
  for (let i = 0; i < side * side; i++) if ((i % side) % 5 === 0) data.set([40, 200, 60, 255], i * 4) // thin blades, a fifth of the picture
  const levels = shrink(data, side, side, false, 256), solid = levels.map(({ data }) => data.filter((_, i) => i % 4 === 3).reduce((n, a) => n + Number(a >= 128), 0) / (data.length / 4))
  expect(levels.map(({ width }) => width)).toEqual([256, 128, 64, 32, 16, 8])
  for (const part of solid) expect(part).toBeGreaterThanOrEqual(solid[0] * 0.95)
  expect([...levels[2].data.slice(0, 3)].map((c, k) => Math.abs(c - [40, 200, 60][k]) < 4), 'holes do not darken the leaves').toEqual([true, true, true])
})
