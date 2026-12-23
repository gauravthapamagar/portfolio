'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { Ecctrl, type EcctrlHandle } from 'ecctrl'
import { profile } from '@/content/profile'
import { CHECKPOINTS, hasFallen, reach } from '../state/checkpoints'
import { useGame } from '../state/store'
import { groundAt, terrainAt } from '../world/terrain'
import { progressAt, steer, toCentre, trailAt } from '../world/trail'
import { stats } from '../ui/stats'
import { input } from './input'

const STAND = 1.05 // body centre above the ground
const BEHIND = 6.5
const IDLE_SECONDS = 25

const spot = trailAt(0, new THREE.Vector3())
const ahead = new THREE.Vector3()
const goal = new THREE.Vector3()
const look = new THREE.Vector3()
const want = { x: 0, z: 0 }
const toTrail = { x: 0, z: 0 }
const tangent = { x: 0, z: 0 }
const aimed = new THREE.Vector3()
const turned = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)
const move = { forward: false, run: false, jump: false }

/** Puts `goal` behind and above the trekker, over the trail, with a clear view past the rock. */
function aimCamera(p: THREE.Vector3, progress: number) {
  trailAt(progress, spot)
  trailAt(progress - BEHIND, goal)
  goal.x += (p.x - spot.x) * 0.7
  goal.z += (p.z - spot.z) * 0.7
  goal.y = Math.max(p.y + 2.3, groundAt(goal.x, goal.z) + 1.6)
  for (let tries = 0; tries < 12 && !sees(p, goal); tries++) goal.y += 0.5
}
function sees(p: THREE.Vector3, from: THREE.Vector3) {
  for (let k = 1; k <= 12; k++) {
    const t = k / 12
    if (terrainAt(p.x + (from.x - p.x) * t, p.z + (from.z - p.z) * t) + 0.45 > p.y + 0.5 + (from.y - p.y - 0.5) * t) return false
  }
  return true
}

/** Grey stand-in. Phase 3 builds the real trekker. */
function Figure() {
  return (
    <>
      <mesh castShadow><capsuleGeometry args={[0.3, 0.9, 3, 8]} /><meshStandardMaterial color="#868ca6" flatShading /></mesh>
      <mesh castShadow position={[0, 0.15, -0.38]}><boxGeometry args={[0.6, 0.78, 0.36]} /><meshStandardMaterial color="#4a5068" flatShading /></mesh>
    </>
  )
}

