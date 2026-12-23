'use client'
// The whole mountain. Ground, woods, Trailhead and bridge have their final art; phase 5 replaces the grey buildings.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { CHECKPOINTS } from '../state/checkpoints'
import { useGame } from '../state/store'
import Bridge from '../stops/bridge/Bridge'
import Trailhead from '../stops/trailhead/Trailhead'
import { COLOURS, GLOW, box, merge, part, wind } from './build'
import Sky, { CLOUDS } from './Sky'
import { CELLS, cellTriangles, corners, groundAt, hash, noise, smooth, trailDistance } from './terrain'
import { GORGE, trailAt } from './trail'
import Woods from './Woods'

const CHUNKS = 5

/** Terrain pieces, so whatever is behind the camera or outside the shadow is not drawn. */
function buildTerrain() {
  const [grass, moss, meadow, dirt, stone, stoneLight, snow] = [COLOURS.grass, COLOURS.moss, COLOURS.meadow, COLOURS.path, COLOURS.rock, COLOURS.rockLight, COLOURS.snow].map((colour) => new THREE.Color(colour))
  const c = new THREE.Color()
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
    geometry.computeVertexNormals()
    const normal = geometry.getAttribute('normal')
    const color = new Float32Array(position.length)
    for (let k = 0; k < index.length; k += 3) {
      const x = position[k * 3], z = position[k * 3 + 2]
      const distance = (trailDistance[index[k]] + trailDistance[index[k + 1]] + trailDistance[index[k + 2]]) / 3
      const gorge = Math.abs(x - GORGE.x) < 5 && z > 24
      const y = (position[k * 3 + 1] + position[k * 3 + 4] + position[k * 3 + 7]) / 3, up = normal.getY(k), patch = noise(x * 0.12, z * 0.12)
      c.copy(moss).lerp(grass, smooth(0.25, 0.6, patch)).lerp(meadow, smooth(12, 25, y + patch * 8) * 0.85)
      c.lerp(patch > 0.5 ? stone : stoneLight, smooth(0.8, 0.62, up)).lerp(stoneLight, smooth(22, 29, y + patch * 5) * 0.7)
      c.lerp(snow, smooth(27, 32, y + patch * 7) * smooth(0.42, 0.66, up))
      if (distance < 1.35 && up > 0.75 && !gorge) c.lerp(dirt, 0.92)
      c.offsetHSL(0, 0, (hash(x, z) - 0.5) * 0.04)
      for (let v = 0; v < 3; v++) c.toArray(color, (k + v) * 3)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
    geometry.setDrawRange(0, index.length)
    return { geometry, fine: index.length, coarse: shade.length / 3 }
  })
  return { pieces, index: new Uint32Array(all) }
}

function Terrain() {
  const { pieces, index } = useMemo(() => buildTerrain(), [])
  return (
    <RigidBody type="fixed" colliders={false}>
      <TrimeshCollider args={[corners, index]} />
      {pieces.map(({ geometry, fine, coarse }) => (
        <mesh key={geometry.uuid} geometry={geometry} castShadow receiveShadow onBeforeShadow={() => geometry.setDrawRange(fine, coarse)} onAfterShadow={() => geometry.setDrawRange(0, fine)}>
          <meshStandardMaterial vertexColors flatShading roughness={0.92} />
        </mesh>
      ))}
    </RigidBody>
  )
}

type Vec = [number, number, number]
type Block = { at: Vec; turn: number; size: Vec }
// Rough sizes and places of the buildings still to come, taken from the concept scene
const walls: Block[] = []
const roofs: Block[] = [] // a four-sided cone, one unit wide and high
const put = (list: Block[], x: number, z: number, turn: number, up: number, size: Vec, ground = groundAt(x, z)) => list.push({ at: [x, ground - 0.3 + up + size[1] / 2, z], turn, size })
const house = (x: number, z: number, turn: number, w: number, h: number, d: number) => {
  put(walls, x, z, turn, 0, [w, h, d])
  put(roofs, x, z, turn, h, [w * 1.25, 1.4, d * 1.35])
}
house(-23.5, 28.6, 0.12, 4.5, 4.6, 3.4) // teahouse
house(-22.5, 12.6, 0.35, 3.3, 2.1, 2.5) // Candeo camp
put(walls, 30, 9.8, 0, 0, [4.4, 1.4, 4.4]) // stupa
put(walls, 30, 9.8, 0, 1.4, [2.4, 1.6, 2.4])
put(roofs, 30, 9.8, 0, 3, [1.2, 2.4, 1.2])
for (const [x, z, turn] of [[-8.5, 16.4, 0.3], [-4.4, 17.2, -0.15], [-0.2, 17.4, 0.2], [3.9, 17.6, -0.3]]) {
  put(walls, x, z, turn, 0, [3.6, 0.6, 3.6])
  put(roofs, x, z, turn, 0.6, [3.2, 2.1, 3.2])
}
put(walls, 0, -15, 0, 0, [2.4, 1.4, 2.4], 45.5) // summit cairn and pole
put(walls, 0, -15, 0, 1.4, [0.2, 5.4, 0.2], 45.5)

