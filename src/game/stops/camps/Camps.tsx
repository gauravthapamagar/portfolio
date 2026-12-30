'use client'
// The teahouse, base camp, Candeo camp and the stupa. What moves there is in Phone.tsx, Pods.tsx and MapBoard.tsx.
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../../state/store'
import { phone } from '../../state/quality'
import { COLOURS, ROPE, box, flagRope, gable, merge, part } from '../../world/build'
import { facing, masonry, openWindow, pitched, type Pieces } from '../../world/house'
import Smoke, { chimney } from '../../world/Smoke'
import { groundAt, height } from '../../world/terrain'
import Prop from '../../world/Prop'
import MapBoard, { MAP, buildBoard } from './MapBoard'
import Phone from './Phone'
import Pods, { PLACES, SIZE } from './Pods'
import { HALF, LONG, TALL, drape } from './tent'

const { brick, wood, stone, gold, cloud } = COLOURS
const CREAM = '#f7ead6', TIMBER = '#7a4a33'

/** The same pieces again on the far side, so a building looks finished from the trail and from the valley. */
const bothSides = (pieces: Pieces) => pieces.flatMap((p) => [p, p.clone().rotateY(Math.PI)])

/** A plastered house with a brick base and a painted roof. With `big`, an upper floor and a balcony. */
function house(x: number, z: number, turn: number, size: number, roof: string, big = false) {
  const top = big ? 4.05 : 2.45
  const front: Pieces = []
  for (const y of big ? [1.6, 3.25] : [1.6]) for (const a of [-1.25, 1.25]) openWindow(front, [a, y, 1.5], 0.66, 0.82)
  front.push(
    part(box(0.95, 1.55, 0.08), wood, { at: [0, 1.2, 1.5] }),
    part(box(0.72, 1.35, 0.1), '#2f6f8f', { at: [0, 1.15, 1.52] }),
    part(box(0.05, 1.35, 0.03), wood, { at: [0, 1.15, 1.58] }), // the two leaves of the door
    part(masonry(1.3, 0.24, 0.6, 1), '#aea69c', { at: [0, 0.46, 2], of: 'wall' }),
    ...[-2, -1, 0, 1, 2].map((k) => part(box(0.09, 0.09, 0.62), wood, { at: [k, top - 0.02, 1.75] })), // rafters
  )
  if (big) front.push(
    part(box(4.5, 0.14, 1), TIMBER, { at: [0, 2.45, 1.9] }),
    ...[2.8, 3.1].map((y) => part(box(4.5, 0.07, 0.07), TIMBER, { at: [0, y, 2.34] })),
    ...[-2, -1.35, -0.7, 0, 0.7, 1.35, 2].map((k) => part(box(0.08, 0.7, 0.08), TIMBER, { at: [k * 1.08, 2.8, 2.34] })),
    ...[-2.1, 2.1].map((k) => part(box(0.12, 2.4, 0.12), TIMBER, { at: [k, 1.3, 2.3] })),
  )
  const roofed: Pieces = [], sides: Pieces = []
  pitched(roofed, { long: 5, wide: 4.5, high: 1.35, y: top, colour: roof, wall: CREAM })
  for (const y of big ? [1.7, 3.25] : [1.7]) openWindow(sides, [0.5, y, 2], 0.6, 0.76)
  return merge([
    part(masonry(4.6, 1.4, 3.8, 0.97), '#aea69c', { at: [0, -0.25, 0], of: 'wall' }),
    part(box(4, top - 0.35, 3), CREAM, { at: [0, 0.35 + (top - 0.35) / 2, 0] }),
    part(box(4.06, 0.5, 3.06), brick, { at: [0, 0.7, 0] }),
    ...roofed, facing(sides.map((p) => p.clone()), Math.PI / 2), facing(sides, -Math.PI / 2),
    part(box(0.42, 1.2, 0.42), brick, { at: [1.3, top + 1.05, -0.6] }),
    part(box(0.54, 0.1, 0.54), stone, { at: [1.3, top + 1.68, -0.6] }),
    ...(big ? front : bothSides(front)), // the teahouse has its back to the rock
  ], { at: [x, height(x, z) - 0.15, z], turn: [0, turn, 0], size: [size, size, size] })
}

