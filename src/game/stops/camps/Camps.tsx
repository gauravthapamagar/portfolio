'use client'
// The teahouse, base camp, Candeo camp and the stupa. Buildings only: their interactive parts come in phase 9.
import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { trekker } from '../../state/trekker'
import { COLOURS, GLOW, box, flagRope, gable, merge, part } from '../../world/build'
import { groundAt, height } from '../../world/terrain'
import Prop from '../../world/Prop'

const { brick, wood, stone, gold, cloud } = COLOURS
const CREAM = '#f7ead6', TIMBER = '#7a4a33'
type Vec = [number, number, number]
type Pieces = THREE.BufferGeometry[]

/** The same pieces again on the far side, so a building looks finished from the trail and from the valley. */
const bothSides = (pieces: Pieces) => pieces.flatMap((p) => [p, p.clone().rotateY(Math.PI)])

/** A plastered house with a brick base and a painted roof. With `big`, an upper floor and a balcony. */
function house(x: number, z: number, turn: number, size: number, roof: string, big = false) {
  const top = big ? 4.05 : 2.45
  const front: Pieces = []
  for (const y of big ? [1.6, 3.25] : [1.6]) for (const a of [-1.25, 1.25]) front.push(
    part(box(0.82, 0.9, 0.08), wood, { at: [a, y, 1.5] }),
    part(box(1.02, 0.1, 0.18), wood, { at: [a, y + 0.47, 1.54] }),
    part(box(0.56, 0.64, 0.05), GLOW.window, { at: [a, y, 1.54] }),
    part(box(0.05, 0.64, 0.05), wood, { at: [a, y, 1.56] }),
    part(box(0.56, 0.05, 0.05), wood, { at: [a, y, 1.56] }),
  )
  front.push(
    part(box(0.95, 1.55, 0.08), wood, { at: [0, 1.2, 1.5] }),
    part(box(0.72, 1.35, 0.1), '#2f6f8f', { at: [0, 1.15, 1.52] }),
    part(box(1.3, 0.24, 0.6), stone, { at: [0, 0.46, 2] }),
    ...[-2, -1, 0, 1, 2].map((k) => part(box(0.09, 0.09, 0.62), wood, { at: [k, top - 0.02, 1.75] })), // rafters
  )
  if (big) front.push(
    part(box(4.5, 0.14, 1), TIMBER, { at: [0, 2.45, 1.9] }),
    ...[2.8, 3.1].map((y) => part(box(4.5, 0.07, 0.07), TIMBER, { at: [0, y, 2.34] })),
    ...[-2, -1.35, -0.7, 0, 0.7, 1.35, 2].map((k) => part(box(0.08, 0.7, 0.08), TIMBER, { at: [k * 1.08, 2.8, 2.34] })),
    ...[-2.1, 2.1].map((k) => part(box(0.12, 2.4, 0.12), TIMBER, { at: [k, 1.3, 2.3] })),
  )
  return merge([
    part(box(4.6, 1.4, 3.8), stone, { at: [0, -0.25, 0] }),
    part(box(4, top - 0.35, 3), CREAM, { at: [0, 0.35 + (top - 0.35) / 2, 0] }),
    part(box(4.06, 0.5, 3.06), brick, { at: [0, 0.7, 0] }),
    part(gable(4.4, 1.35, 5), roof, { at: [-2.5, top, 0], turn: [0, Math.PI / 2, 0] }),
    part(box(5.06, 0.14, 0.22), wood, { at: [0, top + 1.32, 0] }),
    part(box(0.42, 0.9, 0.42), brick, { at: [1.3, top + 1.2, -0.6] }),
    part(box(0.54, 0.12, 0.54), stone, { at: [1.3, top + 1.68, -0.6] }),
    ...(big ? front : bothSides(front)), // the teahouse has its back to the rock
  ], { at: [x, height(x, z) - 0.15, z], turn: [0, turn, 0], size: [size, size, size] })
}

const buildTeahouse = () => {
  const x = -20.2, z = 31.1, y = height(x, z)
  return merge([
    house(-23.5, 28.6, 0.12, 1.12, '#c4472f', true),
    // a table and two benches in front
    merge([part(box(1.5, 0.09, 0.7), TIMBER, { at: [0, 0.72, 0] }), ...[-0.55, 0.55].map((k) => part(box(0.1, 0.9, 0.5), wood, { at: [k, 0.28, 0] })), ...[-0.72, 0.72].map((k) => part(box(1.5, 0.45, 0.26), TIMBER, { at: [0, 0.16, k] })), part(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 6), gold, { at: [0.2, 0.86, 0] })], { at: [x, y, z], turn: [0, 0.35, 0] }),
  ])
}

