'use client'
// The trekker: a person built in code on a small skeleton, moved by pose.ts and feet.ts. Scarf, coat hem and pack hang from the ropes of rope.ts. One mesh, so one draw call.
import { useEffect, useImperativeHandle, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { alive, box, merge, part } from '../world/build'
import { newTail, tow } from '../world/rope'
import { kindsOf } from '../world/surface'
import { noise, smooth } from '../world/terrain'
import { phone } from '../state/quality'
import type { Kind } from '../world/surface'
import { HIPS } from './feet'
import type { Pose } from './pose'

const JOINTS = { hips: 0, torso: 1, head: 2, armL: 3, armR: 4, thighL: 5, shinL: 6, thighR: 7, shinR: 8, pole: 9, foreL: 10, foreR: 11, footL: 12, footR: 13, pack: 14, hemF: 15, hemB: 16, hemL: 17, hemR: 18, scarf0: 19, scarf1: 20, scarf2: 21, scarf3: 22, scarf4: 23, scarf5: 24, scarf6: 25, scarf7: 26 }
type Joint = keyof typeof JOINTS
const SCARF = ['scarf0', 'scarf1', 'scarf2', 'scarf3', 'scarf4', 'scarf5', 'scarf6', 'scarf7'] as const
/** Where the loose end of the scarf leaves the neck, over the left shoulder, and how long each of its links is. */
const KNOT = [0.115, 1.535, -0.045] as const, LINK = 0.115
// Where each joint sits with the feet at 0, and which one it hangs from. Parents come first.
const PLACES = {
  hips: [null, 0, HIPS, 0], torso: ['hips', 0, 1, 0], head: ['torso', 0, 1.56, 0], armL: ['torso', 0.205, 1.44, 0], armR: ['torso', -0.205, 1.44, 0],
  thighL: ['hips', 0.1, 0.92, 0], shinL: ['thighL', 0.1, 0.5, 0], thighR: ['hips', -0.1, 0.92, 0], shinR: ['thighR', -0.1, 0.5, 0],
  foreL: ['armL', 0.245, 1.17, 0], foreR: ['armR', -0.245, 1.17, 0], pole: ['foreR', -0.27, 0.9, 0.03],
  footL: ['shinL', 0.1, 0.085, 0], footR: ['shinR', -0.1, 0.085, 0], pack: ['torso', 0, 1.44, -0.12],
  hemF: ['hips', 0, 0.94, 0.12], hemB: ['hips', 0, 0.94, -0.12], hemL: ['hips', 0.165, 0.94, 0], hemR: ['hips', -0.165, 0.94, 0],
  ...Object.fromEntries(SCARF.map((name, i) => [name, [null, KNOT[0], KNOT[1] - i * LINK, KNOT[2]]])),
} as Record<Joint, [Joint | null, number, number, number]>
const SKIN = '#b97f5b', JACKET = '#28586b', DEEP = '#1c3f4e', TROUSERS = '#4d463c', PACK = '#96362b', DARKER = '#74281f', BOOT = '#553a28', MAT = '#c0923a', TOPI = '#96293b', DARK = '#1c1613', STRAP = '#2b2422'

/** 1 on a laptop. Phones draw the same person with fewer sides. */
let fine = 1
const sides = (n: number) => Math.max(4, Math.round(n * fine))
/** A round shape from [radius, height] pairs, bottom to top. */
const turned = (points: [number, number][], round = 14) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides(round))
const soft = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, fine < 1 ? 1 : 2, r)
const tube = (points: [number, number, number][], r: number, steps = 12, round = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), sides(steps), r, fine < 1 ? 4 : round)

/**
 * A soft tube through rings of [height, half width, half depth, middle x, middle z], bottom to top or top to bottom, rounded between them. `fold`: how deep its creases are, in metres.
 * It has no seam, so clothes made of it never show one.
 */
