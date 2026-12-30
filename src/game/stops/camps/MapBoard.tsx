'use client'
// Stop 5: a trail map on cloth, rolled up under a small roof. It unrolls, and the panel links to the trekking site.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { profile } from '@/content/profile'
import { calm, useGame } from '../../state/store'
import { box, merge, part, stone as pebble } from '../../world/build'
import { Paper, print, usePrint } from '../../world/Printed'
import { beside, height, ridge, smooth } from '../../world/terrain'

export const MAP = { x: -24.1, z: 4.7, turn: 0.95 }
const WIDE = 1.75, LONG = 1.25, TOP = 2.18, ROWS = 26
const DARK = '#4a2a22', POLE = '#7a4a33'

export const buildBoard = () => merge([
  ...[-1, 1].flatMap((k) => { const x = k * (WIDE / 2 + 0.17), foot = beside(MAP, x, 0) - 0.5; return [
    part(new THREE.CylinderGeometry(0.07, 0.09, 2.6 - foot, 7), POLE, { at: [x, (2.6 + foot) / 2, 0] }),
    part(box(0.08, 0.6, 0.08), DARK, { at: [k * (WIDE / 2 - 0.03), 2.28, 0], turn: [0, 0, k * -0.8] }),
    ...[0, 1, 2, 3].map((i) => part(pebble(0.2, i + 2, 1), '#948c84', { at: [x + Math.cos(i * 1.6) * 0.2, beside(MAP, x + Math.cos(i * 1.6) * 0.2, Math.sin(i * 1.6) * 0.2), Math.sin(i * 1.6) * 0.2], turn: [i, i, 0] })),
  ] }),
  ...[0, 1, 2, 3, 4].map((i) => part(box(WIDE + 0.2, 0.262, 0.045), '#8d5533', { at: [0, 0.98 + i * 0.27, -0.06] })),
  part(new THREE.CylinderGeometry(0.032, 0.032, WIDE + 0.24, 7).rotateZ(Math.PI / 2), DARK, { at: [0, TOP + 0.03, 0.12] }),
  ...[-1, 1].map((k) => part(box(WIDE + 0.95, 0.05, 0.62), '#aea69c', { at: [0, 2.62, k * 0.25], turn: [k * 0.42, 0, 0], of: 'stone' })), // slate, with snow on it
], { at: [MAP.x, height(MAP.x, MAP.z), MAP.z], turn: [0, MAP.turn, 0] })

const SIDE = [176, 126]
/** Land as a map shows it: green valleys, brown slopes and white tops, lit from the top left, with height lines and one route. The land is made up, so it names no place. */
const drawMap = () => print(1056, 756, (c, font) => {
  const [w, h] = SIDE, small = document.createElement('canvas'), land = (x: number, y: number) => ridge(x * 0.021 + 4, y * 0.021 + 9) * 0.75 + 0.42 * Math.exp(-(((x - w * 0.62) / 46) ** 2 + ((y - h * 0.36) / 34) ** 2))
  small.width = w; small.height = h
  const s = small.getContext('2d')!, picture = s.createImageData(w, h), tones = [[126, 152, 98], [178, 176, 122], [190, 150, 104], [226, 214, 196], [250, 250, 248]]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const up = land(x, y), light = 1 + (up - land(x + 1, y + 1)) * 7, t = smooth(0.25, 1, up) * 3.99, i = Math.floor(t), line = Math.floor(up * 22) !== Math.floor(land(x + 1, y) * 22) || Math.floor(up * 22) !== Math.floor(land(x, y + 1) * 22)
    for (let k = 0; k < 3; k++) picture.data[(y * w + x) * 4 + k] = (tones[i][k] + (tones[i + 1][k] - tones[i][k]) * (t - i)) * Math.min(1.12, Math.max(0.62, light)) * (line ? 0.82 : 1)
    picture.data[(y * w + x) * 4 + 3] = 255
  }
  s.putImageData(picture, 0, 0)
  c.fillStyle = '#efe4c8'
  c.fillRect(0, 0, 1056, 756)
  c.drawImage(small, 34, 34, 988, 688)
  // Folds from the years it was carried
  for (const x of [264, 528, 792]) { const fold = c.createLinearGradient(x - 9, 0, x + 9, 0); fold.addColorStop(0, 'rgba(60,40,20,0)'); fold.addColorStop(0.48, 'rgba(60,40,20,.28)'); fold.addColorStop(0.55, 'rgba(255,250,235,.4)'); fold.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = fold; c.fillRect(x - 9, 0, 18, 756) }
  const camps = [[118, 640], [232, 556], [330, 588], [446, 480], [548, 500], [612, 388], [668, 300]]
  c.strokeStyle = '#b3261a'; c.fillStyle = '#b3261a'
  c.lineWidth = 9; c.lineJoin = 'round'; c.setLineDash([24, 13])
  c.beginPath(); camps.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke()
  c.setLineDash([])
  for (const [x, y] of camps) { c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff8ea'; c.stroke() }
  c.fillStyle = 'rgba(250,242,220,.94)'
  c.fillRect(62, 62, 560, 104)
  c.lineWidth = 4; c.strokeStyle = '#1b5233'; c.strokeRect(70, 70, 544, 88)
  c.fillStyle = '#1b5233'
  c.font = `800 46px ${font}`
  c.fillText(profile.panels[4].title, 92, 131, 500)
})

/** Lays the cloth out: flat down to `open` of its length, and the rest wound up at its foot. */
function unroll(g: THREE.BufferGeometry, open: number) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal')
  for (let k = 0; k < p.count; k++) {
    const down = Math.floor(k / 2) / ROWS, rest = Math.max(0, down - open) * LONG, wound = (1 - open) * LONG
    const thick = 0.028 + 0.045 * Math.sqrt(1 - open), r = thick * (1 - (0.35 * rest) / Math.max(wound, 0.01)), a = rest / thick
    const sway = 0.012 * Math.sin(down * 5)
    p.setY(k, -Math.min(down, open) * LONG - r * Math.sin(a))
    p.setZ(k, rest ? sway - thick + r * Math.cos(a) : sway)
    n.setXYZ(k, 0, rest ? -Math.sin(a) : 0, rest ? Math.cos(a) : 1)
  }
  p.needsUpdate = n.needsUpdate = true
}

export default function MapBoard() {
  const map = usePrint(drawMap), open = useRef(-1), speed = useRef(0)
  const cloth = useMemo(() => new THREE.PlaneGeometry(WIDE, LONG, 1, ROWS), [])
  useEffect(() => () => cloth.dispose(), [cloth])
  useFrame((_, delta) => {
    const { found, acting, reading, atStop } = useGame.getState(), goal = found.includes(4) || acting === 4 || (reading && atStop === 4) ? 1 : 0.06
    if (open.current === goal) return
    const dt = Math.min(delta, 0.05)
    if (open.current < 0 || calm() || goal < 1) open.current = goal
    else { // the roll falls faster and faster, then the cloth stops it
      speed.current += dt * 1.9
      open.current = Math.min(1, open.current + speed.current * dt)
    }
    if (open.current === goal) speed.current = 0
    unroll(cloth, open.current)
  })
  return (
    <group position={[MAP.x, height(MAP.x, MAP.z) + TOP, MAP.z]} rotation-y={MAP.turn}>
      <mesh position-z={0.15} geometry={cloth} receiveShadow><Paper map={map} /></mesh>
    </group>
  )
}
