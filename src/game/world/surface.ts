// What things are made of. One small noise picture, made at start-up, gives every surface its grain, so nothing extra is downloaded.
import * as THREE from 'three'
import { hash } from './terrain'

/** Written on every corner as `kind`. The three woods differ in the way their grain runs. */
export const KIND = { plain: 0, woodX: 1, woodY: 2, woodZ: 3, brick: 4, tile: 5, stone: 6, plaster: 7, cloth: 8, metal: 9, skin: 10, dhaka: 11, leather: 12, paper: 17 }
export type Kind = Exclude<keyof typeof KIND, 'woodX' | 'woodY' | 'woodZ'> | 'wood'

/** Seconds, for everything that sways, flows or flickers. */
export const wind = { value: 0 }

const SIDE = 128
/** Red: soft clouds. Green: fine grain. Blue: cracks between cells. Alpha: clouds again, elsewhere. Repeats without a seam. */
function makeGrain() {
  const data = new Uint8Array(SIDE * SIDE * 4)
  const wrap = (n: number, size: number) => ((n % size) + size) % size
  const at = (x: number, y: number, size: number, seed: number) => {
    const fx = (x / SIDE) * size, fy = (y / SIDE) * size, i = Math.floor(fx), j = Math.floor(fy), f = fx - i, g = fy - j
    const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a: number, b: number) => hash(wrap(i + a, size) + seed * 17, wrap(j + b, size) + seed)
    return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v
  }
  const clouds = (x: number, y: number, seed: number) => at(x, y, 4, seed) * 0.42 + at(x, y, 8, seed + 1) * 0.28 + at(x, y, 16, seed + 2) * 0.18 + at(x, y, 32, seed + 3) * 0.12
  const cells = 9, dots = Array.from({ length: cells * cells }, (_, k) => [hash(k, 201), hash(k, 202)])
  const cracks = (x: number, y: number) => {
    const fx = (x / SIDE) * cells, fy = (y / SIDE) * cells
    let one = 9, two = 9
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const i = Math.floor(fx) + a, j = Math.floor(fy) + b, [dx, dy] = dots[wrap(j, cells) * cells + wrap(i, cells)]
      const d = Math.hypot(i + dx - fx, j + dy - fy)
      if (d < one) { two = one; one = d } else if (d < two) two = d
    }
    return Math.min(1, (two - one) * 2.2)
  }
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) data.set([clouds(x, y, 3) * 255, (at(x, y, 64, 9) * 0.6 + hash(x, y) * 0.4) * 255, cracks(x, y) * 255, clouds(x, y, 23) * 255], (y * SIDE + x) * 4)
  const texture = new THREE.DataTexture(data, SIDE, SIDE)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
let made: THREE.DataTexture | undefined
export const grain = { get value() { return (made ??= makeGrain()) } }

export const SHARED = /* glsl */ `
  uniform sampler2D grain;
  uniform float wind;
  float high = 0., rough = .92, shine = 0.;
  // Lays a point flat on the side it faces, so the grain is never stretched
  vec2 lay(vec3 p, vec3 n) { vec3 a = abs(n); return a.y > max(a.x, a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; }
  float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`

/** Turns `high`, a height in metres, into real bumps that catch the light. */
export const BUMPS = /* glsl */ `
  { vec3 across = dFdx(-vViewPosition), down = dFdy(-vViewPosition), r1 = cross(down, normal), r2 = cross(normal, across);
    float area = dot(across, r1) * faceDirection;
    vec2 rise = vec2(dFdx(high), dFdy(high));
    normal = normalize(abs(area) * normal - sign(area) * (rise.x * r1 + rise.y * r2)); }`

/** Matte materials skip the reflected sky, so they get its colours here: light thrown back by the clouds from below, blue from above. */
export const skylight = (normal: string) => `mix(vec3(.17, .15, .13), vec3(.19, .225, .285), .5 + .5 * dot(${normal}, viewMatrix[1].xyz))`
export const SKYLIGHT = `#include <emissivemap_fragment>\n#ifdef LAMBERT\ntotalEmissiveRadiance += diffuseColor.rgb * ${skylight('normal')};\n#endif`

