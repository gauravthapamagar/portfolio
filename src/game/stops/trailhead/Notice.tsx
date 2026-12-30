'use client'
// The notice board at the start of the trail. Its two doors open on who Gaurav is.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { profile } from '@/content/profile'
import { calm, useGame } from '../../state/store'
import { alive, box, merge, part, stone as pebble } from '../../world/build'
import { Paper, print, usePrint } from '../../world/Printed'
import { beside, height } from '../../world/terrain'

export const NOTICE = { x: -31.6, z: 37.5, turn: -1.02 }
const DARK = '#4a2a22', PLANK = '#8d5533', WIDE = 1.5, HIGH = 1.06, MIDDLE = 1.52

/** Everything but the doors, for the village's own mesh. */
export const buildNotice = () => merge([
  ...[-1, 1].flatMap((k) => { const x = k * (WIDE / 2 + 0.1), foot = beside(NOTICE, x, 0) - 0.4; return [
    part(box(0.12, 2.22 - foot, 0.12), DARK, { at: [x, (2.22 + foot) / 2, 0] }),
    part(box(0.07, 0.62, 0.07), DARK, { at: [k * (WIDE / 2 - 0.02), 2.06, 0.18], turn: [0.75, 0, 0] }),
    ...[0, 1, 2].map((i) => part(pebble(0.19, i + 3, 1), '#8a827a', { at: [x + Math.cos(i * 2.1) * 0.17, beside(NOTICE, x + Math.cos(i * 2.1) * 0.17, Math.sin(i * 2.1) * 0.17), Math.sin(i * 2.1) * 0.17], turn: [i, i, 0] })),
  ] }),
  ...[0, 1, 2, 3].map((i) => part(box(WIDE + 0.1, HIGH / 4 - 0.012, 0.05), PLANK, { at: [0, MIDDLE + (i - 1.5) * (HIGH / 4), -0.05] })),
  part(box(WIDE + 0.16, 0.08, 0.16), DARK, { at: [0, MIDDLE + HIGH / 2 + 0.04, 0.02] }),
  part(box(WIDE + 0.16, 0.08, 0.18), DARK, { at: [0, MIDDLE - HIGH / 2 - 0.04, 0.03] }),
  // A small tiled roof keeps the rain off
  ...[-1, 1].map((k) => part(box(WIDE + 0.66, 0.05, 0.5), '#ad5432', { at: [0, 2.36, k * 0.2], turn: [k * 0.5, 0, 0], of: 'tile' })),
  part(new THREE.CylinderGeometry(0.05, 0.05, WIDE + 0.7, 6).rotateZ(Math.PI / 2), '#ad5432', { at: [0, 2.49, 0], of: 'tile' }),
], { at: [NOTICE.x, height(NOTICE.x, NOTICE.z), NOTICE.z], turn: [0, NOTICE.turn, 0] })

const buildDoor = (side: number) => merge([
  ...[0, 1, 2].map((i) => part(box(WIDE / 6 - 0.008, HIGH, 0.035), PLANK, { at: [side * (-WIDE / 12 - (i * WIDE) / 6), 0, 0] })),
  ...[-0.34, 0.34].map((y) => part(box(WIDE / 2 - 0.08, 0.09, 0.025), DARK, { at: [(-side * WIDE) / 4, y, 0.03] })),
  part(new THREE.TorusGeometry(0.045, 0.011, 4, 8), '#4a2a22', { at: [-side * (WIDE / 2 - 0.09), 0, 0.045] }),
])

/** Handmade paper, a little darker at its edges. */
const drawNotice = () => print(1024, 724, (c, font) => {
  c.fillStyle = '#efe2c4'
  c.fillRect(0, 0, 1024, 724)
  const edge = c.createRadialGradient(512, 362, 260, 512, 362, 640)
  edge.addColorStop(0, 'rgba(120,80,30,0)'); edge.addColorStop(1, 'rgba(120,80,30,.42)')
  c.fillStyle = edge
  c.fillRect(0, 0, 1024, 724)
  c.strokeStyle = '#8f2419'
  c.lineWidth = 5
  c.strokeRect(44, 44, 936, 636)
  c.textAlign = 'center'
  c.fillStyle = '#2b2440'
  c.font = `800 128px ${font}`
  c.fillText(profile.name, 512, 262, 860)
  c.fillStyle = '#8f2419'
  c.fillRect(412, 318, 200, 7)
  c.fillStyle = '#2b2440'
  c.font = `600 62px ${font}`
  const lines = profile.start.lead.split(/(?<=\.) /)
  lines.forEach((line, i) => c.fillText(line, 512, 430 + i * 92, 860))
})

const wooden = (material: THREE.Material | null) => alive(material)
/** The paper and the two doors in front of it. */
export default function Notice() {
  const paper = usePrint(drawNotice), hinges = useRef<(THREE.Mesh | null)[]>([]), open = useRef(-1)
  const doors = useMemo(() => [-1, 1].map(buildDoor), [])
  useEffect(() => () => doors.forEach((g) => g.dispose()), [doors])
  useFrame((_, delta) => {
    const { found, acting, reading, atStop } = useGame.getState(), goal = Number(found.includes(0) || acting === 0 || (reading && atStop === 0))
    if (open.current === goal) return
    if (open.current < 0 || calm()) open.current = goal // as it was left
    else open.current += (goal - open.current) * (1 - Math.exp(-3.4 * Math.min(delta, 0.1)))
    if (Math.abs(open.current - goal) < 0.002) open.current = goal
    hinges.current.forEach((door, i) => door?.rotation.set(0, (i ? 1 : -1) * open.current * 2.85, 0))
  })
  return (
    <group position={[NOTICE.x, height(NOTICE.x, NOTICE.z) + MIDDLE, NOTICE.z]} rotation-y={NOTICE.turn}>
      <mesh position-z={-0.018} receiveShadow><planeGeometry args={[WIDE - 0.12, HIGH - 0.1]} /><Paper map={paper} /></mesh>
      {doors.map((door, i) => <mesh key={i} ref={(mesh) => { hinges.current[i] = mesh }} geometry={door} position={[((i * 2 - 1) * WIDE) / 2, 0, 0.06]} receiveShadow><meshLambertMaterial ref={wooden} vertexColors /></mesh>)}
    </group>
  )
}
