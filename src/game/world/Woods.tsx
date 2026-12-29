'use client'
// Pines, rhododendron, boulders and lamps for the whole mountain.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { LEVELS, phone } from '../state/quality'
import { useGame } from '../state/store'
import { COLOURS, GLOW, box, flickers, merge, part, sways } from './build'
import { CELLS, SIZE, hash, noise, terrainAt, trailDistance } from './terrain'
import { GORGE, TRAIL_LENGTH, trailAt } from './trail'
import Grass from './Grass'
import { kindsOf } from './surface'

type Spot = { x: number; y: number; z: number; size: number; turn: number }
const spare = new THREE.Object3D()
const tint = new THREE.Color()

const TRUNK = '#6b4436'
/** One ring of drooping branches. `push.x` runs from 0 at the trunk to 1 at the tips, for the needles in surface.ts. */
function branches(r: number, h: number, sides: number, y: number, turn: number, light: boolean) {
  const g = part(new THREE.ConeGeometry(r, h, sides, phone() ? 1 : 2, true), light ? COLOURS.pineLight : COLOURS.pine, { at: [0, y, 0], turn: [0, turn, 0], of: 'needles' })
  const p = g.getAttribute('position'), push = g.getAttribute('push')
  for (let k = 0; k < p.count; k++) {
    const out = Math.hypot(p.getX(k), p.getZ(k)) / r, side = Math.round(((Math.atan2(p.getZ(k), p.getX(k)) - turn) / (Math.PI * 2)) * sides)
    push.setX(k, out)
    const wide = out > 0.9 ? (side % 2 ? 1.12 : 0.86) : 1 // tips reach out and hang down between gaps
    p.setXYZ(k, p.getX(k) * wide, p.getY(k) - (out > 0.9 && side % 2 ? h * 0.12 : 0) + (out > 0.4 && out < 0.6 ? h * -0.08 : 0), p.getZ(k) * wide)
  }
  return g
}
const TIERS: [number, number, number, boolean][] = [[1.2, 1.35, 1.2, false], [1.04, 1.25, 1.75, true], [0.84, 1.15, 2.3, false], [0.62, 1.05, 2.85, true], [0.38, 0.95, 3.35, false]]
const PHONE_TIERS: typeof TIERS = [[1.2, 1.5, 1.25, false], [0.96, 1.5, 1.98, true], [0.68, 1.4, 2.7, false], [0.4, 1.1, 3.3, true]]
const fullTree = () => merge([part(new THREE.CylinderGeometry(0.1, 0.19, 1.5, phone() ? 4 : 6, 1, true), TRUNK, { at: [0, 0.4, 0] }), ...(phone() ? PHONE_TIERS : TIERS).map(([r, h, y, light], i) => branches(r, h, phone() ? 8 : 10, y, i * 0.7, light))])
const tree = (sides: number, trunk: boolean) => merge([
  ...(trunk ? [part(new THREE.CylinderGeometry(0.12, 0.18, 1, 5, 1, true), TRUNK, { at: [0, 0.4, 0] })] : []),
  ...[[1.05, 1.5, 1.4, 0], [0.82, 1.35, 2.2, 1], [0.55, 1.2, 2.95, 0]].map(([r, h, y, light], i) => part(new THREE.ConeGeometry(r, h, sides, 1, true), light ? COLOURS.pineLight : COLOURS.pine, { at: [0, y, 0], turn: [0, i, 0] })),
])
const bush = (detail: number) => merge([
  part(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 5, 1, true), TRUNK, { at: [0, 0.5, 0] }),
  ...[[0, 1.75, 0, 0.72], [0.68, 1.4, 0.2, 0.56], [-0.62, 1.35, 0.3, 0.6], [0.1, 1.3, -0.62, 0.58], [0.15, 1.22, 0.7, 0.5]].slice(0, phone() ? 2 : 5).map(([x, y, z, r], i) => part(rough(new THREE.IcosahedronGeometry(r, detail), 1 / r, 0.6, 0.75), i % 2 ? COLOURS.flowerLight : COLOURS.flower, { at: [x, y, z], size: [1.15, 0.82, 1.1], turn: [0, i * 2, 0], of: 'petals' })),
])
/** Knocks corners off a ball, so it looks like a rock or a bush. `low` and `more`: how far in and out the surface goes. */
function rough(g: THREE.BufferGeometry, often = 1, low = 0.72, more = 0.5) {
  const p = g.getAttribute('position')
  for (let k = 0; k < p.count; k++) {
    const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)], s = low + noise(x * often * 1.9 + 7, (y * 1.9 + z * 2.3) * often + 5) * more
    p.setXYZ(k, x * s, y * s, z * s)
  }
  g.computeVertexNormals()
  return g
}
const boulder = (detail = phone() ? 1 : 2) => merge([part(rough(new THREE.IcosahedronGeometry(1, detail)), '#8f8a82', { size: [1, 0.7, 0.85], turn: [0.3, 0, 0.2] })])

