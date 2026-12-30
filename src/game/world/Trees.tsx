'use client'
// Pines and rhododendron: leaf cards near the camera, flat pictures of the same trees further away.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { LEVELS, phone } from '../state/quality'
import { useGame } from '../state/store'
import { cut, cutOut, leafy, pictures, scale, uvIn } from './leaves'
import { hash } from './terrain'

export type Spot = { x: number; y: number; z: number; size: number; turn: number }
const { sin, cos, PI } = Math

/** Collects corners. `sway`: how far out on the branch (0 to 1), the way the branch points, and how much the leaf flutters, plus 2 if nobody sees it from the other side of the tree. `tone`: how much light gets this deep into the tree. */
function shape() {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], sway: number[] = [], tone: number[] = [], index: number[] = []
  const face = new THREE.Vector3()
  return {
    corner(p: number[], n: number[], at: number[], s: number[], t: number) { position.push(...p); normal.push(...face.set(n[0], n[1], n[2]).normalize().toArray()); uv.push(...at); sway.push(...s); tone.push(t); return tone.length - 1 },
    quad(a: number, b: number, c: number, d: number) { index.push(a, b, c, b, d, c) },
    triangle(...corners: [number, number, number]) { index.push(...corners) },
    done() {
      const g = new THREE.BufferGeometry()
      for (const [name, list, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['sway', sway, 3], ['tone', tone, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size))
      g.setIndex(index)
      return g
    },
  }
}
type Shape = ReturnType<typeof shape>

/** A tapering round piece of wood from `a` to `b`. Its 0.58 makes it the first to give way to the flat picture, so no bare trunk is left. */
function limb(s: Shape, a: number[], b: number[], ra: number, rb: number, sides: number) {
  const rows = [[a, ra, 0], [b, rb, 1]].map(([p, r, v]) => Array.from({ length: sides + 1 }, (_, k) => {
    const t = (k / sides) * PI * 2, [x, y, z] = p as number[]
    return s.corner([x + cos(t) * (r as number), y, z + sin(t) * (r as number)], [cos(t), 0.1, sin(t)], uvIn('bark', k / sides, v as number), [0, 0.58, 0], 0.75)
  }))
  for (let k = 0; k < sides; k++) s.quad(rows[0][k], rows[0][k + 1], rows[1][k], rows[1][k + 1])
}

/** Metres from the ground to the tip of a pine, and to the edge of its lowest boughs, at size 1. */
const HIGH = 5.4, WIDE = 1.12
/** Narrow and uneven, like a tree that fights for light: whorls of drooping boughs, some short, some missing. */
function pine() {
  const s = shape(), tiers = 14, along = 3
  limb(s, [0, -0.3, 0], [0, HIGH * 0.88, 0], 0.13, 0.012, 6)
  let n = 0
  const r = () => hash(n++, 501)
  for (let tier = 0; tier < tiers; tier++) {
    const up = (tier + 0.2) / tiers, y0 = 0.75 + up ** 0.93 * (HIGH - 1), boughs = Math.round(5.4 - up * 0.9), start = r() * 6.3
    for (let k = 0; k < boughs; k++) {
      const long = (WIDE * (1 - up) ** 0.72 + 0.16) * (0.66 + r() * 0.46) * (tier === 0 ? 0.8 : 1), turn = start + ((k + (r() - 0.5) * 0.5) / boughs) * PI * 2
      const rise = 0.28 + up * 0.55 - r() * 0.25, y = y0 + (r() - 0.5) * 0.24, wide = long * 0.44 + 0.08, fold = 0.5 + r() * 0.35, bend = (r() - 0.5) * 0.5 * long
      const ox = cos(turn), oz = sin(turn), rows: number[][] = []
      for (let row = 0; row <= along; row++) {
        const t = row / along, out = long * t * 0.96, high = y + long * (rise * t - 1.05 * t * t)
        rows.push([-1, 0, 1].map((side) => s.corner(
          [ox * out - oz * (side * wide + bend * t * t), high - (side ? wide * fold * (0.7 + t * 0.5) : 0), oz * out + ox * (side * wide + bend * t * t)],
          [ox * (0.5 + t * 0.5) - oz * side * 0.4, 0.62, oz * (0.5 + t * 0.5) + ox * side * 0.4],
          uvIn('pine', 0.5 + side * 0.5, t), [t, turn, Math.abs(side) * 0.5 + t * 0.5 + (up < 0.5 ? 2 : 0)], 0.4 + 0.6 * Math.min(1, t * 0.75 + (side ? 0.35 : 0)) * (0.75 + up * 0.25))))
      }
      for (let row = 0; row < along; row++) for (const h of [0, 1]) s.quad(rows[row][h], rows[row][h + 1], rows[row + 1][h], rows[row + 1][h + 1])
    }
  }
  for (let k = 0; k < 2; k++) { // the tip
    const x = cos(k * 1.57) * 0.17, z = sin(k * 1.57) * 0.17
    const [a, b, c, d] = [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([side, t]) => s.corner([x * side, HIGH * (0.86 + t * 0.14), z * side], [x * side * 4, 0.6, z * side * 4], uvIn('pine', 0.5 + side * 0.3, 0.2 + t * 0.8), [0, 0, 0], 1))
    s.quad(a, b, c, d)
  }
  return s.done()
}
/** What the sun sees of a pine: a few closed cones, slimmer than the boughs, so the sun still reaches the needles outside. */
function pineShade() {
  const s = shape()
  for (const [y, h, r] of [[0.6, 1.9, 0.8], [1.8, 1.8, 0.62], [3.1, 2.1, 0.42]]) {
    const top = s.corner([0, y + h, 0], [0, 1, 0], [0, 0], [0, 0, 0], 1)
    const ring = Array.from({ length: 6 }, (_, k) => s.corner([cos(k * 1.05 + y) * r * (k % 2 ? 1.15 : 0.8), y, sin(k * 1.05 + y) * r * (k % 2 ? 1.15 : 0.8)], [0, 1, 0], [0, 0], [0, 0, 0], 1))
    for (let k = 0; k < 6; k++) s.triangle(ring[k], ring[(k + 1) % 6], top)
  }
  limb(s, [0, -0.3, 0], [0, 1, 0], 0.12, 0.1, 3)
  return s.done()
}

