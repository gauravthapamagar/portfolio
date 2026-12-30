// What things are made of. Wood, brick, plaster, tiles and stone come from photos (scripts/ground.mjs). One small noise picture, made at start-up, wears them down and gives everything else its grain.
import * as THREE from 'three'
import { SUN, vec } from './air'
import { hash } from './terrain'

/** Written on every corner as `kind`. The three woods differ in the way their grain runs. */
export const KIND = { plain: 0, woodX: 1, woodY: 2, woodZ: 3, brick: 4, tile: 5, stone: 6, plaster: 7, cloth: 8, metal: 9, skin: 10, dhaka: 11, leather: 12, wall: 13, flag: 14, room: 15, rope: 16, paper: 17 }
export type Kind = Exclude<keyof typeof KIND, 'woodX' | 'woodY' | 'woodZ'> | 'wood'

/** Seconds, for everything that sways, flows or flickers. */
export const wind = { value: 0 }

/** `photo`: colours of rock, earth, meadow, wood, brick, plaster, tiles and dry stone wall, each 0.18 bright on average. `relief`: the same with snow after meadow, with the slope in red and green, height in blue and roughness in alpha. ground.ts fills them. */
export const photos = { photo: { value: null as THREE.Texture | null }, relief: { value: null as THREE.Texture | null } }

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

/** On the trekker, where two sides of the grain meet, a jump is not a ridge. */
const STEADY = 'rise *= min(1., 1.5 * length(across) / (length(rise) + 1e-7));'

/** Matte materials skip the reflected sky, so they get its colours here: light thrown back by the clouds from below, blue from above. */
export const skylight = (normal: string) => `mix(vec3(.17, .15, .13), vec3(.19, .225, .285), .5 + .5 * dot(${normal}, viewMatrix[1].xyz))`
export const SKYLIGHT = `#include <emissivemap_fragment>\n#ifdef LAMBERT\ntotalEmissiveRadiance += diffuseColor.rgb * ${skylight('normal')};\n#endif`

