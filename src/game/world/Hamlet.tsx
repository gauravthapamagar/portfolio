'use client'
// A small village on a hillside across the valley, its foot in the clouds. One house, drawn many times in one draw call, and the rock it stands on.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { box, merge, part } from './build'
import { KIND, surface } from './surface'
import { hash, noise, ridge, smooth } from './terrain'
import { phone } from '../state/quality'

const AT = { x: -141, y: -8, z: -31 }
const LIT: [number, number, number] = [3.4, 1.7, 0.5]

function buildHouse() {
  const p = [
    part(box(4.6, 9, 4.2), '#c8a273', { at: [0, -1.6, 0], of: 'plain' }), // stands deep in the hill
    part(box(4.9, 0.5, 4.5), '#4a1c12', { at: [0, 2.7, 0], of: 'plain' }),
    part(box(5.1, 0.16, 4.7), '#6d5a4c', { at: [0, 3.02, 0], of: 'plain' }),
  ]
  const pane = (x: number, y: number, z: number, turn: number, lit: boolean) => {
    const side = (w: number, h: number, colour: string | [number, number, number], out: number) => part(new THREE.PlaneGeometry(w, h), colour, { at: [x + Math.sin(turn) * out, y, z + Math.cos(turn) * out], turn: [0, turn, 0], of: 'plain' })
    p.push(side(0.98, 1.3, '#3a1f18', 0.03), side(0.6, 0.86, lit ? LIT : '#1d1512', 0.06))
  }
  for (const y of [-0.9, 1.35]) {
    for (const x of [-1.4, 0, 1.4]) pane(x, y, 2.1, 0, hash(x + 3, y) > 0.45)
    for (const k of [-1, 1]) for (const z of [-0.9, 0.9]) pane(k * 2.3, y, z, (k * Math.PI) / 2, hash(z + k * 3, y) > 0.6)
  }
  return merge(p)
}

const FRONT = Math.atan2(8 - AT.z, -AT.x), [OUT, SIDE] = [new THREE.Vector2(Math.cos(FRONT), Math.sin(FRONT)), new THREE.Vector2(-Math.sin(FRONT), Math.cos(FRONT))]
/** Height of the spur the village stands on: `u` metres to the side, `v` metres towards the trail from its crest. */
const spur = (u: number, v: number) => 19 * Math.exp(-((u / 25) ** 2) - (v / (v > 0 ? 13 : 18)) ** 2) + (ridge(u * 0.075 + 7, v * 0.09 + 3) - 0.5) * 17 * Math.min(1, Math.hypot(u / 1.4, v) / 13) - 14 * smooth(17, 34, Math.hypot(u / 1.7, v))
const stand = (u: number, v: number) => [AT.x + OUT.x * v + SIDE.x * u, AT.y + spur(u, v), AT.z + OUT.y * v + SIDE.y * u] as const

function hill() {
  const [nu, nv] = phone() ? [22, 12] : [40, 22], g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.getAttribute('position'), tint = new THREE.Color()
  for (let k = 0; k < p.count; k++) p.setXYZ(k, ...stand(p.getX(k) * 120 + (hash(k, 81) - 0.5) * 1.6, p.getY(k) * 62 + (hash(k, 82) - 0.5) * 1.6))
  g.computeVertexNormals()
  const n = g.getAttribute('normal'), order = Array.from(g.index!.array), land = part(g, '#ffffff', { of: 'plain' }), colour = land.getAttribute('color') // too far away for a photo of rock
  // Bare rock where it is steep, dry grass where it is not
  order.forEach((from, k) => tint.set('#6a6259').lerp(new THREE.Color('#6b6a3c'), smooth(0.55, 0.8, n.getY(from) + (hash(from, 83) - 0.5) * 0.3)).lerp(new THREE.Color('#e6ecf5'), smooth(0.6, 0.72, noise(p.getX(from) * 0.16, p.getZ(from) * 0.16 + 9) * 0.75 + n.getY(from) * 0.2)).multiplyScalar(0.7 + hash(from, 84) * 0.6).toArray(colour.array, k * 3))
  return land
}

/** Rows of houses, each higher up the spur and shorter than the one below, with gaps as in a real village. A temple stands on top. */
function place(mesh: THREE.InstancedMesh | null) {
  if (!mesh) return
  const o = new THREE.Object3D(), tint = new THREE.Color()
  let n = 0
  const put = (u: number, v: number, size: number, tall: number, up = 0) => {
    const own = n + 1, [x, y, z] = stand(u, v)
    o.position.set(x, y + 1.4 * tall + up, z)
    o.rotation.set(0, Math.PI / 2 - FRONT - u * 0.018 + (hash(own, 68) - 0.5) * 0.3, 0)
    o.scale.set(size, tall, size)
    o.updateMatrix()
    mesh.setMatrixAt(n, o.matrix)
    mesh.setColorAt(n++, hash(own, 60) < 0.25 ? tint.set('#ffe9d0') : tint.setRGB(0.8, 0.68, 0.58).multiplyScalar(0.75 + hash(own, 61) * 0.45))
  }
  for (let row = 0; row < 6; row++) for (let u = -13.5 + row * 1.7; u <= 13.5 - row * 1.7; u += 3.3) {
    const own = row * 20 + Math.round(u)
    if (hash(own, 62) < 0.16) continue
    put(u + (hash(own, 63) - 0.5) * 1.6, 13.5 - row * 2.3 + (hash(own, 64) - 0.5) * 1.2, 0.5 + hash(own, 66) * 0.32, 0.5 + hash(own, 67) * 0.28)
  }
  put(0, 0, 0.85, 0.75)
  put(0, 0, 0.5, 0.55, 2.2)
  mesh.count = n
  mesh.computeBoundingSphere()
}

const paint = (material: THREE.Material | null) => surface(material, 'hamlet', [KIND.plain])
export default function Hamlet() {
  const { house, land } = useMemo(() => ({ house: buildHouse(), land: hill() }), [])
  useEffect(() => () => { house.dispose(); land.dispose() }, [house, land])
  return (
    <>
      <instancedMesh ref={place} args={[house, undefined, 64]} renderOrder={0.8}><meshLambertMaterial ref={paint} vertexColors /></instancedMesh>
      <mesh geometry={land} renderOrder={0.9}><meshLambertMaterial ref={paint} vertexColors /></mesh>
    </>
  )
}
