'use client'
// Stop 2: a phone leans on the tea pot. Picked up, it comes to the eye with the app's own welcome screen on it, from its public App Store pictures.
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { profile } from '@/content/profile'
import caregene from '@/app/_work/caregene.webp'
import { calm, useGame } from '../../state/store'
import { print, usePrint } from '../../world/Printed'

const [WIDE, HIGH, ROUND] = [0.118, 0.245, 0.018]
const SCREEN = [308, 640] // pixels
/** Where the welcome screen is in the picture: left, top, width, height. */
const WELCOME = [646, 254, 308, 670] as const

/** A slab with round corners. Its picture is laid on from the front, and its sides take the black of the edge. */
function slab() {
  const w = WIDE / 2, h = HIGH / 2, r = ROUND, s = new THREE.Shape()
  s.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 4 }), p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv')
  for (let k = 0; k < p.count; k++) uv.setXY(k, n.getZ(k) > 0.5 ? p.getX(k) / WIDE + 0.5 : 0.004, n.getZ(k) > 0.5 ? p.getY(k) / HIGH + 0.5 : 0.5)
  return g
}
const frame = (c: CanvasRenderingContext2D, inside: () => void) => {
  const [w, h] = SCREEN
  c.fillStyle = '#0b0b0e'
  c.fillRect(0, 0, w, h)
  c.save()
  c.beginPath(); c.roundRect(11, 11, w - 22, h - 22, 34); c.clip()
  inside()
  c.restore()
}
/** Until its picture is asked for, the phone shows only the name. */
const drawName = () => print(SCREEN[0], SCREEN[1], (c, font) => frame(c, () => {
  const [w, h] = SCREEN
  c.fillStyle = '#f1f4f2'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#2f6b52'
  c.textAlign = 'center'
  c.font = `700 40px ${font}`
  profile.panels[1].title.split(' ').forEach((word, i) => c.fillText(word, w / 2, h / 2 - 8 + i * 48, w - 60))
}))

const goal = new THREE.Vector3(), facing = new THREE.Quaternion()
/** `at`: where it stands. `turn`: the way it faces. */
export default function Phone({ at, turn }: { at: THREE.Vector3; turn: number }) {
  const screen = usePrint(drawName), shape = useMemo(() => slab(), []), mesh = useRef<THREE.Mesh>(null), up = useRef(0)
  const rest = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.24, turn, 0, 'YXZ')), [turn])
  useEffect(() => () => shape.dispose(), [shape])
  useEffect(() => {
    let left = false
    // Asked for only when the phone is picked up
    const unsubscribe = useGame.subscribe((now) => {
      if (now.atStop !== 1 || (now.acting !== 1 && !now.reading)) return
      unsubscribe()
      const picture = new Image()
      picture.onload = () => {
        if (left) return
        const canvas = screen.image as HTMLCanvasElement, c = canvas.getContext('2d')!
        frame(c, () => c.drawImage(picture, ...WELCOME, 8, 8, SCREEN[0] - 16, SCREEN[1] - 16))
        screen.needsUpdate = true
      }
      picture.src = caregene.src
    })
    return () => { left = true; unsubscribe() }
  }, [screen])
  useFrame(({ camera, size }, delta) => {
    const { acting, reading, atStop } = useGame.getState(), held = Number(!calm() && atStop === 1 && (acting === 1 || reading))
    if (up.current === held && !held) return
    up.current += (held - up.current) * (1 - Math.exp(-(held ? 4.2 : 6) * Math.min(delta, 0.1)))
    if (Math.abs(up.current - held) < 0.001) up.current = held
    const near = size.width < size.height ? 0.62 : 0.44, u = up.current, m = mesh.current!
    goal.set(0, -0.012, -near).applyMatrix4(camera.matrixWorld)
    m.position.lerpVectors(at, goal, u)
    m.position.y += Math.sin(u * Math.PI) * 0.35
    m.quaternion.slerpQuaternions(rest, facing.copy(camera.quaternion), u)
  })
  return <mesh ref={mesh} geometry={shape} position={at} quaternion={rest} frustumCulled={false}><meshBasicMaterial map={screen} color="#dcdcdc" /></mesh>
}