/** Times the reach of the shadows: past the corners of the shadow box in World.tsx, so every plant that can throw a shadow is inside. */
const CORNER = 1.46
const view = new THREE.Frustum()
const matrix = new THREE.Matrix4()
const ahead = new THREE.Vector3()
const ball = new THREE.Sphere(new THREE.Vector3(), 4)
const everything = [true, false] // first the plants that can throw a shadow, then the rest

/**
 * Copies of one plant or rock in a single draw call, each a slightly different shade. Off-screen ones are skipped.
 * Those near enough to throw a shadow come first, so the shadow pass draws only them, in the simpler `shade` shape.
 */
function Plants({ spots, shape, shade = shape, wave = 0 }: { spots: Spot[]; shape: () => THREE.BufferGeometry; shade?: () => THREE.BufferGeometry; wave?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), touch = Number(useMemo(() => phone(), []))
  const seen = useRef({ at: new THREE.Vector3(), turn: new THREE.Quaternion(), count: 0, shadows: 0, sorted: false, reach: 0 })
  const { geometry, fine, coarse, kinds } = useMemo(() => {
    const detailed = shape(), simple = shade()
    const fine = detailed.getAttribute('position').count, coarse = simple.getAttribute('position').count
    const geometry = mergeVertices(merge([detailed, simple])) // shared corners are worked out only once
    geometry.setDrawRange(0, fine)
    return { geometry, fine, coarse, kinds: kindsOf(geometry) }
  }, [shape, shade])
  useEffect(() => () => geometry.dispose(), [geometry])
  const { places, shades, order } = useMemo(() => {
    const places = new Float32Array(spots.length * 16), shades = new Float32Array(spots.length)
    spots.forEach(({ x, y, z, size, turn }, i) => {
      spare.position.set(x, y, z)
      spare.rotation.set(0, turn, 0)
      spare.scale.setScalar(size)
      spare.updateMatrix()
      spare.matrix.toArray(places, i * 16)
      shades[i] = 0.72 + hash(i, 3) * 0.4
    })
    return { places, shades, order: spots.map((_, i) => i) }
  }, [spots])
  useLayoutEffect(() => {
    ref.current!.setColorAt(0, tint) // makes the colour buffer before the first draw
    seen.current.sorted = false
  }, [spots])
  useFrame(({ camera }) => {
    const last = seen.current, mesh = ref.current!, reach = LEVELS[useGame.getState().quality].reach[touch] * CORNER
    if (last.sorted && last.reach === reach && last.at.distanceToSquared(camera.position) < 0.25 && last.turn.angleTo(camera.quaternion) < 0.03) return
    last.sorted = true
    last.reach = reach
    last.at.copy(camera.position)
    last.turn.copy(camera.quaternion)
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    camera.getWorldDirection(ahead).multiplyScalar(15).add(camera.position) // the middle of the shadow box
    // Nearest first, so the card skips what stands behind
    const { x: cx, z: cz } = camera.position
    order.sort((a, b) => (spots[a].x - cx) ** 2 + (spots[a].z - cz) ** 2 - (spots[b].x - cx) ** 2 - (spots[b].z - cz) ** 2)
    let n = 0
    for (const casting of everything) {
      for (const i of order) {
        const { x, y, z } = spots[i]
        if (Math.hypot(x - ahead.x, z - ahead.z) < reach !== casting) continue
        if (!casting) { ball.center.set(x, y + 1.5, z); if (!view.intersectsSphere(ball)) continue }
        for (let j = 0; j < 16; j++) mesh.instanceMatrix.array[n * 16 + j] = places[i * 16 + j]
        mesh.instanceColor!.array.fill(shades[i], n * 3, n * 3 + 3)
        n++
      }
      if (casting) last.shadows = n
    }
    mesh.count = last.count = n
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
  })
  return (
    <instancedMesh
      ref={ref} args={[geometry, undefined, spots.length]} renderOrder={0.5} castShadow receiveShadow frustumCulled={false}
      onBeforeShadow={() => { ref.current!.count = seen.current.shadows; geometry.setDrawRange(fine, coarse) }}
      onAfterShadow={() => { ref.current!.count = seen.current.count; geometry.setDrawRange(0, fine) }}
    >
      {/* Cones are open below, so their insides are drawn too */}
      <meshLambertMaterial ref={(m) => sways(m, wave, kinds)} vertexColors side={THREE.DoubleSide} shadowSide={THREE.BackSide} />
    </instancedMesh>
  )
}