export default function Player() {
  const body = useRef<EcctrlHandle>(null)
  const figure = useRef<THREE.Group>(null)
  const fast = useRef({ progress: 0, snap: true, squash: 0, air: 0, still: 0, stuck: 0, stride: 0, calm: false })
  const { world } = useRapier()
  const portrait = useThree((s) => s.size.width < s.size.height)

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => { fast.current.calm = query.matches }
    update()
    query.addEventListener('change', update)
    const place = () => {
      const s = CHECKPOINTS[useGame.getState().checkpoint]
      const h = body.current
      if (!h) return
      trailAt(s, spot)
      h.body.setTranslation({ x: spot.x, y: groundAt(spot.x, spot.z) + STAND + 0.1, z: spot.z }, true)
      h.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      trailAt(s + 1, ahead)
      h.body.setRotation(turned.setFromAxisAngle(UP, Math.atan2(ahead.x - spot.x, ahead.z - spot.z)), true) // face up the trail
      Object.assign(fast.current, { progress: s, snap: true, still: 0 })
    }
    place()
    const unsubscribe = useGame.subscribe((now, before) => { if (now.returns !== before.returns) place() })
    return () => { query.removeEventListener('change', update); unsubscribe() }
  }, [])

  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera
    const h = body.current
    const f = fast.current
    const game = useGame.getState()
    if (!h || game.paused) return
    const dt = Math.min(delta, 0.1)
    const p = h.currPos

    f.progress = progressAt(p.x, p.y - STAND, p.z, f.progress)
    const distance = toCentre(p.x, p.z, f.progress, toTrail)
    trailAt(f.progress - 0.5, spot)
    trailAt(f.progress + 1.5, ahead)
    const step = Math.hypot(ahead.x - spot.x, ahead.z - spot.z)
    tangent.x = (ahead.x - spot.x) / step
    tangent.z = (ahead.z - spot.z) / step

    // Which way does the visitor want to go?
    const up = Number(input.has('forward')) - Number(input.has('back'))
    const side = Number(input.has('right')) - Number(input.has('left'))
    const tap = input.tap
    if (tap.on) {
      want.x = tap.x - p.x
      want.z = tap.z - p.z
      f.stuck = h.moveSpeed < 0.3 ? f.stuck + dt : 0
      if (Math.hypot(want.x, want.z) < 0.4 || f.stuck > 1) { tap.on = false; f.stuck = 0 }
    } else {
      camera.getWorldDirection(look)
      want.x = look.x * up - look.z * side
      want.z = look.z * up + look.x * side
    }
    const size = Math.hypot(want.x, want.z)
    move.forward = tap.on || up !== 0 || side !== 0
    if (move.forward && size > 0) {
      want.x /= size
      want.z /= size
      if (!tap.on || size > 3) steer(want, tangent, toTrail, distance, want) // the last steps go straight to the tap
      h.setForwardDir(look.set(want.x, 0, want.z))
    }
    move.run = tap.on ? tap.run : input.has('run')
    move.jump = input.jump || input.has('jump')
    if (input.jump && !h.isOnGround) input.jump = false
    h.setMovement(move)

    // Rules
    const reached = reach(game.checkpoint, f.progress, distance)
    if (reached !== game.checkpoint) game.arrive(reached)
    if (!f.snap && hasFallen(p.y - STAND, distance)) game.goBack(profile.game.fell)
    if (move.forward || move.jump) {
      f.still = 0
      if (!game.moved) useGame.setState({ moved: true })
    } else if (f.still < IDLE_SECONDS && (f.still += dt) >= IDLE_SECONDS) game.say(profile.game.idle)

    // Body language: a small bob while walking, a squash on landing
    if (figure.current) {
      if (h.isOnGround && f.air > 0.25 && !f.calm) f.squash = 0.28
      f.air = h.isOnGround ? 0 : f.air + dt
      f.squash *= Math.exp(-9 * dt)
      f.stride += h.moveSpeed * dt
      figure.current.scale.set(1 + f.squash * 0.5, 1 - f.squash, 1 + f.squash * 0.5)
      figure.current.position.y = f.squash * -0.8 + (h.isOnGround ? Math.abs(Math.sin(f.stride * 2.1)) * 0.07 * Math.min(1, h.moveSpeed) : 0)
      figure.current.rotation.x = Math.min(0.16, h.moveSpeed * 0.03)
    }

    // Camera
    aimCamera(p, f.progress)
    trailAt(f.progress + 5, ahead)
    look.set(p.x + (ahead.x - p.x) * 0.45, p.y + 0.7 + (ahead.y + STAND - p.y) * 0.3, p.z + (ahead.z - p.z) * 0.45)
    const fov = (portrait ? 62 : 50) + (f.calm ? 0 : Math.max(0, h.moveSpeed - 2) * 2)
    if (f.snap) {
      camera.position.copy(goal)
      aimed.copy(look)
      camera.fov = fov
      f.snap = false
    } else {
      camera.position.lerp(goal, 1 - Math.exp(-4 * dt))
      camera.position.y = Math.max(camera.position.y, terrainAt(camera.position.x, camera.position.z) + 0.8)
      aimed.lerp(look, 1 - Math.exp(-6 * dt))
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-3 * dt))
    }
    camera.lookAt(aimed)
    camera.updateProjectionMatrix()

    stats.progress = f.progress
    stats.height = p.y - STAND
    if (!game.ready) useGame.setState({ ready: true })
    if (process.env.NEXT_PUBLIC_TEST === '1') report()

    // Read by the browser tests. A real ray through the physics world checks that the camera sees the trekker.
    function report() {
      const from = { x: p.x, y: p.y + 0.5, z: p.z }
      const to = camera.position
      const far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)
      const ray = { origin: from, dir: { x: (to.x - from.x) / far, y: (to.y - from.y) / far, z: (to.z - from.z) / far } }
      Object.assign(window, { __trek: {
        x: p.x, y: p.y, z: p.z, speed: h!.moveSpeed, grounded: h!.isOnGround, progress: f.progress, distance,
        checkpoint: useGame.getState().checkpoint, returns: useGame.getState().returns,
        seen: !world.castRay(ray as never, far, true, undefined, undefined, undefined, h!.body), triangles: stats.triangles, calls: stats.calls, frames: stats.frames,
      } })
    }
  })

  return (
    <Ecctrl ref={body} capsuleHalfHeight={0.55} maxWalkVel={2} maxRunVel={5} enableToggleRun={false} useCustomForward slopeMaxAngle={0.9}>
      <group ref={figure}><Figure /></group>
    </Ecctrl>
  )
}