function sweep(rings: number[][], round = 18, fold = 0, crease = 11) {
  const many = sides(round), gaps = Math.max(1, Math.round(3 * fine)), rows: number[][] = [], at: number[] = [], index: number[] = []
  for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < gaps; k++) {
    const t = k / gaps, ring = (i: number) => rings[Math.min(rings.length - 1, Math.max(0, i))], p = ring(r - 1), q = ring(r), n = ring(r + 1), m = ring(r + 2)
    rows.push([0, 1, 2, 3, 4].map((c) => { const [a, b, d, e] = [p, q, n, m].map((v) => v[c] ?? 0); return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))) }))
  }
  rows.push([0, 1, 2, 3, 4].map((c) => rings.at(-1)![c] ?? 0))
  rows.forEach(([y, wide, deep, x, z], r) => {
    for (let i = 0; i < many; i++) {
      const turn = (i / many) * Math.PI * 2, c = Math.cos(turn), s = Math.sin(turn)
      const out = fold && Math.min(wide, deep) > 0.02 ? (noise(c * 1.7 + 9, y * crease + s * 1.7 + 9) - 0.5) * 2 * fold : 0
      at.push(x + c * (wide + out), y, z + s * (deep + out))
      if (r) { const n = (i + 1) % many, low = (r - 1) * many, high = r * many; index.push(low + i, high + i, low + n, low + n, high + i, high + n) }
    }
  })
  if (rings[0][0] > rings[1][0]) index.reverse() // drawn downwards, so the outside is the other side
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Ties each corner to up to four joints, so sleeves, knees and the coat bend instead of breaking. */
function tie(g: THREE.BufferGeometry, weigh: (x: number, y: number, z: number) => [number, number][]) {
  const p = g.getAttribute('position'), index = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight')
  for (let k = 0; k < p.count; k++) weigh(p.getX(k), p.getY(k), p.getZ(k)).forEach(([bone, share], c) => { index.setComponent(k, c, bone); weight.setComponent(k, c, share) })
  return g
}
const both = (one: number, two: number, share: number): [number, number][] => [[one, 1 - share], [two, share]]

