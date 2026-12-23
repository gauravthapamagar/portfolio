'use client'
// Stop 1: a pagoda temple, two brick houses, a signpost and the woods around them.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { profile } from '@/content/profile'
import { COLOURS, GLOW, box, finished, flickers, merge, part, sways } from '../../world/build'
import { groundAt, hash, height, noise, terrainAt } from '../../world/terrain'

const { brick, roof, wood, stone, gold } = COLOURS
const TEMPLE = { x: -38.6, z: 28.6, turn: 0.15, size: 1.02 }
const HOUSES = [{ x: -44.2, z: 29.6, turn: 0.45, size: 0.8 }, { x: -33.6, z: 30, turn: -0.12, size: 0.72 }]
const SIGN = { x: -30.4, z: 32.3, turn: -0.5 }

type Pieces = { solid: THREE.BufferGeometry[]; glow: THREE.BufferGeometry[] }

/** A carved window: wide lintel, sill, side wings and a lattice over the light. */
function carvedWindow({ solid, glow }: Pieces, x: number, y: number, z: number) {
  solid.push(
    part(box(0.74, 0.8, 0.1), wood, { at: [x, y, z] }),
    part(box(1.02, 0.1, 0.18), wood, { at: [x, y + 0.42, z + 0.03] }),
    part(box(0.92, 0.09, 0.18), wood, { at: [x, y - 0.42, z + 0.03] }),
    part(box(0.035, 0.6, 0.03), wood, { at: [x, y, z + 0.1] }),
    part(box(0.5, 0.035, 0.03), wood, { at: [x, y, z + 0.1] }),
  )
  glow.push(part(box(0.5, 0.58, 0.05), GLOW.window, { at: [x, y, z + 0.055] }))
}

function gable(width: number, high: number, depth: number) {
  const shape = new THREE.Shape([new THREE.Vector2(-width / 2, 0), new THREE.Vector2(width / 2, 0), new THREE.Vector2(0, high)])
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}

function house() {
  const p: Pieces = { solid: [], glow: [] }
  p.solid.push(
    part(box(4.2, 0.9, 3.4), stone, { at: [0, -0.05, 0] }),
    part(box(3.7, 4.6, 2.9), brick, { at: [0, 2.6, 0] }),
    ...[1.9, 3.4].map((y) => part(box(3.85, 0.16, 3.05), wood, { at: [0, y, 0] })),
    part(gable(4.4, 1.2, 4.7), roof, { at: [-2.35, 4.85, 0], turn: [0, Math.PI / 2, 0] }),
    part(box(4.75, 0.12, 0.2), '#7d3526', { at: [0, 6.03, 0] }), // ridge
    ...[-1, 1].map((k) => part(box(4.75, 0.09, 0.14), wood, { at: [0, 4.86, k * 2.14] })),
    // Slanted struts hold the eaves, as on old brick houses
    ...[-1.7, -0.57, 0.57, 1.7].map((x) => part(box(0.09, 0.8, 0.09), wood, { at: [x, 4.55, 1.72], turn: [0.7, 0, 0] })),
    part(box(0.45, 0.9, 0.45), brick, { at: [1.3, 5.9, -0.7] }),
    part(box(0.56, 0.12, 0.56), stone, { at: [1.3, 6.38, -0.7] }),
  )
  for (const x of [-1, 1]) {
    p.solid.push(part(box(0.86, 1.3, 0.1), wood, { at: [x * 0.95, 1.05, 1.47] }), part(box(0.6, 1.1, 0.06), '#2c1a18', { at: [x * 0.95, 0.98, 1.51] }), part(box(1.15, 0.1, 0.2), wood, { at: [x * 0.95, 1.72, 1.5] }))
    p.solid.push(part(box(0.1, 0.8, 0.74), wood, { at: [x * 1.87, 2.65, 0] }), part(box(0.1, 0.8, 0.74), wood, { at: [x * 1.87, 4.15, 0] }))
  }
  for (const y of [2.65, 4.15]) for (const x of [-1.12, 0, 1.12]) carvedWindow(p, x, y, 1.47)
  return p
}

