'use client'
// Phase 2: the whole trail in plain grey. Later phases replace the blocks stop by stop.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { CHECKPOINTS } from '../state/checkpoints'
import { useGame } from '../state/store'
import { CELLS, SIZE, cellTriangles, corners, groundAt, hash, noise, smooth, terrainAt, trailDistance } from './terrain'
import { BRIDGE, GORGE, TRAIL_LENGTH, deckHeight, trailAt } from './trail'

const CLOUDS = -5 // terrain below this is never seen, so it is never built
const CHUNKS = 5

/** Terrain pieces, so whatever is behind the camera or outside the shadow is not drawn. */
function buildTerrain() {
  const rock = new THREE.Color('#6f7488'), flat = new THREE.Color('#979db0'), path = new THREE.Color('#eef0fa'), c = new THREE.Color()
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
  const geometries = chunks.filter((c) => c.length).map((index) => {
    const geometry = new THREE.BufferGeometry()
    const position = new Float32Array(index.length * 3)
    index.forEach((v, k) => position.set(corners.subarray(v * 3, v * 3 + 3), k * 3))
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
      c.offsetHSL(0, 0, (hash(x, z) - 0.5) * 0.04)
      for (let v = 0; v < 3; v++) c.toArray(color, (k + v) * 3)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
    return geometry
  })
  return { geometries, index: new Uint32Array(all) }
}

