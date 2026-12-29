// Rock, earth, meadow and snow, painted from photos. Used by the mountain, its boulders and the far peaks.
import * as THREE from 'three'
import { phone } from '../state/quality'
import { SUN, vec } from './air'
import { SKYLIGHT, grain } from './surface'
import peaksLaptop from './photos/peaks-laptop.webp'
import peaksPhone from './photos/peaks-phone.webp'
import photoLaptop from './photos/photo-laptop.webp'
import photoPhone from './photos/photo-phone.webp'
import reliefLaptop from './photos/relief-laptop.webp'
import reliefPhone from './photos/relief-phone.webp'

/** Two pictures from scripts/ground.mjs and one from scripts/peaks.mjs. */
export const pictures = () => (phone() ? [photoPhone.src, reliefPhone.src, peaksPhone.src] : [photoLaptop.src, reliefLaptop.src, peaksLaptop.src])

/** `photo`: colours of rock, earth and meadow, each 0.18 bright on average. `relief`: rock, earth, meadow and snow, with the slope in red and green, height in blue and roughness in alpha. */
const uniforms = { photo: { value: null as THREE.Texture | null }, relief: { value: null as THREE.Texture | null }, grain: { get value() { return grain.value } } }

/** The far ranges seen from above: which way each point leans in red and green, height in blue, and in alpha how deep it lies in a gully. */
const ranges = { value: null as THREE.DataTexture | null }

function pixels(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(image, 0, 0)
  return new Uint8Array(pen.getImageData(0, 0, canvas.width, canvas.height).data.buffer)
}
/** Four grey pictures side by side become the four channels of one. */
function pack(image: HTMLImageElement) {
  const side = image.naturalWidth / 4, high = image.naturalHeight, from = pixels(image), to = new Uint8Array(side * high * 4)
  for (let y = 0; y < high; y++) for (let c = 0; c < 4; c++) for (let x = 0, a = (y * side * 4 + c * side) * 4, b = y * side * 4 + c; x < side; x++) to[b + x * 4] = from[a + x * 4]
  return to
}
function layers(data: Uint8Array<ArrayBuffer>, side: number, count: number) {
  const texture = new THREE.DataArrayTexture(data, side, side, count)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
/** Hands the loaded pictures to every material below. Call it before the first frame. */
export function unpack([photo, relief, far]: HTMLImageElement[]) {
  if (uniforms.photo.value) return
  uniforms.photo.value = layers(pixels(photo), photo.naturalWidth, 3)
  uniforms.photo.value.colorSpace = THREE.SRGBColorSpace
  uniforms.relief.value = layers(pack(relief), relief.naturalWidth / 4, 4)
  uniforms.relief.value.minFilter = THREE.LinearMipmapNearestFilter // half the reads, and nobody sees the steps in slopes
  ranges.value = new THREE.DataTexture(pack(far), far.naturalHeight, far.naturalHeight)
  Object.assign(ranges.value, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true })
}
const ACROSS = 720, LOW = -18, HIGH = 90 // metres, as in scripts/peaks.mjs
/** Height of the far ranges. */
export function peakAt(x: number, z: number) {
  const { data, width } = ranges.value!.image as { data: Uint8Array; width: number }
  const u = (x / ACROSS + 0.5) * width - 0.5, v = (z / ACROSS + 0.5) * width - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j
  const at = (a: number, b: number) => data[((j + b) * width + i + a) * 4 + 2]
  return LOW + (((at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g) / 255) * (HIGH - LOW)
}

/** Greens of the meadow and the straw higher up. Grass.tsx uses the same, so the blades grow out of the ground. */
export const MEADOW = { dark: [0.05, 0.088, 0.032], lush: [0.125, 0.17, 0.046], dry: [0.158, 0.138, 0.078], from: 13, to: 29 }
const list = (n: number[]) => `vec3(${n.map((v) => v.toFixed(4)).join()})`

const LOOK = /* glsl */ `
  precision highp sampler2DArray;
  uniform sampler2DArray photo, relief;
  uniform sampler2D grain;
  // Lays a point flat on the side it faces, so no picture is stretched
  vec2 lay(vec3 p, vec3 n) { vec3 a = abs(n); return a.y > max(a.x, a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; }
  vec3 stand(vec2 v, vec3 n) { vec3 a = abs(n); return a.y > max(a.x, a.z) ? vec3(v.x, 0., v.y) : a.x > a.z ? vec3(0., v.y, v.x) : vec3(v, 0.); }
  vec4 look(sampler2DArray from, float layer, vec3 p, vec3 n, float often) { return texture(from, vec3(lay(p, n) * often, layer), -.4); }
  // Which way the bumps lean, in the world
  vec3 lean(vec4 r, vec3 n) { return stand((r.rg * 2. - 1.) * vec2(1., -1.), n); }
  // Bare rock, at its real size and once more four times larger, so the picture never shows its edges. "near": how much of the small one can be seen
  void rock(vec3 p, inout vec3 n, float patch1, float strength, float near, vec3 side, out vec3 tone, out vec4 r) {
    vec4 big = look(relief, 0., p.zyx, side.zyx, .083);
    vec3 both = vec3(.18);
    r = vec4(.5, .5, .5, .8);
    if (near < 1.) both = look(photo, 0., p.zyx, side.zyx, .083).rgb;
    if (near > 0.) {
      r = mix(r, look(relief, 0., p, side, .36), near);
      both = mix(both, look(photo, 0., p, side, .36).rgb, near);
    }
    tone = mix(vec3(dot(both, vec3(.2126, .7152, .0722))), both, .22) * mix(vec3(.74, .79, .84), vec3(1.12, 1.1, 1.02), patch1);
    tone *= .3 + 1.4 * big.b; // hollows are darker
    n = normalize(n + (lean(r, side) * .8 + lean(big, side.zyx).zyx * 1.1) * strength);
    r.b = r.b * .5 + big.b * .5;
  }`

/** Sunlight thrown back by wet stone, ice and polish. Matte light is worked out by three; this adds the rest. */
const SHEEN = /* glsl */ `
  { vec3 sunny = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.02)), eye = normalize(vViewPosition);
    float tight = mix(110., 5., rough), edge = pow(1. - max(dot(normal, eye), 0.), 5.);
    outgoingLight += sunny * pow(max(dot(normal, normalize(eye + (viewMatrix * vec4(${vec(SUN)}, 0.)).xyz)), 0.), tight) * (tight + 8.) * .005 * (1. - rough * .8);
    outgoingLight += vec3(.55, .66, .8) * (.03 + .5 * edge) * wet; }
  #include <opaque_fragment>`
const END = (shader: string) => shader
  .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(n, 0.)).xyz);')
  .replace('#include <emissivemap_fragment>', SKYLIGHT)
  .replace('#include <opaque_fragment>', SHEEN)