function temple() {
  const p: Pieces = { solid: [], glow: [] }
  const shine = '#ffc858'
  ;[5.6, 4.7, 3.8].forEach((w, i) => p.solid.push(part(box(w, i ? 0.55 : 1.4, w), '#a8604a', { at: [0, i ? i * 0.5 + 0.25 : -0.17, 0] })))
  for (let i = 0; i < 4; i++) p.solid.push(part(box(1.5, 0.28, 0.42), stone, { at: [0, 0.28 + i * 0.27, 3.2 - i * 0.36] })) // front steps
  for (const x of [-1, 1]) p.solid.push(part(box(0.34, 0.62, 0.5), stone, { at: [x * 1.05, 1.02, 2.5] }), part(new THREE.IcosahedronGeometry(0.24, 0), stone, { at: [x * 1.05, 1.5, 2.55] })) // guardians
  let y = 1.5
  for (const [w, h, r] of [[2.3, 1.7, 2.75], [1.65, 1.15, 2.1], [1.05, 0.95, 1.45]]) {
    p.solid.push(
      part(box(w, h, w), brick, { at: [0, y + h / 2, 0] }),
      part(new THREE.CylinderGeometry(r * 1.42, r * 1.42, 0.12, 4), shine, { at: [0, y + h, 0], turn: [0, Math.PI / 4, 0] }),
      part(new THREE.CylinderGeometry(w * 0.42, r * 1.4, 0.95, 4), roof, { at: [0, y + h + 0.52, 0], turn: [0, Math.PI / 4, 0] }),
      part(box(w * 0.4 + 0.24, h * 0.6 + 0.2, 0.1), wood, { at: [0, y + h * 0.4, w / 2 + 0.01] }),
      part(box(w * 0.4 + 0.6, 0.11, 0.2), gold, { at: [0, y + h * 0.7 + 0.14, w / 2 + 0.05] }),
      part(box(0.04, h * 0.6, 0.04), wood, { at: [0, y + h * 0.4, w / 2 + 0.09] }),
    )
    p.glow.push(part(box(w * 0.4, h * 0.6, 0.06), GLOW.window, { at: [0, y + h * 0.4, w / 2 + 0.05] }))
    // Carved struts under each roof, on all four sides
    const out = (r - w / 2) * 0.62, drop = h * 0.42
    for (let side = 0; side < 4; side++) {
      const face = part(box(0.09, Math.hypot(out, drop), 0.09), gold, { at: [0, 0, 0], turn: [Math.atan2(out, drop), 0, 0] })
      for (const x of [-0.42, 0.42]) p.solid.push(face.clone().translate(x * w, y + h - drop / 2 - 0.05, w / 2 + out / 2).rotateY((side * Math.PI) / 2))
      face.dispose()
    }
    // Upturned corners
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2
      p.solid.push(part(new THREE.ConeGeometry(0.09, 0.42, 4), shine, { at: [Math.cos(a) * r * 1.4, y + h + 0.17, Math.sin(a) * r * 1.4] }))
    }
    y += h + 0.85
  }
  p.solid.push(part(new THREE.CylinderGeometry(0.3, 0.42, 0.2, 8), shine, { at: [0, y - 0.02, 0] }), part(new THREE.SphereGeometry(0.22, 7, 5), shine, { at: [0, y + 0.16, 0] }), part(new THREE.ConeGeometry(0.17, 1.15, 8), shine, { at: [0, y + 0.75, 0] }))
  return p
}

function buildVillage() {
  const solid: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = []
  const stand = (p: Pieces, { x, z, turn, size }: typeof TEMPLE, sink: number) => {
    const place = { at: [x, height(x, z) - sink, z] as [number, number, number], turn: [0, turn, 0] as [number, number, number], size: [size, size, size] as [number, number, number] }
    solid.push(merge(p.solid, place))
    glow.push(merge(p.glow, place))
  }
  stand(temple(), TEMPLE, 0.3)
  HOUSES.forEach((h) => stand(house(), h, 0.2))
  solid.push(merge([
    part(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6), '#7a4a33', { at: [0, 1.1, 0] }),
    part(new THREE.CylinderGeometry(0, 0.16, 0.2, 6), roof, { at: [0, 2.48, 0] }),
    part(box(2.3, 0.94, 0.09), '#8d5533', { at: [0, 1.78, 0.09] }),
    ...[0, 1, 2, 3].map((i) => part(new THREE.IcosahedronGeometry(0.24, 0), stone, { at: [Math.cos(i * 1.6) * 0.24, 0, Math.sin(i * 1.6) * 0.24], turn: [i, i, 0] })),
  ], { at: [SIGN.x, height(SIGN.x, SIGN.z), SIGN.z], turn: [0, SIGN.turn, 0] }))
  return { solid: merge(solid), glow: merge(glow) }
}

/** The sign's words, drawn with the site's own font. Hud.tsx has the same words as real text for screen readers. */
function drawSign() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f7ead6'
  c.fillRect(0, 0, 1024, 384)
  c.fillStyle = '#2b2440'
  c.textAlign = 'center'
  const font = getComputedStyle(document.body).fontFamily
  c.font = `800 122px ${font}`
  c.fillText(profile.game.sign[0], 512, 168, 960)
  c.font = `700 74px ${font}`
  c.fillText(profile.game.sign[1], 512, 296, 960)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Things the trekker cannot walk through: [x, z, turn, width, height, depth] */