/** The round heads of a rhododendron: x, y, z, radius. */
const HEADS = [[0, 2.05, 0, 0.66], [0.78, 1.62, 0.22, 0.52], [-0.72, 1.55, 0.34, 0.56], [0.1, 1.5, -0.74, 0.54], [0.2, 1.36, 0.82, 0.48], [-0.42, 1.9, -0.4, 0.46]]
function bush() {
  const s = shape(), each = 17
  limb(s, [0, -0.3, 0], [0.05, 0.75, 0], 0.13, 0.09, 5)
  for (const [x, y, z] of HEADS) limb(s, [0.05, 0.7, 0], [x * 0.85, y, z * 0.85], 0.07, 0.025, 3)
  let n = 0
  const r = () => hash(n++, 511)
  const out = new THREE.Vector3(), across = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3()
  HEADS.forEach(([x, y, z, size], head) => {
    for (let k = 0; k < each; k++) {
      const h = 1 - ((k + 0.5) / each) * 1.65, turn = k * 2.4 + head, flat = Math.sqrt(Math.max(0, 1 - h * h))
      out.set(cos(turn) * flat, h, sin(turn) * flat)
      const deep = 0.72 + r() * 0.36, half = size * 0.62 * (0.85 + r() * 0.3), bloom = h > -0.35 && r() < 0.74
      // Each card leans away from the ball, so no straight edge shows against the sky
      across.set(-sin(turn), (r() - 0.5) * 0.9, cos(turn)).normalize()
      up.crossVectors(out, across).addScaledVector(out, (r() - 0.35) * 0.9).normalize()
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => {
        p.set(x, y, z).addScaledVector(out, size * deep).addScaledVector(across, a * half).addScaledVector(up, b * half)
        return s.corner(p.toArray(), [out.x + a * across.x * 0.3 + x * 0.3, out.y * 0.8 + 0.35, out.z + a * across.z * 0.3 + z * 0.3], uvIn(bloom ? 'bloom' : 'leaf', 0.5 + a * 0.5, 0.5 + b * 0.5), [0.6, turn, 2.6], 0.5 + 0.5 * Math.min(1, Math.max(0, (h + 0.9) / 1.4)))
      })
      s.quad(corners[0], corners[1], corners[2], corners[3])
    }
  })
  return s.done()
}
function bushShade() {
  const s = shape()
  for (const [x, y, z, size] of HEADS.slice(0, 5)) {
    const [top, low] = [1, -0.7].map((h) => s.corner([x, y + size * h, z], [0, 1, 0], [0, 0], [0, 0, 0], 1))
    const ring = Array.from({ length: 5 }, (_, k) => s.corner([x + cos(k * 1.2566) * size, y, z + sin(k * 1.2566) * size], [0, 1, 0], [0, 0], [0, 0, 0], 1))
    for (let k = 0; k < 5; k++) { s.triangle(ring[k], ring[(k + 1) % 5], top); s.triangle(ring[k], ring[(k + 1) % 5], low) }
  }
  limb(s, [0, -0.3, 0], [0, 1.2, 0], 0.13, 0.1, 3)
  return s.done()
}

