'use client'
// The whole mountain. The Trailhead has its final art; later phases replace the grey blocks stop by stop.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { CHECKPOINTS } from '../state/checkpoints'
import { useGame } from '../state/store'
import Trailhead, { Copies, type Spot } from '../stops/trailhead/Trailhead'
import { COLOURS, GLOW, finished, merge, part, wind } from './build'
import Sky, { CLOUDS } from './Sky'
import { CELLS, SIZE, cellTriangles, corners, groundAt, hash, noise, smooth, terrainAt, trailDistance } from './terrain'
import { BRIDGE, GORGE, TRAIL_LENGTH, deckHeight, trailAt } from './trail'

const CHUNKS = 5

/** Terrain pieces, so whatever is behind the camera or outside the shadow is not drawn. */
function buildTerrain() {
  const rock = new THREE.Color('#6f7488'), flat = new THREE.Color('#979db0'), path = new THREE.Color('#eef0fa'), c = new THREE.Color()
  const [grass, moss, meadow, dirt, stone, stoneLight, snow] = [COLOURS.grass, COLOURS.moss, COLOURS.meadow, COLOURS.path, COLOURS.rock, COLOURS.rockLight, COLOURS.snow].map((colour) => new THREE.Color(colour))
  const real = new THREE.Color()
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
      c.copy(rock).lerp(flat, smooth(0.6, 0.85, normal.getY(k)))
      if (distance < 1.25 && normal.getY(k) > 0.7 && !gorge) c.copy(path)
      const done = finished(x)
      if (done > 0) {
        const y = (position[k * 3 + 1] + position[k * 3 + 4] + position[k * 3 + 7]) / 3, up = normal.getY(k), patch = noise(x * 0.12, z * 0.12)
        real.copy(moss).lerp(grass, smooth(0.25, 0.6, patch)).lerp(meadow, smooth(12, 25, y + patch * 8) * 0.85)
        real.lerp(patch > 0.5 ? stone : stoneLight, smooth(0.8, 0.62, up)).lerp(stoneLight, smooth(22, 29, y + patch * 5) * 0.7)
        real.lerp(snow, smooth(27, 32, y + patch * 7) * smooth(0.42, 0.66, up))
        if (distance < 1.35 && up > 0.75) real.lerp(dirt, 0.92)
        c.lerp(real, done)
      }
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

/** One thick strip that sags like the real bridge. Phase 4 turns it into planks. */
function Bridge() {
  const geometry = useMemo(() => {
    const { from, to, halfWidth, landing } = BRIDGE
    const g = new THREE.BoxGeometry(1, 0.14, halfWidth * 2, 34, 1, 1)
    const p = g.getAttribute('position')
    const length = Math.hypot(to.x - from.x, to.z - from.z)
    const ax = (to.x - from.x) / length, az = (to.z - from.z) / length
    for (let i = 0; i < p.count; i++) {
      const t = (p.getX(i) + 0.5) * (1 + landing) - landing
      const side = p.getZ(i)
      p.setXYZ(i, from.x + ax * length * t - az * side, deckHeight(t) + p.getY(i) - 0.07, from.z + az * length * t + ax * side)
    }
    return g
  }, [])
  const rails = useMemo(() => {
    const { from, to, halfWidth } = BRIDGE
    const side = new THREE.Vector3(-(to.z - from.z), 0, to.x - from.x).normalize()
    const list: Block[] = []
    for (const s of [-halfWidth, halfWidth]) {
      for (let i = 0; i < 20; i++) {
        const [a, b] = [i / 20, (i + 1) / 20].map((t) => from.clone().lerp(to, t).addScaledVector(side, s).setY(deckHeight(t) + 1.15 + 0.5 * (t * 2 - 1) ** 2))
        const mid = a.clone().add(b).multiplyScalar(0.5)
        list.push({ at: mid.toArray(), turn: -Math.atan2(b.z - a.z, b.x - a.x), tilt: Math.asin((b.y - a.y) / a.distanceTo(b)), size: [a.distanceTo(b), 0.07, 0.07] })
        list.push({ at: [a.x, a.y - 0.6, a.z], turn: 0, size: [0.05, 1.2, 0.05] })
      }
      for (const end of [from, to]) list.push({ at: [end.x + side.x * s * 1.2, end.y + 1, end.z + side.z * s * 1.2], turn: 0, size: [0.5, 3.6, 0.5] })
    }
    return list
  }, [])
  return (
    <>
      <RigidBody type="fixed" colliders="trimesh">
        <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial color="#c3c8d8" flatShading /></mesh>
      </RigidBody>
      <Blocks list={rails} color="#555a6e" />
    </>
  )
}

type Block = { at: number[]; turn: number; size: number[]; tilt?: number }
const spare = new THREE.Object3D()
spare.rotation.order = 'YXZ'

/** Many copies of one shape in a single draw call. */
function Blocks({ list, color, shape }: { list: Block[]; color: string; shape?: React.ReactElement }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    list.forEach(({ at, turn, size, tilt = 0 }, i) => {
      spare.position.fromArray(at)
      spare.rotation.set(0, turn, tilt)
      spare.scale.fromArray(size)
      spare.updateMatrix()
      mesh.current!.setMatrixAt(i, spare.matrix)
    })
    mesh.current!.instanceMatrix.needsUpdate = true
    mesh.current!.computeBoundingSphere()
  }, [list])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, list.length]} castShadow receiveShadow>
      {shape ?? <boxGeometry />}
      <meshStandardMaterial color={color} flatShading roughness={0.92} />
    </instancedMesh>
  )
}