const TABLE = { at: [-19.6, height(-19.6, 31.7), 31.7] as [number, number, number], turn: [0, -0.62, 0] as [number, number, number] }
/** Where the phone stands on the table, leaning on the pot. */
const PHONE = { at: new THREE.Vector3(-0.3, 0.885, 0.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), TABLE.turn[1]).add(new THREE.Vector3(...TABLE.at)), turn: -1.05 }
/** A brass pot with a spout, a lid and a handle, and two cups. */
const teaPot = () => [
  part(new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.13, 0.05], [0.135, 0.1], [0.1, 0.17], [0.06, 0.2], [0.05, 0.205], [0.02, 0.225], [0.02, 0.25], [0.001, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)), 12), gold, { at: [-0.16, 0.765, 0] }),
  part(new THREE.CylinderGeometry(0.012, 0.028, 0.17, 6), gold, { at: [-0.02, 0.89, 0], turn: [0, 0, -0.85] }),
  part(new THREE.TorusGeometry(0.075, 0.011, 4, 9, Math.PI), wood, { at: [-0.16, 0.97, 0] }),
  ...[[0.34, 0.12], [0.5, -0.14]].map(([x, z]) => part(new THREE.CylinderGeometry(0.045, 0.032, 0.075, 8), '#fff6ea', { at: [x, 0.8, z] })),
]
const buildTeahouse = () => merge([
    house(-23.5, 28.6, 0.12, 1.12, '#c4472f', true),
    // a table with a tea pot, and two benches
    merge([part(box(1.5, 0.09, 0.7), TIMBER, { at: [0, 0.72, 0] }), ...[-0.55, 0.55].map((k) => part(box(0.1, 0.9, 0.5), wood, { at: [k, 0.28, 0] })), ...[-0.72, 0.72].map((k) => part(box(1.5, 0.45, 0.26), TIMBER, { at: [0, 0.16, k] })), ...teaPot()], TABLE),
])

const TENTS = [[-4.4, 17.2, -0.15], [-0.2, 17.4, 0.2], [3.9, 17.6, -0.3]]
/** One side of a tent: cloth that breathes in the wind. Its shape is in tent.ts. */
function sheet(side: number, colour: string, seed: number) {
  const [nx, ny] = phone() ? [5, 3] : [9, 6], g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.getAttribute('position'), lift: number[] = []
  for (let k = 0; k < p.count; k++) {
    const [x, y, z, belly] = drape(side, p.getX(k) + 0.5, 0.5 - p.getY(k))
    p.setXYZ(k, x, y, -side * z)
    lift.push(belly)
  }
  g.computeVertexNormals()
  const order = Array.from(g.index!.array), cloth = part(g, colour, { of: 'cloth' }), push = cloth.getAttribute('push')
  order.forEach((from, k) => push.setXYZ(k, -1, lift[from] * 0.075, seed + side + p.getZ(from) * 0.8))
  return cloth
}
/** Three tents that stay up, with a lamp in each, and the boards of the two that move. */
const boards = (seed: number) => [part(masonry(3.4, 0.8, 3.4, 0.97, seed), '#aea69c', { at: [0, -0.2, 0], of: 'wall' }), part(box(3.1, 0.06, 3.1), TIMBER, { at: [0, 0.22, 0] })]
const pitch = (x: number, z: number, turn: number) => ({ at: [x, height(x, z) - 0.1, z] as [number, number, number], turn: [0, turn, 0] as [number, number, number], size: [SIZE, SIZE, SIZE] as [number, number, number] })
const buildTents = () => merge([...PLACES.map(([x, z, turn], i) => merge(boards(i + 6), pitch(x, z, turn))), ...TENTS.map(([x, z, turn], i) => {
  const colour = ['#cf5f1c', '#dd8428', '#d9731f'][i], room = '#e0a060', trim = '#d8c3a0'
  const line = (a: [number, number, number], b: [number, number, number]) => {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b)
    return part(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, 0.012, 3), trim, { of: 'rope' })
  }
  const ridge = part(new THREE.CylinderGeometry(0.02, 0.02, LONG + 0.5, 5).rotateX(Math.PI / 2), TIMBER, { at: [0, TALL + 0.24, 0] })
  return merge([
    ...boards(i + 3),
    ...[-1, 1].map((side) => sheet(side, colour, i * 1.7)), ridge,
    ...bothSides([
      part(gable(HALF * 2 - 0.24, TALL - 0.1, 0.02), colour, { at: [0, 0.25, 1.2], of: 'cloth' }),
      part(gable(1.05, 1.32, 0.01).translate(0, -0.62, 0), room, { at: [0, 0.89, 1.24], of: 'room', push: [0.52, 0.66, 2.43 + i * 0.13] }),
      ...[-1, 1].map((k) => part(new THREE.CylinderGeometry(0.05, 0.085, 1.36, 6), colour, { at: [k * 0.3, 0.88, 1.29], turn: [0, 0, k * 0.38], of: 'cloth' })), // the door, rolled to both sides
      ...[-1, 1].map((k) => part(new THREE.CylinderGeometry(0.028, 0.028, 2.36, 5), TIMBER, { at: [k * 0.7, 1.16, 1.4], turn: [0, 0, k * 0.655] })), // crossed poles
      line([0, TALL + 0.22, 1.5], [0.12, 0.2, 2.5]), line([-HALF, 0.36, 0.9], [-1.95, 0.05, 1.2]), line([HALF, 0.36, 0.9], [1.95, 0.05, 1.2]),
    ]),
  ], pitch(x, z, turn))
})])