/** Where a near tree gives way to its flat picture, in metres, set by the quality level. */
const ring = { value: 0 }
const BAND = 3 // both are drawn over this many metres, so neither pops
const near = (m: THREE.Material | null) => leafy(m, {
  key: 'near', map: pictures, uniforms: { ring },
  // The whole tree leans, each bough swings in its own time, and the leaves on it shiver
  move: /* glsl */ `
    vec3 root = instanceMatrix[3].xyz;
    float own = root.x * .5 + root.z * .3, gust = .6 + .4 * sin(wind * .45 + root.x * .13 + root.z * .09);
    vec2 lean = vec2(sin(wind * 1.1 + own) + .35 * sin(wind * 2.6 + own * 2.), .6 * sin(wind * .9 + own * 1.7)) * gust * .008 * transformed.y * transformed.y / 3.;
    float swing = sin(wind * (1.7 + .3 * sin(sway.y)) + sway.y + own) * gust * sway.x * sway.x;
    transformed.y += swing * .055;
    transformed.xz += lean + vec2(-normal.z, normal.x) * swing * .03;
    transformed += normal * sin(wind * 7. + sway.y * 3. + position.x * 9. + position.z * 7.) * .011 * (sway.z > 1.5 ? sway.z - 2. : sway.z) * gust;
    vUvs = uv + vec2(uv.y < .5 ? instanceColor.g * .5 : 0., 0.);
    vTone = vec3(instanceColor.r * tone) * mix(vec3(1.), vec3(1.06, 1., .86), instanceColor.b * (1. - instanceColor.g)) * mix(vec3(1.), vec3(1.12, 1.2, 1.36), instanceColor.g); // snow stays white in the warm sun
    thin = tone * tone * (1. - .7 * instanceColor.g);
    // One bough after another gives way to the flat picture, so no tree pops
    vec2 toEye = cameraPosition.xz - root.xz; float d = length(toEye);
    vFade = clamp((ring - d) * 2. - fract(sway.y * 1.7) * 2., 0., 1.);
    // Low boughs behind the trunk are hidden by those in front, so they are not drawn
    if (sway.z > 1.5 && dot(normalize((mat3(instanceMatrix) * vec3(cos(sway.y), 0., sin(sway.y))).xz), toEye / d) < -.42 || vFade == 0.) transformed = vec3(0.);`,
})