const trailDistanceAt = (x: number, z: number) => trailDistance[Math.round(((z + SIZE / 2) / SIZE) * CELLS) * (CELLS + 1) + Math.round(((x + SIZE / 2) / SIZE) * CELLS)]
const close = (x: number, z: number, spots: number[][]) => spots.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)

const VILLAGE = -24.5 // the woods west of this frame the Trailhead
// Buildings, the sign, both ends of the bridge and the opening view stay clear: [x, z, radius]
const CLEAR = [
  [-38.6, 29.2, 5.6], [-44.2, 29.6, 3.2], [-33.6, 30, 3.2], [-30.4, 32.3, 2.6], [-32, 39, 7.5],
  [-23.5, 28.6, 5], [-22.5, 12.6, 5], [30, 9.8, 5], [-8.5, 16.4, 5], [-4.4, 17.2, 5], [-0.2, 17.4, 5], [3.9, 17.6, 5], [8.5, 31, 4], [27, 28, 4], [32, 23.5, 3.5],
]
function plant() {
  const pines: Spot[] = [], flowers: Spot[] = [], rocks: Spot[] = []
  const spot = (x: number, z: number, size: number, sink = 0): Spot => ({ x, y: terrainAt(x, z) - sink, z, size, turn: x * 7 })
  const steep = (x: number, z: number, y: number) => Math.abs(terrainAt(x + 0.8, z) - y) + Math.abs(terrainAt(x, z + 0.8) - y)
  for (let i = 0; i < 2600; i++) {
    const x = -54 + hash(i, 61) * 32, z = -22 + hash(i, 62) * 66, y = terrainAt(x, z)
    if (y < 0.2 || y > 25 || x > VILLAGE || trailDistanceAt(x, z) < 2.8 || steep(x, z, y) > 1.9 || close(x, z, CLEAR)) continue
    if (i % 9 === 0) { if (rocks.length < 34) rocks.push(spot(x, z, 0.25 + hash(i, 63) * 0.6)); continue }
    if (noise(x * 0.1 + 9, z * 0.1) < 0.3 || close(x, z, [...pines, ...flowers].map((p) => [p.x, p.z, 1.25]))) continue
    const list = hash(i, 64) < 0.16 && y < 17 ? flowers : pines
    if (list.length < (list === pines ? 110 : 15)) list.push(spot(x, z, 0.75 + hash(i, 65) * 0.7))
  }
  // Placed by hand to frame the first view, as in reference/3-trailhead.png
  flowers.push(spot(-34.6, 40.6, 0.78, 0.35), spot(-29.6, 26.6, 0.95))
  rocks.push(spot(-28.6, 33, 0.6), spot(-28.4, 30.4, 0.5), spot(-41.2, 36.8, 0.35))
  for (let i = 0; i < 4000; i++) {
    const x = VILLAGE + hash(i, 5) * 77, z = hash(i, 6) * 80 - 30, y = terrainAt(x, z), away = trailDistanceAt(x, z)
    if (y < 0.2 || away < 2.8 || (Math.abs(x - GORGE.x) < 8 && z > 14) || close(x, z, CLEAR)) continue
    if (i % 12 === 0) { if (y < 44 && i % 24) rocks.push(spot(x, z, 0.25 + hash(i, 63) * 0.6)); continue }
    if (y > 25 || noise(x * 0.1 + 9, z * 0.1) < 0.36 || steep(x, z, y) > 1.75) continue
    const flower = hash(i, 64) < 0.2 && y < 17
    if (close(x, z, [...pines, ...flowers].map((p) => [p.x, p.z, 1.9])) || (flower && close(x, z, flowers.map((p) => [p.x, p.z, 5])))) continue
    ;(flower ? flowers : pines).push(spot(x, z, 0.75 + hash(i, 7) * 0.7))
  }
  // A phone keeps five pines in six
  return { pines: phone() ? pines.filter((_, i) => i % 6) : pines, flowers, rocks }
}