const TENTS = [[-8.5, 16.4, 0.3], [-4.4, 17.2, -0.15], [-0.2, 17.4, 0.2], [3.9, 17.6, -0.3]]
/** Four tents, the last one cyan as in the start picture. Each is open at both ends. */
const buildTents = () => merge(TENTS.map(([x, z, turn], i) => {
  const cyan = i === 3, cloth: Vec = cyan ? [0.07, 0.72, 0.86] : [1.2, 0.36, 0.05], inside: Vec = cyan ? [1.6, 4.6, 5.4] : GLOW.window
  return merge([
    part(box(3.4, 0.8, 3.4), '#9b8790', { at: [0, -0.2, 0] }),
    part(box(3.1, 0.06, 3.1), TIMBER, { at: [0, 0.22, 0] }),
    part(gable(2.7, 1.75, 2.6), cloth, { at: [0, 0.24, -1.3] }),
    part(new THREE.CylinderGeometry(0.04, 0.04, 3, 5).rotateX(Math.PI / 2), wood, { at: [0, 1.99, 0] }),
    ...bothSides([
      part(gable(1, 1.15, 0.03), inside, { at: [0, 0.26, 1.3] }),
      ...[-1, 1].map((k) => part(box(0.1, 1.3, 0.05), CREAM, { at: [k * 0.33, 0.84, 1.33], turn: [0, 0, k * 0.41] })), // the door's edges
      ...[-1, 1].map((k) => part(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 3), CREAM, { at: [k * 1.35, 0.7, 1.1], turn: [0, 0, k * 0.72] })), // ropes
    ]),
  ], { at: [x, height(x, z) - 0.1, z], turn: [0, turn, 0], size: [1.15, 1.15, 1.15] })
}))

const above = (x: number, up: number, z: number) => new THREE.Vector3(x, height(x, z) + up, z)
const rope = (a: THREE.Vector3, b: THREE.Vector3, count: number, sag: number) => { const { rope, flags } = flagRope(a, b, count, sag, 0.45); return [rope, ...flags] }
const pole = (x: number, z: number, high = 3.2) => part(new THREE.CylinderGeometry(0.07, 0.1, high, 6), TIMBER, { at: [x, height(x, z) + high / 2 - 0.2, z] })

const buildCandeo = () => merge([
  house(-22.5, 12.6, 0.35, 0.82, '#2f8f83'),
  pole(-19, 12.5), pole(-25.6, 10.4),
  ...rope(above(-19, 2.9, 12.5), above(-25.6, 2.9, 10.4), 9, 0.5),
])

/** White dome, gold tower with the painted eyes on every side, and thirteen rings to the top. */
const buildStupa = () => {
  const x = 30, z = 9.8, y = height(x, z), tip = new THREE.Vector3(x, y + 4.9, z), white = '#fff6ea'
  const eyes = [0, 1, 2, 3].flatMap((side) => [
    ...[-1, 1].flatMap((k) => [
      part(box(0.3, 0.13, 0.03), white, { at: [k * 0.22, 3.08, 0.49] }),
      part(box(0.11, 0.12, 0.04), '#2b4f9e', { at: [k * 0.2, 3.07, 0.5] }),
      part(box(0.36, 0.05, 0.04), '#4a2a22', { at: [k * 0.22, 3.19, 0.49], turn: [0, 0, k * -0.12] }),
    ]),
    part(box(0.05, 0.2, 0.04), '#c4472f', { at: [0, 2.88, 0.49] }),
  ].map((p) => p.rotateY((side * Math.PI) / 2)))
  return merge([
    merge([
      part(box(4.2, 1.4, 4.2), white, { at: [0, 0, 0] }),
      part(box(4.3, 0.12, 4.3), gold, { at: [0, 0.72, 0] }),
      part(box(3.3, 0.6, 3.3), cloud, { at: [0, 1, 0] }),
      part(new THREE.SphereGeometry(1.45, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), white, { at: [0, 1.3, 0] }),
      part(box(0.95, 0.7, 0.95), gold, { at: [0, 3, 0] }),
      part(box(1.12, 0.1, 1.12), '#c4472f', { at: [0, 3.38, 0] }),
      ...Array.from({ length: 6 }, (_, i) => part(new THREE.CylinderGeometry(0.42 - i * 0.06, 0.5 - i * 0.06, 0.25, 8), gold, { at: [0, 3.56 + i * 0.25, 0] })),
      part(new THREE.ConeGeometry(0.13, 0.4, 6), gold, { at: [0, 5.2, 0] }),
      ...eyes,
    ], { at: [x, y - 0.3, z], size: [1.05, 1.05, 1.05] }),
    pole(35.5, 13, 1.4), pole(24.5, 13, 1.4),
    ...rope(tip, above(35.5, 1, 13), 10, 0.8), ...rope(tip, above(24.5, 1, 13), 10, 0.8),
  ])
}

/** Things the trekker cannot walk through: [x, z, turn, width, height, depth] */
const SOLID = [
  [-23.5, 28.6, 0.12, 5.1, 6, 5],
  [-22.5, 12.6, 0.35, 3.8, 3.2, 3.2],
  [30, 9.8, 0, 4.4, 4, 4.4],
  ...TENTS.map(([x, z, turn]) => [x, z, turn, 3.6, 2, 3.6]),
]

export default function Camps() {
  const high = useRef<THREE.Group>(null)
  // The rock hides these from the village, the busiest view, so they are not drawn there
  useFrame(() => { high.current!.visible = trekker.x > -20 || trekker.y > 10 })
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {SOLID.map(([x, z, turn, w, h, d], i) => <CuboidCollider key={i} position={[x, groundAt(x, z) + h / 2 - 0.3, z]} rotation={[0, turn, 0]} args={[w / 2, h / 2, d / 2]} />)}
      </RigidBody>
      <Prop build={buildTeahouse} />
      <group ref={high}>
        <Prop build={buildTents} />
        <Prop build={buildCandeo} />
        <Prop build={buildStupa} />
      </group>
    </>
  )
}
