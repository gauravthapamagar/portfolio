'use client'
// Stop 6: the cairn, its prayer flags and the bell. Ringing it unfurls the flags; Player.tsx flies the camera.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../../state/store'
import { trekker } from '../../state/trekker'
import { phone } from '../../state/quality'
import { COLOURS, GLOW, ROPE, alive, box, flagRope, merge, part, stone as pebble } from '../../world/build'
import { hash, height } from '../../world/terrain'
import Prop from '../../world/Prop'
import { KIND } from '../../world/surface'
import { SUMMIT } from '../../world/trail'

const { stone, wood, gold, roof } = COLOURS
const TIMBER = '#7a4a33'
/** Beside the last steps of the trail, in the wide gap between the first and last rope. */
const BELL = { x: 4.3, z: SUMMIT.z - 1.5, turn: 0.75 }
const HANG = new THREE.Vector3(BELL.x, height(BELL.x, BELL.z) + 2.3, BELL.z)

// The trail comes in at 17 degrees, so no rope crosses it or the bell
const ROPES = [62, 111, 160, 209, 258, 307].map((degrees) => {
  const a = (degrees * Math.PI) / 180, x = SUMMIT.x + Math.cos(a) * 8.5, z = SUMMIT.z + Math.sin(a) * 8.5
  return new THREE.Vector3(x, height(x, z) + 0.9, z)
})
const buildRopes = () => ROPES.flatMap((end, i) => flagRope(ROPE.summit + i, new THREE.Vector3(SUMMIT.x, SUMMIT.y + 6.8, SUMMIT.z), end, 13, 1, 0.78))

/** Flat stones laid ring on ring, each ring a little further in. A dark core keeps daylight out of the gaps. */
function cairn() {
  const big = phone() ? 0.44 : 0.33, high = phone() ? 0.42 : 0.32, pile = [part(new THREE.CylinderGeometry(0.35, 1.25, 1.9, 7), '#8f8a82', { at: [0, 0.35, 0] })]
  for (let ring = 0, y = -0.35; y < 1.45; ring++, y += high) {
    const r = 1.52 - (y + 0.35) * 0.62, many = Math.round((r * Math.PI * 2) / (big * 1.72))
    for (let i = 0; i < many; i++) {
      const own = ring * 31 + i, a = ((i + ring * 0.5 + (hash(own, 71) - 0.5) * 0.35) / many) * Math.PI * 2, s = big * (0.85 + hash(own, 72) * 0.45)
      pile.push(part(pebble(s, own % 9, 1), ['#a39b90', '#8f8a82', '#aea69c'][own % 3], { at: [Math.cos(a) * r, y + (hash(own, 73) - 0.5) * 0.09, Math.sin(a) * r], turn: [(hash(own, 74) - 0.5) * 0.3, -a, (hash(own, 75) - 0.5) * 0.3], size: [0.95, 0.62, 1.15], of: 'stone' }))
    }
  }
  return pile
}
/** How far below the bell's beam the ground is, under a point of its frame: `x` along the beam, `z` across it. */
const footing = (x: number, z = 0) => HANG.y - height(HANG.x + Math.cos(BELL.turn) * x + Math.sin(BELL.turn) * z, HANG.z - Math.sin(BELL.turn) * x + Math.cos(BELL.turn) * z)

function buildStill() {
  const at = (x: number, y: number, z: number): [number, number, number] => [SUMMIT.x + x, SUMMIT.y + y, SUMMIT.z + z]
  return merge([
    ...cairn().map((p) => p.translate(SUMMIT.x, SUMMIT.y, SUMMIT.z)),
    part(new THREE.CylinderGeometry(0.09, 0.12, 6.4, 6), TIMBER, { at: at(0, 3.8, 0) }),
    part(new THREE.CylinderGeometry(0.12, 0.16, 0.3, 6), gold, { at: at(0, 6.95, 0) }),
    part(new THREE.OctahedronGeometry(0.55), GLOW.marker, { at: at(0, 7.8, 0) }),
    ...ROPES.flatMap(({ x, y, z }) => [part(new THREE.CylinderGeometry(0.06, 0.09, 1.5, 5), TIMBER, { at: [x, y - 0.6, z] }), part(pebble(0.34, 3), stone, { at: [x, y - 0.95, z] })]),
    merge([
      ...[-0.85, 0.85].flatMap((k) => [
        part(new THREE.CylinderGeometry(0.09, 0.12, footing(k) + 1.3, 7), TIMBER, { at: [k, 0.9 - (footing(k) + 1.3) / 2, 0] }),
        part(box(0.1, 0.55, 0.1), wood, { at: [k * 0.76, 0.55, 0], turn: [0, 0, k * 0.9] }),
        ...[0, 1, 2, 3].map((i) => [i, k + Math.cos(i * 1.7) * 0.26, Math.sin(i * 1.7) * 0.26]).map(([i, x, z]) => part(pebble(0.22 + hash(i, k) * 0.1, i + 2, 1), stone, { at: [x, 0.03 - footing(x, z), z], turn: [i, i * 2, 0], size: [1, 0.7, 1] })),
      ]),
      part(box(2.5, 0.18, 0.22), wood, { at: [0, 0.86, 0] }),
      part(new THREE.CylinderGeometry(0.06, 0.5, 0.34, 4).rotateY(Math.PI / 4), roof, { at: [0, 1.12, 0], size: [3.6, 1, 1] }),
    ], { at: [HANG.x, HANG.y, HANG.z], turn: [0, BELL.turn, 0] }),
  ])
}