/** The flat pictures: a pine from two sides, both again with snow, and a rhododendron. Each covers this many metres, across and up, from `LOW`. */
const VIEWS = 5, ACROSS = 2.9, UP = 5.8, LOW = -0.3
let flat: THREE.DataTexture | undefined
/** Photographs the near trees without light, so near and far are the same trees. */
function photograph(gl: THREE.WebGLRenderer, trees: THREE.BufferGeometry[]) {
  const VIEW = 256 * scale(), target = new THREE.WebGLRenderTarget(VIEWS * VIEW, VIEW * 2, { samples: 4 }), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-ACROSS / 2, ACROSS / 2, UP + LOW, LOW, 0, 20)
  camera.position.z = 10
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { pictures, snowy: { value: 0 } },
    vertexShader: 'attribute float tone; uniform float snowy; varying vec2 at; varying float deep; void main() { at = uv + vec2(uv.y < .5 ? snowy * .5 : 0., 0.); deep = tone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // Kept as the eye sees brightness, like any picture, so dark greens do not turn into bands
    fragmentShader: 'uniform sampler2D pictures; varying vec2 at; varying float deep; void main() { vec4 c = texture2D(pictures, at); if (c.a < .5) discard; gl_FragColor = vec4(pow(c.rgb * deep, vec3(1. / 2.2)), 1.); }',
  })
  const tree = new THREE.Mesh(trees[0], material), clear = gl.getClearAlpha(), auto = gl.autoClear
  scene.add(tree)
  gl.setRenderTarget(target)
  gl.setClearAlpha(0)
  gl.clear()
  gl.autoClear = false
  target.scissorTest = true
  for (let view = 0; view < VIEWS; view++) {
    target.viewport.set(view * VIEW, 0, VIEW, VIEW * 2)
    target.scissor.copy(target.viewport)
    gl.setRenderTarget(target)
    tree.geometry = trees[Number(view === 4)]
    tree.rotation.y = (view % 2) * 2
    material.uniforms.snowy.value = Number(view === 2 || view === 3)
    gl.render(scene, camera)
  }
  gl.setRenderTarget(null)
  gl.setClearAlpha(clear)
  gl.autoClear = auto
  const data = new Uint8Array(VIEWS * VIEW * VIEW * 2 * 4)
  gl.readRenderTargetPixels(target, 0, 0, VIEWS * VIEW, VIEW * 2, data)
  target.dispose()
  material.dispose()
  return cutOut(data, VIEWS * VIEW, VIEW * 2, true, VIEW)
}
const far = (m: THREE.Material | null) => leafy(m, {
  key: 'far', map: { get value() { return flat! } }, uniforms: { ring },
  // Turns to the camera, and is lit as if it were round
  normal: /* glsl */ `
    vec2 face = normalize(cameraPosition.xz - instanceMatrix[3].xz), side = vec2(face.y, -face.x);
    objectNormal = normalize(vec3(side.x * position.x * 2.2 + face.x * .75, .7, side.y * position.x * 2.2 + face.y * .75));`,
  move: /* glsl */ `
    vec3 root = instanceMatrix[3].xyz;
    transformed = vec3(side.x * position.x, position.y, side.y * position.x) * ${ACROSS.toFixed(2)};
    transformed.y = position.y * ${UP.toFixed(2)} + ${LOW.toFixed(2)};
    float own = root.x * .5 + root.z * .3;
    transformed.xz += side * (sin(wind * 1.1 + own) + .35 * sin(wind * 2.6 + own * 2.)) * .003 * transformed.y * transformed.y;
    vUvs = vec2((instanceColor.g + .5 + position.x * .985) / ${VIEWS}., position.y);
    float snow = instanceColor.g > 1.5 && instanceColor.g < 3.5 ? 1. : 0.;
    vTone = vec3(instanceColor.r) * mix(vec3(1.), vec3(1.06, 1., .86), instanceColor.b * (1. - snow)) * mix(vec3(1.), vec3(1.12, 1.2, 1.36), snow);
    thin = (.25 + abs(position.x) * 1.2) * (1. - .7 * snow);
    vFade = smoothstep(ring - ${BAND.toFixed(1)}, ring - ${(BAND / 2).toFixed(1)}, distance(root.xz, cameraPosition.xz));`,
})
const card = () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)

const view = new THREE.Frustum(), matrix = new THREE.Matrix4(), ahead = new THREE.Vector3(), ball = new THREE.Sphere(), spare = new THREE.Object3D(), white = new THREE.Color()
/** Times the reach of the shadows: past the corners of the shadow box in World.tsx, so every tree that can throw a shadow is inside. */
export const CORNER = 1.46