const buildStops = () => merge([
  ...walls.map(({ at, turn, size }) => part(box(1, 1, 1), '#b4b9ca', { at, turn: [0, turn, 0], size })),
  ...roofs.map(({ at, turn, size }) => part(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4), '#63687e', { at, turn: [0, turn, 0], size })),
])

function Stops() {
  const geometry = useMemo(() => buildStops(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {walls.map(({ at, turn, size }, i) => (
          <CuboidCollider key={i} position={at} rotation={[0, turn, 0]} args={size.map((n) => n / 2) as Vec} />
        ))}
      </RigidBody>
      <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading roughness={0.92} /></mesh>
    </>
  )
}

const ring = new THREE.Matrix4()
/** A ring at each checkpoint, and a marker that floats over the next one. */
function Checkpoints() {
  const saved = useGame((s) => s.checkpoint)
  const marker = useRef<THREE.Mesh>(null)
  const spots = useMemo(() => CHECKPOINTS.map((s) => { const p = trailAt(s, new THREE.Vector3()); return p.setY(groundAt(p.x, p.z)) }), [])
  const next = spots[saved + 1]
  const rings = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = rings.current!
    spots.forEach((p, i) => {
      mesh.setMatrixAt(i, ring.makeRotationX(Math.PI / 2).setPosition(p.x, p.y + 0.15, p.z))
      mesh.setColorAt(i, i <= saved ? new THREE.Color(...GLOW.saved) : new THREE.Color('#f4eef0'))
    })
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true
  }, [saved, spots])
  useFrame(({ clock }) => {
    if (!marker.current || !next) return
    marker.current.position.y = next.y + 3 + Math.sin(clock.elapsedTime * 2) * 0.2
    marker.current.rotation.y = clock.elapsedTime
  })
  return (
    <>
      <instancedMesh ref={rings} args={[undefined, undefined, spots.length]} frustumCulled={false}>
        <torusGeometry args={[1.05, 0.07, 5, 28]} />
        <meshBasicMaterial />
      </instancedMesh>
      {next && <mesh ref={marker} position={[next.x, next.y + 3, next.z]}><octahedronGeometry args={[0.35]} /><meshBasicMaterial color={GLOW.marker} /></mesh>}
    </>
  )
}

const SUN = new THREE.Vector3(-70, 62, 58).normalize().multiplyScalar(90)
/** One low sun whose shadow follows the camera, so a small shadow map stays sharp. */
function Light() {
  const sun = useRef<THREE.DirectionalLight>(null)
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const target = sun.current!.target
    scene.add(target)
    return () => { scene.remove(target) }
  }, [scene])
  useFrame(({ camera }) => {
    const { target, position } = sun.current!
    camera.getWorldDirection(target.position).multiplyScalar(15).add(camera.position)
    // whole steps only, or shadow edges shimmer while walking
    target.position.set(Math.round(target.position.x / 2) * 2, Math.round(target.position.y / 2) * 2, Math.round(target.position.z / 2) * 2)
    position.copy(target.position).add(SUN)
  })
  return (
    <>
      <hemisphereLight args={['#ffd9cf', '#4b4a78', 1.55]} />
      <directionalLight ref={sun} color="#ffc48a" intensity={4.2} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.08}>
        <orthographicCamera attach="shadow-camera" args={[-22, 22, 22, -22, 1, 170]} />
      </directionalLight>
      <directionalLight color="#ff7aa0" intensity={1.1} position={[60, 25, -60]} />
    </>
  )
}

export default function World() {
  useFrame((_, delta) => { wind.value += delta })
  return (
    <>
      <fog attach="fog" args={['#b77f9c', 110, 460]} />
      <Light />
      <Sky />
      <Terrain />
      <Bridge />
      <Stops />
      <Trailhead />
      <Woods />
      <Checkpoints />
    </>
  )
}