/** The middle of the head. The shader paints eyes, brows, lips, stubble and hair around the same point, see skin in surface.ts. */
const FACE = [0, 1.7, 0.005] as const
/** Gaurav's head, shaped from a ball after his photo: long oval, full jaw and cheeks, wide soft nose. Corners sit closest together where the face is. */
function skull() {
  const round = fine < 0.4 ? 10 : fine < 1 ? 22 : 46, tall = fine < 0.4 ? 8 : fine < 1 ? 20 : 42, at: number[] = [], index: number[] = []
  const near = (x: number, y: number, a: number, b: number, w: number, h: number) => Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2)
  for (let j = 0; j <= tall; j++) for (let i = 0; i < round; i++) {
    const v = (j / tall) * 2 - 1, lat = (v * 0.62 + v ** 3 * 0.38) * Math.PI / 2 - 0.12 * (1 - v * v), u = (i / round) * 2 - 1, turn = (u * 0.42 + u ** 3 * 0.58) * Math.PI
    const dx = Math.sin(turn) * Math.cos(lat), dy = Math.sin(lat), dz = Math.cos(turn) * Math.cos(lat), low = Math.max(0, -dy)
    let x = dx * 0.079 * (1 - 0.24 * low ** 2.4), z = dz * (dz > 0 ? 0.094 : 0.1) * (1 - (dz > 0 ? 0.05 : 0.3) * low)
    const y = dy * 0.123, s = Math.abs(x)
    if (dz > 0) {
      const front = Math.min(1, dz * 1.6)
      z += front * (
        near(s, y, 0.02, 0.029, 0.03, 0.011) * 0.0045 // brow
        - near(s, y, 0.031, 0.012, 0.017, 0.012) * 0.008 // sockets
        + near(s, y, 0.0315, 0.0105, 0.012, 0.007) * 0.0035 // the eye under its lids
        + near(s, y, 0.043, -0.014, 0.024, 0.022) * 0.007 // cheeks
        + near(x, 0, 0, 0, 0.0085 + 0.006 * smooth(0.005, -0.025, y), 1) * 0.0225 * smooth(0.026, -0.022, y) * smooth(-0.038, -0.03, y) // nose
        + near(s, y, 0.0135, -0.0265, 0.0065, 0.0075) * 0.008 // its sides
        + near(x, y, 0, -0.052, 0.027, 0.018) * 0.0075 // mouth
        + near(x, y, 0, -0.0485, 0.018, 0.0045) * 0.0028 + near(x, y, 0, -0.0585, 0.017, 0.0055) * 0.004 // lips
        - near(x, y, 0, -0.0535, 0.02, 0.0022) * 0.003 - near(x, y, 0, -0.071, 0.018, 0.006) * 0.003
        + near(x, y, 0, -0.096, 0.026, 0.018) * 0.013) // chin
      x *= 1 + front * near(0, y, 0, -0.055, 1, 0.035) * 0.05 // jaw
    }
    const hair = Math.max(smooth(0.055, 0.07, y), smooth(0.02, 0.005, z - Math.max(0, y) * 0.35) * smooth(-0.07, -0.045, y)) * 0.006
    at.push(x + dx * hair, y + dy * hair, z + dz * hair)
    if (j) { const n = (i + 1) % round, a = (j - 1) * round, b = j * round; index.push(a + i, a + n, b + i, a + n, b + n, b + i) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Everything worn or grown on one joint, already in place. */
function person(detail: number) {
  fine = detail
  const { torso, head, hips, pack, hemF, hemB, hemL, hemR } = JOINTS
  const cloth = 'cloth' as const, leather = 'leather' as const, skin = 'skin' as const
  const add = (bone: number, of: Kind) => (shape: THREE.BufferGeometry, colour: string, at: [number, number, number] = [0, 0, 0], turn?: [number, number, number], size?: [number, number, number]) => part(shape, colour, { at, turn, size, bone, of })
  const wear = add(torso, cloth), hide = add(torso, leather), grown = add(head, skin), carry = add(pack, cloth), strap = add(pack, leather)
  const waist = (_: number, y: number) => both(hips, torso, smooth(0.95, 1.12, y))
  /** The coat below the belt: front, back and sides each swing on their own. */
  const skirt = (x: number, y: number, z: number): [number, number][] => {
    const free = smooth(0.95, 0.85, y), far = Math.hypot(x / 0.19, z / 0.14) || 1, across = (x / 0.19 / far) ** 2
    return [[hips, 1 - free], [z > 0 ? hemF : hemB, free * (1 - across)], [x > 0 ? hemL : hemR, free * across]]
  }
  const long = KNOT[1] - LINK * SCARF.length
  const scarf = (_: number, y: number) => { const link = Math.min(SCARF.length - 0.001, Math.max(0, (KNOT[1] - y) / LINK)), first = Math.floor(link), next = Math.min(SCARF.length - 1, first + 1); return both(JOINTS.scarf0 + first, JOINTS.scarf0 + next, smooth(0.35, 1, link - first)) }
  /** A flat length of scarf from `a` to `b`, 0 to 1 down it. */
  const length = (a: number, b: number, colour: string) => tie(add(JOINTS.scarf0, cloth)(sweep([0, 0.25, 0.5, 0.75, 1].map((part) => { const t = a + (b - a) * part; return [KNOT[1] + (long - KNOT[1]) * t, 0.036 + 0.036 * smooth(0, 0.3, t), 0.02 - 0.009 * smooth(0, 0.3, t), KNOT[0], KNOT[2]] }), 8, 0.004, 19), colour), scarf)
  const pieces = [
    // Coat: body with a darker yoke, then the loose part below the belt, which is open underneath and has a lining
    tie(wear(sweep([[1.345, 0.1915, 0.1295, 0, 0.003], [1.25, 0.184, 0.127, 0, 0.004], [1.15, 0.169, 0.119, 0, 0.003], [1.05, 0.16, 0.112], [0.97, 0.166, 0.116], [0.925, 0.172, 0.12]], 26, 0.006), JACKET), waist),
    wear(sweep([[1.545, 0.06, 0.06], [1.515, 0.092, 0.08, 0, -0.002], [1.485, 0.138, 0.1, 0, -0.004], [1.435, 0.178, 0.12, 0, -0.002], [1.39, 0.191, 0.129, 0, 0.002], [1.34, 0.193, 0.131, 0, 0.003]], 26, 0.003), DEEP),
    tie(add(hips, cloth)(sweep([[0.965, 0.166, 0.117], [0.915, 0.188, 0.142], [0.86, 0.201, 0.158], [0.808, 0.207, 0.165]], 26, 0.009, 7), JACKET), skirt),
    tie(add(hips, cloth)(sweep([[0.81, 0.208, 0.166], [0.79, 0.21, 0.168], [0.783, 0.205, 0.163], [0.79, 0.199, 0.157], [0.85, 0.189, 0.146], [0.93, 0.16, 0.115]], 26, 0.007, 7), DEEP), skirt),
    tie(add(hips, leather)(sweep([[0.99, 0.166, 0.1165], [0.985, 0.1735, 0.124], [0.955, 0.1755, 0.126], [0.95, 0.168, 0.119]], 26), STRAP), waist),
    hide(box(0.007, 0.5, 0.006), '#b9a47d', [0, 1.21, 0.131]),
    ...[-1, 1].map((k) => wear(soft(0.088, 0.09, 0.014, 0.006), DEEP, [k * 0.1, 1.27, 0.116], [0, k * 0.3, 0])),
    // Scarf: two loose turns round the neck, a short end in front, and the long one that blows about
    wear(sweep([[1.468, 0.082, 0.074, 0, 0.004], [1.482, 0.116, 0.108, 0, 0.01], [1.512, 0.125, 0.118, 0, 0.01], [1.54, 0.108, 0.103, 0, 0.007], [1.556, 0.115, 0.11, 0, 0.005], [1.588, 0.108, 0.104, 0, 0], [1.604, 0.08, 0.08, 0, 0]], 22, 0.008, 26), MAT),
    wear(sweep([[1.51, 0.03, 0.016, 0.035, 0.122], [1.45, 0.036, 0.014, 0.05, 0.142], [1.38, 0.04, 0.012, 0.058, 0.148], [1.3, 0.045, 0.01, 0.064, 0.143]], 8, 0.004, 19), MAT),
    length(0, 0.72, MAT), length(0.72, 0.76, DARKER), length(0.76, 0.82, MAT), length(0.82, 0.86, DARKER), length(0.86, 1, MAT),
    ...(detail < 0.4 ? [] : [-2, -1, 0, 1, 2]).map((k) => add(JOINTS.scarf7, cloth)(box(0.012, 0.05, 0.007), MAT, [KNOT[0] + k * 0.027, long - 0.02, KNOT[2]])), // fringe
    // Pack with a lid, two pockets, side pockets, webbing and a rolled mat
    carry(soft(0.35, 0.5, 0.19, 0.075), PACK, [0, 1.22, -0.225]),
    carry(soft(0.365, 0.13, 0.225, 0.055), DARKER, [0, 1.475, -0.23], [0.1, 0, 0]),
    carry(soft(0.26, 0.2, 0.085, 0.035), '#843026', [0, 1.1, -0.33]),
    ...[-1, 1].map((k) => carry(soft(0.075, 0.2, 0.14, 0.03), '#843026', [k * 0.195, 1.1, -0.225])),
    ...[-0.1, 0.1].flatMap((x) => [strap(box(0.022, 0.34, 0.008), STRAP, [x, 1.33, -0.325]), strap(soft(0.038, 0.03, 0.02, 0.006), '#a89873', [x, 1.23, -0.378])]),
    carry(sweep([[-0.24, 0.001, 0.001], [-0.24, 0.05, 0.05], [-0.235, 0.066, 0.066], [-0.2, 0.074, 0.074], [0, 0.071, 0.071], [0.2, 0.074, 0.074], [0.235, 0.066, 0.066], [0.24, 0.05, 0.05], [0.24, 0.001, 0.001]], 14, 0.003).rotateZ(Math.PI / 2), MAT, [0, 1.592, -0.235]),
    ...[-1, 1].map((k) => carry(new THREE.TorusGeometry(0.04, 0.012, 5, 14).rotateY(Math.PI / 2), '#7d5d24', [k * 0.232, 1.592, -0.235])),
    ...[-0.13, 0.13].map((x) => strap(new THREE.TorusGeometry(0.076, 0.008, 5, sides(16)).rotateY(Math.PI / 2), STRAP, [x, 1.592, -0.235], undefined, [2.2, 1, 1])),
    add(pack, 'metal')(turned([[0, 0], [0.034, 0.004], [0.036, 0.15], [0.02, 0.175], [0.02, 0.2], [0, 0.202]], 10), '#3f6f9c', [0.21, 1.09, -0.23]),
    // Shoulder straps, over the top and round under the arms, and a chest strap
    ...[-1, 1].map((k) => hide(tube([[k * 0.1, 1.41, -0.14], [k * 0.112, 1.5, -0.05], [k * 0.115, 1.472, 0.075], [k * 0.118, 1.34, 0.128], [k * 0.132, 1.2, 0.115], [k * 0.17, 1.1, 0.02], [k * 0.15, 1.05, -0.13]], 0.02, 20, 6), DARKER)),
    hide(box(0.23, 0.016, 0.012), STRAP, [0, 1.345, 0.138]),
    hide(soft(0.036, 0.028, 0.018, 0.006), '#a89873', [0, 1.345, 0.142]),
    // Head
    grown(sweep([[1.5, 0.054, 0.056, 0, -0.01], [1.58, 0.05, 0.053, 0, -0.012], [1.65, 0.054, 0.056, 0, -0.016]], 14), SKIN),
    grown(skull(), SKIN, [...FACE]),
    ...(detail < 0.4 ? [] : [-1, 1]).map((k) => add(head, 'plain')(sweep([[-0.031, 0.002, 0.004, 0, 0.004], [-0.024, 0.006, 0.01, 0, 0.002], [0, 0.0075, 0.0155], [0.02, 0.008, 0.018, 0, -0.003], [0.03, 0.004, 0.01, 0, -0.004]], 10), '#a96f50', [k * 0.0835, 1.7, -0.008], [0.12, k * 0.4, k * -0.12])),
  ]
  // Dhaka topi: soft, higher at the front, folded along the top
  const topi = turned([[0, 0.142], [0.045, 0.14], [0.094, 0.118], [0.108, 0.085], [0.1225, 0.012], [0.124, 0], [0.114, -0.002]].reverse() as [number, number][], 26), q = topi.getAttribute('position')
  for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), up = y / 0.14; q.setXYZ(k, x * (1 - up * 0.1), y + up * (z * 0.3 + x * 0.22) - Math.exp(-((x / 0.03) ** 2)) * Math.max(0, up - 0.6) * 0.05, z * 1.1) }
  topi.computeVertexNormals()
  pieces.push(part(topi, TOPI, { at: [0, 1.758, -0.006], turn: [-0.16, 0, 0.03], size: [0.725, 0.8, 0.83], bone: head, of: 'dhaka' }))
  pieces.push(add(hips, cloth)(sweep([[1, 0.12, 0.09], [0.95, 0.15, 0.106], [0.88, 0.152, 0.108], [0.825, 0.12, 0.09], [0.8, 0.02, 0.02]], 16), TROUSERS))
  // Pole
  const pole = JOINTS.pole
  pieces.push(
    add(pole, 'metal')(new THREE.CylinderGeometry(0.011, 0.007, 1.06, 7), '#9a9a9e', [-0.27, 0.53, 0.05]),
    add(pole, leather)(turned([[0, 0.9], [0.017, 0.905], [0.015, 0.95], [0.018, 1.04], [0.022, 1.07], [0, 1.085]], 9), DARK, [-0.27, -0.03, 0.05]),
    add(pole, leather)(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 10), STRAP, [-0.27, 0.09, 0.05]),
  )
  for (const [side, x] of [['L', 1], ['R', -1]] as const) {
    const arm = JOINTS[`arm${side}`], fore = JOINTS[`fore${side}`], thigh = JOINTS[`thigh${side}`], shin = JOINTS[`shin${side}`]
    const sleeve = (_: number, y: number): [number, number][] => (y > 1.36 ? both(arm, torso, smooth(1.43, 1.5, y) * 0.85) : both(arm, fore, smooth(1.235, 1.105, y)))
    const trouser = (_: number, y: number): [number, number][] => (y > 0.7 ? both(thigh, hips, smooth(0.86, 0.96, y)) : both(thigh, shin, smooth(0.57, 0.43, y)))
    const hand = add(fore, skin), boot = add(JOINTS[`foot${side}`], leather)
    pieces.push(
      tie(add(arm, cloth)(sweep([[1.503, 0.012, 0.012, x * 0.15], [1.488, 0.048, 0.056, x * 0.165], [1.44, 0.07, 0.078, x * 0.196, -0.002], [1.36, 0.068, 0.074, x * 0.216], [1.26, 0.06, 0.064, x * 0.234], [1.17, 0.055, 0.06, x * 0.246, -0.003], [1.08, 0.054, 0.058, x * 0.254], [0.985, 0.048, 0.052, x * 0.26, 0.002], [0.955, 0.05, 0.054, x * 0.262, 0.003]], 16, 0.007, 15), JACKET), sleeve),
      add(fore, cloth)(sweep([[0.962, 0.049, 0.053, x * 0.262, 0.003], [0.95, 0.051, 0.055, x * 0.262, 0.003], [0.922, 0.047, 0.051, x * 0.264, 0.004], [0.918, 0.034, 0.038, x * 0.264, 0.004]], 16), DEEP),
      hand(sweep([[0.93, 0.024, 0.03, x * 0.264, 0.004], [0.905, 0.021, 0.036, x * 0.266, 0.008], [0.875, 0.02, 0.041, x * 0.267, 0.009], [0.845, 0.016, 0.037, x * 0.264, 0.009], [0.835, 0.004, 0.01, x * 0.262, 0.009]], 10), SKIN),
      ...(detail < 0.4 ? [] : [0, 1, 2, 3]).map((n) => hand(tube([[x * 0.27, 0.862, 0.036 - n * 0.018], [x * 0.27, 0.828, 0.039 - n * 0.0185], [x * 0.254, 0.81 + n * 0.002, 0.038 - n * 0.018], [x * 0.24, 0.824, 0.035 - n * 0.018]], 0.0088, 6, 6), SKIN)), // curled fingers
      hand(tube([[x * 0.262, 0.905, 0.034], [x * 0.252, 0.875, 0.052], [x * 0.243, 0.85, 0.05]], 0.0102, 5, 6), SKIN), // thumb
      // Trousers, loose at the knee and bunched over the boot
      tie(add(thigh, cloth)(sweep([[0.965, 0.07, 0.09, x * 0.076], [0.9, 0.08, 0.099, x * 0.083, -0.004], [0.8, 0.086, 0.1, x * 0.095, -0.002], [0.66, 0.077, 0.088, x * 0.1, 0.003], [0.52, 0.069, 0.076, x * 0.1, 0.006], [0.45, 0.068, 0.074, x * 0.1, 0.001], [0.36, 0.069, 0.077, x * 0.1, -0.01], [0.26, 0.065, 0.07, x * 0.1, -0.008], [0.21, 0.071, 0.076, x * 0.1, -0.006], [0.178, 0.073, 0.077, x * 0.1, -0.004], [0.165, 0.05, 0.054, x * 0.1, -0.004]], 18, 0.008, 13), TROUSERS), trouser),
      add(thigh, cloth)(soft(0.016, 0.14, 0.1, 0.007), '#433c33', [x * 0.186, 0.7, 0.006], [0, 0, x * 0.05]), // pocket
      // Boots: a shaped upper, a rubber edge and a thick sole with a heel
      boot(sweep([[0.03, 0.05, 0.132, x * 0.102, 0.042], [0.06, 0.05, 0.13, x * 0.102, 0.04], [0.085, 0.047, 0.112, x * 0.102, 0.026], [0.112, 0.045, 0.082, x * 0.101, 0.002], [0.15, 0.047, 0.066, x * 0.1, -0.012], [0.2, 0.054, 0.068, x * 0.1, -0.012], [0.212, 0.04, 0.05, x * 0.1, -0.01]], 18, 0.002), BOOT),
      boot(sweep([[0.055, 0.049, 0.129, x * 0.102, 0.042], [0.048, 0.0555, 0.138, x * 0.102, 0.042], [0.02, 0.057, 0.14, x * 0.102, 0.042], [0.014, 0.05, 0.13, x * 0.102, 0.042]], 18), '#2a2220'),
      boot(soft(0.104, 0.024, 0.15, 0.008), '#1a1513', [x * 0.102, 0.012, 0.093]), boot(soft(0.1, 0.03, 0.09, 0.008), '#1a1513', [x * 0.102, 0.015, -0.045]),
      ...(detail < 0.4 ? [] : [0, 1, 2]).map((n) => boot(tube([[x * 0.102 - 0.03, 0.09 + n * 0.024, 0.1 - n * 0.024], [x * 0.102, 0.104 + n * 0.024, 0.107 - n * 0.024], [x * 0.102 + 0.03, 0.09 + n * 0.024, 0.1 - n * 0.024]], 0.0045, 5, 4), '#b3934f')), // laces
    )
  }
  return mergeVertices(merge(pieces))
}

