'use client'
// The trekker: a person built in code on a small skeleton, moved by pose.ts. One mesh, so one draw call.
import { useEffect, useImperativeHandle, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { alive, box, merge, part } from '../world/build'
import { phone } from '../state/quality'
import type { Kind } from '../world/surface'
import type { Pose } from './pose'

const JOINTS = { hips: 0, torso: 1, head: 2, armL: 3, armR: 4, thighL: 5, shinL: 6, thighR: 7, shinR: 8, pole: 9, foreL: 10, foreR: 11, footL: 12, footR: 13 }
type Joint = keyof typeof JOINTS
// Where each joint sits with the feet at 0, and which one it hangs from. Parents come first.
const PLACES: Record<Joint, [Joint | null, number, number, number]> = {
  hips: [null, 0, 0.94, 0], torso: ['hips', 0, 1, 0], head: ['torso', 0, 1.56, 0], armL: ['torso', 0.215, 1.44, 0], armR: ['torso', -0.215, 1.44, 0],
  thighL: ['hips', 0.1, 0.92, 0], shinL: ['thighL', 0.105, 0.5, 0], thighR: ['hips', -0.1, 0.92, 0], shinR: ['thighR', -0.105, 0.5, 0],
  foreL: ['armL', 0.25, 1.17, 0], foreR: ['armR', -0.25, 1.17, 0], pole: ['foreR', -0.27, 0.9, 0.03],
  footL: ['shinL', 0.105, 0.085, 0], footR: ['shinR', -0.105, 0.085, 0],
}
const SKIN = '#b9764c', JACKET = '#1d5a70', TROUSERS = '#4a4238', PACK = '#a8362a', BOOT = '#4a3022', MAT = '#c99a35', TOPI = '#a02c40', DARK = '#1c1613', STRAP = '#2b2422'

/** 1 on a laptop. Phones draw the same person with fewer sides. */
let fine = 1
const sides = (n: number) => Math.max(4, Math.round(n * fine))
/** A round shape from [radius, height] pairs, bottom to top. */
const turned = (points: [number, number][], round = 14) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides(round))
const soft = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, fine < 1 ? 1 : 2, r)
const ball = (across = 10, down = 8) => new THREE.SphereGeometry(1, sides(across), sides(down))
const tube = (points: [number, number, number][], r: number, steps = 12, round = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), sides(steps), r, fine < 1 ? 4 : round)

/** A head shaped from a ball: jaw, chin, cheeks, brow, eye sockets, nose and lips. */
function face() {
  const g = new THREE.SphereGeometry(1, fine < 1 ? 18 : 30, fine < 1 ? 16 : 26).rotateY(-Math.PI / 2), p = g.getAttribute('position')
  const near = (x: number, y: number, a: number, b: number, w: number, h: number) => Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2)
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k), front = Math.max(0, z), low = Math.max(0, -y)
    let px = x * 0.105 * (1 - 0.3 * low ** 1.6), py = y * 0.142, pz = z * 0.122 * (1 - 0.12 * low)
    if (z > 0) {
      const u = px, v = py
      pz *= 0.93
      pz += near(u, v, 0, 0.034, 0.06, 0.02) * 0.007 // brow
      pz -= (near(u, v, -0.038, 0.012, 0.02, 0.015) + near(u, v, 0.038, 0.012, 0.02, 0.015)) * 0.014 // sockets
      pz += (near(u, v, -0.05, -0.022, 0.024, 0.022) + near(u, v, 0.05, -0.022, 0.024, 0.022)) * 0.007 // cheeks
      pz += near(u, v, 0, -0.105, 0.032, 0.026) * 0.016 // chin
      pz += near(u, v, 0, -0.066, 0.026, 0.014) * 0.007 // lips
      px *= 1 + front * near(0, v, 0, -0.03, 1, 0.04) * 0.04
    } else py += 0.004
    p.setXYZ(k, px, py, pz)
  }
  g.computeVertexNormals()
  return g
}