const above = (x: number, up: number, z: number) => new THREE.Vector3(x, height(x, z) + up, z)
const pole = (x: number, z: number, high = 3.2) => part(new THREE.CylinderGeometry(0.07, 0.1, high, 6), TIMBER, { at: [x, height(x, z) + high / 2 - 0.2, z] })

const buildCandeo = () => merge([
  house(-22.5, 12.6, 0.35, 0.82, '#2f8f83'),
  pole(-19, 12.5), pole(-25.6, 10.4), buildBoard(),
  ...flagRope(ROPE.candeo, above(-19, 2.9, 12.5), above(-25.6, 2.9, 10.4), 13, 0.7, 0.5),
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
      part(new THREE.SphereGeometry(1.45, ...(phone() ? [18, 7] as const : [32, 12] as const), 0, Math.PI * 2, 0, Math.PI / 2), white, { at: [0, 1.3, 0] }),
      part(box(0.95, 0.7, 0.95), gold, { at: [0, 3, 0] }),
      part(box(1.12, 0.1, 1.12), '#c4472f', { at: [0, 3.38, 0] }),
      ...Array.from({ length: 6 }, (_, i) => part(new THREE.CylinderGeometry(0.42 - i * 0.06, 0.5 - i * 0.06, 0.25, 8), gold, { at: [0, 3.56 + i * 0.25, 0] })),
      part(new THREE.ConeGeometry(0.13, 0.4, 6), gold, { at: [0, 5.2, 0] }),
      ...eyes,
    ], { at: [x, y - 0.3, z], size: [1.05, 1.05, 1.05] }),
    pole(35.5, 13, 1.4), pole(24.5, 13, 1.4),
    ...flagRope(ROPE.stupa, tip, above(35.5, 1, 13), 14, 0.8, 0.45), ...flagRope(ROPE.stupa + 1, tip, above(24.5, 1, 13), 14, 0.8, 0.45),
  ])
}

/** Things the trekker cannot walk through: [x, z, turn, width, height, depth] */
const SOLID = [
  [-23.5, 28.6, 0.12, 5.1, 6, 5],
  [-22.5, 12.6, 0.35, 3.8, 3.2, 3.2],
  [30, 9.8, 0, 4.4, 4, 4.4],
  ...[...TENTS, ...PLACES].map(([x, z, turn]) => [x as number, z as number, turn as number, 3.6, 2, 3.6]),
  [TABLE.at[0], TABLE.at[2], TABLE.turn[1], 1.5, 1, 1.6],
  [MAP.x, MAP.z, MAP.turn, 2.2, 2.6, 0.3],
]

const TEAHOUSE = [chimney([1.3, 5.75, -0.6], { x: -23.5, y: height(-23.5, 28.6) - 0.15, z: 28.6, turn: 0.12, size: 1.12 })]
const CANDEO = [chimney([1.3, 4.15, -0.6], { x: -22.5, y: height(-22.5, 12.6) - 0.15, z: 12.6, turn: 0.35, size: 0.82 })]
export default function Camps() {
  const near = useGame((s) => s.near)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {SOLID.map(([x, z, turn, w, h, d], i) => <CuboidCollider key={i} position={[x, groundAt(x, z) + h / 2 - 0.3, z]} rotation={[0, turn, 0]} args={[w / 2, h / 2, d / 2]} />)}
      </RigidBody>
      {near.teahouse && <><Prop build={buildTeahouse} /><Phone at={PHONE.at} turn={PHONE.turn} /><Smoke from={TEAHOUSE} /></>}
      {near.tents && <><Prop build={buildTents} /><Pods /></>}
      {near.candeo && <><Prop build={buildCandeo} /><MapBoard /><Smoke from={CANDEO} /></>}
      {near.stupa && <Prop build={buildStupa} />}
    </>
  )
}