type Tree = Spot & { kind: 0 | 1; wide: number; shade: number; snow: number; warm: number }
/** One draw call for the near trees of each kind, one for all far ones, and shadows from simple shapes that only the sun sees. */
export default function Trees({ pines, flowers }: { pines: Spot[]; flowers: Spot[] }) {
  const gl = useThree((s) => s.gl), touch = Number(useMemo(() => phone(), []))
  const { shapes, trees } = useMemo(() => {
    const trees = [...pines.map((s) => ({ ...s, kind: 0 as const })), ...flowers.map((s) => ({ ...s, kind: 1 as const }))].map((s, i): Tree => ({
      ...s, wide: s.size * (0.8 + hash(i, 521) * 0.4), shade: 0.72 + hash(i, 3) * 0.45, warm: hash(i, 522),
      snow: Number(s.kind === 0 && s.y + (hash(i, 523) - 0.5) * 5 > 19),
    }))
    return { shapes: { near: [pine(), bush()], shade: [pineShade(), bushShade()], far: card() }, trees }
  }, [pines, flowers])
  useMemo(() => { flat ??= photograph(gl, shapes.near) }, [gl, shapes])
  useEffect(() => () => [...shapes.near, ...shapes.shade, shapes.far].forEach((g) => g.dispose()), [shapes])
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]), order = useMemo(() => trees.map((_, i) => i), [trees])
  const seen = useRef({ at: new THREE.Vector3(Infinity), turn: new THREE.Quaternion(), quality: -1, casting: [0, 0] })

  useFrame(({ camera }) => {
    const last = seen.current, { quality } = useGame.getState(), level = LEVELS[quality]
    if (last.quality === quality && last.at.distanceToSquared(camera.position) < 0.25 && last.turn.angleTo(camera.quaternion) < 0.03) return
    last.quality = quality
    last.at.copy(camera.position)
    last.turn.copy(camera.quaternion)
    ring.value = level.trees[touch]
    cut.value = level.smooth ? 0.13 : 0.5
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    camera.getWorldDirection(ahead).multiplyScalar(15).add(camera.position) // the middle of the shadow box
    const { x: cx, z: cz } = camera.position, away = (t: Tree) => (t.x - cx) ** 2 + (t.z - cz) ** 2, reach = level.reach[touch] * CORNER
    order.sort((a, b) => away(trees[a]) - away(trees[b])) // nearest first, so the card skips what stands behind
    const counts = [0, 0, 0, 0, 0] // near pines, near rhododendron, far, shadows of both
    const put = (which: number, t: Tree, picture: number) => {
      const mesh = meshes.current[which]!, n = counts[which]++, turn = which === 2 ? 0 : t.turn
      spare.position.set(t.x, t.y, t.z)
      spare.rotation.y = turn
      spare.scale.set(t.wide, t.size, t.wide)
      spare.updateMatrix()
      spare.matrix.toArray(mesh.instanceMatrix.array, n * 16)
      if (which < 3) mesh.instanceColor!.setXYZ(n, t.shade, picture, t.warm)
    }
    for (const i of order) {
      const t = trees[i]
      if (Math.hypot(t.x - ahead.x, t.z - ahead.z) < reach) put(3 + t.kind, t, 0)
      ball.center.set(t.x, t.y + 2.5 * t.size, t.z)
      ball.radius = 3.2 * t.size
      if (!view.intersectsSphere(ball)) continue
      const d = Math.sqrt(away(t))
      if (d < ring.value + 0.5) put(t.kind, t, t.snow) // half a metre more: the list is only made again after half a metre
      if (d > ring.value - BAND - 0.5) put(2, t, t.kind ? 4 : t.snow * 2 + (i % 2))
    }
    last.casting = [counts[3], counts[4]]
    meshes.current.forEach((mesh, which) => {
      if (which < 3) { mesh!.count = counts[which]; mesh!.instanceColor!.needsUpdate = true }
      mesh!.instanceMatrix.needsUpdate = true
    })
  })
  const keep = (which: number) => (m: THREE.InstancedMesh | null) => { meshes.current[which] = m; if (which < 3) m?.setColorAt(0, white) } // makes the colour buffer before the first draw
  return (
    <>
      {[near, near, far].map((dress, which) => (
        <instancedMesh key={which} ref={keep(which)} args={[which < 2 ? shapes.near[which] : shapes.far, undefined, which < 2 ? [pines, flowers][which].length : trees.length]} renderOrder={which < 2 ? 0.5 : 0.6} receiveShadow={which < 2} frustumCulled={false}>
          <meshLambertMaterial ref={dress} side={THREE.DoubleSide} />
        </instancedMesh>
      ))}
      {/* Nothing to draw, except while the sun looks */}
      {[pines, flowers].map((list, k) => (
        <instancedMesh key={k} ref={keep(3 + k)} args={[shapes.shade[k], undefined, list.length]} castShadow frustumCulled={false} count={0}
          onBeforeShadow={() => { meshes.current[3 + k]!.count = seen.current.casting[k] }} onAfterShadow={() => { meshes.current[3 + k]!.count = 0 }}>
          <meshBasicMaterial shadowSide={THREE.DoubleSide} />
        </instancedMesh>
      ))}
    </>
  )
}