/** Everything worn or grown on one joint, already in place. */
function person(detail: number) {
  fine = detail
  const { torso, head, hips } = JOINTS
  const cloth = 'cloth' as const, leather = 'leather' as const, skin = 'skin' as const
  const add = (bone: number, of: Kind) => (shape: THREE.BufferGeometry, colour: string, at: [number, number, number] = [0, 0, 0], turn?: [number, number, number], size?: [number, number, number]) => part(shape, colour, { at, turn, size, bone, of })
  const wear = add(torso, cloth), hide = add(torso, leather), grown = add(head, skin), plain = add(head, 'plain')
  const pieces = [
    // Jacket: hem, waist, chest and shoulders, with a collar, a zip and a chest pocket
    wear(turned([[0, 0.86], [0.168, 0.87], [0.176, 0.9], [0.165, 0.98], [0.158, 1.08], [0.176, 1.2], [0.192, 1.32], [0.19, 1.41], [0.155, 1.485], [0.085, 1.53], [0, 1.54]], 20), JACKET, [0, 0, 0], undefined, [1, 1, 0.68]),
    wear(turned([[0.166, 0.855], [0.182, 0.862], [0.184, 0.9], [0.17, 0.91]], 20), '#143f50', [0, 0, 0], undefined, [1, 1, 0.68]),
    wear(turned([[0.088, 1.495], [0.092, 1.53], [0.078, 1.58], [0.066, 1.575]], 14), '#143f50', [0, 0, 0.004]),
    wear(tube([[-0.07, 1.545, 0.05], [0, 1.52, 0.092], [0.07, 1.545, 0.05], [0.06, 1.56, -0.05], [-0.06, 1.56, -0.05], [-0.07, 1.545, 0.05]], 0.027, 18, 7), MAT), // scarf
    wear(tube([[0.02, 1.52, 0.1], [0.045, 1.45, 0.148], [0.05, 1.36, 0.152]], 0.022, 7, 6), MAT, [0, 0, 0]),
    hide(box(0.008, 0.6, 0.008), '#c8b28a', [0, 1.19, 0.128]),
    wear(soft(0.085, 0.075, 0.014, 0.006), '#17495c', [-0.1, 1.3, 0.12], [0, -0.25, 0]),
    // Pack with a lid, two pockets, side pockets, webbing and a rolled mat
    wear(soft(0.36, 0.5, 0.2, 0.07), PACK, [0, 1.22, -0.235]),
    wear(soft(0.37, 0.12, 0.235, 0.05), '#7d2319', [0, 1.485, -0.24], [0.08, 0, 0]),
    wear(soft(0.27, 0.2, 0.09, 0.035), '#8e2b20', [0, 1.1, -0.345]),
    ...[-1, 1].map((k) => wear(soft(0.075, 0.2, 0.14, 0.03), '#8e2b20', [k * 0.2, 1.1, -0.235])),
    ...[-0.1, 0.1].flatMap((x) => [hide(box(0.022, 0.34, 0.008), STRAP, [x, 1.33, -0.342]), hide(soft(0.038, 0.03, 0.02, 0.006), '#c9b58c', [x, 1.23, -0.394])]),
    wear(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 14).rotateZ(Math.PI / 2), MAT, [0, 1.6, -0.245]),
    ...[-1, 1].map((k) => wear(new THREE.TorusGeometry(0.043, 0.013, 5, 14).rotateY(Math.PI / 2), '#8a6420', [k * 0.231, 1.6, -0.245])),
    ...[-0.13, 0.13].map((x) => hide(new THREE.TorusGeometry(0.079, 0.009, 5, 16).rotateY(Math.PI / 2), STRAP, [x, 1.6, -0.245], undefined, [2.2, 1, 1])),
    add(torso, 'metal')(turned([[0, 0], [0.034, 0.004], [0.036, 0.15], [0.02, 0.175], [0.02, 0.2], [0, 0.202]], 10), '#3f6f9c', [0.215, 1.09, -0.24]),
    // Shoulder straps, over the top and round under the arms, and a chest strap
    ...[-1, 1].map((k) => hide(tube([[k * 0.1, 1.43, -0.14], [k * 0.112, 1.515, -0.04], [k * 0.112, 1.475, 0.085], [k * 0.112, 1.34, 0.136], [k * 0.128, 1.2, 0.125], [k * 0.17, 1.1, 0.03], [k * 0.15, 1.05, -0.13]], 0.021, 20, 6), '#7d2319')),
    hide(box(0.22, 0.016, 0.012), STRAP, [0, 1.355, 0.146]),
    hide(soft(0.036, 0.028, 0.018, 0.006), '#c9b58c', [0, 1.355, 0.15]),
    // Head
    grown(turned([[0.056, 1.48], [0.05, 1.56], [0.056, 1.64]], 12), SKIN, [0, 0, -0.012]),
    grown(face(), SKIN, [0, 1.725, 0.008]),
    grown(tube([[0, 1.752, 0.117], [0, 1.732, 0.131], [0, 1.712, 0.144]], 0.0105, 6, 7), SKIN), // bridge of the nose
    grown(ball(9, 7), '#b57049', [0, 1.71, 0.138], undefined, [0.0165, 0.0125, 0.0145]),
    ...[-1, 1].map((k) => grown(ball(7, 6), '#b57049', [k * 0.0125, 1.7075, 0.13], undefined, [0.0095, 0.009, 0.012])),
    ...(detail < 0.4 ? [] : [-1, 1]).flatMap((k) => [
      grown(ball(9, 8), '#ad6a45', [k * 0.107, 1.722, -0.004], [0, k * 0.35, 0], [0.011, 0.031, 0.02]), // ear
      plain(ball(12, 9), '#efe6dc', [k * 0.038, 1.738, 0.1035], undefined, [0.0165, 0.0125, 0.0125]),
      plain(ball(9, 7), '#2a160c', [k * 0.037, 1.7375, 0.1125], undefined, [0.0078, 0.0085, 0.005]),
      plain(ball(5, 4), '#ffffff', [k * 0.037 + 0.003, 1.741, 0.1168], undefined, [0.0018, 0.0018, 0.0012]), // the light in the eye
      grown(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), '#a3623e', [k * 0.038, 1.7395, 0.103], [0.42, 0, 0], [0.0195, 0.0145, 0.0155]), // lid
      plain(tube([[k * 0.018, 1.7655, 0.121], [k * 0.038, 1.7715, 0.116], [k * 0.061, 1.7625, 0.098]], 0.0048, 6, 5), DARK), // brow
    ]),
    grown(tube([[-0.028, 1.6625, 0.1115], [-0.012, 1.6585, 0.1235], [0, 1.659, 0.1255], [0.012, 1.6585, 0.1235], [0.028, 1.6625, 0.1115]], 0.0052, 12, 6), '#8a4436'), // a small smile
    plain(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(-0.42), DARK, [0, 1.735, -0.012], undefined, [0.112, 0.146, 0.128]), // hair
    ...[-1, 1].map((k) => plain(ball(7, 6), DARK, [k * 0.1, 1.745, 0.03], undefined, [0.012, 0.038, 0.02])),
  ]
  // Dhaka topi: soft, higher at the front, folded along the top
  const topi = turned([[0, 0.142], [0.045, 0.14], [0.094, 0.118], [0.108, 0.085], [0.1225, 0.012], [0.124, 0], [0.114, -0.002]].reverse() as [number, number][], 26), q = topi.getAttribute('position')
  for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), up = y / 0.14; q.setXYZ(k, x * (1 - up * 0.1), y + up * (z * 0.3 + x * 0.22) - Math.exp(-((x / 0.03) ** 2)) * Math.max(0, up - 0.6) * 0.05, z * 1.1) }
  topi.computeVertexNormals()
  pieces.push(part(topi, TOPI, { at: [0, 1.795, -0.006], turn: [-0.09, 0, 0.03], bone: head, of: 'dhaka' }))
  pieces.push(add(hips, cloth)(turned([[0, 0.8], [0.12, 0.81], [0.17, 0.88], [0.168, 0.98], [0, 1]], 16), TROUSERS, [0, 0, 0], undefined, [0.9, 1, 0.6]), add(hips, leather)(turned([[0.171, 0.95], [0.176, 0.955], [0.176, 0.985], [0.171, 0.99]], 16), STRAP, [0, 0, 0], undefined, [0.92, 1, 0.62]))
  // Pole
  const pole = JOINTS.pole
  pieces.push(
    add(pole, 'metal')(new THREE.CylinderGeometry(0.011, 0.007, 1.06, 7), '#9a9a9e', [-0.27, 0.53, 0.05]),
    add(pole, leather)(turned([[0, 0.9], [0.017, 0.905], [0.015, 0.95], [0.018, 1.04], [0.022, 1.07], [0, 1.085]], 9), DARK, [-0.27, -0.03, 0.05]),
    add(pole, leather)(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 10), STRAP, [-0.27, 0.09, 0.05]),
  )
  for (const [side, x] of [['L', 1], ['R', -1]] as const) {
    const upper = add(JOINTS[`arm${side}`], cloth), fore = add(JOINTS[`fore${side}`], cloth), hand = add(JOINTS[`fore${side}`], skin)
    const thigh = add(JOINTS[`thigh${side}`], cloth), shin = add(JOINTS[`shin${side}`], cloth), boot = add(JOINTS[`foot${side}`], leather)
    pieces.push(
      upper(turned([[0, -0.3], [0.046, -0.29], [0.055, -0.22], [0.062, -0.1], [0.07, 0], [0.058, 0.05], [0, 0.075]], 12), JACKET, [x * 0.222, 1.44, 0], [0, 0, x * 0.12]),
      fore(turned([[0.036, -0.25], [0.046, -0.248], [0.047, -0.21], [0.044, -0.19], [0.05, -0.08], [0.054, 0], [0.04, 0.045], [0, 0.055]], 12), JACKET, [x * 0.252, 1.17, 0], [0, 0, x * 0.05]),
      fore(turned([[0.044, -0.252], [0.05, -0.248], [0.05, -0.215], [0.046, -0.21]], 12), '#143f50', [x * 0.252, 1.17, 0], [0, 0, x * 0.05]),
      hand(ball(10, 8), SKIN, [x * 0.268, 0.885, 0.008], [0.1, 0, 0], [0.023, 0.044, 0.036]),
      ...(detail < 0.4 ? [] : [0, 1, 2, 3]).map((n) => hand(tube([[x * 0.272, 0.862, 0.034 - n * 0.018], [x * 0.271, 0.832, 0.037 - n * 0.018], [x * 0.254, 0.814 + n * 0.002, 0.036 - n * 0.018], [x * 0.24, 0.828, 0.034 - n * 0.018]], 0.0092, 6, 6), SKIN)), // curled fingers
      hand(tube([[x * 0.262, 0.905, 0.034], [x * 0.252, 0.875, 0.052], [x * 0.243, 0.85, 0.05]], 0.0105, 5, 6), SKIN), // thumb
      thigh(turned([[0, -0.46], [0.058, -0.45], [0.066, -0.36], [0.079, -0.2], [0.09, -0.06], [0.082, 0.03], [0, 0.06]], 14), TROUSERS, [x * 0.1, 0.92, 0], undefined, [1, 1, 1.06]),
      thigh(soft(0.014, 0.13, 0.1, 0.006), '#403930', [x * 0.184, 0.68, 0.004]), // pocket
      shin(turned([[0.054, -0.3], [0.066, -0.285], [0.062, -0.22], [0.064, -0.1], [0.063, 0], [0.05, 0.05], [0, 0.065]], 14), TROUSERS, [x * 0.105, 0.5, 0], undefined, [1, 1, 1.05]),
      shin(turned([[0.052, 0], [0.058, 0.01], [0.058, 0.04], [0.05, 0.05]], 12), '#d8cbb2', [x * 0.105, 0.185, -0.004]), // sock
      boot(turned([[0.056, 0], [0.06, 0.05], [0.058, 0.12], [0.063, 0.135], [0.052, 0.14]], 14), BOOT, [x * 0.105, 0.065, -0.004], undefined, [1, 1, 1.08]),
      boot(ball(14, 10), BOOT, [x * 0.107, 0.055, 0.07], [0.12, 0, 0], [0.056, 0.055, 0.11]),
      boot(soft(0.118, 0.034, 0.27, 0.015), '#241a16', [x * 0.107, 0.017, 0.045]),
      ...(detail < 0.4 ? [] : [0, 1, 2]).map((n) => boot(tube([[x * 0.107 - 0.03, 0.098 + n * 0.026, 0.096 - n * 0.024], [x * 0.107, 0.113 + n * 0.026, 0.1 - n * 0.024], [x * 0.107 + 0.03, 0.098 + n * 0.026, 0.096 - n * 0.024]], 0.005, 5, 4), '#c9a24a')), // laces
    )
  }
  return merge(pieces)
}

