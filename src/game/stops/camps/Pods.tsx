'use client'
// Stop 4: two tents. One stands and one lies packed on its boards. Loosen a rope and the first falls while the other goes up, as Kubernetes does with an app.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { profile } from '@/content/profile'
import { phone } from '../../state/quality'
import { calm, useGame } from '../../state/store'
import { alive, gable, part } from '../../world/build'
import { height } from '../../world/terrain'
import { ALONG, DOWN, HALF, LONG, STAND, TALL, drape, newPod, point, ridgeAt, settle, shift, stepPod, still, turn, type Pod } from './tent'

/** [x, z, turn, colour]. Phones have them 1.8 m further up the trail, or an upright one cuts the first in half. */
export const PLACES: [number, number, number, string][] = phone()
  ? [[-11.6, 14.7, 0.3, '#d9731f'], [-15.6, 13.65, 0.42, '#1f9fb8']]
  : [[-9.8, 15.3, 0.3, '#d9731f'], [-13.8, 14.4, 0.42, '#1f9fb8']]
export const SIZE = 1.15
const TIMBER = '#7a4a33', TRIM = '#d8c3a0', FOOT = 0.224, SPREAD = 1.419
const PAUSE = 1.5 // seconds from the fall until the next tent goes up

/** Tells a corner how to move: with points of the net, or with the poles. `w` is how much. */
type Tie = { points?: [k: number, w: number][]; ridge?: number; pole?: { side: number; end: number } }

/** All pieces of one tent, each corner tied to what carries it. */
function buildTent(colour: string, seed: number) {
  const pieces: THREE.BufferGeometry[] = [], ties: Tie[] = []
  const add = (g: THREE.BufferGeometry, tie: (x: number, y: number, z: number, k: number) => Tie) => {
    const p = g.getAttribute('position')
    for (let k = 0; k < p.count; k++) ties.push(tie(p.getX(k), p.getY(k), p.getZ(k), k))
    pieces.push(g)
  }
  for (const side of [0, 1]) {
    const g = new THREE.PlaneGeometry(1, 1, ALONG - 1, DOWN - 1), p = g.getAttribute('position'), faces = Array.from(g.index!.array), out = side ? faces.toReversed() : faces
    const belly = Array.from({ length: p.count }, (_, k) => { const [x, y, z, b] = drape(side * 2 - 1, (k % ALONG) / (ALONG - 1), Math.floor(k / ALONG) / (DOWN - 1)); p.setXYZ(k, x, y, z); return b })
    g.setIndex([...out, ...out.toReversed()]) // both sides, so the material can skip back faces
    const cloth = part(g, colour, { of: 'cloth' }), push = cloth.getAttribute('push'), order = [...out, ...out.toReversed()]
    order.forEach((from, k) => push.setXYZ(k, -1, belly[from] * 0.075 * (k < out.length ? 1 : -1), seed + side + p.getZ(from) * 0.8))
    add(cloth, (_x, _y, _z, k) => ({ points: [[point(side, order[k] % ALONG, Math.floor(order[k] / ALONG)), 1]] }))
  }
  for (const end of [0, 1]) {
    const z = end * 2 - 1, i = end * (ALONG - 1)
    // The end walls hang between the two sides
    for (const [wide, high, shade, out] of [[HALF * 2 - 0.24, TALL - 0.1, colour, 0], [1.05, 1.32, '#3a2114', 0.035]] as const) {
      add(part(gable(wide, high, 0.02), shade, { at: [0, 0.25, z * (1.2 + out) - 0.01], of: 'cloth' }), (x, y) => {
        const down = Math.min(1, Math.max(0, 1 - (y - 0.25) / TALL)), j = Math.min(DOWN - 1.001, down * (DOWN - 1)), row = Math.floor(j), f = j - row
        const right = Math.min(1, Math.max(0, (x / Math.max(0.05, HALF * down) + 1) / 2))
        return { points: [0, 1].flatMap((side) => [0, 1].map((n): [number, number] => [point(side, i, row + n), (side ? right : 1 - right) * (n ? f : 1 - f)])) }
      })
    }
    for (const side of [-1, 1]) {
      add(part(new THREE.CylinderGeometry(0.028, 0.028, 2.36, 5), TIMBER, { at: [side * 0.7, 1.16, z * 1.4], turn: [0, 0, side * STAND] }), () => ({ pole: { side, end } }))
      const foot = point(side < 0 ? 0 : 1, i, DOWN - 1)
      add(rope([side * HALF, 0.36, z * 0.9], [side * 1.95, 0.05, z * 1.2]), (x) => ({ points: [[foot, Math.min(1, Math.max(0, (1.95 - Math.abs(x)) / (1.95 - HALF)))]] }))
    }
    add(rope([0, TALL + 0.22, z * 1.5], [0.12, 0.2, z * 2.5]), (_x, y) => ({ ridge: Math.min(1, Math.max(0, (y - 0.2) / (TALL + 0.02))) }))
  }
  add(part(new THREE.CylinderGeometry(0.02, 0.02, LONG + 0.5, 5).rotateX(Math.PI / 2), TIMBER, { at: [0, TALL + 0.24, 0] }), () => ({ ridge: 1 }))
  return { pieces, ties }
}
function rope(a: [number, number, number], b: [number, number, number]) {
  return part(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, 0.012, 3), TRIM, { of: 'rope' })
}

