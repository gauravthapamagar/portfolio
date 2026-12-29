'use client'
// Grass and small wild flowers along the trail. Only the stretch around the trekker is sent to the graphics card.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { phone } from '../state/quality'
import { useGame } from '../state/store'
import { stats } from '../ui/stats'
import { hash, noise, terrainAt } from './terrain'
import { GORGE, TRAIL_LENGTH, trailAt } from './trail'
import { wind } from './build'
import { SKYLIGHT } from './surface'

const HIGHEST = 27 // above this only rock and snow
const BEHIND = 9, AHEAD = 30
const spare = new THREE.Object3D(), tint = new THREE.Color()

/** Tufts in trail order, so any stretch of the trail is one run of the list. */
function grow() {
  const PER_METRE = phone() ? 10 : 74
  const places: number[] = [], shades: number[] = [], starts: number[] = [0]
  const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }
  for (let m = 0; m < TRAIL_LENGTH; m++) {
    for (let k = 0; k < PER_METRE; k++) {
      const n = m * PER_METRE + k, s = m + hash(n, 301)
      trailAt(s, a); trailAt(s + 0.3, b)
      const length = Math.hypot(b.x - a.x, b.z - a.z), side = (k % 2 ? 1 : -1) * (1.2 + hash(n, 302) ** 1.7 * 5.6)
      const x = a.x - ((b.z - a.z) / length) * side, z = a.z + ((b.x - a.x) / length) * side, y = terrainAt(x, z)
      const steep = Math.max(Math.abs(terrainAt(x + 0.5, z) - y), Math.abs(terrainAt(x, z + 0.5) - y))
      if (y > HIGHEST - noise(x * 0.3, z * 0.3) * 6 || steep > 0.5 || (Math.abs(x - GORGE.x) < 7.6 && z > 22) || noise(x * 0.5 + 40, z * 0.5) < 0.3) continue
      const tall = (0.55 + hash(n, 303) * 0.75) * Math.min(1, 0.45 + (Math.abs(side) - 1.2) * 0.5)
      spare.position.set(x, y - 0.03, z)
      spare.rotation.set((hash(n, 304) - 0.5) * 0.3, hash(n, 305) * 6.3, (hash(n, 306) - 0.5) * 0.3)
      spare.scale.set(0.9 + hash(n, 307) * 0.6, tall, 0.9 + hash(n, 307) * 0.6)
      spare.updateMatrix()
      places.push(...spare.matrix.elements)
      const dry = Math.min(1, Math.max(0, (y - 11) / 13)) * 0.8 + hash(n, 308) * 0.25
      tint.setRGB(0.11 + dry * 0.3, 0.2 + dry * 0.08, 0.045 + dry * 0.03).multiplyScalar(0.75 + hash(n, 309) * 0.6)
      shades.push(tint.r, tint.g, tint.b)
    }
    starts.push(places.length / 16)
  }
  return { places: new Float32Array(places), shades: new Float32Array(shades), starts }
}

/** Five bent blades. Every ninth tuft carries a flower, coloured in the shader. */
function tuft() {
  const p: number[] = [], up: number[] = []
  for (let i = 0; i < 5; i++) {
    const turn = i * 2.4, x = Math.cos(turn) * 0.06, z = Math.sin(turn) * 0.06, lean = 0.1 + (i % 3) * 0.07, w = 0.016, tall = 0.24 + (i % 2) * 0.12
    const dx = -Math.sin(turn) * w, dz = Math.cos(turn) * w, mx = x + Math.cos(turn) * lean * 0.35, mz = z + Math.sin(turn) * lean * 0.35
    const ends = [[x - dx, 0, z - dz], [x + dx, 0, z + dz], [mx - dx * 0.8, tall * 0.55, mz - dz * 0.8], [mx + dx * 0.8, tall * 0.55, mz + dz * 0.8], [x + Math.cos(turn) * lean, tall, z + Math.sin(turn) * lean]]
    for (const k of [0, 1, 2, 1, 3, 2, 2, 3, 4]) { p.push(...ends[k]); up.push(ends[k][1] / tall) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)) // lit like the ground it grows from
  g.setAttribute('up', new THREE.Float32BufferAttribute(up, 1))
  return mergeVertices(g)
}

function blades(material: THREE.Material | null) {
  if (!material) return
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = `uniform float wind;\nattribute float up;\nvarying float vUp;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vUp = up;
      vec2 at = instanceMatrix[3].xz;
      float gust = sin(wind * 1.6 + at.x * .7 + at.y * .4) + .5 * sin(wind * 4.1 + at.x * 2.3);
      transformed.x += up * up * (.045 * gust + .05);
      transformed.z += up * up * .03 * gust;`)}`
    shader.fragmentShader = `varying float vUp;\n${shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(.35, 1.45, vUp);').replace('#include <emissivemap_fragment>', SKYLIGHT)}`
  }
  material.customProgramCacheKey = () => 'blades'
}

export default function Grass() {
  const quality = useGame((s) => s.quality)
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { places, shades, starts } = useMemo(() => grow(), [])
  const geometry = useMemo(() => tuft(), [])
  const most = useMemo(() => Math.max(...starts.map((from, m) => (starts[Math.min(starts.length - 1, m + BEHIND + AHEAD)] ?? from) - from)), [starts])
  const last = useRef(-99)
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => { last.current = -99 }, [quality])
  useFrame(() => {
    const m = Math.floor(stats.progress / 3) * 3, at = mesh.current!
    if (m === last.current) return
    last.current = m
    const clamp = (n: number) => Math.min(starts.length - 1, Math.max(0, n)), from = starts[clamp(m - BEHIND)], to = starts[clamp(m + AHEAD)]
    at.instanceMatrix.array.set(places.subarray(from * 16, to * 16))
    at.instanceColor!.array.set(shades.subarray(from * 3, to * 3))
    at.instanceMatrix.needsUpdate = at.instanceColor!.needsUpdate = true
    at.count = to - from
  })
  return (
    <instancedMesh ref={(m) => { mesh.current = m; m?.setColorAt(0, tint) }} args={[geometry, undefined, most]} receiveShadow frustumCulled={false}>
      <meshLambertMaterial ref={blades} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}
