// Leaves, needles, petals, bark and grass: the pictures, all drawn in code at start-up, and the shader that shows them on flat cards.
import * as THREE from 'three'
import { phone } from '../state/quality'
import { HAZE } from './air'
import { skylight, wind } from './surface'
import { hash } from './terrain'

const SIDE = 1024
/** Where each picture is, in pixels: left, top, size. Boughs and grass stand on their bottom edge. */
export const PICTURE = { pine: [0, 0, 512], snowy: [512, 0, 512], bloom: [0, 512, 512], leaf: [512, 512, 256], bark: [768, 512, 256], grass: [512, 768, 256], meadow: [768, 768, 256] } as const
/** `u` and `v` run over one picture, from its bottom left. */
export const uvIn = (name: keyof typeof PICTURE, u: number, v: number) => { const [x, y, size] = PICTURE[name]; return [(x + 3 + u * (size - 6)) / SIDE, (y + 3 + (1 - v) * (size - 6)) / SIDE] }

type Pen = CanvasRenderingContext2D
const { sin, cos, PI } = Math
const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(0)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`
function line(c: Pen, x: number, y: number, turn: number, long: number, wide: number, colour: string) {
  c.strokeStyle = colour; c.lineWidth = wide
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + sin(turn) * long, y - cos(turn) * long); c.stroke()
}

/** One bough from above: a stem, side twigs that get shorter to the tip, and needles on all of them, with sky between. */
function bough(c: Pen, snow: boolean) {
  let n = 0
  const r = () => hash(n++, 401)
  c.lineCap = 'round'
  const twig = (x: number, y: number, turn: number, long: number) => {
    const old = r() * 12 // no two twigs are the same green
    line(c, x, y, turn, long, 3.5, '#4a3c2e')
    for (let layer = 0; layer < 2; layer++) for (let s = 6; s < long; s += 4.6) {
      const px = x + sin(turn) * s, py = y - cos(turn) * s
      for (const side of [-1, 1]) {
        const frost = snow && r() < 0.25 + layer * 0.25, light = (layer ? 25 : 15) + r() * 15 + (s / long) * 7
        line(c, px, py, turn + side * (0.35 + r() * 0.5), 13 + r() * 11, frost ? 2.8 : 2.3, frost ? hsl(210, 18, 74 + r() * 24) : hsl(76 + old + r() * 30, 17 + r() * 13, light))
      }
    }
    line(c, x + sin(turn) * long, y - cos(turn) * long, turn, 15, 3, snow ? hsl(205, 12, 84) : hsl(74, 26, 42))
  }
  twig(256, 508, 0, 462)
  for (let k = 0; k < 11; k++) for (const side of [-1, 1]) {
    const up = (k + r() * 0.6) / 11, long = (215 * (1 - up) ** 0.8 * Math.min(1, 0.5 + up * 2.4) + 20) * (0.68 + r() * 0.42), y = 478 - up * 420, turn = side * (0.98 - up * 0.35 + r() * 0.16)
    twig(256, y, turn, long)
    if (long > 80) for (const f of [0.3, 0.55, 0.78]) twig(256 + sin(turn) * long * f, y - cos(turn) * long * f, turn - side * (0.6 + r() * 0.2), long * (0.5 - f * 0.38))
    if (long > 110) twig(256 + sin(turn) * long * 0.45, y - cos(turn) * long * 0.45, turn + side * 0.6, long * 0.26)
  }
}

/** A ring of long leathery leaves, as at the end of every rhododendron twig. */
function whorl(c: Pen, x: number, y: number, size: number, seed: number) {
  for (let k = 0; k < 11; k++) {
    const turn = k * 2.4 + seed, long = size * (0.75 + hash(k, seed) * 0.35), light = 13 + hash(k, seed + 1) * 15
    c.save(); c.translate(x, y); c.rotate(turn)
    c.fillStyle = hsl(98 + hash(k, seed + 2) * 24, 32, light)
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(long * 0.3, -long * 0.2, long * 0.8, -long * 0.17, long, 0); c.bezierCurveTo(long * 0.8, long * 0.17, long * 0.3, long * 0.2, 0, 0); c.fill()
    c.fillStyle = hsl(92, 30, light + 9) // the half that catches the light
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(long * 0.3, -long * 0.2, long * 0.8, -long * 0.17, long, 0); c.fill()
    line(c, long * 0.05, 0, PI / 2, long * 0.85, 1.6, hsl(80, 30, light + 20))
    c.restore()
  }
}
/** A round head of open red bells. */
function truss(c: Pen, x: number, y: number, size: number, seed: number) {
  for (let k = 0; k < 17; k++) {
    const out = Math.sqrt(1 - k / 17) * size * 0.72, turn = k * 2.4 + seed, bx = x + cos(turn) * out, by = y + sin(turn) * out * 0.9, r = size * 0.34
    const light = 34 + (1 - out / size) * 13 - (sin(turn) * out / size) * 9 + hash(k, seed) * 7
    c.fillStyle = hsl(346 + hash(k, seed + 3) * 9, 64, light + 4)
    for (let p = 0; p < 5; p++) { const a = p * 1.2566 + k; c.beginPath(); c.arc(bx + cos(a) * r * 0.52, by + sin(a) * r * 0.52, r * 0.5, 0, PI * 2); c.fill() }
    c.fillStyle = hsl(342, 72, light * 0.55); c.beginPath(); c.arc(bx, by, r * 0.3, 0, PI * 2); c.fill()
    for (let p = 0; p < 3; p++) line(c, bx, by, k + p * 2, r * 0.45, 1.2, hsl(20, 60, 78))
  }
}

/** A small red cinquefoil, which grows wild along Nepali trails. */
function flower(c: Pen, x: number, y: number, size: number, seed: number) {
  for (let p = 0; p < 5; p++) { const a = p * 1.2566 + seed; c.fillStyle = hsl(356 + hash(p, seed) * 10, 70, 38 + hash(p, seed + 1) * 14); c.beginPath(); c.arc(x + cos(a) * size * 0.5, y + sin(a) * size * 0.42, size * 0.5, 0, PI * 2); c.fill() }
  c.fillStyle = '#7a1420'; c.beginPath(); c.arc(x, y, size * 0.2, 0, PI * 2); c.fill()
}
/** A tussock: many blades that fan out from a narrow root, so no straight edge shows where it meets the ground. */
function blades(c: Pen, flowers: boolean) {
  c.lineCap = 'butt'
  for (let k = 0; k < 84; k++) {
    const x = 128 + (hash(k, 431) - 0.5) * 150, tall = (0.45 + hash(k, 432) * 0.55) * 225 * (1 - (Math.abs(x - 128) / 75) ** 2 * 0.5), lean = (hash(k, 433) - 0.5) * 70 + (x - 128) * 0.5, w = 1.5 + hash(k, 434) * 1.9
    const glow = c.createLinearGradient(0, 256, 0, 256 - tall), l = 56 + hash(k, 435) * 18 // greys: the colour comes from the ground
    glow.addColorStop(0, hsl(70, 8, l * 0.88)); glow.addColorStop(1, hsl(62, 14, l + 20))
    c.fillStyle = glow
    c.beginPath(); c.moveTo(x - w, 256); c.quadraticCurveTo(x - w * 0.8, 256 - tall * 0.6, x + lean, 256 - tall); c.quadraticCurveTo(x + w * 1.2, 256 - tall * 0.6, x + w, 256); c.fill()
    if (flowers && k % 16 === 0) flower(c, x + lean, 256 - tall + 14, 11 + hash(k, 436) * 5, k)
  }
}

function bark(c: Pen) {
  c.fillStyle = '#57473a'; c.fillRect(0, 0, 256, 256)
  for (let k = 0; k < 620; k++) line(c, hash(k, 441) * 256, hash(k, 442) * 290, (hash(k, 443) - 0.5) * 0.3, 12 + hash(k, 444) * 42, 1.5 + hash(k, 445) * 4, hsl(26 + hash(k, 446) * 14, 14, 13 + hash(k, 447) * 33))
}

/**
 * A picture with holes, and its smaller copies. Plain averaging would thin leaves out with distance until they flicker,
 * so in every block of each copy as much stays solid as in the full picture. `data` has its colours already multiplied by alpha when `soaked`.
 */
export function shrink(data: ArrayLike<number>, width: number, height: number, soaked: boolean, block: number) {
  type Level = { w: number; h: number; sums: Uint16Array; out: Uint8Array<ArrayBuffer> }
  const first = new Uint16Array(width * height * 4)
  for (let i = 0; i < first.length; i += 4) { const a = data[i + 3], by = soaked ? 255 : a; first[i] = data[i] * by; first[i + 1] = data[i + 1] * by; first[i + 2] = data[i + 2] * by; first[i + 3] = a * 255 }
  const levels: Level[] = [{ w: width, h: height, sums: first, out: new Uint8Array(first.length) }]
  for (let size = block; size > 8; size >>= 1) {
    const from = levels.at(-1)!, w = from.w >> 1, h = from.h >> 1, sums = new Uint16Array(w * h * 4), row = from.w * 4
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
      const i = y * 2 * row + x * 8 + k
      sums[(y * w + x) * 4 + k] = (from.sums[i] + from.sums[i + 4] + from.sums[i + row] + from.sums[i + row + 4]) >> 2
    }
    levels.push({ w, h, sums, out: new Uint8Array(sums.length) })
  }
  const solid = new Map<number, number>(), count = new Uint32Array(256)
  levels.forEach(({ w, h, sums, out }, l) => {
    const size = block >> l
    for (let by = 0; by < h; by += size) for (let bx = 0; bx < w; bx += size) {
      const id = (by / size) * 4096 + bx / size
      count.fill(0)
      const each = (what: (i: number) => void) => { for (let y = by; y < by + size; y++) for (let x = bx; x < bx + size; x++) what((y * w + x) * 4) }
      each((i) => { count[Math.round(sums[i + 3] / 255)]++ })
      let limit = 255, sum = 0
      if (l === 0) { for (let a = 128; a < 256; a++) sum += count[a]; solid.set(id, sum / size ** 2) }
      else while (limit > 32 && (sum += count[limit]) < solid.get(id)! * size ** 2) limit--
      const more = l === 0 ? 1 : Math.max(1, 128 / limit)
      each((i) => { out[i + 3] = Math.min(255, Math.round(sums[i + 3] / 255) * more + 0.01) })
    }
  })
  // Holes take the colour of the leaves around them, so no dark rim shows where they meet
  for (let l = levels.length - 1; l >= 0; l--) {
    const { w, h, sums, out } = levels[l], up = levels[l + 1]
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = sums[i + 3] / 255, j = up && ((y >> 1) * up.w + (x >> 1)) * 4
      for (let k = 0; k < 3; k++) out[i + k] = a > 2 ? Math.min(255, sums[i + k] / a) : up ? up.out[j! + k] : 0
    }
  }
  return levels.map(({ w, h, out }) => ({ width: w, height: h, data: out }))
}

export function cutOut(data: ArrayLike<number>, width: number, height: number, soaked: boolean, block: number) {
  const texture = new THREE.DataTexture(null, width, height)
  texture.mipmaps = shrink(data, width, height, soaked, block)
  texture.image = texture.mipmaps[0] as never
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.needsUpdate = true
  return texture
}

/** A phone screen is small, so its pictures are half as wide and high. That saves a second at the start on a slow one. */
export const scale = () => (phone() ? 0.5 : 1)

function draw() {
  const by = scale(), side = SIDE * by
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.scale(by, by)
  const paint = (name: keyof typeof PICTURE, how: () => void) => { const [x, y, size] = PICTURE[name]; c.save(); c.beginPath(); c.rect(x + 2, y + 2, size - 4, size - 4); c.clip(); c.translate(x, y); how(); c.restore() }
  paint('pine', () => bough(c, false))
  paint('snowy', () => bough(c, true))
  paint('bloom', () => {
    const heads = [[256, 250, 1], [130, 160, 0.9], [385, 175, 0.95], [150, 375, 0.95], [375, 370, 0.9], [262, 95, 0.75], [262, 430, 0.7]]
    heads.forEach(([x, y, s], k) => whorl(c, x, y, 112 * s, k + 451))
    heads.forEach(([x, y, s], k) => { if (k !== 3) truss(c, x, y, 66 * s, k + 461) })
  })
  paint('leaf', () => { for (const [k, [x, y]] of [[128, 128], [72, 78], [186, 84], [76, 186], [184, 182]].entries()) whorl(c, x, y, 66, k + 471) })
  paint('bark', () => bark(c))
  paint('grass', () => blades(c, false))
  paint('meadow', () => blades(c, true))
  return cutOut(c.getImageData(0, 0, side, side).data, side, side, false, 256 * by)
}
let made: THREE.DataTexture | undefined
export const pictures = { get value() { return (made ??= draw()) } }

/** Part of a pixel that must be covered to be drawn. Without edge smoothing it is half, or every edge would be fat. */
export const cut = { value: 0.13 }

/**
 * All light on a corner: the sun, softened by shadows and shining through leaves from behind, and the sky. Leaves and blades are small,
 * so once per corner is enough. Working it out for every pixel cost 4 ms a frame.
 */
const LIGHT = /* glsl */ `
  { float shade = 1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec3 at = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w + vec3(0., 0., directionalLightShadows[0].shadowBias);
      vec2 off = directionalLightShadows[0].shadowRadius * .7 / directionalLightShadows[0].shadowMapSize;
      if (at.x > 0. && at.x < 1. && at.y > 0. && at.y < 1. && at.z < 1.) shade = .25 * (
        texture(directionalShadowMap[0], at + vec3(off, 0.)) + texture(directionalShadowMap[0], at - vec3(off, 0.)) +
        texture(directionalShadowMap[0], at + vec3(off.x, -off.y, 0.)) + texture(directionalShadowMap[0], at + vec3(-off.x, off.y, 0.)));
    #endif
    vec3 n = normalize(vNormal), sun = directionalLights[0].direction;
    float through = pow(saturate(dot(normalize(mvPosition.xyz), sun)), 4.) * thin;
    vLight = directionalLights[0].color * RECIPROCAL_PI * shade * (saturate(dot(n, sun) * .8 + .2) + through * vec3(1.2, 1.12, .72)) + 1.3 * ${skylight('n')};
    vHaze = haze(vAir); vFar = max(1., length(vAir)); }`

type Leafy = { key: string; map: { value: THREE.Texture }; normal?: string; move: string; paint?: string; sharp?: number; uniforms?: Record<string, THREE.IUniform> }
/**
 * Shows pictures with holes. `normal` may change `objectNormal`, `move` may change `transformed` and must set `vUvs`, `vTone`, `vFade` and
 * `thin`, how much light comes through from behind. `paint` may change `tone`. `sharp` picks a larger copy of
 * the picture. Anisotropy would do that better, but costs 1 ms a frame, because cards are nearly always seen at a slant.
 * Edges are smooth because the graphics card covers only part of a pixel there (`alphaToCoverage`). That uses alpha, where Finish.tsx
 * wants the distance: whole pixels write the distance, which covers them fully, and edges write how much is covered.
 */
export function leafy(material: THREE.Material | null, { key, map, normal = '', move, paint = '', sharp = 0, uniforms = {} }: Leafy) {
  if (!material) return
  material.alphaToCoverage = true
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { wind, cut, pictures: map })
    const vary = 'varying vec2 vUvs;\nvarying vec3 vTone;\nvarying vec3 vLight;\nvarying vec4 vHaze;\nvarying float vFar;\nvarying float vFade;'
    shader.vertexShader = `uniform float wind;\n${Object.keys(uniforms).map((name) => `uniform float ${name};`).join('\n')}\n${vary}\n${shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 sway;\nattribute float tone;\n${HAZE}\n#include <lights_pars_begin>`)
      .replace('#include <shadowmap_pars_vertex>', '#include <shadowmap_pars_vertex>\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\nuniform highp sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];\n#endif')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${normal}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat thin = 1.;\n${move}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n${LIGHT}`)}`
    shader.fragmentShader = /* glsl */ `uniform sampler2D pictures;\nuniform float cut;\n${vary}
      void main() {
        vec4 leaf = texture2D(pictures, vUvs, ${sharp.toFixed(1)});
        float whole = clamp((leaf.a - 1.1 + .6 * vFade) / max(fwidth(leaf.a), .001) + .5, 0., 1.) * min(1., vFade * 4.); // leaves shrink to nothing as vFade goes to 0
        if (whole < cut) discard;
        vec3 tone = vTone;
        ${paint}
        gl_FragColor = vec4(mix(leaf.rgb * tone * vLight, vHaze.rgb, vHaze.a), whole > .9 ? vFar : whole);
      }`
  }
  material.customProgramCacheKey = () => `leafy ${key}`
}
