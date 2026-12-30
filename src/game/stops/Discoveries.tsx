'use client'
// What waits at every stop: a ring of stones with butter lamps, and a sealed leaf until it has been read.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { phone } from '../state/quality'
import { useFrame } from '@react-three/fiber'
import { CHECKPOINTS } from '../state/checkpoints'
import { kindsOf } from '../world/surface'
import { useGame } from '../state/store'
import { trekker } from '../state/trekker'
import { COLOURS, GLOW, alive, flickers, merge, part, stone } from '../world/build'
import { groundAt, hash } from '../world/terrain'
import { trailAt } from '../world/trail'

const SPOTS = CHECKPOINTS.map((s) => { const p = trailAt(s, new THREE.Vector3()); return p.setY(groundAt(p.x, p.z)) })
const SUMMIT = SPOTS.length - 1, BRIDGE = 2 // where the parcel floats over the path, so the leaf hangs beside it
const ASIDE = (() => { const a = SPOTS[BRIDGE], b = trailAt(CHECKPOINTS[BRIDGE] + 0.3, new THREE.Vector3()), l = Math.hypot(b.x - a.x, b.z - a.z); return [((b.z - a.z) / l) * 1.7, (-(b.x - a.x) / l) * 1.7] })()
const REACH = 3.2 // metres from which a leaf can be opened
const LAMPS = [0.4, 1.97, 3.54, 5.11] // where the lamps stand in each ring, clear of the trail's middle

const buildRing = () => merge([
  ...Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * Math.PI * 2, r = 1.28 + (hash(i, 81) - 0.5) * 0.16, s = 0.1 + hash(i, 82) * 0.075
    return part(stone(s, i, 1), i % 2 ? COLOURS.stone : '#aea69c', { at: [Math.cos(a) * r, 0.02, Math.sin(a) * r], turn: [i, i * 2, 0], size: [1.25, 0.72, 1] })
  }),
  ...LAMPS.map((a) => part(new THREE.CylinderGeometry(0.075, 0.045, 0.09, 8), COLOURS.gold, { at: [Math.cos(a) * 1.28, 0.16, Math.sin(a) * 1.28] })),
])
/** A rolled leaf, tied with red cord and sealed with wax. */
const buildScroll = () => merge([
  part(new THREE.CylinderGeometry(0.1, 0.1, 0.62, phone() ? 7 : 10).rotateZ(Math.PI / 2), '#e2bf86', { of: 'paper' }),
  part(new THREE.CylinderGeometry(0.075, 0.075, 0.68, phone() ? 6 : 10).rotateZ(Math.PI / 2), '#b98f58', { of: 'paper' }),
  ...[-1, 1].map((k) => part(new THREE.SphereGeometry(0.06, phone() ? 5 : 8, phone() ? 4 : 6), COLOURS.gold, { at: [k * 0.38, 0, 0] })),
  part(new THREE.TorusGeometry(0.105, 0.014, 3, 10).rotateY(Math.PI / 2), '#a3271d', { at: [0.02, 0, 0], of: 'cloth' }),
  part(new THREE.TorusGeometry(0.105, 0.014, 3, 10).rotateY(Math.PI / 2), '#a3271d', { at: [-0.02, 0, 0], of: 'cloth' }),
  part(new THREE.CylinderGeometry(0.062, 0.07, 0.03, 10).rotateX(Math.PI / 2), '#a3271d', { at: [0, 0, 0.11], of: 'leather' }),
])

const place = new THREE.Object3D()
const SEEN = 38 // metres
/** These are always there, so each has its own small shader. */
const dressed = (shape: THREE.BufferGeometry) => { const kinds = kindsOf(shape); return (material: THREE.Material | null) => alive(material, undefined, kinds) }
export default function Discoveries() {
  const saved = useGame((s) => s.checkpoint), found = useGame((s) => s.found)
  const { ring, scroll, stony, papery } = useMemo(() => { const ring = mergeVertices(buildRing()), scroll = buildScroll(); return { ring, scroll, stony: dressed(ring), papery: dressed(scroll) } }, [])
  useEffect(() => () => { ring.dispose(); scroll.dispose() }, [ring, scroll])
  const shown = useRef(-1), rings = useRef<THREE.InstancedMesh>(null), flames = useRef<THREE.InstancedMesh>(null), scrolls = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    SPOTS.forEach((p, i) => {
      LAMPS.forEach((a, k) => {
        const x = p.x + Math.cos(a) * 1.28, z = p.z + Math.sin(a) * 1.28, lit = i <= saved ? 1 : 0.0001
        flames.current!.setMatrixAt(i * 4 + k, place.matrix.makeScale(lit, lit * 1.9, lit).setPosition(x, p.y + 0.27, z))
      })
    })
    flames.current!.instanceMatrix.needsUpdate = true
  }, [saved])
  useFrame(({ clock, camera }) => {
    const game = useGame.getState(), t = clock.elapsedTime
    // Rings too far away to see are left out
    let n = 0, key = 0
    SPOTS.forEach((p, i) => {
      if (camera.position.distanceToSquared(p) > SEEN * SEEN) return
      rings.current!.setMatrixAt(n++, place.matrix.makeTranslation(p.x, p.y, p.z))
      key += 1 << i
    })
    rings.current!.count = n
    if (key !== shown.current) { shown.current = key; rings.current!.instanceMatrix.needsUpdate = true }
    // The nearest leaf in reach. The summit's is the panel that opens when the bell rings.
    let near: number | null = null
    SPOTS.forEach((p, i) => { if (i !== SUMMIT && Math.hypot(p.x - trekker.x, p.z - trekker.z) < REACH && Math.abs(trekker.y - p.y) < 3) near = i })
    if (!game.paused && near !== game.atLeaf) useGame.setState({ atLeaf: near })
    SPOTS.forEach((p, i) => {
      place.position.set(p.x + (i === BRIDGE ? ASIDE[0] : 0), p.y + (i === BRIDGE ? 1.9 : 2.75) + Math.sin(t * 1.7 + i) * 0.09, p.z + (i === BRIDGE ? ASIDE[1] : 0))
      place.rotation.set(0.25, t * 0.7 + i, 0.14)
      // Shrinks away as the camera passes, so it never hides the trekker
      const clear = Math.min(1, Math.max(0.0001, (camera.position.distanceTo(place.position) - 3) / 2))
      place.scale.setScalar(game.found.includes(i) ? 0.0001 : (i === game.checkpoint + 1 ? 1.7 : 1.15) * clear)
      place.updateMatrix()
      scrolls.current!.setMatrixAt(i, place.matrix)
    })
    scrolls.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={rings} args={[ring, undefined, SPOTS.length]} receiveShadow frustumCulled={false}><meshStandardMaterial ref={stony} vertexColors /></instancedMesh>
      <instancedMesh ref={flames} args={[undefined, undefined, SPOTS.length * 4]} frustumCulled={false}>
        <sphereGeometry args={[0.04, 7, 5]} /><meshBasicMaterial ref={flickers} color={GLOW.lamp} />
      </instancedMesh>
      <instancedMesh ref={scrolls} args={[scroll, undefined, SPOTS.length]} instanceMatrix-usage={THREE.DynamicDrawUsage} visible={found.length < SPOTS.length} frustumCulled={false}>
        <meshStandardMaterial ref={papery} vertexColors emissive="#ff9a3c" emissiveIntensity={0.55} />
      </instancedMesh>
    </>
  )
}