const PAINT = /* glsl */ `
  int k = int(vKind + .5);
  vec3 face = normalize(vFace), tone = diffuseColor.rgb;
  vec2 lean = vec2(0.), laid = vLay;
  float away = length(vViewPosition), close = 1. - smoothstep(5., 24., away);
  bool lit = max(vColor.r, max(vColor.g, vColor.b)) > 1.5;
  vec2 flat2 = lay(vAt, face);
  vec4 a = texture2D(grain, flat2 * .45), b = vec4(.5);
  bool wood = k >= 1 && k <= 3, solid = wood || k == 4 || k == 5 || k == 6 || k == 7 || k == 13;
  if (solid) {
    float layer = wood ? 3. : k == 4 ? 4. : k == 7 ? 5. : k == 5 ? 6. : k == 13 ? 7. : 0.;
    laid = k == 6 ? flat2 * .55 : vLay * (wood ? .55 : k == 7 ? .6 : k == 5 ? .52 : k == 13 ? .5 : .56);
    laid.y = -laid.y;
    vec3 pic = texture(photo, vec3(laid, layer), -.4).rgb / .18;
    vec4 r = vec4(.5, .5, .5, .8);
    if (away < 34.) r = mix(r, texture(relief, vec3(laid, k == 6 ? 0. : layer + 1.), -.4), smoothstep(34., 24., away)); // bumps are too small to see from further away
    float grey = dot(pic, vec3(.2126, .7152, .0722));
    lean = (r.rg * 2. - 1.) * vec2(1., -1.);
    rough = .35 + .62 * r.a;
    if (wood) { // old beams go grey and dry where the weather reaches them
      tone = mix(tone, vec3(dot(tone, vec3(.4))) * vec3(1.1, 1., .88) + .02, .4 + .4 * smoothstep(.4, .7, a.r)) * mix(vec3(grey), pic, .4) * 1.15;
      lean *= 1.3;
    } else if (k == 4) { // brick, sooty and damp in patches
      tone = mix(tone, vec3(dot(tone, vec3(.34))) * vec3(1.25, .95, .8), .55) * mix(vec3(grey), pic, .35) * (.62 + .5 * a.r);
      lean *= 1.4;
    } else if (k == 5) { // roof tiles
      tone = mix(tone, vec3(dot(tone, vec3(.34))) * vec3(1.3, .95, .78), .5) * mix(vec3(grey), pic, .25) * (.5 + .7 * a.r);
      tone = mix(tone, vec3(.1, .12, .045) * grey, smoothstep(.52, .72, a.a) * .6);
      lean *= 1.6;
    } else if (k == 7) { // limewash, worn through in places
      tone *= mix(vec3(1.), pic, .42) * (.74 + .36 * a.r);
      tone = mix(tone, tone * vec3(.72, .6, .5), smoothstep(.52, .72, a.a) * .6);
    } else { // stone, single or laid dry
      tone *= mix(vec3(grey), pic, .2) * (.62 + .7 * a.r);
      tone = mix(tone, vec3(.3, .29, .13) * grey, smoothstep(.56, .7, a.a) * .35);
      lean *= k == 6 ? .9 : 1.7;
      float snow = smoothstep(27., 32., vAt.y + a.r * 3.) * smoothstep(.45, .75, face.y + (a.a - .5) * .7 + (.5 - r.b) * .4);
      tone = mix(tone, vec3(.76, .81, .88), snow);
    }
    tone *= .55 + .9 * r.b;
  } else if (k != 15) b = texture2D(grain, flat2 * 2.3);
  if (k == 15) { // a room behind the pane: follow the eye through it to the wall it meets
    vec3 across = dFdx(-vViewPosition), down = dFdy(-vViewPosition), eye = normalize(-vViewPosition);
    vec2 u = dFdx(vLay), v = dFdy(vLay);
    float turn = sign(u.x * v.y - u.y * v.x), seed = fract(abs(vRoom.z)), tent = step(1.5, vRoom.z);
    vec3 ray = vec3(dot(eye, normalize((across * v.y - down * u.y) * turn)), dot(eye, normalize((down * u.x - across * v.x) * turn)), max(.05, abs(dot(eye, normalize(vNormal)))));
    vec3 from = vec3(vLay, 0.), room = vec3(vRoom.x * 1.7 + .1, vRoom.y + .3, 1.3 + seed * .7);
    vec3 far3 = vec3((sign(ray.x) * room.x - from.x) / ray.x, (sign(ray.y) * room.y - from.y) / ray.y, room.z / ray.z);
    float reach = min(far3.x, min(far3.y, far3.z));
    vec3 hit = from + ray * reach;
    tone = vColor.rgb;
    if (reach == far3.z) { // the back wall, with a shelf of pots and a hanging cloth
      float shelf = hit.y - (seed - .5) * .3, pot = floor(hit.x * 7.);
      tone *= 1. - .75 * step(abs(shelf), .025);
      tone *= 1. - .6 * step(0., shelf) * step(shelf, .07 + .12 * chance(vec2(pot, seed))) * step(abs(fract(hit.x * 7.) - .5), .34) * step(.35, chance(vec2(pot, seed * 7.)));
      vec2 rug = abs(hit.xy - vec2((.5 - seed) * room.x, -.32)) - vec2(.2, .17);
      tone = mix(tone, vec3(.42, .06, .04) * (.7 + .5 * step(.5, fract(hit.y * 16.))), step(max(rug.x, rug.y), 0.) * (1. - tent));
    } else if (reach == far3.y) tone *= vec3(.42, .3, .22) * (ray.y > 0. ? .55 + .45 * step(.3, fract(hit.z * 3.)) : 1.); // beams above, boards below
    else tone *= .8;
    vec3 lamp = vec3((seed - .5) * room.x * .9, room.y * .35, room.z * .55), gap = hit - lamp;
    float glow = 1. / (.22 + dot(gap, gap) * 1.5), wake = seed < .1 ? .12 : 1.;
    float flame = length(cross(lamp - from, normalize(ray)));
    tone *= vec3(1.25, .74, .36) * glow * 1.9 * wake + .03;
    tone += vec3(5., 2.5, .8) * smoothstep(.055, .025, flame) * wake + vec3(.9, .45, .15) * smoothstep(.45, .0, flame) * wake;
    if (tent < .5 && seed > .3) { // a thin curtain, drawn to one side
      float edge = vLay.x * (seed > .65 ? 1. : -1.) - vRoom.x * (.25 + .25 * seed);
      tone = mix(tone, vec3(.5, .3, .17) * (.72 + .28 * sin(vLay.x * 85. + sin(vLay.y * 7.))) * (.3 + wake * 1.3), smoothstep(-.012, .012, edge));
    }
    if (vRoom.z < 0.) { // a carved lattice in front
      vec2 bars = abs(fract(vec2(vLay.x + vLay.y, vLay.x - vLay.y) * 9.) - .5);
      float seen = smoothstep(.55, .2, fwidth(vLay.x) * 9.), bar = mix(.5, smoothstep(.27, .33, max(bars.x, bars.y)), seen);
      tone = mix(tone, vec3(.035, .02, .014), bar);
    }
    rough = .22;
    lit = true;
  } else if (k == 8) { // woven cloth
    float weave = sin(flat2.x * 1300.) * sin(flat2.y * 1300.) * (1. - smoothstep(1., 3., away));
    tone *= .76 + .4 * a.r + .1 * weave;
    high = a.r * .035 + b.r * .008 + weave * .0006;
    rough = .96;
  } else if (k == 14) { // a prayer flag, printed with rows of script inside a border
    vec2 q = vLay;
    float ink = step(.42, fract(-q.y * 21.)) * step(.42, texture2D(grain, vec2(q.x * 3.1, floor(-q.y * 21.) * .37)).g) * step(abs(q.x), .17);
    tone *= (.72 + .4 * a.r) * (1. - .5 * ink * close);
    rough = .96;
  } else if (k == 16) { // three strands, twisted
    float strand = abs(sin(vLay.y * 38. + vLay.x * 3.1416));
    tone *= .5 + .6 * strand * close + .3 * (1. - close) + .2 * b.g;
    high = strand * .006;
  } else if (k == 9) { // gilded metal
    tone *= .72 + .45 * a.r;
    rough = .26 + .4 * b.r;
    shine = .8;
    high = b.r * .004;
  } else if (k == 10) { // skin
    tone *= .9 + .16 * a.r;
    rough = .52;
    high = b.g * .0004;
    vec3 q = vAt - vec3(0., 1.7, .005); // the face, in metres from the middle of the head: skull() in Trekker.tsx shapes it round the same places
    if (q.y > -.13) {
      float s = abs(q.x), px = fwidth(q.y) + .0003, front = smoothstep(.025, .045, q.z);
      float hairs = texture2D(grain, vec2(q.x * 7. + q.z * 5., q.y * 1.6)).g, fuzz = texture2D(grain, q.xy * 6.).g;
      tone *= mix(vec3(1.), vec3(1.1, .9, .86), front * (exp(-pow(length(vec2(s - .044, q.y + .018)) / .02, 2.)) + exp(-pow(length(vec2(s, q.y + .026)) / .013, 2.))) * .8); // warmth in cheeks and nose
      tone *= 1. - .3 * front * exp(-pow(length(vec2((s - .03) * .8, q.y - .008)) / .014, 2.));
      tone *= mix(vec3(1.), vec3(.62, .6, .62), smoothstep(-.03, -.05, q.y) * smoothstep(.0, .03, q.z) * (.25 + .5 * fuzz) * .62); // shaved this morning, almost
      tone *= 1. - .55 * front * smoothstep(.0045, .001, length(vec2(s - .0078, (q.y + .0335) * 1.5))); // nostrils
      // Lips
      float m = q.y + .0535 - .09 * q.x * q.x * 40., mx = q.x / .0245, arc = max(0., 1. - mx * mx), mouth = front * smoothstep(px, -px, max(m - .0068 * arc * (1. - .3 * exp(-pow(q.x / .0045, 2.))), -m - .0088 * arc));
      tone = mix(tone, vec3(.34, .125, .1) * (.85 + .3 * fuzz), mouth * .72);
      tone *= 1. - .72 * front * smoothstep(.0011 + px, .0002, abs(m)) * smoothstep(1.1, .9, abs(mx));
      rough = mix(rough, .4, mouth);
      tone = mix(tone, vec3(.05, .032, .024), front * smoothstep(.35, .75, fuzz) * smoothstep(.0045, .001, abs(q.y + .0425 + s * .12)) * smoothstep(.028, .018, s) * .6); // thin moustache
      // Brows
      float bx = (s - .0335) / .0215, by = q.y - .0288 - .0042 * (1. - bx * bx) + .0012 * bx;
      tone = mix(tone, vec3(.022, .015, .012), front * smoothstep(px, -px, abs(by) - .0034 * (1. - .45 * smoothstep(-.2, 1., bx))) * smoothstep(1.08, .9, abs(bx)) * (.62 + .38 * hairs));
      tone = mix(tone, vec3(.05, .025, .016), front * smoothstep(.0021 + px, .0012, length(vec2(q.x - .0605, q.y + .021))) * .9); // the mole on the left cheek
      tone = mix(tone, vec3(.05, .032, .024), front * smoothstep(.3, .7, fuzz) * smoothstep(1., .5, length(vec2(q.x / .0095, (q.y + .0745) / .0045))) * .55); // a little hair under the lip
      // Eyes, open between two lids
      float ex = (s - .0315) / .0148, lid = max(0., 1. - ex * ex), ey = q.y - .0105 - (s - .0315) * .05, top = .0062 * lid, low = -.0044 * lid;
      float open = front * smoothstep(-px, px, min(top - ey, ey - low)) * step(.001, lid), iris = length(vec2(s - .0315, ey - .0008));
      vec3 eye = vec3(.5, .44, .4) * (.45 + .55 * smoothstep(top, top - .005, ey)) * (1. - .4 * ex * ex);
      eye = mix(eye, mix(vec3(.1, .045, .018), vec3(.03, .014, .008), smoothstep(.003, .0058, iris)), smoothstep(.0062, .0055, iris));
      eye = mix(eye, vec3(.004), smoothstep(.0031, .0025, iris));
      eye += .75 * smoothstep(.0014, .0005, length(vec2(q.x - sign(q.x) * .0315 - .0019, ey - .0026)));
      tone = mix(tone, eye, open);
      rough = mix(rough, .16, open);
      float edge = step(abs(ex), 1.12) * front;
      tone = mix(tone, vec3(.018, .012, .01), edge * smoothstep(.0013 + px, .0003, abs(ey - top - .0003)) * .92);
      tone *= 1. - edge * (.38 * smoothstep(.0012 + px, .0002, abs(ey - top - .0042)) + .3 * smoothstep(.001 + px, .0002, abs(ey - low + .0003)));
      // Black hair, short at the sides
      float cut = (hairs - .5) * .016, hair = max(smoothstep(.06, .072, q.y + cut), smoothstep(.02, .008, q.z - max(0., q.y) * .35 + cut) * smoothstep(-.066, -.046, q.y + cut));
      tone = mix(tone, vec3(.017, .013, .011) * (.6 + .9 * hairs), hair);
      rough = mix(rough, .5, hair);
      high += hair * hairs * .002;
    }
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
  const has = (k: number) => kinds.includes(k)
  return PAINT.replace(/k == (\d+)/g, (test, k) => (has(Number(k)) ? test : 'false')).replace('k >= 1 && k <= 3', (test) => (has(1) || has(2) || has(3) ? test : 'false'))
}

/** Turns the slope of a photo into bumps, along the directions the photo is laid in. */
const LEANS = /* glsl */ `
  if (dot(lean, lean) > 0.) {
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), p1 = cross(q1, normal), p0 = cross(normal, q0);
    vec2 u0 = dFdx(laid), u1 = dFdy(laid);
    vec3 t = p1 * u0.x + p0 * u1.x, w = p1 * u0.y + p0 * u1.y;
    float most = max(dot(t, t), dot(w, w));
    if (most > 0.) normal = normalize(normal + (t * lean.x + w * lean.y) * inversesqrt(most) * faceDirection);
  }`

/** Gives a standard material its surfaces. `bend` is vertex code that sets `moved`, in metres, and may turn `objectNormal`. */
export function surface(material: THREE.Material | null, key: string, kinds: number[], bend = '', uniforms: Record<string, THREE.IUniform> = {}) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, photos, { wind, grain: { value: grain.value } })
    const vary = 'varying vec3 vAt;\nvarying vec3 vFace;\nvarying float vKind;\nvarying vec2 vLay;\nvarying vec3 vRoom;'
    const own = Object.keys(uniforms).map((name) => `uniform highp ${name === 'cloth' ? 'sampler2D' : 'float'} ${name};`).join('\n')
    shader.vertexShader = `uniform float wind;\n${own}\nattribute vec3 push;\nattribute float kind;\nattribute vec2 laid;\n${vary}\n${shader.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${bend}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt = position; vFace = normal; vKind = kind; vLay = laid; vRoom = push;
      #ifdef USE_INSTANCING
        if (kind < 13.5) vLay += vec2(.37, .61) * float(gl_InstanceID); // no two planks alike
      #endif
      ${bend && 'transformed += moved;'}`)}`
    shader.fragmentShader = `precision highp sampler2DArray;\nuniform sampler2DArray photo, relief;\n${vary}\n${SHARED}\n${shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${only(kinds)}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = min(roughness, rough);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(metalness, shine);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${LEANS}\n${kinds.includes(10) ? BUMPS.replace(/(vec2 rise = .*)/, `$1\n${STEADY}`) : BUMPS}`)
      .replace('#include <emissivemap_fragment>', `${SKYLIGHT}\nif (k == 14 || vRoom.x < -.5) totalEmissiveRadiance += tone * vec3(.75, .54, .38) * max(0., .15 - dot(face, ${vec(SUN)})); // thin cloth lets the sun through\nif (lit) { totalEmissiveRadiance = k == 15 ? tone : vColor.rgb * (.72 + .4 * a.r); diffuseColor.rgb = vec3(0.); }`)}`
  }
  material.customProgramCacheKey = () => `${key} ${kinds}`
}