function build() {
  // The shadow is drawn from a rougher copy, kept behind the real one in the same buffer
  const body = person(phone() ? 0.5 : 1), shade = person(phone() ? 0.2 : 0.3), size = body.index!.count, coarse = shade.index!.count
  const geometry = merge([body, shade])
  geometry.setDrawRange(0, size)
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true }))
  alive(mesh.material, undefined, kindsOf(mesh.geometry))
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
  return { mesh, bones, cloth: newCloth() }
}
export type Rig = ReturnType<typeof build>

/** Eases every joint towards the pose, so changes such as landing never snap. */
export function apply({ bones }: Rig, p: Pose, ease: number) {
  const to = (bone: Joint, axis: 'x' | 'y' | 'z', angle: number) => { bones[bone].rotation[axis] += (angle - bones[bone].rotation[axis]) * ease }
  // Leaning turns the whole body about its feet
  to('hips', 'x', p.tilt); to('hips', 'z', p.bank)
  bones.hips.position.y += (HIPS + p.hips - bones.hips.position.y) * ease
  bones.hips.position.x = -HIPS * Math.sin(bones.hips.rotation.z)
  bones.hips.position.z = HIPS * Math.sin(bones.hips.rotation.x)
  to('torso', 'x', p.lean)
  to('torso', 'y', p.twist)
  to('torso', 'z', p.roll)
  to('head', 'x', -(p.lean + p.tilt) * 0.7)
  to('head', 'y', p.head - p.twist)
  to('head', 'z', -(p.roll + p.bank) * 0.75)
  to('thighL', 'x', p.thighL); to('thighR', 'x', p.thighR)
  to('thighL', 'z', p.outL); to('thighR', 'z', p.outR)
  to('shinL', 'x', p.shinL); to('shinR', 'x', p.shinR)
  to('footL', 'x', p.footL); to('footR', 'x', p.footR)
  to('footL', 'y', p.turnL); to('footR', 'y', p.turnR)
  to('footL', 'z', p.rollL); to('footR', 'z', p.rollR)
  to('armL', 'x', p.armL); to('armR', 'x', p.armR)
  to('armL', 'z', p.spread); to('armR', 'z', -p.spread)
  to('foreL', 'x', p.elbowL); to('foreR', 'x', p.elbowR)
  to('pole', 'x', p.pole - p.armR - p.lean - p.tilt - p.elbowR); to('pole', 'z', p.spread)
}