/** Lamps on both sides of the trail, all the way up. */
function Lamps() {
  const spots = useMemo(() => {
    const list: Spot[] = [], a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }
    for (let s = 0.5, k = 0; s < TRAIL_LENGTH - 4; s += 5, k++) {
      trailAt(s, a); trailAt(s + 0.3, b)
      if (Math.abs(a.x - GORGE.x) < 8.5 && a.z > 24) continue
      const length = Math.hypot(b.x - a.x, b.z - a.z), side = k % 2 ? -1.6 : 1.6
      const x = a.x - ((b.z - a.z) / length) * side, z = a.z + ((b.x - a.x) / length) * side
      list.push({ x, y: terrainAt(x, z), z, size: 1, turn: k })
    }
    return list
  }, [])
  const flames = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    spots.forEach(({ x, y, z }, i) => flames.current!.setMatrixAt(i, spare.matrix.makeScale(1, 1.45, 1).setPosition(x, y + 1.07, z)))
    flames.current!.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <>
      <Plants spots={spots} shape={post} />
      <instancedMesh ref={flames} args={[undefined, undefined, spots.length]} frustumCulled={false}>
        <sphereGeometry args={phone() ? [0.085, 5, 4] : [0.085, 8, 6]} />
        <meshBasicMaterial ref={flickers} color={GLOW.lamp} />
      </instancedMesh>
    </>
  )
}
/** A post with a small roofed lantern. */
const post = () => merge([
  part(new THREE.CylinderGeometry(0.04, 0.06, 1.05, 6, 1, true), '#5a3b34', { at: [0, 0.4, 0] }),
  part(new THREE.CylinderGeometry(0.13, 0.1, 0.05, 4), '#5a3b34', { at: [0, 0.93, 0] }),
  ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => part(box(0.022, 0.3, 0.022), '#5a3b34', { at: [x * 0.115, 1.09, z * 0.115] })),
  part(new THREE.CylinderGeometry(0.025, 0.2, 0.13, 4), '#5a3b34', { at: [0, 1.29, 0] }),
])

const rock = () => boulder(), rockShade = () => boulder(0)
const pine = fullTree, pineShade = () => tree(5, false)
const flower = () => bush(phone() ? 1 : 2), flowerShade = () => bush(0)
export default function Woods() {
  const { pines, flowers, rocks } = useMemo(() => plant(), [])
  return (
    <>
      <Plants spots={pines} shape={pine} shade={pineShade} wave={0.035} />
      <Plants spots={flowers} shape={flower} shade={flowerShade} wave={0.03} />
      <Grass />
      <Plants spots={rocks} shape={rock} shade={rockShade} />
      <Lamps />
    </>
  )
}