// Rough sizes and places of the buildings still to come, taken from the concept scene
const walls: Block[] = []
const roofs: Block[] = [] // a four-sided cone, one unit wide and high
const put = (list: Block[], x: number, z: number, turn: number, up: number, size: number[], ground = groundAt(x, z)) => list.push({ at: [x, ground - 0.3 + up + size[1] / 2, z], turn, size })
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

const cone = <coneGeometry args={[Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4]} />

function Stops() {
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        {walls.map(({ at, turn, size }, i) => (
          <CuboidCollider key={i} position={at as [number, number, number]} rotation={[0, turn, 0]} args={size.map((n) => n / 2) as [number, number, number]} />
        ))}
      </RigidBody>
      <Blocks list={walls} color="#b4b9ca" />
      <Blocks list={roofs} color="#63687e" shape={cone} />
    </>
  )
}

/** Lamp posts both sides of the trail, and grey pines where the final woods are not planted yet. */
function Dressing() {
  const { lamps, posts, pines } = useMemo(() => {
    const posts: Block[] = [], lamps: Spot[] = []
    const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }
    for (let s = 0.5, k = 0; s < TRAIL_LENGTH - 4; s += 5, k++) {
      trailAt(s, a); trailAt(s + 0.3, b)
      if (Math.abs(a.x - GORGE.x) < 8.5 && a.z > 24) continue
      const length = Math.hypot(b.x - a.x, b.z - a.z), side = k % 2 ? -1.6 : 1.6
      const x = a.x - ((b.z - a.z) / length) * side, z = a.z + ((b.x - a.x) / length) * side
      if (finished(x) > 0.5) lamps.push({ x, y: terrainAt(x, z), z, size: 1, turn: k })
      else posts.push({ at: [x, terrainAt(x, z) + 0.45, z], turn: k, size: [0.12, 1.1, 0.12] })
    }
    const pines: Spot[] = []
    for (let i = 0; i < 4000 && pines.length < 340; i++) {
      const x = hash(i, 5) * 104 - 52, z = hash(i, 6) * 80 - 30, y = terrainAt(x, z)
      if (finished(x) >= 0.5 || y < 0.2 || y > 25 || noise(x * 0.1 + 9, z * 0.1) < 0.36) continue
      if (Math.abs(terrainAt(x + 0.8, z) - y) + Math.abs(terrainAt(x, z + 0.8) - y) > 1.75) continue
      if (trailDistanceAt(x, z) < 4.2 || (Math.abs(x - GORGE.x) < 8 && z > 14)) continue
      if (walls.some(({ at }) => Math.hypot(at[0] - x, at[2] - z) < 5)) continue
      pines.push({ x, y, z, size: 0.8 + hash(i, 7) * 0.7, turn: i })
    }
    return { lamps, posts, pines }
  }, [])
  const pine = useMemo(() => merge([
    part(new THREE.ConeGeometry(1.05, 2.6, 6, 1, true), '#6b7188', { at: [0, 1.5, 0] }),
    part(new THREE.ConeGeometry(0.7, 2, 6, 1, true), '#81879f', { at: [0, 3.1, 0], turn: [0, 1, 0] }),
  ]), [])
  return (
    <>
      <Trailhead lamps={lamps} trailDistanceAt={trailDistanceAt} />
      <Blocks list={posts} color="#454a5e" />
      <Copies spots={pines} geometry={pine} wave={0.035} />
    </>
  )
}
const trailDistanceAt = (x: number, z: number) => trailDistance[Math.round(((z + SIZE / 2) / SIZE) * CELLS) * (CELLS + 1) + Math.round(((x + SIZE / 2) / SIZE) * CELLS)]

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
      mesh.setMatrixAt(i, spare.matrix.makeRotationX(Math.PI / 2).setPosition(p.x, p.y + 0.15, p.z))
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
      <Dressing />
      <Checkpoints />
    </>
  )
}