const START = /* glsl */ `
  vec3 face = normalize(vFace), n = face, tone = vec3(0.), cut = normalize(cross(dFdx(vAt), dFdy(vAt))); // cut: the true side of the shape, which decides where a picture lies
  if (dot(cut, face) < 0.) cut = -cut;
  vec4 a = texture2D(grain, vAt.xz * .06), b = texture2D(grain, vAt.xz * .41);
  float away = length(vViewPosition), near = smoothstep(30., 20., away), y = vAt.y, rough = .95, wet = smoothstep(.4, -1.7, y + (b.r - .5) * 1.6) * smoothstep(9., 5., abs(vAt.x - 18.)) * step(14., vAt.z);`

/** `tracks(p)`: how deep a boot has pressed the snow, 0 to 1. `p`: metres to the side and metres along the trail. Three people have walked here. */
const TRACKS = /* glsl */ `
  float boots(vec2 p, float middle, float shift) {
    float at = p.y / .68 + shift, k = floor(at), odd = mod(k, 2.) * 2. - 1., any = fract(sin(k * 12.9 + shift * 78.2) * 43758.5);
    vec2 d = vec2(p.x - middle - .3 * sin(p.y * .45 + shift * 9.) - odd * (.13 + any * .05), (fract(at) - .5 + (any - .5) * .2) * .68);
    return smoothstep(1.25, .1, length(d / vec2(.085, .19))); // a soft bowl: a flat bottom shows as a ring
  }
  float tracks(vec2 p) { return max(boots(p, -.38, .1), max(boots(p, .06, .45), boots(p, .46, .8))); }`

