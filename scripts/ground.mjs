// Packs the surface pictures of the game, ground and buildings: node scripts/ground.mjs <folder with the originals>
// The originals are the 1K JPG sets listed in ASSETS.md, with these names in one folder:
//   rock_face_03, rocky_trail, sparse_grass and the five in BUILT, each as <name>_diff.jpg, _nor_gl.jpg, _disp.jpg and _rough.jpg, and Snow010A the same way.
// photo: rock, earth, meadow, then BUILT, below each other. relief: rock, earth, meadow, snow, then BUILT, below each other, and from left to right the lean to the right, the lean up, the height and the roughness.
import { createRequire } from 'node:module'
import { realpathSync } from 'node:fs'
const sharp = createRequire(realpathSync('node_modules/next/package.json'))('sharp')

const from = process.argv[2], to = 'src/game/world/photos'
const BUILT = ['weathered_planks', 'medieval_red_brick', 'white_rough_plaster', 'clay_roof_tiles_03', 'castle_wall_slates']
const GROUND = ['rock_face_03', 'rocky_trail', 'sparse_grass']
const light = (v) => (v / 255) ** 2.2, dark = (v) => Math.min(255, v ** (1 / 2.2) * 255)
const load = (name, map, side, channels) => {
  const picture = sharp(`${from}/${name}_${map}.jpg`).resize(side, side)
  return (channels === 1 ? picture.greyscale() : picture.toColourspace('srgb').removeAlpha()).raw().toBuffer()
}

/** Average of each cell of an 8 x 8 grid, read back smoothly and without a seam. Large light and dark patches would show how the picture repeats. On buildings they are the wear itself, so there it is one average. */
function patches(value, side, name) {
  const N = BUILT.includes(name) ? 1 : 8, cell = side / N, sums = new Float32Array(N * N)
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) sums[Math.floor(y / cell) * N + Math.floor(x / cell)] += value(x, y) / cell ** 2
  return (x, y) => {
    const u = x / cell - 0.5 + N, v = y / cell - 0.5 + N, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j
    const at = (a, b) => sums[((j + b) % N) * N + ((i + a) % N)]
    return (at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g
  }
}

/** Every photo gets an average brightness of 0.18, so the shader can mix them with any colour. */
async function photo(name, side) {
  const p = await load(name, 'diff', side, 3), shade = (x, y) => { const i = (y * side + x) * 3; return light(p[i]) * 0.2126 + light(p[i + 1]) * 0.7152 + light(p[i + 2]) * 0.0722 }
  const smooth = patches(shade, side, name), out = Buffer.alloc(p.length)
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) for (let c = 0, i = (y * side + x) * 3; c < 3; c++) out[i + c] = dark((light(p[i + c]) * 0.18) / smooth(x, y))
  return out
}

async function relief(name, side) {
  const [lean, high, rough] = await Promise.all([load(name, 'nor_gl', side, 3), load(name, 'disp', side, 1), load(name, 'rough', side, 1)])
  const smooth = patches((x, y) => high[y * side + x], side, name), out = Buffer.alloc(side * side * 4)
  let spread = 0
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) spread += Math.abs(high[y * side + x] - smooth(x, y)) / side ** 2
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const i = y * side + x, row = y * side * 4
    out[row + x] = lean[i * 3]
    out[row + side + x] = lean[i * 3 + 1]
    out[row + side * 2 + x] = Math.max(0, Math.min(255, 128 + ((high[i] - smooth(x, y)) / spread) * 32))
    out[row + side * 3 + x] = rough[i]
  }
  return out
}

for (const [size, side, quality] of [['laptop', 1024, 80], ['phone', 512, 76]]) {
  const photos = await Promise.all([...GROUND, ...BUILT].map((name) => photo(name, side))), half = side / 2
  const reliefs = await Promise.all([...GROUND, 'Snow010A', ...BUILT].map((name) => relief(name, half)))
  const files = [
    await sharp(Buffer.concat(photos), { raw: { width: side, height: side * photos.length, channels: 3 } }).webp({ quality, smartSubsample: true }).toFile(`${to}/photo-${size}.webp`),
    await sharp(Buffer.concat(reliefs), { raw: { width: half * 4, height: half * reliefs.length, channels: 1 } }).webp({ quality: quality + 6 }).toFile(`${to}/relief-${size}.webp`),
  ]
  console.log(size, files.map((f) => `${f.width}x${f.height} ${Math.round(f.size / 1024)} KB`).join(', '))
}
