'use client'
// The whole mountain.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { input } from '../player/input'
import { nearAt } from '../state/near'
import { LEVELS, phone } from '../state/quality'
import { useGame } from '../state/store'
import Discoveries from '../stops/Discoveries'
import Bridge from '../stops/bridge/Bridge'
import Camps from '../stops/camps/Camps'
import Summit from '../stops/summit/Summit'
import Trailhead from '../stops/trailhead/Trailhead'
import { stats } from '../ui/stats'
import { wind } from './build'
import { sway } from './cloth'
import { SUN } from './air'
import { ground, pictures, unpack } from './ground'
import { buildLand } from './land'
import { MIRRORED } from './River'
import Hamlet from './Hamlet'
import { RoomsReady } from './Prop'
import Sky from './Sky'
import Snow from './Snow'
import { corners, groundAt } from './terrain'
import Woods from './Woods'

const slope = new THREE.Vector3()
const mirrored = (mesh: THREE.Object3D | null) => { mesh?.layers.enable(MIRRORED) }

function Terrain() {
  const { pieces, index } = useMemo(() => buildLand(), [])
  // Drawn after the houses, whose walls hide some of it, and before the trees, many of which it hides
  return (
    <RigidBody type="fixed" colliders={false}>
      <TrimeshCollider args={[corners, index]} />
      {pieces.map(({ geometry, fine, coarse }) => (
        <mesh ref={mirrored} key={geometry.uuid} geometry={geometry} renderOrder={0.3} castShadow receiveShadow onBeforeShadow={() => geometry.setDrawRange(fine, coarse)} onAfterShadow={() => geometry.setDrawRange(0, fine)}>
          <meshLambertMaterial ref={ground} />
        </mesh>
      ))}
    </RigidBody>
  )
}

const UP = new THREE.Vector3(0, 0, 1)
/** Shows where a tap is taking the trekker. */
function TapMark() {
  const mesh = useRef<THREE.Mesh>(null)
  useFrame(() => {
    const { on, x, z } = input.tap, m = mesh.current!
    m.visible = on
    if (!on || (m.position.x === x && m.position.z === z)) return
    m.position.set(x, groundAt(x, z) + 0.12, z)
    slope.set(groundAt(x - 0.4, z) - groundAt(x + 0.4, z), 0.8, groundAt(x, z - 0.4) - groundAt(x, z + 0.4)).normalize()
    m.quaternion.setFromUnitVectors(UP, slope) // lies on the ground
  })
  return <mesh ref={mesh} visible={false}><torusGeometry args={[0.42, 0.06, 4, 20]} /><meshBasicMaterial color="#ffc62e" /></mesh>
}

const AWAY = SUN.clone().multiplyScalar(90)
/** One low sun whose shadow follows the camera, so a small shadow map stays sharp. */
function Light({ shadows, reach }: { shadows: number; reach: number }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const target = sun.current!.target
    scene.add(target)
    sun.current!.layers.enable(MIRRORED)
    return () => { scene.remove(target) }
  }, [scene])
  const odd = useRef(false)
  useFrame(({ camera }) => {
    const { target, position, shadow } = sun.current!
    // Shadows are drawn again every second frame, which nobody sees
    shadow.autoUpdate = false
    if ((odd.current = !odd.current)) return
    shadow.needsUpdate = true
    camera.getWorldDirection(target.position).multiplyScalar(15).add(camera.position)
    // whole steps only, or shadow edges shimmer while walking
    target.position.set(Math.round(target.position.x / 2) * 2, Math.round(target.position.y / 2) * 2, Math.round(target.position.z / 2) * 2)
    position.copy(target.position).add(AWAY)
  })
  return (
      <directionalLight ref={sun} color="#ffc78a" intensity={5.4} shadow-radius={3.5} castShadow={shadows > 0} shadow-mapSize={[shadows, shadows]} shadow-bias={-0.0006} shadow-normalBias={0.08}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 170]} />
      </directionalLight>
  )
}

export default function World() {
  const photos = useLoader(THREE.ImageLoader, useMemo(() => pictures(), []))
  useMemo(() => unpack(photos), [photos])
  const { shadows, reach } = LEVELS[useGame((s) => s.quality)], touch = Number(useMemo(() => phone(), []))
  const snowy = useGame((s) => s.near.summit)
  useFrame((_, delta) => {
    wind.value += delta
    sway(delta)
    const { near } = useGame.getState(), next = nearAt(stats.progress, near)
    if (next !== near) useGame.setState({ near: next })
  })
  return (
    <>
      <fog attach="fog" args={['#fff']} />{/* see air.ts */}
      <Light key={shadows} shadows={shadows} reach={reach[touch]} />
      <Sky />
      <Hamlet />
      <RoomsReady />
      <Terrain />
      <Bridge />
      <Trailhead />
      <Camps />
      <Summit />
      <Woods />
      <Discoveries />
      {snowy && <Snow />}
      <TapMark />
    </>
  )
}