const SOLID = [
  [TEMPLE.x, TEMPLE.z, TEMPLE.turn, 5.7, 1.55, 5.7],
  [TEMPLE.x, TEMPLE.z, TEMPLE.turn, 2.4, 8, 2.4],
  ...HOUSES.map((h) => [h.x, h.z, h.turn, 4.2 * h.size, 5 * h.size, 3.4 * h.size]),
  [SIGN.x, SIGN.z, SIGN.turn, 2.2, 2.6, 0.3],
]

export type Spot = { x: number; y: number; z: number; size: number; turn: number }
const spare = new THREE.Object3D()
const tint = new THREE.Color()

/** Copies of one plant or rock in a single draw call, each a slightly different shade. */
export function Copies({ spots, geometry, wave = 0 }: { spots: Spot[]; geometry: THREE.BufferGeometry; wave?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    spots.forEach(({ x, y, z, size, turn }, i) => {
      spare.position.set(x, y, z)
      spare.rotation.set(0, turn, 0)
      spare.scale.setScalar(size)
      spare.updateMatrix()
      mesh.current!.setMatrixAt(i, spare.matrix)
      mesh.current!.setColorAt(i, tint.setScalar(0.72 + hash(i, 3) * 0.4))
    })
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.computeBoundingSphere()
  }, [spots])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, spots.length]} castShadow receiveShadow>
      <meshStandardMaterial ref={(m) => sways(m, wave)} vertexColors flatShading roughness={0.92} />
    </instancedMesh>
  )
}

const pine = () => merge([
  part(new THREE.CylinderGeometry(0.12, 0.18, 1, 5, 1, true), '#6b4436', { at: [0, 0.4, 0] }),
  ...[[1.05, 1.5, 1.4, 0], [0.82, 1.35, 2.2, 1], [0.55, 1.2, 2.95, 0]].map(([r, h, y, light], i) => part(new THREE.ConeGeometry(r, h, 7), light ? COLOURS.pineLight : COLOURS.pine, { at: [0, y, 0], turn: [0, i, 0] })),
])
const rhododendron = () => merge([
  part(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 5, 1, true), '#6b4436', { at: [0, 0.5, 0] }),
  ...[[0, 1.6, 0, 0.95], [0.6, 1.35, 0.2, 0.65], [-0.5, 1.3, 0.35, 0.7]].map(([x, y, z, r], i) => part(new THREE.IcosahedronGeometry(r, 1), i ? COLOURS.flowerLight : COLOURS.flower, { at: [x, y, z] })),
])
const boulder = () => merge([part(new THREE.DodecahedronGeometry(1, 0), '#9c8890', { size: [1, 0.7, 0.85], turn: [0.3, 0, 0.2] })])

const near = (x: number, z: number, spots: number[][]) => spots.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)
/** Woods on the slopes round the village, never on the trail, in a doorway or in front of the view. */
function plant(trailDistanceAt: (x: number, z: number) => number) {
  const pines: Spot[] = [], flowers: Spot[] = [], rocks: Spot[] = []
  const spot = (x: number, z: number, size: number, sink = 0): Spot => ({ x, y: terrainAt(x, z) - sink, z, size, turn: x * 7 })
  for (let i = 0; i < 2600; i++) {
    const x = -54 + hash(i, 61) * 32, z = -22 + hash(i, 62) * 66, y = terrainAt(x, z)
    if (y < 0.2 || y > 25 || finished(x) < 0.5) continue
    const away = trailDistanceAt(x, z), slope = Math.abs(terrainAt(x + 0.8, z) - y) + Math.abs(terrainAt(x, z + 0.8) - y)
    if (away < 2.8 || slope > 1.9 || near(x, z, [[TEMPLE.x, 29.2, 5.6], [HOUSES[0].x, HOUSES[0].z, 3.2], [HOUSES[1].x, HOUSES[1].z, 3.2], [SIGN.x, SIGN.z, 2.6], [-32, 39, 7.5]])) continue
    if (i % 9 === 0) { if (rocks.length < 34) rocks.push(spot(x, z, 0.25 + hash(i, 63) * 0.6)) ; continue }
    if (noise(x * 0.1 + 9, z * 0.1) < 0.3 || [...pines, ...flowers].some((p) => Math.hypot(p.x - x, p.z - z) < 1.25)) continue
    const list = hash(i, 64) < 0.16 && y < 17 ? flowers : pines
    if (list.length < (list === pines ? 110 : 15)) list.push(spot(x, z, 0.75 + hash(i, 65) * 0.7))
  }
  // Placed by hand to frame the first view, as in reference/3-trailhead.png
  flowers.push(spot(-34.6, 40.6, 0.78, 0.35), spot(-29.6, 26.6, 0.95))
  rocks.push(spot(-28.6, 33, 0.6), spot(-28.4, 30.4, 0.5), spot(-41.2, 36.8, 0.35))
  return { pines, flowers, rocks }
}

