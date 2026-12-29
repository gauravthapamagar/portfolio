'use client'
// Stop 6: the cairn, its prayer flags and the bell. Ringing it unfurls the flags; Player.tsx flies the camera.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../../state/store'
import { trekker } from '../../state/trekker'
import { COLOURS, GLOW, alive, box, flagRope, merge, part } from '../../world/build'
import { hash, height } from '../../world/terrain'
import Prop from '../../world/Prop'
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
const buildRopes = () => ROPES.map((end) => flagRope(new THREE.Vector3(SUMMIT.x, SUMMIT.y + 6.8, SUMMIT.z), end, 13, 1, 0.72))

function buildStill() {
  const at = (x: number, y: number, z: number): [number, number, number] => [SUMMIT.x + x, SUMMIT.y + y, SUMMIT.z + z]
  return merge([
    part(new THREE.CylinderGeometry(1.2, 1.7, 1.2, 8), '#948c84', { at: at(0, 0, 0) }),
    part(new THREE.CylinderGeometry(0.8, 1.2, 0.7, 8), '#aea69c', { at: at(0, 0.95, 0) }),
    ...Array.from({ length: 9 }, (_, i) => part(new THREE.DodecahedronGeometry(0.26 + hash(i, 71) * 0.2, 0), i % 2 ? stone : '#aea69c', { at: at(Math.cos(i * 0.7) * 1.75, -0.2, Math.sin(i * 0.7) * 1.75), turn: [i, i * 2, 0] })),
    part(new THREE.CylinderGeometry(0.09, 0.12, 6.4, 6), TIMBER, { at: at(0, 3.8, 0) }),
    part(new THREE.CylinderGeometry(0.12, 0.16, 0.3, 6), gold, { at: at(0, 6.95, 0) }),
    part(new THREE.OctahedronGeometry(0.55), GLOW.marker, { at: at(0, 7.8, 0) }),
    ...ROPES.flatMap(({ x, y, z }) => [part(new THREE.CylinderGeometry(0.06, 0.09, 1.5, 5), TIMBER, { at: [x, y - 0.6, z] }), part(new THREE.DodecahedronGeometry(0.3, 0), stone, { at: [x, y - 0.95, z] })]),
    merge([
      ...[-0.85, 0.85].flatMap((k) => [
        part(new THREE.CylinderGeometry(0.09, 0.12, 3.4, 6), TIMBER, { at: [k, -0.8, 0] }),
        part(box(0.1, 0.55, 0.1), wood, { at: [k * 0.76, 0.55, 0], turn: [0, 0, k * 0.9] }),
        part(new THREE.DodecahedronGeometry(0.27, 0), stone, { at: [k, -2.2, 0.1] }),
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
const bronze = (material: THREE.Material | null) => alive(material)
const furls = (material: THREE.Material | null) => alive(material, unfurl)

function Flags() {
  const rung = useGame((s) => s.bell !== 'quiet')
  const { flags, bell } = useMemo(() => ({ flags: merge(buildRopes().flatMap(({ rope, flags }) => [rope, ...flags])), bell: buildBell() }), [])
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
      <mesh geometry={flags} castShadow={rung} receiveShadow><meshStandardMaterial ref={furls} vertexColors /></mesh>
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