const VARY = 'varying vec3 vAt;\nvarying vec3 vFace;'
/** The mountain itself: each surface fades raggedly into the next, highest bumps first. */
export function ground(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = `attribute vec4 trail;\n${VARY}\nvarying vec4 vTrail;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vFace = normal; vTrail = trail;')}`
    shader.fragmentShader = `${VARY}\nvarying vec4 vTrail;\n${TRACKS}\n${LOOK}\n${END(shader.fragmentShader)
      .replace('#include <color_fragment>', /* glsl */ `${START}
        float ragged = (a.r - .5) * .7 + (b.r - .5) * .9, up = face.y, patch2 = vTrail.y;
        float bare = max(smoothstep(.84, .62, up + ragged * .2), smoothstep(22., 29., y + patch2 * 5. + ragged * 7.) * .75);
        vec4 r = vec4(.5);
        vec3 stone = vec3(0.), rocky = face;
        float level = y + patch2 * 7. + ragged * 5., snow = smoothstep(26., 33., level) * smoothstep(.36, .62, up + ragged * .2);
        bool buried = snow > .97; // nothing below deep snow is worked out
        if (bare > .01 && !buried) {
          rock(vAt, rocky, a.a, 1., near, cut + (b.rar - .5) * .3, stone, r);
          bare = smoothstep(.3, .7, bare + (r.b - .5) * .7 * (1. - abs(bare * 2. - 1.)));
        }
        if (bare < .99 && !buried) {
          bool gorge = abs(vAt.x - 18.) < 5. && vAt.z > 24.;
          float worn = gorge ? 0. : smoothstep(2.5, .75, vTrail.x + ragged * .8);
          vec4 blades = vec4(.5);
          if (near > 0. && worn < .85) blades = mix(blades, look(relief, 2., vAt, face, .5), near);
          vec3 grass = mix(${list(MEADOW.dark)}, ${list(MEADOW.lush)}, smoothstep(.2, .65, patch2 + ragged * .5));
          float straw = smoothstep(${MEADOW.from.toFixed(1)}, ${MEADOW.to.toFixed(1)}, y + patch2 * 8. + ragged * 6.) * .85;
          grass = mix(grass, ${list(MEADOW.dry)}, straw);
          // The path: packed earth and small stones, trodden wide in one place and narrow in the next
          vec3 soil = vec3(.204, .16, .116) * (.8 + .4 * a.a);
          grass = mix(grass, soil * .85, smoothstep(.05, .6, worn) * .75); // thin, dusty grass beside it
          tone = grass * (.75 + .5 * blades.b);
          if (worn < .85) tone *= mix(vec3(1.), look(photo, 2., vAt, face, .5).rgb * vec3(3.2, 4.2, 11.), .55);
          n = normalize(face + lean(blades, face) * .55);
          if (worn > .1) {
            vec4 e = vec4(.5, .5, .5, .8);
            if (near > 0.) e = mix(e, look(relief, 1., vAt, face, .43), near);
            float path = smoothstep(.34, .66, worn + (e.b - .5) * .3 - (blades.b - .5) * .3);
            vec3 dirt = look(photo, 1., vAt, face, .43).rgb / .18;
            dirt = mix(vec3(dot(dirt, vec3(.3, .5, .2))), dirt, .6) * soil * 1.25;
            dirt *= mix(1., .82, smoothstep(.9, .2, vTrail.x + ragged * .5)); // the middle is trodden hard
            tone = mix(tone, dirt, path);
            n = normalize(mix(n, face + lean(e, face) * mix(.8, .5, smoothstep(.9, .3, vTrail.x)), path));
            rough = mix(rough, .6 + .4 * e.a, path);
            r.b = mix(r.b, e.b, path);
          }
        }
        tone = mix(tone, stone, bare);
        n = normalize(mix(n, rocky, bare));
        rough = mix(rough, .45 + .5 * r.a, bare);
        // Snow: deep on open ground near the top, and lower down only on ledges and in cracks
        snow = max(snow, smoothstep(17., 27., level) * bare * smoothstep(.5, .74, n.y + (.5 - r.b) * .3 + ragged * .12));
        if (snow > .01) {
          vec4 s = vec4(.5), drift = look(relief, 3., vAt, face, .07);
          if (near > 0.) s = mix(s, look(relief, 3., vAt, face, .4), near);
          snow = smoothstep(.25, .75, snow + (s.b - r.b) * .35);
          float trodden = smoothstep(1.5, .75, vTrail.x + ragged * .5) * (1. - bare), deep = smoothstep(27., 32., y);
          snow *= mix(1., .62, trodden * (1. - deep)); // lower down the path shows through
          tone = mix(tone, vec3(.72, .77, .85) * (.86 + .16 * drift.b + .08 * s.b), snow);
          n = normalize(mix(n, face + lean(s, face) * .5 + lean(drift, face) * .9, snow));
          rough = mix(rough, .4 + .4 * s.a, snow);
          // Near the top the path is packed snow with boot tracks, a little darker and bluer than the soft banks beside it
          float pressed = min(1., trodden * deep * snow * 3.), down = pressed * near > .01 ? tracks(vTrail.zw) * pressed * near : 0., high = -down * .06;
          tone *= mix(vec3(1.), vec3(.5, .6, .76), pressed * (.62 + .3 * s.b)) * (1. - vec3(.62, .52, .36) * down);
          vec3 dx = dFdx(vAt), dy = dFdy(vAt), r1 = cross(dy, n), r2 = cross(n, dx);
          float area = dot(dx, r1);
          n = normalize(abs(area) * n - sign(area) * (dFdx(high) * r1 + dFdy(high) * r2));
        }
        tone *= mix(1., .42, wet);
        rough = mix(rough, .16 + .3 * r.b, wet);
        diffuseColor.rgb = tone;`)
      // Mist gathers where the slopes sink into the clouds
      .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.8, .84, .9), smoothstep(.5, -5.5, vAt.y + (a.r - .5) * 6. + (b.r - .5) * 2.) * mix(.8, .25, wet));')}`
  }
  material.customProgramCacheKey = () => 'ground'
}

