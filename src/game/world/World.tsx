'use client'
// The whole mountain.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame, useThree } from '@react-three/fiber'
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
import { SUN } from './air'
import { ground } from './surface'
import Sky, { CLOUDS } from './Sky'
import { CELLS, cellTriangles, corners, groundAt, noise, terrainAt, trailDistance } from './terrain'
import Woods from './Woods'

const CHUNKS = 5
const slope = new THREE.Vector3()

/** Terrain pieces, so whatever is behind the camera or outside the shadow is not drawn. */
function buildTerrain() {
  const all: number[] = []
  const chunks = Array.from({ length: CHUNKS ** 2 }, () => [] as number[])
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
    const cell = cellTriangles(i, j)
    for (const tri of [cell.slice(0, 3), cell.slice(3)]) {
      if (tri.every((v) => corners[v * 3 + 1] < CLOUDS)) continue
      all.push(...tri)
      chunks[Math.floor((j / CELLS) * CHUNKS) * CHUNKS + Math.floor((i / CELLS) * CHUNKS)].push(...tri)
    }
  }
  // Shadows use a coarser copy with a quarter of the triangles. Each corner sits at the lowest ground near it, so it never darkens the real surface.
  const shade = chunks.map(() => [] as number[])
  const low = (i: number, j: number) => {
    let y = Infinity
    for (let b = Math.max(0, j - 1); b <= Math.min(CELLS, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(CELLS, i + 1); a++) y = Math.min(y, corners[(b * (CELLS + 1) + a) * 3 + 1])
    const v = (j * (CELLS + 1) + i) * 3
    return [corners[v], y, corners[v + 2]]
  }
  for (let j = 0; j < CELLS; j += 2) for (let i = 0; i < CELLS; i += 2) {
    const [a, b, c, d] = [low(i, j), low(i, j + 2), low(i + 2, j), low(i + 2, j + 2)]
    if (Math.max(a[1], b[1], c[1], d[1]) < CLOUDS) continue
    shade[Math.floor((j / CELLS) * CHUNKS) * CHUNKS + Math.floor((i / CELLS) * CHUNKS)].push(...a, ...b, ...c, ...b, ...d, ...c)
  }
  const pieces = chunks.map((index, n) => ({ index, shade: shade[n] })).filter(({ index }) => index.length).map(({ index, shade }) => {
    const geometry = new THREE.BufferGeometry()
    const position = new Float32Array(index.length * 3 + shade.length)
    index.forEach((v, k) => position.set(corners.subarray(v * 3, v * 3 + 3), k * 3))
    position.set(shade, index.length * 3)
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    // What the ground shader needs: the way each corner faces, how far the trail is, and a slow change from patch to patch
    const normal = new Float32Array(position.length), trail = new Float32Array((position.length / 3) * 2)
    index.forEach((v, k) => {
      const x = corners[v * 3], z = corners[v * 3 + 2]
      slope.set(terrainAt(x - 0.6, z) - terrainAt(x + 0.6, z), 1.2, terrainAt(x, z - 0.6) - terrainAt(x, z + 0.6)).normalize().toArray(normal, k * 3)
      trail.set([trailDistance[v], noise(x * 0.12, z * 0.12)], k * 2)
    })
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
    geometry.setAttribute('trail', new THREE.BufferAttribute(trail, 2))
    // Corners that touch share one point, so the card works out each only once
    return { geometry: mergeVertices(geometry), fine: index.length, coarse: shade.length / 3 }
  })
  return { pieces, index: new Uint32Array(all) }
}

function Terrain() {
  const { pieces, index } = useMemo(() => buildTerrain(), [])
  // Drawn after the houses, whose walls hide some of it, and before the trees, many of which it hides
  return (
    <RigidBody type="fixed" colliders={false}>
      <TrimeshCollider args={[corners, index]} />
      {pieces.map(({ geometry, fine, coarse }) => (
        <mesh key={geometry.uuid} geometry={geometry} renderOrder={0.3} castShadow receiveShadow onBeforeShadow={() => geometry.setDrawRange(fine, coarse)} onAfterShadow={() => geometry.setDrawRange(0, fine)}>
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
  const { shadows, reach } = LEVELS[useGame((s) => s.quality)], touch = Number(useMemo(() => phone(), []))
  useFrame((_, delta) => {
    wind.value += delta
    const { near } = useGame.getState(), next = nearAt(stats.progress, near)
    if (next !== near) useGame.setState({ near: next })
  })
  return (
    <>
      <fog attach="fog" args={['#fff']} />{/* see air.ts */}
      <Light key={shadows} shadows={shadows} reach={reach[touch]} />
      <Sky />
      <Terrain />
      <Bridge />
      <Trailhead />
      <Camps />
      <Summit />
      <Woods />
      <Discoveries />
      <TapMark />
    </>
  )
}