function build() {
  // The shadow is drawn from a rougher copy, kept behind the real one in the same buffer
  const body = person(phone() ? 0.5 : 1), shade = person(phone() ? 0.2 : 0.3), size = body.getAttribute('position').count, coarse = shade.getAttribute('position').count
  const geometry = merge([body, shade])
  geometry.setDrawRange(0, size)
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true }))
  alive(mesh.material)
  const bones = {} as Record<Joint, THREE.Bone>
  for (const [name, [parent, x, y, z]] of Object.entries(PLACES) as [Joint, (typeof PLACES)[Joint]][]) {
    const bone = (bones[name] = new THREE.Bone())
    if (parent) { const [, px, py, pz] = PLACES[parent]; bone.position.set(x - px, y - py, z - pz); bones[parent].add(bone) } else { bone.position.set(x, y, z); mesh.add(bone) }
  }
  mesh.updateMatrixWorld(true)
  mesh.bind(new THREE.Skeleton((Object.keys(JOINTS) as Joint[]).map((name) => bones[name])))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.onBeforeShadow = () => geometry.setDrawRange(size, coarse)
  mesh.onAfterShadow = () => geometry.setDrawRange(0, size)
  mesh.frustumCulled = false // always on screen
  return { mesh, bones }
}
export type Rig = ReturnType<typeof build>

