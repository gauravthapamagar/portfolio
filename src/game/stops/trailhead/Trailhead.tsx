'use client'
// Stop 1: a pagoda temple, two brick houses and a signpost.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { profile } from '@/content/profile'
import { useGame } from '../../state/store'
import { COLOURS, box, merge, part, stone as pebble } from '../../world/build'
import { facing, masonry, openWindow, pitched, type Pieces } from '../../world/house'
import Prop from '../../world/Prop'
import Smoke, { chimney } from '../../world/Smoke'
import { groundAt, height } from '../../world/terrain'

const { brick, roof, wood, stone, gold } = COLOURS
const TEMPLE = { x: -38.6, z: 28.6, turn: 0.15, size: 1.02 }
const HOUSES = [{ x: -44.2, z: 29.6, turn: 0.45, size: 0.8 }, { x: -33.6, z: 30, turn: -0.12, size: 0.72 }]
const SIGN = { x: -30.4, z: 32.3, turn: -0.5 }

function house() {
  const p: Pieces = []
  p.push(
    part(masonry(4.2, 0.9, 3.4, 0.98), '#aea69c', { at: [0, -0.05, 0], of: 'wall' }),
    part(box(3.7, 4.6, 2.9), brick, { at: [0, 2.6, 0] }),
    ...[1.9, 3.4].map((y) => part(box(3.85, 0.14, 3.05), wood, { at: [0, y, 0] })),
    // Beam ends show under each floor, and slanted struts hold the eaves, as on old brick houses
    ...[1.76, 3.26].flatMap((y) => [-1.6, -0.96, -0.32, 0.32, 0.96, 1.6].map((x) => part(box(0.11, 0.11, 0.2), wood, { at: [x, y, 1.48] }))),
    ...[-1.7, -0.57, 0.57, 1.7].map((x) => part(box(0.09, 0.8, 0.09), wood, { at: [x, 4.55, 1.72], turn: [0.7, 0, 0] })),
    part(box(0.45, 1.3, 0.45), brick, { at: [1.3, 5.7, -0.7] }),
    part(box(0.56, 0.1, 0.56), stone, { at: [1.3, 6.38, -0.7] }),
  )
  pitched(p, { long: 4.75, wide: 4.5, high: 1.2, y: 4.82, colour: roof, wall: brick })
  for (const x of [-1, 1]) {
    p.push(part(box(0.86, 1.3, 0.1), wood, { at: [x * 0.95, 1.05, 1.47] }), part(box(0.62, 1.12, 0.05), '#5a3b34', { at: [x * 0.95, 0.98, 1.52] }), part(box(1.15, 0.1, 0.2), wood, { at: [x * 0.95, 1.72, 1.5] }))
    p.push(part(box(0.05, 1.1, 0.04), wood, { at: [x * 0.95, 0.98, 1.55] }), part(new THREE.TorusGeometry(0.05, 0.012, 4, 8), gold, { at: [x * 0.95 + 0.09, 1, 1.56] }))
    const side: Pieces = []
    for (const y of [2.62, 4.1]) openWindow(side, [0, y, 1.86], 0.55, 0.62, true)
    p.push(facing(side, (x * Math.PI) / 2))
  }
  for (const y of [2.62, 4.1]) for (const x of [-1.15, 0, 1.15]) openWindow(p, [x, y, 1.46], x ? 0.5 : 0.62, 0.62, !!x)
  return p
}