const canvas = (material: THREE.Material | null) => alive(material)
function build() {
  const each = PLACES.map(([, , , colour], n) => buildTent(colour, n * 2.3)), pieces = each.flatMap((t) => t.pieces), names = Object.keys(pieces[0].attributes)
  const geometry = new THREE.BufferGeometry()
  for (const name of names) {
    const size = pieces[0].getAttribute(name).itemSize, all = new Float32Array(pieces.reduce((n, g) => n + g.getAttribute(name).count, 0) * size)
    pieces.reduce((at, g) => { all.set(g.getAttribute(name).array, at); return at + g.getAttribute(name).array.length }, 0)
    geometry.setAttribute(name, new THREE.BufferAttribute(all, size))
  }
  pieces.forEach((g) => g.dispose())
  const spots = PLACES.map(([x, z, turn]) => new THREE.Matrix4().compose(new THREE.Vector3(x, height(x, z) - 0.1, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(SIZE, SIZE, SIZE)))
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(spots[0]).lerp(new THREE.Vector3().setFromMatrixPosition(spots[1]), 0.5), 6)
  const rest = (name: string) => (geometry.getAttribute(name).array as Float32Array).slice()
  return { geometry, spots, ties: each.map((t) => t.ties), position: rest('position'), normal: rest('normal'), push: rest('push') }
}

const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, 1)
/** Puts every corner of tent `n` where its cloth and poles are now. */
function place({ geometry, spots, ties, position, normal, push }: ReturnType<typeof build>, n: number, pod: Pod) {
  const at = geometry.getAttribute('position') as THREE.BufferAttribute, facing = geometry.getAttribute('normal') as THREE.BufferAttribute, blow = geometry.getAttribute('push') as THREE.BufferAttribute
  const start = n ? ties[0].length : 0, own = ties[n], drop = pod.lean.map((lean) => ridgeAt(lean) - ridgeAt(STAND))
  const standing = Math.min(1, Math.max(0, 1 + drop[0] / 1.2))
  own.forEach((tie, k) => {
    const i = start + k
    v.fromArray(position, i * 3)
    if (tie.points) for (const [p, w] of tie.points) for (let c = 0; c < 3; c++) v.setComponent(c, v.getComponent(c) + shift(pod, p, c) * w)
    else if (tie.pole) {
      const { side, end } = tie.pole
      v.x -= side * SPREAD; v.y -= FOOT
      v.applyAxisAngle(axis, side * (pod.lean[end] - STAND))
      v.x += side * SPREAD; v.y += FOOT + (side > 0 ? 0.03 : 0.08) // one lies on the other
    } else v.y += (drop[0] + (drop[1] - drop[0]) * Math.min(1, Math.max(0, v.z / LONG + 0.5))) * tie.ridge!
    v.applyMatrix4(spots[n]).toArray(at.array, i * 3)
    v.fromArray(normal, i * 3).transformDirection(spots[n]).toArray(facing.array, i * 3)
    blow.array[i * 3 + 1] = push[i * 3 + 1] * standing
  })
  // The cloth is lit by the way it lies now
  const net = ALONG * DOWN
  for (const side of [0, 1]) {
    const sum = soft.fill(0), from = start + side * (ALONG - 1) * (DOWN - 1) * 12, half = (ALONG - 1) * (DOWN - 1) * 6
    const corner = (k: number) => own[from - start + k].points![0][0] - side * net
    for (let k = 0; k < half; k += 3) {
      v.fromBufferAttribute(at, from + k); a.fromBufferAttribute(at, from + k + 1).sub(v); b.fromBufferAttribute(at, from + k + 2).sub(v)
      a.cross(b)
      for (let c = 0; c < 3; c++) { const p = corner(k + c) * 3; sum[p] += a.x; sum[p + 1] += a.y; sum[p + 2] += a.z }
    }
    for (let k = 0; k < half * 2; k++) v.fromArray(sum, corner(k) * 3).normalize().multiplyScalar(k < half ? 1 : -1).toArray(facing.array, (from + k) * 3)
  }
  at.needsUpdate = facing.needsUpdate = blow.needsUpdate = true
}
const soft = new Float32Array(ALONG * DOWN * 3)

export default function Pods() {
  const tents = useMemo(() => build(), [])
  const pods = useRef<Pod[]>([]), up = useRef(0), clock = useRef(99), left = useRef(0)
  useEffect(() => {
    pods.current = [newPod(true), newPod(false)]
    up.current = 0
    pods.current.forEach((pod, n) => place(tents, n, pod))
    const swap = () => {
      if (clock.current < 90) return // one at a time
      turn(pods.current[up.current], false)
      up.current = 1 - up.current
      if (!calm()) return void (clock.current = 0)
      turn(pods.current[up.current], true)
      pods.current.forEach((pod, n) => { settle(pod); place(tents, n, pod) })
    }
    const unsubscribe = useGame.subscribe((now, before) => { if (now.atStop === 3 && ((now.acting === 3 && before.acting !== 3) || (now.reading && !before.reading && before.acting !== 3))) swap() })
    return () => { unsubscribe(); tents.geometry.dispose() }
  }, [tents])
  useFrame((_, delta) => {
    if (clock.current > 90) return
    left.current = Math.min(left.current + delta, 0.05)
    for (; left.current >= 1 / 60; left.current -= 1 / 60) {
      const was = clock.current
      clock.current += 1 / 60
      if (was < PAUSE && clock.current >= PAUSE) {
        turn(pods.current[up.current], true)
        const game = useGame.getState()
        if (!game.paused) game.say(profile.game.tents)
      }
      for (const pod of pods.current) if (!still(pod)) stepPod(pod)
    }
    pods.current.forEach((pod, n) => place(tents, n, pod))
    if (clock.current > PAUSE && pods.current.every(still)) clock.current = 99
  })
  return <mesh geometry={tents.geometry} castShadow receiveShadow><meshLambertMaterial ref={canvas} vertexColors /></mesh>
}