const HEMS = ['hemF', 'hemB', 'hemL', 'hemR'] as const
const inside = new THREE.Matrix4(), outside = new THREE.Matrix4(), point = new THREE.Vector3(), end = new THREE.Vector3(), next = new THREE.Vector3()
const wide = new THREE.Vector3(), along = new THREE.Vector3(), thick = new THREE.Vector3(), basis = new THREE.Matrix4()
/** Moves one point of the scarf out of the body, the pack and the head. `inside` and `outside` turn places on the map into places on the standing body, and back. */
function clear(now: Float32Array, k: number) {
  const { x, y, z } = point.set(now[k], now[k + 1], now[k + 2]).applyMatrix4(inside)
  if (z < -0.1 && z > -0.42 && Math.abs(x) < 0.27 && y > 0.95 && y < 1.685) { if (0.27 - x < 1.685 - y) point.x = 0.27; else point.y = 1.685 } // the pack: off its left side, or over the top
  const deep = Math.hypot(x / 0.24, z / 0.16)
  if (y > 0.7 && y < 1.5 && deep < 1) { point.x = x / (deep || 1) + 0.001; point.z = z / (deep || 1) }
  for (const [cx, cy, r] of [[0.21, 1.43, 0.115], [0, 1.7, 0.135]]) {
    const far = Math.hypot(point.x - cx, point.y - cy, point.z)
    if (far < r) point.set(cx + ((point.x - cx) * r) / far, cy + ((point.y - cy) * r) / far, (point.z * r) / far)
  }
  if (point.x !== x || point.y !== y || point.z !== z) point.applyMatrix4(outside).toArray(now, k)
}
const newCloth = () => ({ scarf: newTail(SCARF.length, LINK * SCARF.length, clear), pack: newTail(2, 0.3), hems: HEMS.map(() => newTail(2, 0.16)), high: 0 })