function temple() {
  const p: Pieces = []
  const shine = '#ffc858'
  ;[5.6, 4.7, 3.8].forEach((w, i) => p.push(part(i ? box(w, 0.55, w) : masonry(w, 1.4, w, 0.98), i ? '#a8604a' : '#aea69c', { of: i ? 'brick' : 'wall', at: [0, i ? i * 0.5 + 0.25 : -0.17, 0] })))
  for (let i = 0; i < 4; i++) p.push(part(box(1.5, 0.28, 0.42), stone, { at: [0, 0.28 + i * 0.27, 3.2 - i * 0.36] })) // front steps
  for (const x of [-1, 1]) p.push(part(box(0.34, 0.62, 0.5), stone, { at: [x * 1.05, 1.02, 2.5] }), part(new THREE.IcosahedronGeometry(0.24, 0), stone, { at: [x * 1.05, 1.5, 2.55] })) // guardians
  let y = 1.5
  for (const [w, h, r] of [[2.3, 1.7, 2.75], [1.65, 1.15, 2.1], [1.05, 0.95, 1.45]]) {
    p.push(
      part(box(w, h, w), brick, { at: [0, y + h / 2, 0] }),
      part(new THREE.CylinderGeometry(r * 1.42, r * 1.42, 0.12, 4), shine, { at: [0, y + h, 0], turn: [0, Math.PI / 4, 0] }),
      part(new THREE.CylinderGeometry(w * 0.42, r * 1.4, 0.95, 4), roof, { at: [0, y + h + 0.52, 0], turn: [0, Math.PI / 4, 0] }),
      part(box(w * 0.4 + 0.75, 0.1, 0.22), gold, { at: [0, y + h * 0.72 + 0.1, w / 2 + 0.08] }),
    )
    // The door and the windows above it, on all four sides
    for (let side = 0; side < 4; side++) {
      const pane: Pieces = []
      openWindow(pane, [0, y + h * 0.4, w / 2], w * (side ? 0.3 : 0.4), h * 0.56, side > 0 || y > 2, y < 2)
      p.push(facing(pane, (side * Math.PI) / 2))
    }
    // Carved struts under each roof, on all four sides
    const out = (r - w / 2) * 0.62, drop = h * 0.42
    for (let side = 0; side < 4; side++) {
      const face = part(box(0.09, Math.hypot(out, drop), 0.09), gold, { at: [0, 0, 0], turn: [Math.atan2(out, drop), 0, 0] })
      for (const x of [-0.42, 0.42]) p.push(face.clone().translate(x * w, y + h - drop / 2 - 0.05, w / 2 + out / 2).rotateY((side * Math.PI) / 2))
      face.dispose()
    }
    // Upturned corners
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2
      p.push(part(new THREE.ConeGeometry(0.09, 0.42, 4), shine, { at: [Math.cos(a) * r * 1.4, y + h + 0.17, Math.sin(a) * r * 1.4] }))
    }
    y += h + 0.85
  }
  p.push(part(new THREE.CylinderGeometry(0.3, 0.42, 0.2, 8), shine, { at: [0, y - 0.02, 0] }), part(new THREE.SphereGeometry(0.22, 7, 5), shine, { at: [0, y + 0.16, 0] }), part(new THREE.ConeGeometry(0.17, 1.15, 8), shine, { at: [0, y + 0.75, 0] }))
  return p
}

function buildVillage() {
  const all: Pieces = []
  const stand = (p: Pieces, { x, z, turn, size }: typeof TEMPLE, sink: number) => {
    const place = { at: [x, height(x, z) - sink, z] as [number, number, number], turn: [0, turn, 0] as [number, number, number], size: [size, size, size] as [number, number, number] }
    all.push(merge(p, place))
  }
  stand(temple(), TEMPLE, 0.3)
  HOUSES.forEach((h) => stand(house(), h, 0.2))
  all.push(merge([
    part(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6), '#7a4a33', { at: [0, 1.1, 0] }),
    part(new THREE.CylinderGeometry(0, 0.16, 0.2, 6), roof, { at: [0, 2.48, 0] }),
    part(box(2.3, 0.94, 0.09), '#8d5533', { at: [0, 1.78, 0.09] }),
    ...[0, 1, 2, 3].map((i) => part(pebble(0.27, i, 1), stone, { at: [Math.cos(i * 1.6) * 0.24, 0, Math.sin(i * 1.6) * 0.24], turn: [i, i, 0] })),
  ], { at: [SIGN.x, height(SIGN.x, SIGN.z), SIGN.z], turn: [0, SIGN.turn, 0] }))
  return merge(all)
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

const CHIMNEYS = HOUSES.map(({ x, z, turn, size }) => chimney([1.3, 6.45, -0.7], { x, y: height(x, z) - 0.2, z, turn, size }))

function Village() {
  const sign = useMemo(() => drawSign(), [])
  useEffect(() => () => sign.dispose(), [sign])
  return (
    <>
      <Prop build={buildVillage} />
      <group position={[SIGN.x, height(SIGN.x, SIGN.z), SIGN.z]} rotation-y={SIGN.turn}>
        <mesh position={[0, 1.78, 0.14]} receiveShadow><planeGeometry args={[2.2, 0.825]} /><meshStandardMaterial map={sign} roughness={0.9} /></mesh>
      </group>
      <Smoke from={CHIMNEYS} />
    </>
  )
}

export default function Trailhead() {
  const near = useGame((s) => s.near.village)
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {SOLID.map(([x, z, turn, w, h, d], i) => <CuboidCollider key={i} position={[x, groundAt(x, z) + h / 2 - 0.3, z]} rotation={[0, turn, 0]} args={[w / 2, h / 2, d / 2]} />)}
      </RigidBody>
      {near && <Village />}
    </>
  )
}