/** Eases every joint towards the pose, so changes such as landing never snap. */
export function apply({ bones }: Rig, p: Pose, ease: number) {
  const to = (bone: Joint, axis: 'x' | 'y' | 'z', angle: number) => { bones[bone].rotation[axis] += (angle - bones[bone].rotation[axis]) * ease }
  bones.hips.position.y += (PLACES.hips[2] + p.hips - bones.hips.position.y) * ease
  to('torso', 'x', p.lean)
  to('torso', 'y', p.twist)
  to('torso', 'z', p.roll)
  to('head', 'x', -p.lean * 0.7)
  to('head', 'y', p.head - p.twist)
  to('head', 'z', -p.roll * 0.8)
  to('thighL', 'x', p.thighL); to('thighR', 'x', p.thighR)
  to('shinL', 'x', p.shinL); to('shinR', 'x', p.shinR)
  to('footL', 'x', p.footL); to('footR', 'x', p.footR)
  to('armL', 'x', p.armL); to('armR', 'x', p.armR)
  to('armL', 'z', p.spread); to('armR', 'z', -p.spread)
  to('foreL', 'x', p.elbowL); to('foreR', 'x', p.elbowR)
  to('pole', 'x', p.pole - p.armR - p.lean - p.elbowR); to('pole', 'z', p.spread)
}

export default function Trekker({ ref }: { ref: React.Ref<Rig> }) {
  const built = useMemo(() => build(), [])
  useImperativeHandle(ref, () => built, [built])
  useEffect(() => () => { built.mesh.geometry.dispose(); built.mesh.material.dispose(); built.mesh.skeleton.dispose() }, [built])
  return <primitive object={built.mesh} />
}