/** Loose boulders: the same rock, with moss low on the mountain, snow on their tops higher up, and wet by the river. Their colours only say how light each one is. */
export function boulders(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = `${VARY}\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (instanceMatrix * vec4(position, 1.)).xyz; vFace = mat3(instanceMatrix) * normal;')}`
    shader.fragmentShader = `${VARY}\n${LOOK}\n${END(shader.fragmentShader)
      .replace('#include <color_fragment>', /* glsl */ `${START}
        vec4 r;
        rock(vAt, n, a.a, .9, near, cut + (b.rar - .5) * .3, tone, r);
        tone *= vColor.g * 3.4;
        float moss = smoothstep(.25, .8, face.y + (b.a - .5) * 1.4) * smoothstep(20., 12., y) * smoothstep(.62, .4, r.b);
        tone = mix(tone, vec3(.075, .1, .03), moss * .7 * (1. - wet));
        rough = .45 + .5 * r.a;
        float snow = smoothstep(15., 24., y + (a.r - .5) * 6.) * smoothstep(.35, .62, n.y + (b.r - .5) * .3);
        tone = mix(tone, vec3(.84, .88, .94), snow);
        n = normalize(mix(n, face, snow * .7));
        tone *= mix(1., .4, wet);
        rough = mix(rough, .14 + .3 * r.b, wet);
        diffuseColor.rgb = tone;`)}`
  }
  material.customProgramCacheKey = () => 'boulders'
}

/** The far mountains: dark broken rock on the steep sides, snow everywhere it can lie. */
export function peaks(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { ranges })
    shader.vertexShader = `${VARY}\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vFace = normal;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvMist.a *= mix(1., .7, smoothstep(5., 40., position.y)); // thinner air up high')}`
    shader.fragmentShader = `uniform sampler2D ranges;\n${VARY}\n${LOOK}\n${END(shader.fragmentShader)
      .replace('#include <color_fragment>', /* glsl */ `
        vec4 far = texture2D(ranges, vAt.xz / ${ACROSS.toFixed(1)} + .5);
        vec2 slope = (far.rg - .5) * 2.;
        vec3 face = vec3(slope.x, sqrt(max(.02, 1. - dot(slope, slope))), slope.y);
        vec4 small = look(relief, 0., vAt, face, .047);
        vec3 n = normalize(face + lean(small, face) * 1.1);
        float rough = .9, wet = 0., gully = far.a - .5;
        // Snow fills the gullies and lies on gentle slopes. Wind and sun keep the ridges and the steep walls bare
        float snow = smoothstep(.52, .66, face.y + gully * 1.1 + (.5 - small.b) * .8) * smoothstep(-10., 12., vAt.y + small.b * 14.);
        snow = max(snow, smoothstep(.1, .2, gully + (.5 - small.b) * .3) * .9);
        diffuseColor.rgb = mix(vec3(.105, .092, .09) * (.4 + small.b * 1.2), vec3(.86, .89, .95), snow);
        n = normalize(mix(n, face, snow * .6));
        // The air pales light and shade this far away, so they start stronger: warm towards the sun, blue away from it
        diffuseColor.rgb *= mix(vec3(.5, .62, .88), vec3(1.1, .97, .8), smoothstep(-.15, .5, dot(n, ${vec(SUN)})));`)}`
  }
  material.customProgramCacheKey = () => 'peaks'
}