/** Hangs from its own middle point, so turning it swings it. */
const buildBell = () => merge([
  part(new THREE.LatheGeometry([[0, 0.02], [0.16, 0], [0.24, -0.1], [0.28, -0.42], [0.36, -0.66], [0.5, -0.84], [0.44, -0.84], [0.3, -0.6], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 24), gold),
  part(new THREE.CylinderGeometry(0.31, 0.33, 0.05, 10), roof, { at: [0, -0.46, 0] }),
  part(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4), wood, { at: [0, -0.5, 0] }),
  part(new THREE.IcosahedronGeometry(0.12, 0), wood, { at: [0, -0.94, 0] }),
  part(box(0.07, 0.85, 0.07), wood, { at: [0, 0.38, 0] }),
])

const unfurl = { value: 0 } // seconds since the bell first rang
const bronze = (material: THREE.Material | null) => alive(material, undefined, [KIND.metal, KIND.tile, KIND.woodY])
const furls = (material: THREE.Material | null) => alive(material, unfurl)

function Flags() {
  const rung = useGame((s) => s.bell !== 'quiet')
  const { flags, bell } = useMemo(() => ({ flags: merge(buildRopes()), bell: buildBell() }), [])
  const swing = useRef<THREE.Mesh>(null)
  const small = useRef<THREE.Group>(null)
  const since = useRef(99)
  useEffect(() => () => { flags.dispose(); bell.dispose() }, [flags, bell])
  useEffect(() => useGame.subscribe((now, before) => { if (now.bell === 'ringing' && before.bell !== 'ringing') since.current = 0 }), [])
  useFrame((_, delta) => {
    const game = useGame.getState()
    if (game.paused) return
    if (game.bell === 'quiet') unfurl.value = 0
    else unfurl.value = since.current > 90 ? 99 : unfurl.value + delta // reduced motion: open at once
    since.current += delta
    const t = since.current
    swing.current!.rotation.set(0, BELL.turn, 0)
    swing.current!.rotateX(0.75 * Math.sin(t * 4.6) * Math.exp(-t * 0.55))
    small.current!.visible = rung || trekker.y > 20 // ropes, rolled flags and the bell are too small to see from below
  })
  return (
    <group ref={small}>
      <mesh geometry={flags} castShadow={rung} receiveShadow><meshLambertMaterial ref={furls} vertexColors /></mesh>
      <mesh ref={swing} geometry={bell} position={HANG} castShadow><meshStandardMaterial ref={bronze} vertexColors emissive="#c77a10" emissiveIntensity={0.15} /></mesh>
    </group>
  )
}

export default function Summit() {
  const near = useGame((s) => s.near.summit)
  useFrame(() => {
    const game = useGame.getState(), atBell = Math.hypot(trekker.x - BELL.x, trekker.z - BELL.z) < 4 && trekker.y > 40
    if (!game.paused && atBell !== game.atBell) useGame.setState({ atBell })
  })
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[SUMMIT.x, SUMMIT.y + 0.5, SUMMIT.z]} args={[1.2, 1, 1.2]} />
        <CuboidCollider position={[HANG.x, HANG.y - 0.7, HANG.z]} rotation={[0, BELL.turn, 0]} args={[1, 1.7, 0.3]} />
      </RigidBody>
      {near && <><Prop build={buildStill} /><Flags /></>}
    </>
  )
}