const PAINT = /* glsl */ `
  int k = int(vKind + .5);
  vec3 face = normalize(vFace), tone = diffuseColor.rgb;
  float away = length(vViewPosition), close = 1. - smoothstep(5., 24., away);
  bool lit = max(vColor.r, max(vColor.g, vColor.b)) > 1.5;
  vec2 flat2 = lay(vAt, face), wall = vec2(dot(vAt.xz, normalize(vec2(-face.z, face.x) + 1e-5)), vAt.y / max(.35, length(face.xz)));
  if (abs(face.y) > .95) wall = vAt.xz;
  vec2 first = flat2 * .45, second = flat2 * 2.3;
  if (k >= 1 && k <= 3) { vec3 p = vAt * 1.6; p[k - 1] *= .06; first = lay(p, face); second = first * 3.7; }
  vec4 a = texture2D(grain, first), b = texture2D(grain, second);
  if (k <= 3 && k > 0) { // wood
    tone *= .5 + .62 * a.r + .42 * b.g;
    tone = mix(tone, tone * .35, smoothstep(.42, .3, b.r) * .7);
    high = (a.r * .5 + b.r * .5) * .022;
    rough = .78;
  } else if (k == 4) { // brick, half a brick over in every other row
    vec2 size = vec2(.26, .09), q = wall / size;
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 f = fract(q), edge = min(f, 1. - f) * size;
    float joint = 1. - smoothstep(.004, .013, min(edge.x, edge.y)), seen = 1. - smoothstep(.25, .8, fwidth(q.y));
    float own = chance(floor(q));
    tone = mix(tone, vec3(dot(tone, vec3(.34))), .3) * (.5 + .4 * a.r + mix(.2, own * .5, seen));
    tone = mix(tone, vec3(.42, .33, .28) * (.8 + .4 * b.r), joint * seen * .85);
    high = ((1. - joint) * .01 + b.r * .006) * seen;
  } else if (k == 5) { // roof tiles in overlapping rows
    vec2 size = vec2(.2, .24), q = wall / size;
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 f = fract(q);
    float seen = (1. - smoothstep(.25, .8, fwidth(q.y))) * step(-.05, face.y), own = chance(floor(q));
    tone *= .74 + .3 * a.r + mix(.2, own * .5, seen);
    tone *= 1. - seen * (.62 * smoothstep(.72, 1., f.y) + .4 * smoothstep(.1, 0., min(f.x, 1. - f.x)));
    tone = mix(tone, vec3(.17, .2, .08), smoothstep(.55, .75, a.a) * .5);
    high = seen * (sin(3.1416 * f.x) * .02 + (1. - f.y) * .03) + b.r * .006;
    rough = .85;
  } else if (k == 6) { // stone, with lichen
    tone *= .5 + .75 * a.r + .28 * b.g;
    tone *= mix(1., .55 + .45 * smoothstep(0., .1, a.b), smoothstep(.5, .7, b.a) * .8);
    tone = mix(tone, vec3(.45, .43, .2), smoothstep(.56, .7, a.a) * .4);
    high = a.r * .09 + b.r * .03 + b.g * .004;
  } else if (k == 7) { // limewashed plaster
    tone *= .74 + .36 * a.r + .1 * b.g;
    tone = mix(tone, tone * vec3(.68, .56, .47), smoothstep(.52, .72, a.a) * .6);
    high = a.r * .02 + b.r * .006;
  } else if (k == 8) { // woven cloth
    float weave = sin(flat2.x * 420.) * sin(flat2.y * 420.) * (1. - smoothstep(2.5, 8., away));
    tone *= .76 + .4 * a.r + .1 * weave;
    high = a.r * .035 + b.r * .008 + weave * .0006;
    rough = .96;
  } else if (k == 9) { // gilded metal
    tone *= .72 + .45 * a.r;
    rough = .26 + .4 * b.r;
    shine = .8;
    high = b.r * .004;
  } else if (k == 10) { // skin
    tone *= .9 + .16 * a.r;
    rough = .56;
    high = b.g * .0005;
  } else if (k == 11) { // Dhaka weave: rows of small stepped diamonds
    float turn = atan(vAt.z, vAt.x) * 5.1;
    vec2 q = vec2(turn, vAt.y * 25.), f = abs(fract(q + vec2(.5 * mod(floor(q.y), 2.), 0.)) - .5);
    float d = floor((f.x + f.y) * 12.) / 12.;
    vec3 row = mod(floor(q.y), 3.) < 1. ? vec3(.85, .62, .12) : mod(floor(q.y), 3.) < 2. ? vec3(.86, .82, .74) : vec3(.05, .24, .16);
    float seen = 1. - smoothstep(.3, .9, fwidth(q.y));
    tone = mix(tone, row, step(d, .26) * seen * .92);
    tone = mix(tone, vec3(.03, .02, .04), step(d, .09) * seen);
    tone *= .82 + .3 * b.g;
    high = b.g * .0025;
  } else if (k == 12) { // leather and webbing
    tone *= .7 + .5 * a.r + .16 * b.g;
    high = b.r * .004;
    rough = .6;
  } else if (k == 17) { // old paper
    tone *= .72 + .42 * a.r + .1 * b.g;
    high = a.r * .008;
  }
  if (!lit) diffuseColor.rgb = tone;
  high *= close;`

/** Which surfaces a shape uses. */
export const kindsOf = (g: THREE.BufferGeometry) => [...new Set(g.getAttribute('kind').array as Float32Array)].sort((a, b) => a - b)
/** Graphics cards run every branch for every pixel here, so each shader keeps only the surfaces its shape uses. */
const only = (kinds: number[]) => {
  const has = (k: number) => kinds.includes(k), wood = has(1) || has(2) || has(3)
  return PAINT.replace(/k == (\d+)/g, (test, k) => (has(Number(k)) ? test : 'false'))
    .replace('k >= 1 && k <= 3', wood ? 'k >= 1 && k <= 3' : 'false').replace('k <= 3 && k > 0', wood ? 'k <= 3 && k > 0' : 'false')
}

/** Gives a standard material its surfaces. `move` is vertex code that may change `transformed`. */
export function surface(material: THREE.Material | null, key: string, kinds: number[], move = '', uniforms: Record<string, THREE.IUniform> = {}) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { wind, grain: { value: grain.value } })
    const vary = 'varying vec3 vAt;\nvarying vec3 vFace;\nvarying float vKind;'
    shader.vertexShader = `uniform float wind;\n${Object.keys(uniforms).map((name) => `uniform float ${name};`).join('\n')}\nattribute vec3 push;\nattribute float kind;\n${vary}\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt = position; vFace = normal; vKind = kind;
      ${move}`)}`
    shader.fragmentShader = `${vary}\n${SHARED}\n${shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${only(kinds)}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(roughness, rough);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(metalness, shine);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BUMPS}`)
      .replace('#include <emissivemap_fragment>', `${SKYLIGHT}\nif (lit) { totalEmissiveRadiance = vColor.rgb * (.72 + .4 * a.r); diffuseColor.rgb = vec3(0.); }`)}`
  }
  material.customProgramCacheKey = () => `${key} ${kinds}`
}
