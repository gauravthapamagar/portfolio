// Shapes the far peaks of the game: node scripts/peaks.mjs
// Bent noise makes ridges that branch, then a million drops of water run down and cut gullies into them. All our own code, so there is no source to credit.
// One grey picture, four parts side by side: lean along x, lean along z, height, and how much water ran there (the gullies, where snow lies).
import { createRequire } from 'node:module'
import { realpathSync } from 'node:fs'
const sharp = createRequire(realpathSync('node_modules/next/package.json'))('sharp')

const N = 1024, WIDE = 720, LOW = -18, HIGH = 90 // pixels, metres across, and the heights that black and white stand for. Same in Sky.tsx
const mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) }
/** Each smaller ridge grows only on the flanks of a bigger one, so spurs branch off instead of standing alone. */
function ridges(x, y) {
  let sum = 0, size = 1, weight = 1
  for (let k = 0; k < 7; k++) {
    const r = (1 - Math.abs(noise(x + k * 17.3, y - k * 9.1) * 2 - 1)) ** 2 * weight
    sum += r * size; weight = Math.min(1, r * 1.9); size *= 0.57
    const turned = x * 1.62 - y * 1.21; y = x * 1.21 + y * 1.62; x = turned
  }
  return sum / 1.95
}

const h = new Float32Array(N * N), wet = new Float32Array(N * N)
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = ((i + 0.5) / N - 0.5) * WIDE, z = ((j + 0.5) / N - 0.5) * WIDE, r = Math.hypot(x, z)
  if (r < 138) { h[j * N + i] = LOW; continue }
  const p = x * 0.0125 + 3, q = z * 0.0125 + 8
  const a = noise(p * 1.3, q * 1.3) + 0.5 * noise(p * 3.1 + 5, q * 3.1), b = noise(p * 1.3 + 31, q * 1.3 + 7) + 0.5 * noise(p * 3.1 + 60, q * 3.1 + 2)
  const wall = smooth(146, 208, r) * smooth(358, 262, r), massif = 0.4 + 0.85 * noise(x * 0.012 + 4, z * 0.012 + 9)
  h[j * N + i] = LOW + wall * massif * (14 + 82 * ridges(p + a * 0.75, q + b * 0.75) ** 1.25)
}

/** One drop: it rolls downhill, picks up rock where it is fast and leaves it where it is slow. */
const at = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * N + i, a = h[k], b = h[k + 1], c = h[k + N], d = h[k + N + 1]; return [a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v, (b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u] }
const DROPS = 900_000
for (let n = 0; n < DROPS; n++) {
  let x = 2 + hash(n, 1) * (N - 5), y = 2 + hash(n, 2) * (N - 5), dx = 0, dy = 0, speed = 1, water = 1, load = 0
  if (Math.hypot(x / N - 0.5, y / N - 0.5) * WIDE < 150) continue
  for (let step = 0; step < 56; step++) {
    const [here, gx, gy] = at(x, y)
    dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92
    const long = Math.hypot(dx, dy); if (long < 1e-5) break
    dx /= long; dy /= long
    const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * N + i, four = [[k, (1 - u) * (1 - v)], [k + 1, u * (1 - v)], [k + N, (1 - u) * v], [k + N + 1, u * v]]
    x += dx; y += dy
    if (x < 2 || y < 2 || x > N - 3 || y > N - 3) break
    const fall = at(x, y)[0] - here, room = Math.max(-fall, 0.01) * speed * water * 5
    let change // of the ground
    if (load > room || fall > 0) change = fall > 0 ? Math.min(fall, load) : (load - room) * 0.3
    else change = -Math.min((room - load) * 0.28, -fall)
    for (const [c, w] of four) { h[c] += change * w; wet[c] += water * w }
    load -= change
    speed = Math.sqrt(Math.max(0.01, speed * speed - fall * 3)); if (speed > 6) speed = 6
    water *= 0.975
  }
}
// Loose rock slides off what is too steep, which rounds single spikes
for (let round = 0; round < 2; round++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
  const k = j * N + i, middle = (h[k - 1] + h[k + 1] + h[k - N] + h[k + N]) / 4
  if (Math.abs(h[k] - middle) > 0.5) h[k] = mix(h[k], middle, 0.4)
}

const out = Buffer.alloc(N * N * 4), cell = WIDE / N, byte = (v) => Math.max(0, Math.min(255, Math.round(v)))
let top = -99
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = j * N + i, l = Math.max(0, i - 1), r = Math.min(N - 1, i + 1), u = Math.max(0, j - 1), d = Math.min(N - 1, j + 1)
  const gx = (h[j * N + l] - h[j * N + r]) / (2 * cell), gz = (h[u * N + i] - h[d * N + i]) / (2 * cell), long = Math.hypot(gx, 1, gz)
  // Gullies: where water ran, and where the ground lies lower than what surrounds it a few metres away
  let around = 0; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-5, -5], [5, 5], [-5, 5], [5, -5]]) around += h[Math.min(N - 1, Math.max(0, j + b)) * N + Math.min(N - 1, Math.max(0, i + a))] / 8
  const row = j * N * 4; top = Math.max(top, h[k])
  out[row + i] = byte(127.5 + (gx / long) * 127.5)
  out[row + N + i] = byte(127.5 + (gz / long) * 127.5)
  out[row + 2 * N + i] = byte(((h[k] - LOW) / (HIGH - LOW)) * 255)
  out[row + 3 * N + i] = byte(128 + (around - h[k]) * 34 + Math.min(40, Math.log2(1 + wet[k]) * 6) - 18)
}
console.log('highest', top.toFixed(1))
for (const [name, side, quality] of [['laptop', N, 82], ['phone', N / 2, 80]]) {
  const parts = await Promise.all([0, 1, 2, 3].map((p) => sharp(out, { raw: { width: N * 4, height: N, channels: 1 } }).extract({ left: p * N, top: 0, width: N, height: N }).resize(side, side).greyscale().raw().toBuffer()))
  const joined = Buffer.alloc(side * side * 4)
  parts.forEach((part, p) => { for (let j = 0; j < side; j++) part.copy(joined, j * side * 4 + p * side, j * side, (j + 1) * side) })
  const f = await sharp(joined, { raw: { width: side * 4, height: side, channels: 1 } }).webp({ quality }).toFile(`src/game/world/photos/peaks-${name}.webp`)
  console.log(name, `${f.width}x${f.height} ${Math.round(f.size / 1024)} KB`)
}