/** Smoke from both chimneys. Puffs rise, drift, then shrink away. */
const PUFFS = 36
function Smoke() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const from = useMemo(() => HOUSES.map(({ x, z, turn, size }) => new THREE.Vector3(1.3, 6.4, -0.7).multiplyScalar(size).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(new THREE.Vector3(x, height(x, z) - 0.2, z))), [])
  useFrame(({ clock }) => {
    for (let i = 0; i < PUFFS; i++) {
      const life = (clock.elapsedTime * 0.14 + i / PUFFS * 2 + hash(i, 8) * 0.05) % 1, start = from[i % 2]
      spare.position.set(start.x + life * life * 2.2, start.y + life * 3.6, start.z - life * 0.8 + Math.sin(life * 5 + i) * 0.15)
      spare.rotation.set(i, clock.elapsedTime * 0.3 + i, 0)
      spare.scale.setScalar((0.16 + life * 0.62) * Math.min(1, life * 6, (1 - life) * 2))
      spare.updateMatrix()
      mesh.current!.setMatrixAt(i, spare.matrix)
    }
    mesh.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PUFFS]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color="#fff0ea" emissive="#e8b9b4" emissiveIntensity={0.5} roughness={1} transparent opacity={0.13} depthWrite={false} />
    </instancedMesh>
  )
}

/** Lamps beside the trail. `spots` are the feet of the posts. */
function Lamps({ spots }: { spots: Spot[] }) {
  const post = useMemo(() => merge([
    part(new THREE.CylinderGeometry(0.045, 0.06, 1.1, 5, 1, true), '#5a3b34', { at: [0, 0.4, 0] }),
    part(new THREE.CylinderGeometry(0.1, 0.05, 0.06, 5), '#5a3b34', { at: [0, 0.93, 0] }),
  ]), [])
  const flames = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    spots.forEach(({ x, y, z }, i) => flames.current!.setMatrixAt(i, spare.matrix.makeTranslation(x, y + 1.1, z)))
    flames.current!.instanceMatrix.needsUpdate = true
    flames.current!.computeBoundingSphere()
  }, [spots])
  return (
    <>
      <Copies spots={spots} geometry={post} />
      <instancedMesh ref={flames} args={[undefined, undefined, spots.length]}>
        <octahedronGeometry args={[0.17]} />
        <meshBasicMaterial ref={flickers} color={GLOW.lamp} />
      </instancedMesh>
    </>
  )
}

export default function Trailhead({ lamps, trailDistanceAt }: { lamps: Spot[]; trailDistanceAt: (x: number, z: number) => number }) {
  const { solid, glow } = useMemo(() => buildVillage(), [])
  const sign = useMemo(() => drawSign(), [])
  const { pines, flowers, rocks } = useMemo(() => plant(trailDistanceAt), [trailDistanceAt])
  const woods = useMemo(() => [pines.filter((p) => p.z < 12), pines.filter((p) => p.z >= 12)], [pines])
  const shapes = useMemo(() => ({ pine: pine(), rhododendron: rhododendron(), boulder: boulder() }), [])
  useEffect(() => () => { solid.dispose(); glow.dispose(); sign.dispose() }, [solid, glow, sign])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {SOLID.map(([x, z, turn, w, h, d], i) => <CuboidCollider key={i} position={[x, groundAt(x, z) + h / 2 - 0.3, z]} rotation={[0, turn, 0]} args={[w / 2, h / 2, d / 2]} />)}
      </RigidBody>
      <mesh geometry={solid} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading roughness={0.92} /></mesh>
      <mesh geometry={glow}><meshBasicMaterial vertexColors /></mesh>
      <group position={[SIGN.x, height(SIGN.x, SIGN.z), SIGN.z]} rotation-y={SIGN.turn}>
        <mesh position={[0, 1.78, 0.14]} receiveShadow><planeGeometry args={[2.2, 0.825]} /><meshStandardMaterial map={sign} roughness={0.9} /></mesh>
      </group>
      {/* In two groups, so the high woods are skipped when they are off screen */}
      {woods.map((spots, i) => <Copies key={i} spots={spots} geometry={shapes.pine} wave={0.035} />)}
      <Copies spots={flowers} geometry={shapes.rhododendron} wave={0.03} />
      <Copies spots={rocks} geometry={shapes.boulder} />
      <Lamps spots={lamps} />
      <Smoke />
    </>
  )
}
