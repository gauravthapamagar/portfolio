'use client'
// The trekker: simple shapes on a small skeleton, moved by pose.ts. One mesh, so one draw call.
import { useEffect, useImperativeHandle, useMemo } from 'react'
import * as THREE from 'three'
import { box, merge, part } from '../world/build'
import type { Pose } from './pose'

const JOINTS = { hips: 0, torso: 1, head: 2, armL: 3, armR: 4, thighL: 5, shinL: 6, thighR: 7, shinR: 8, pole: 9 }
type Joint = keyof typeof JOINTS
// Where each joint sits with the feet at 0, and which one it hangs from
const PLACES: Record<Joint, [Joint | null, number, number, number]> = {
  hips: [null, 0, 0.84, 0], torso: ['hips', 0, 0.9, 0], head: ['torso', 0, 1.55, 0], armL: ['torso', 0.33, 1.38, 0], armR: ['torso', -0.33, 1.38, 0],
  thighL: ['hips', 0.16, 0.82, 0], shinL: ['thighL', 0.16, 0.46, 0], thighR: ['hips', -0.16, 0.82, 0], shinR: ['thighR', -0.16, 0.46, 0], pole: ['armR', -0.4, 0.86, 0.06],
}
const SKIN = '#c98a5e', JACKET = '#1f6f8b', TROUSERS = '#3b3550', PACK = '#e2442f', BOOT = '#4b2f28', MAT = '#ffc62e', TOPI = '#d43c5c'

function build() {
  const { torso, head } = JOINTS
  const pieces = [
    part(new THREE.CapsuleGeometry(0.28, 0.4, 2, 8), JACKET, { at: [0, 1.16, 0], size: [1, 1, 0.85], bone: torso }),
    part(new THREE.CylinderGeometry(0.13, 0.17, 0.12, 7), MAT, { at: [0, 1.53, 0.01], bone: torso }), // scarf
    part(box(0.6, 0.76, 0.34), PACK, { at: [0, 1.24, -0.4], bone: torso }),
    part(box(0.5, 0.14, 0.36), '#b8321f', { at: [0, 1.6, -0.4], bone: torso }),
    part(box(0.46, 0.28, 0.14), '#b8321f', { at: [0, 1.06, -0.63], bone: torso }),
    part(new THREE.CylinderGeometry(0.13, 0.13, 0.74, 8), MAT, { at: [0, 1.76, -0.42], turn: [0, 0, Math.PI / 2], bone: torso }),
    ...[-0.2, 0.2].map((x) => part(box(0.05, 0.3, 0.3), BOOT, { at: [x, 1.73, -0.42], size: [1, 1, 0.95], bone: torso })), // straps round the mat
    ...[-0.17, 0.17].map((x) => part(box(0.07, 0.56, 0.05), '#b8321f', { at: [x, 1.24, 0.235], bone: torso })),
    part(new THREE.CapsuleGeometry(0.07, 0.26, 2, 6), '#2f6fd0', { at: [0.36, 1.08, -0.42], bone: torso }), // bottle
    part(new THREE.IcosahedronGeometry(0.25, 1), SKIN, { at: [0, 1.79, 0.02], bone: head }),
    part(box(0.07, 0.08, 0.07), SKIN, { at: [0, 1.76, 0.27], bone: head }),
    ...[-0.09, 0.09].map((x) => part(box(0.045, 0.06, 0.03), BOOT, { at: [x, 1.83, 0.245], bone: head })),
    // Dhaka topi, taller on one side, with a woven band
    part(new THREE.CylinderGeometry(0.2, 0.265, 0.26, 9), TOPI, { at: [0.02, 2.03, 0], turn: [0, 0, -0.1], bone: head }),
    part(new THREE.CylinderGeometry(0.27, 0.275, 0.07, 9), '#ffd67a', { at: [0.01, 1.93, 0], turn: [0, 0, -0.1], bone: head }),
    part(new THREE.CylinderGeometry(0.236, 0.247, 0.045, 9), '#2b2440', { at: [0.018, 2.03, 0], turn: [0, 0, -0.1], bone: head }),
    part(box(0.36, 0.2, 0.32), TROUSERS, { at: [0, 0.84, 0], bone: JOINTS.hips }),
    part(new THREE.CylinderGeometry(0.02, 0.014, 1.36, 5), '#e8dccb', { at: [-0.4, 0.68, 0.1], bone: JOINTS.pole }),
    part(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 5), BOOT, { at: [-0.4, 1.3, 0.1], bone: JOINTS.pole }),
  ]
  for (const [side, x] of [['L', 1], ['R', -1]] as const) {
    pieces.push(
      part(new THREE.CapsuleGeometry(0.095, 0.4, 2, 6), JACKET, { at: [x * 0.37, 1.16, 0], bone: JOINTS[`arm${side}`] }),
      part(new THREE.IcosahedronGeometry(0.085, 0), SKIN, { at: [x * 0.38, 0.86, 0.03], bone: JOINTS[`arm${side}`] }),
      part(new THREE.CapsuleGeometry(0.125, 0.24, 2, 7), TROUSERS, { at: [x * 0.16, 0.64, 0], bone: JOINTS[`thigh${side}`] }),
      part(new THREE.CapsuleGeometry(0.105, 0.2, 2, 7), TROUSERS, { at: [x * 0.16, 0.32, 0], bone: JOINTS[`shin${side}`] }),
      part(box(0.2, 0.17, 0.37), BOOT, { at: [x * 0.16, 0.085, 0.06], bone: JOINTS[`shin${side}`] }),
      part(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 7), '#e8dccb', { at: [x * 0.16, 0.2, 0], bone: JOINTS[`shin${side}`] }), // sock
    )
  }
  const mesh = new THREE.SkinnedMesh(merge(pieces), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }))
  const bones = {} as Record<Joint, THREE.Bone>
  for (const [name, [parent, x, y, z]] of Object.entries(PLACES) as [Joint, (typeof PLACES)[Joint]][]) {
    const bone = (bones[name] = new THREE.Bone())
    if (parent) { const [, px, py, pz] = PLACES[parent]; bone.position.set(x - px, y - py, z - pz); bones[parent].add(bone) } else { bone.position.set(x, y, z); mesh.add(bone) }
  }
  mesh.updateMatrixWorld(true)
  mesh.bind(new THREE.Skeleton(Object.values(bones)))
  mesh.castShadow = mesh.receiveShadow = true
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
  to('head', 'x', -p.lean * 0.7)
  to('head', 'y', p.head - p.twist)
  to('thighL', 'x', p.thighL); to('thighR', 'x', p.thighR)
  to('shinL', 'x', p.shinL); to('shinR', 'x', p.shinR)
  to('armL', 'x', p.armL); to('armR', 'x', p.armR)
  to('armL', 'z', p.spread); to('armR', 'z', -p.spread)
  to('pole', 'x', -p.armR * 0.7 - p.lean); to('pole', 'z', p.spread)
}

export default function Trekker({ ref }: { ref: React.Ref<Rig> }) {
  const built = useMemo(() => build(), [])
  useImperativeHandle(ref, () => built, [built])
  useEffect(() => () => { built.mesh.geometry.dispose(); built.mesh.material.dispose(); built.mesh.skeleton.dispose() }, [built])
  return <primitive object={built.mesh} />
}