/** Scarf, coat hem and pack follow the body a moment late. Call it after `apply`. */
export function follow({ mesh, bones, cloth }: Rig, delta: number, seconds: number) {
  mesh.updateWorldMatrix(true, true)
  const { hips, torso } = bones, { scarf, pack, hems } = cloth
  /** Where the end of a rope hangs, seen from the joint it is on: how far it swings forwards and sideways. */
  const swing = (rope: typeof scarf, joint: Joint, on: THREE.Bone) => {
    const [, x, y, z] = PLACES[joint], [, ox, oy, oz] = on === hips ? PLACES.hips : PLACES.torso, k = rope.links * 3
    on.localToWorld(point.set(x - ox, y - oy, z - oz))
    tow(rope, point.x, point.y, point.z, delta, seconds)
    end.set(rope.now[k] - rope.now[0], rope.now[k + 1] - rope.now[1], rope.now[k + 2] - rope.now[2]).transformDirection(inside.copy(on.matrixWorld).invert())
    return [Math.atan2(-end.z, Math.max(0.05, -end.y)), Math.asin(Math.min(1, Math.max(-1, end.x)))]
  }
  const legL = bones.thighL.rotation.x, legR = bones.thighR.rotation.x
  HEMS.forEach((name, i) => {
    const [x, z] = swing(hems[i], name, hips), hem = bones[name].rotation
    // The legs push the coat ahead of them, and it never hangs through them
    hem.x = i === 0 ? Math.min(x * 0.8, 0.02, Math.min(legL, legR) * 0.95) : i === 1 ? Math.max(x * 0.8, 0, Math.max(legL, legR) * 0.85) : x * 0.55 + (i === 2 ? legL : legR) * 0.35
    hem.z = i === 2 ? Math.max(0, z * 0.8) : i === 3 ? Math.min(0, z * 0.8) : z * 0.5
  })
  const [px, pz] = swing(pack, 'pack', torso), load = bones.pack, high = torso.getWorldPosition(point).y
  load.rotation.set(Math.max(-0.05, Math.min(0.16, px * 0.14)), 0, Math.max(-0.1, Math.min(0.1, pz * 0.22)))
  if (Math.abs(high - cloth.high) > 0.5) cloth.high = high
  cloth.high += (high - cloth.high) * (1 - Math.exp(-16 * delta))
  load.position.y = PLACES.pack[2] - PLACES.torso[2] + Math.max(-0.025, Math.min(0.025, (cloth.high - high) * 0.4)) // drops into its straps after each step

  basis.makeTranslation(-PLACES.torso[1], -PLACES.torso[2], -PLACES.torso[3])
  outside.multiplyMatrices(torso.matrixWorld, basis)
  inside.copy(outside).invert()
  const knot = point.set(...KNOT).applyMatrix4(outside)
  tow(scarf, knot.x, knot.y, knot.z, delta, seconds)
  // From the map to the mesh. The first link starts across the shoulder, and each next one carries on from it with a little twist
  knot.set(...KNOT).applyMatrix4(outside)
  const { now } = scarf, back = outside.copy(mesh.matrixWorld).invert(), shift = next.copy(knot).sub(end.fromArray(now, 0))
  wide.set(0, 0, 1)
  end.fromArray(now, 0).add(shift).applyMatrix4(back)
  SCARF.forEach((name, i) => {
    const bone = bones[name]
    bone.position.copy(end)
    point.fromArray(now, i * 3 + 3).add(shift).applyMatrix4(back)
    along.subVectors(end, point).normalize()
    wide.addScaledVector(along, -wide.dot(along)).normalize()
    thick.crossVectors(wide, along)
    wide.addScaledVector(thick, 0.14).normalize()
    thick.crossVectors(wide, along)
    bone.quaternion.setFromRotationMatrix(basis.makeBasis(wide, along, thick))
    end.copy(point)
  })
}

export default function Trekker({ ref }: { ref: React.Ref<Rig> }) {
  const built = useMemo(() => build(), [])
  useImperativeHandle(ref, () => built, [built])
  useEffect(() => () => { built.mesh.geometry.dispose(); built.mesh.material.dispose(); built.mesh.skeleton.dispose() }, [built])
  return <primitive object={built.mesh} />
}