function Terrain() {
  const { geometries, index } = useMemo(() => buildTerrain(), [])
  return (
    <RigidBody type="fixed" colliders={false}>
      <TrimeshCollider args={[corners, index]} />
      {geometries.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} castShadow receiveShadow>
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

// Rough sizes and places of every building, taken from the concept scene
const walls: Block[] = []
const roofs: Block[] = [] // a four-sided cone, one unit wide and high
const put = (list: Block[], x: number, z: number, turn: number, up: number, size: number[], ground = groundAt(x, z)) => list.push({ at: [x, ground - 0.3 + up + size[1] / 2, z], turn, size })
const house = (x: number, z: number, turn: number, w: number, h: number, d: number) => {
  put(walls, x, z, turn, 0, [w, h, d])
  put(roofs, x, z, turn, h, [w * 1.25, 1.4, d * 1.35])
}
house(-44.2, 29.6, 0.45, 3, 4.1, 2.4)
house(-33.6, 30, -0.12, 2.7, 3.7, 2.1)
put(walls, -38.6, 28.6, 0.15, 0, [5.4, 1.3, 5.4])
let tier = 1.3
for (const [w, h, r] of [[2.3, 1.7, 5.4], [1.65, 1.15, 4.1], [1.05, 0.95, 2.9]]) {
  put(walls, -38.6, 28.6, 0.15, tier, [w, h, w])
  put(roofs, -38.6, 28.6, 0.15, tier + h, [r, 1, r])
  tier += h + 0.8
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

/** Lamp posts both sides of the trail, and pines where the concept has them. */
function Dressing() {
  const { posts, lower, upper } = useMemo(() => {
    const posts: Block[] = []
    const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }
    for (let s = 4, k = 0; s < TRAIL_LENGTH - 4; s += 5, k++) {
      trailAt(s, a); trailAt(s + 0.3, b)
      if (Math.abs(a.x - GORGE.x) < 8.5 && a.z > 24) continue
      const length = Math.hypot(b.x - a.x, b.z - a.z), side = k % 2 ? 1.6 : -1.6
      const x = a.x - ((b.z - a.z) / length) * side, z = a.z + ((b.x - a.x) / length) * side
      posts.push({ at: [x, terrainAt(x, z) + 0.45, z], turn: k, size: [0.12, 1.1, 0.12] })
    }
    const lower: Block[] = [], upper: Block[] = []
    for (let i = 0; i < 4000 && lower.length < 340; i++) {
      const x = hash(i, 5) * 104 - 52, z = hash(i, 6) * 80 - 30, y = terrainAt(x, z)
      if (y < 0.2 || y > 25 || noise(x * 0.1 + 9, z * 0.1) < 0.36) continue
      if (Math.abs(terrainAt(x + 0.8, z) - y) + Math.abs(terrainAt(x, z + 0.8) - y) > 1.75) continue
      if (trailDistance[nearestCorner(x, z)] < 4.2 || (Math.abs(x - GORGE.x) < 8 && z > 14)) continue
      if (walls.some(({ at }) => Math.hypot(at[0] - x, at[2] - z) < 5)) continue
      const s = 0.8 + hash(i, 7) * 0.7
      lower.push({ at: [x, y + 1.5 * s, z], turn: i, size: [2.1 * s, 2.6 * s, 2.1 * s] })
      upper.push({ at: [x, y + 3.1 * s, z], turn: i + 1, size: [1.4 * s, 2 * s, 1.4 * s] })
    }
    return { posts, lower, upper }
  }, [])
  const pine = <coneGeometry args={[0.5, 1, 6, 1, true]} />
  return (
    <>
      <Blocks list={posts} color="#454a5e" />
      <Blocks list={lower} color="#5a6076" shape={pine} />
      <Blocks list={upper} color="#6e748b" shape={pine} />
    </>
  )
}
const nearestCorner = (x: number, z: number) => Math.round(((z + SIZE / 2) / SIZE) * CELLS) * (CELLS + 1) + Math.round(((x + SIZE / 2) / SIZE) * CELLS)

/** A ring at each checkpoint, and a marker that floats over the next one. */
function Checkpoints() {
  const saved = useGame((s) => s.checkpoint)
  const marker = useRef<THREE.Mesh>(null)
  const spots = useMemo(() => CHECKPOINTS.map((s) => { const p = trailAt(s, new THREE.Vector3()); return p.setY(groundAt(p.x, p.z)) }), [])
  const next = spots[saved + 1]
  useFrame(({ clock }) => {
    if (!marker.current || !next) return
    marker.current.position.y = next.y + 3 + Math.sin(clock.elapsedTime * 2) * 0.2
    marker.current.rotation.y = clock.elapsedTime
  })
  return (
    <>
      {spots.map((p, i) => (
        <mesh key={i} position={[p.x, p.y + 0.15, p.z]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[1.05, 0.07, 5, 28]} />
          <meshBasicMaterial color={i <= saved ? '#23d5ee' : '#f4eef0'} />
        </mesh>
      ))}
      {next && <mesh ref={marker} position={[next.x, next.y + 3, next.z]}><octahedronGeometry args={[0.35]} /><meshBasicMaterial color="#ffc62e" /></mesh>}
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
    camera.getWorldDirection(target.position).multiplyScalar(12).add(camera.position)
    // whole steps only, or shadow edges shimmer while walking
    target.position.set(Math.round(target.position.x / 2) * 2, Math.round(target.position.y / 2) * 2, Math.round(target.position.z / 2) * 2)
    position.copy(target.position).add(SUN)
  })
  return (
    <>
      <hemisphereLight args={['#ffd9cf', '#4b4a78', 1.55]} />
      <directionalLight ref={sun} color="#ffc48a" intensity={4.2} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.08}>
        <orthographicCamera attach="shadow-camera" args={[-26, 26, 26, -26, 1, 170]} />
      </directionalLight>
      <directionalLight color="#ff7aa0" intensity={1.1} position={[60, 25, -60]} />
    </>
  )
}

function Sky() {
  return (
    <>
      <mesh frustumCulled={false}>
        <sphereGeometry args={[600, 24, 16]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          vertexShader="varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader={`varying vec3 p; void main(){
            float h = normalize(p).y; vec3 a = vec3(.95,.42,.24), b = vec3(.62,.24,.36), c = vec3(.10,.12,.34);
            vec3 col = mix(a, b, smoothstep(-.03, .13, h)); col = mix(col, c, smoothstep(.06, .4, h));
            float s = max(dot(normalize(p), normalize(vec3(-.62,.17,-.76))), 0.); col += vec3(1.,.65,.3) * pow(s, 14.) * .55 + vec3(1.,.85,.6) * pow(s, 500.) * 3.;
            gl_FragColor = vec4(col, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb = mix(vec3(.718,.498,.612), gl_FragColor.rgb, smoothstep(-.01, .09, h)); // the fog colour, so the horizon has no edge
          }`}
        />
      </mesh>
      {/* Stands in for the sea of clouds */}
      <mesh rotation-x={-Math.PI / 2} position-y={CLOUDS}><circleGeometry args={[560, 40]} /><meshStandardMaterial color="#cfd2e0" roughness={1} /></mesh>
    </>
  )
}

export default function World() {
  return (
    <>
      <fog attach="fog" args={['#b77f9c', 60, 420]} />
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
