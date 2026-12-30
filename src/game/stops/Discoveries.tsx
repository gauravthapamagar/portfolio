'use client'
// What every stop has: a ring of stones with butter lamps. Also notices which stop's thing to do is in reach, and opens its panel when the thing is done.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame } from '@react-three/fiber'
import { CHECKPOINTS } from '../state/checkpoints'
import { kindsOf } from '../world/surface'
import { takes, useGame } from '../state/store'
import { trekker } from '../state/trekker'
import { COLOURS, GLOW, alive, flickers, merge, part, stone } from '../world/build'
import { PrintsReady } from '../world/Printed'
import { groundAt, hash } from '../world/terrain'
import { trailAt } from '../world/trail'

const SPOTS = CHECKPOINTS.map((s) => { const p = trailAt(s, new THREE.Vector3()); return p.setY(groundAt(p.x, p.z)) })
const SUMMIT = SPOTS.length - 1, REACH = 3.2 // metres
/** Where the thing to do is, for the stops where it stands a few steps past the ring. */
const THINGS: Record<number, [x: number, z: number]> = { 0: [-31.6, 37.5], 1: [-19.6, 31.7], 4: [-24.1, 4.7] }
const LAMPS = [0.4, 1.97, 3.54, 5.11] // where the lamps stand in each ring, clear of the trail's middle

const buildRing = () => merge([
  ...Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * Math.PI * 2, r = 1.28 + (hash(i, 81) - 0.5) * 0.16, s = 0.1 + hash(i, 82) * 0.075
    return part(stone(s, i, 1), i % 2 ? COLOURS.stone : '#aea69c', { at: [Math.cos(a) * r, 0.02, Math.sin(a) * r], turn: [i, i * 2, 0], size: [1.25, 0.72, 1] })
  }),
  ...LAMPS.map((a) => part(new THREE.CylinderGeometry(0.075, 0.045, 0.09, 8), COLOURS.gold, { at: [Math.cos(a) * 1.28, 0.16, Math.sin(a) * 1.28] })),
])

const place = new THREE.Object3D()
const SEEN = 38 // metres
/** Always there, so it has its own small shader. */
const dressed = (shape: THREE.BufferGeometry) => { const kinds = kindsOf(shape); return (material: THREE.Material | null) => alive(material, undefined, kinds) }
export default function Discoveries() {
  const saved = useGame((s) => s.checkpoint)
  const { ring, stony } = useMemo(() => { const ring = mergeVertices(buildRing()); return { ring, stony: dressed(ring) } }, [])
  useEffect(() => () => ring.dispose(), [ring])
  const shown = useRef(-1), rings = useRef<THREE.InstancedMesh>(null), flames = useRef<THREE.InstancedMesh>(null), since = useRef(0)
  useLayoutEffect(() => {
    SPOTS.forEach((p, i) => {
      LAMPS.forEach((a, k) => {
        const x = p.x + Math.cos(a) * 1.28, z = p.z + Math.sin(a) * 1.28, lit = i <= saved ? 1 : 0.0001
        flames.current!.setMatrixAt(i * 4 + k, place.matrix.makeScale(lit, lit * 1.9, lit).setPosition(x, p.y + 0.27, z))
      })
    })
    flames.current!.instanceMatrix.needsUpdate = true
  }, [saved])
  useFrame(({ camera }, delta) => {
    const game = useGame.getState()
    // Rings too far away to see are left out
    let n = 0, key = 0
    SPOTS.forEach((p, i) => {
      if (camera.position.distanceToSquared(p) > SEEN * SEEN) return
      rings.current!.setMatrixAt(n++, place.matrix.makeTranslation(p.x, p.y, p.z))
      key += 1 << i
    })
    rings.current!.count = n
    if (key !== shown.current) { shown.current = key; rings.current!.instanceMatrix.needsUpdate = true }
    if (game.paused) return
    // The summit's thing is the bell, see Summit.tsx
    let near: number | null = null
    SPOTS.forEach((p, i) => {
      if (i === SUMMIT || Math.abs(trekker.y - p.y) > 3.5) return
      const thing = THINGS[i]
      if (Math.hypot(p.x - trekker.x, p.z - trekker.z) < REACH || (thing && Math.hypot(thing[0] - trekker.x, thing[1] - trekker.z) < REACH)) near = i
    })
    if (near !== game.atStop) useGame.setState({ atStop: near, acting: null }) // whoever walks away gets no panel
    else if (game.acting === null) since.current = 0
    else if ((since.current += Math.min(delta, 0.1)) >= takes(game.acting, game.found)) game.read()
  })
  return (
    <>
      <instancedMesh ref={rings} args={[ring, undefined, SPOTS.length]} receiveShadow frustumCulled={false}><meshStandardMaterial ref={stony} vertexColors /></instancedMesh>
      <instancedMesh ref={flames} args={[undefined, undefined, SPOTS.length * 4]} frustumCulled={false}>
        <sphereGeometry args={[0.04, 7, 5]} /><meshBasicMaterial ref={flickers} color={GLOW.lamp} />
      </instancedMesh>
      <PrintsReady />
    </>
  )
}
