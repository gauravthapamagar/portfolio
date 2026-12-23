'use client'
// Sunrise sky, snowy peaks and the sea of clouds. All of it is far away and none of it can be touched.
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { COLOURS, merge } from './build'
import { hash, noise, ridge, smooth } from './terrain'

/** Terrain below this is hidden by the clouds, so it is never built. */
export const CLOUDS = -5

function Dome() {
  return (
    <mesh frustumCulled={false}>
      <sphereGeometry args={[600, 24, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        vertexShader="varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
        fragmentShader={`varying vec3 p; void main(){
          float h = normalize(p).y; vec3 a = vec3(.95,.42,.24), b = vec3(.62,.24,.36), c = vec3(.10,.12,.34);
          vec3 col = mix(a, b, smoothstep(-.03, .13, h)); col = mix(col, c, smoothstep(.06, .4, h));
          col += vec3(1.,.65,.3) * pow(max(dot(normalize(p), normalize(vec3(-.62,.17,-.76))), 0.), 14.) * .55;
          gl_FragColor = vec4(col, 1.);
        }`}
      />
    </mesh>
  )
}

const PEAKS = 24
/** Every fourth of the circle is its own mesh, so the peaks behind the camera are skipped. */
function buildPeaks(quarter: number) {
  const violet = new THREE.Color('#4a4478'), snow = new THREE.Color('#fff0ee'), c = new THREE.Color()
  return merge(Array.from({ length: PEAKS / 4 }, (_, n) => {
    const i = quarter * (PEAKS / 4) + n
    const angle = (i / PEAKS) * Math.PI * 2 + (hash(i, 31) - 0.5) * 0.12
    const away = 195 + hash(i, 32) * 70, tall = 40 + hash(i, 33) * 38, wide = tall * (0.95 + hash(i, 34) * 0.3)
    const cone = new THREE.ConeGeometry(wide, tall, 19, 9, true)
    const p = cone.getAttribute('position')
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), down = 0.5 - y / tall, a = Math.atan2(p.getZ(k), p.getX(k))
      const s = 1 + (ridge(Math.cos(a) * 2 + i * 7, Math.sin(a) * 2 + down * 2.2) - 0.55) * 0.95 * Math.min(1, down * 3)
      p.setXYZ(k, p.getX(k) * s, y + (noise(Math.cos(a) * 3 + i * 5, Math.sin(a) * 3 + down * 9) - 0.5) * tall * 0.09, p.getZ(k) * s)
    }
    const g = cone.toNonIndexed()
    cone.dispose()
    g.deleteAttribute('uv')
    const q = g.getAttribute('position'), colours = new Float32Array(q.count * 3)
    for (let k = 0; k < q.count; k += 3) {
      const y = (q.getY(k) + q.getY(k + 1) + q.getY(k + 2)) / 3 / tall + 0.5
      c.copy(violet).lerp(snow, smooth(0.38, 0.54, y + (hash(k, i) - 0.5) * 0.12))
      for (let v = 0; v < 3; v++) c.toArray(colours, (k + v) * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    return g.translate(Math.cos(angle) * away, tall / 2 - 16, Math.sin(angle) * away)
  }))
}
function Peaks() {
  const quarters = useMemo(() => [0, 1, 2, 3].map(buildPeaks), [])
  return quarters.map((geometry) => <mesh key={geometry.uuid} geometry={geometry}><meshStandardMaterial vertexColors flatShading roughness={0.92} /></mesh>)
}

const spare = new THREE.Object3D()
/** One ring of cloud tops. Only the upper half of each puff is built, because the rest is never seen. */
function Ring({ count, from, to, speed, seed }: { count: number; from: number; to: number; speed: number; seed: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    for (let i = 0; i < count; i++) {
      // golden-angle steps cover the ring evenly, with no holes and no visible pattern
      const a = i * 2.39996 + hash(i, seed), r = Math.sqrt(from ** 2 + ((i + hash(i, seed + 1)) / count) * (to ** 2 - from ** 2))
      const s = (6 + hash(i, seed + 2) * 7) * (0.8 + r / 110)
      spare.position.set(Math.cos(a) * r, -8.2 - hash(i, seed + 3) * 2.5 - s * 0.1, Math.sin(a) * r - 4)
      spare.rotation.set(0, hash(i, seed + 4) * 6, 0)
      spare.scale.set(s, s * (0.36 + hash(i, seed + 5) * 0.2), s * (0.8 + hash(i, seed + 6) * 0.2))
      spare.updateMatrix()
      mesh.current!.setMatrixAt(i, spare.matrix)
    }
    mesh.current!.instanceMatrix.needsUpdate = true
  }, [count, from, to, seed])
  useFrame((_, delta) => { mesh.current!.rotation.y += delta * speed })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={COLOURS.cloud} roughness={1} emissive="#d97f86" emissiveIntensity={0.2} />
    </instancedMesh>
  )
}

export default function Sky() {
  return (
    <>
      <Dome />
      <Peaks />
      {/* Two rings at different speeds, so the sea slowly changes shape */}
      <Ring count={80} from={52} to={110} speed={0.01} seed={41} />
      <Ring count={70} from={105} to={240} speed={-0.003} seed={51} />
      <mesh rotation-x={-Math.PI / 2} position-y={CLOUDS - 1.6}><circleGeometry args={[560, 40]} /><meshStandardMaterial color={COLOURS.cloud} emissive="#d97f86" emissiveIntensity={0.2} roughness={1} /></mesh>
    </>
  )
}
