'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { Ecctrl, type EcctrlHandle } from 'ecctrl'
import { profile } from '@/content/profile'
import { groundAt as groundUnder } from '../audio/rules'
import { audioState, heard, jump, land, step as footstep } from '../audio/sound'
import { CHECKPOINTS, hasFallen, reach } from '../state/checkpoints'
import { useGame } from '../state/store'
import { shutter, trekker } from '../state/trekker'
import { groundAt, smooth, terrainAt } from '../world/terrain'
import { SUMMIT, crossed, progressAt, steer, toCentre, trailAt } from '../world/trail'
import { lift as leave, newFeet, plant } from './feet'
import { cyclePerMetre, newPose, pose } from './pose'
import Trekker, { apply, follow as drape, type Rig } from './Trekker'
import { stats } from '../ui/stats'
import { input } from './input'

const STAND = 1.05 // body centre above the ground
const BEHIND = 6.5
const IDLE_SECONDS = 25

const spot = trailAt(0, new THREE.Vector3())
const ahead = new THREE.Vector3()
const goal = new THREE.Vector3()
const look = new THREE.Vector3()
const onScreen = new THREE.Vector3() // tests only
const want = { x: 0, z: 0 }
const toTrail = { x: 0, z: 0 }
const tangent = { x: 0, z: 0 }
const aimed = new THREE.Vector3()
const eased = new THREE.Vector3(), aimedAt = new THREE.Vector3() // halfway between where the camera is and where it is going
const turned = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)
const move = { forward: false, run: false, jump: false }

/** Puts `goal` behind and above the trekker, over the trail, with a clear view past the rock. */
function aimCamera(p: THREE.Vector3, progress: number, bridge: number, lift: number, follow: number) {
  trailAt(progress, spot)
  trailAt(progress - BEHIND, goal)
  goal.x += (p.x - spot.x) * follow
  goal.z += (p.z - spot.z) * follow
  goal.y = Math.max(p.y + 2.3, groundAt(goal.x, goal.z) + 1.6) + lift
  goal.z += bridge * 3.6 // out over the gorge, so the planks ahead are in view
  for (let tries = 0; tries < 12 && !sees(p, goal); tries++) goal.y += 0.5
}
function sees(p: THREE.Vector3, from: THREE.Vector3) {
  for (let k = 1; k <= 12; k++) {
    const t = k / 12
    if (terrainAt(p.x + (from.x - p.x) * t, p.z + (from.z - p.z) * t) + 0.45 > p.y + 0.5 + (from.y - p.y - 0.5) * t) return false
  }
  return true
}

// The first view: the village from across the trail, as in reference/3-trailhead.png. It lasts until the visitor moves.
const OPENING = { from: new THREE.Vector3(-29.2, 7.6, 43), to: new THREE.Vector3(-38.4, 5.9, 29), temple: { x: -38.6, z: 28.6 } }
const GLIDE_SECONDS = 2.2

// The sweep after the bell rings: out over the valley, then to the view in reference/4-summit.png. It holds until the visitor moves.
const SWEEP_SECONDS = 4
const HERO = { turn: 1.45, away: 14.5, up: 2.6 }
const sweep = { turn: 0, away: 0, up: 0, look: new THREE.Vector3() }
function aimSweep(seconds: number, portrait: boolean) {
  const u = Math.min(1, seconds / SWEEP_SECONDS), e = smooth(0, 1, u), out = Math.sin(Math.PI * u)
  const turn = sweep.turn + (HERO.turn - sweep.turn) * e
  const away = sweep.away + (HERO.away * (portrait ? 1.45 : 1) - sweep.away) * e + out * 9
  goal.set(SUMMIT.x + Math.cos(turn) * away, SUMMIT.y + sweep.up + (HERO.up - sweep.up) * e + out * 5, SUMMIT.z + Math.sin(turn) * away)
  look.set(SUMMIT.x - (portrait ? -1 : 2.6), SUMMIT.y + (portrait ? 0.7 : 2.4), SUMMIT.z).lerpVectors(sweep.look, look, e)
}

export default function Player() {
  const body = useRef<EcctrlHandle>(null)
  const figure = useRef<THREE.Group>(null)
  const fast = useRef({ progress: 0, snap: 3, stiff: 12, air: 0, leap: 9, falling: 0, dip: 0, give: 0, yaw: 0, spin: 0, slow: 0, roll: 0, nod: 0, rising: false, foot: 0, still: 0, stuck: 0, cycle: 0, glide: 1, sweep: -1, calm: false })
  const rig = useRef<Rig | null>(null)
  const joints = useRef(newPose())
  const feet = useRef(newFeet())
  const { world } = useRapier()
  const portrait = useThree((s) => s.size.width < s.size.height)
  const sideways = useThree((s) => s.size.width > s.size.height * 1.9) // a phone on its side: closer, or the trekker is tiny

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
      const { checkpoint, moved } = useGame.getState()
      const opening = checkpoint === 0 && !moved && !query.matches // no camera sweep with reduced motion
      if (opening) ahead.set(OPENING.temple.x, 0, OPENING.temple.z) // look at the temple, otherwise up the trail
      h.body.setRotation(turned.setFromAxisAngle(UP, Math.atan2(ahead.x - spot.x, ahead.z - spot.z)), true)
      h.setForwardDir(look.set(ahead.x - spot.x, 0, ahead.z - spot.z).normalize()) // with lockForward, the way it faces when standing
      Object.assign(fast.current, { progress: s, snap: 3, still: 0, sweep: -1, glide: opening ? 0 : 1 })
    }
    place()
    const unsubscribe = useGame.subscribe((now, before) => {
      if (now.returns !== before.returns) place()
      if (now.bell === 'ringing' && before.bell !== 'ringing') fast.current.sweep = 0
    })
    return () => { query.removeEventListener('change', update); unsubscribe() }
  }, [])

  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera
    const h = body.current
    const f = fast.current
    const game = useGame.getState()
    if (!h || game.paused) return
    const dt = Math.max(1e-5, Math.min(delta, 0.1)) // two frames can carry the same time, and speeds are divided by it
    const p = trekker.copy(h.currPos)

    f.progress = progressAt(p.x, p.y - STAND, p.z, f.progress)
    const distance = toCentre(p.x, p.z, f.progress, toTrail)
    trailAt(f.progress - 0.5, spot)
    trailAt(f.progress + 1.5, ahead)
    const apart = Math.hypot(ahead.x - spot.x, ahead.z - spot.z)
    tangent.x = (ahead.x - spot.x) / apart
    tangent.z = (ahead.z - spot.z) / apart

    // Which way does the visitor want to go?
    const up = Number(input.has('forward')) - Number(input.has('back')) + input.stick.y
    const side = Number(input.has('right')) - Number(input.has('left')) + input.stick.x
    const tap = input.tap, left = tap.s - f.progress, onTrail = tap.on && Math.abs(left) > 3
    if (tap.on) {
      want.x = onTrail ? tangent.x * Math.sign(left) : tap.x - p.x
      want.z = onTrail ? tangent.z * Math.sign(left) : tap.z - p.z
      f.stuck = h.moveSpeed < 0.3 ? f.stuck + dt : 0
      if ((!onTrail && Math.hypot(want.x, want.z) < 0.4) || f.stuck > 1) { tap.on = false; f.stuck = 0 }
    } else {
      if (f.glide < 1) look.set(tangent.x, 0, tangent.z) // the camera is still turning: forward means up the trail
      else camera.getWorldDirection(look)
      want.x = look.x * up - look.z * side
      want.z = look.z * up + look.x * side
    }
    const size = Math.hypot(want.x, want.z)
    move.forward = tap.on || up !== 0 || side !== 0
    if (move.forward && size > 0) {
      want.x /= size
      want.z /= size
      if (!tap.on || onTrail) steer(want, tangent, toTrail, distance, want) // the last steps go straight to the tap
      h.setForwardDir(look.set(want.x, 0, want.z))
    }
    move.run = tap.on ? tap.run : input.stick.run || input.has('run')
    move.jump = input.jump || input.has('jump')
    if (input.jump && !h.isOnGround) input.jump = false
    h.setMovement(move)

    // Rules
    const reached = reach(game.checkpoint, f.progress, distance)
    if (reached !== game.checkpoint) game.arrive(reached)
    if (!f.snap && hasFallen(p.y - STAND, distance)) game.goBack(game.payment.step === 'crashed' ? profile.game.bridge.broke : profile.game.fell)
    if (move.forward || move.jump) {
      f.still = 0
      if (!game.moved) useGame.setState({ moved: true })
      if (game.bell === 'rung') useGame.setState({ bell: 'done' })
    } else if (f.still < IDLE_SECONDS && (f.still += dt) >= IDLE_SECONDS) game.say(profile.game.idle)


    // Body language: joints from pose.ts, feet set on the ground by feet.ts, and cloth that follows
    const vy = h.currLinVel.y, speed = h.moveSpeed
    const facing = Math.atan2(2 * (h.currQuat.w * h.currQuat.y + h.currQuat.x * h.currQuat.z), 1 - 2 * (h.currQuat.y ** 2 + h.currQuat.x ** 2))
    const spin = Math.atan2(Math.sin(facing - f.yaw), Math.cos(facing - f.yaw)) / dt
    f.yaw = facing
    f.spin += ((f.snap ? 0 : Math.max(-5, Math.min(5, spin))) - f.spin) * (1 - Math.exp(-7 * dt))
    f.slow += (speed - f.slow) * (1 - Math.exp(-4.5 * dt)) // a moment behind, so the gap is how hard the trekker speeds up or brakes
    const grounded = h.isOnGround || (vy <= 0 && p.y - STAND < groundAt(p.x, p.z) + 0.04) // falling fast, the body sinks in a little before the controller notices
    if (grounded && f.air > 0.25) {
      f.stiff = 110
      land(f.air)
      f.give -= Math.min(7, -f.falling) * 0.62 // the knees take it
    }
    f.falling = vy
    // Walking up the steepest part rises at 3 m/s; only a jump is faster
    const rising = vy > 4
    if (rising && !f.rising) { jump(); f.leap = 0 }
    f.rising = rising
    f.leap += dt
    f.air = grounded ? 0 : f.air + dt
    for (let left = dt; left > 0; left -= 1 / 60) { // a spring that settles without bouncing twice
      const part = Math.min(left, 1 / 60)
      f.give += (-190 * f.dip - 17 * f.give) * part
      f.dip += f.give * part
    }
    f.cycle += speed * dt * cyclePerMetre(speed)
    const stride = Math.floor(f.cycle / Math.PI) // a foot lands every half turn
    if (stride !== f.foot && f.air < 0.12 && speed > 0.5) footstep(groundUnder(p.x, p.y - STAND, p.z), speed)
    f.foot = stride
    if (rig.current) {
      const pushing = f.leap < 0.09, air = !pushing && (f.air > 0.12 || f.leap < 0.3) // small bumps are not jumps
      const out = pose(joints.current, { cycle: f.cycle, speed, air, rise: vy, time: state.clock.elapsedTime })
      // Into the turn, forwards into a start and back against a stop
      out.bank = Math.max(-0.17, Math.min(0.17, -speed * f.spin * 0.04))
      out.tilt = air ? 0 : Math.max(-0.2, Math.min(0.2, (speed - f.slow) * 0.062))
      out.twist += Math.max(-0.2, Math.min(0.2, f.spin * 0.07)) * (air ? 0 : 1)
      out.head += Math.max(-0.45, Math.min(0.45, f.spin * 0.16)) // looks where it is going first
      const crouch = f.leap < 0.2 ? -0.2 * Math.sin((Math.PI * f.leap) / 0.2) : 0, dip = f.dip + crouch
      out.lean -= dip * 1.5
      if (air) { leave(feet.current); out.hips = dip }
      else {
        out.spread -= dip * 1.6
        out.armL += dip * 0.8; out.armR += dip * 0.8
        plant(out, feet.current, { x: p.x, y: p.y - STAND, z: p.z, yaw: facing, cycle: f.cycle, speed, dip, dt, ground: groundAt })
      }
      // Soft into a jump and out of it. In mid-stride the joints must follow closely, or a quick run is smoothed back into a shuffle.
      f.stiff = pushing ? 40 : air ? 13 : f.stiff + (130 - f.stiff) * (1 - Math.exp(-6 * dt))
      apply(rig.current, out, 1 - Math.exp(-f.stiff * dt))
      drape(rig.current, dt, state.clock.elapsedTime)
    }

    // Camera
    camera.position.y -= f.nod
    // Out only between the posts, so neither pair stands in front of the trekker for long
    const t = crossed(p.x, p.z), bridge = p.z > 24 ? smooth(0.1, 0.26, t) * (1 - smooth(0.8, 1.05, t)) : 0
    // After the crash, look over the trekker's head at the gap and the new planks
    const { step } = game.payment, gap = (step === 'crashed' || step === 'answered') && p.z > 24 && t > -0.6 && t < 0.5 ? 2.8 : 0
    const lift = gap + (1.7 - gap) * bridge
    // An upright phone sees only 31 degrees across, so the camera keeps closer to the trekker
    const follow = portrait ? 1 : 0.7, turn = portrait ? 0.1 : 0.45
    aimCamera(p, f.progress, bridge, lift, follow)
    trailAt(f.progress + 5, ahead)
    // On an upright phone the scene sits lower, clear of the trace panel
    look.set(p.x + (ahead.x - p.x) * turn, p.y + 0.7 + (ahead.y + STAND - p.y) * 0.3 - lift * 0.3 + (portrait ? gap * (1 - bridge) * 0.8 : 0), p.z + (ahead.z - p.z) * turn)
    const fov = (portrait ? 62 : sideways ? 41 : 50) + (f.calm ? 0 : Math.max(0, h.moveSpeed - 2) * (sideways ? 1 : 2))
    if (f.glide < 1 && !game.moved) {
      goal.copy(OPENING.from)
      look.copy(OPENING.to)
    } else f.glide = Math.min(1, f.glide + dt / GLIDE_SECONDS)
    if (f.sweep === 0) {
      const { x, y, z } = camera.position
      Object.assign(sweep, { turn: Math.atan2(z - SUMMIT.z, x - SUMMIT.x), away: Math.hypot(x - SUMMIT.x, z - SUMMIT.z), up: y - SUMMIT.y })
      sweep.look.copy(aimed)
    }
    const skipped = f.sweep < SWEEP_SECONDS && game.bell !== 'ringing'
    if (f.sweep >= 0 && (skipped || move.forward || move.jump)) Object.assign(f, { sweep: -1, glide: 0 }) // eases back behind the trekker
    // Turning tips the picture a little into the turn, and a landing sinks it. Not with reduced motion
    const tip = f.sweep >= 0 ? 0.05 * Math.sin((Math.PI * Math.min(f.sweep, SWEEP_SECONDS)) / SWEEP_SECONDS) : Math.max(-0.035, Math.min(0.035, -speed * f.spin * 0.007))
    f.roll += ((f.calm ? 0 : tip) - f.roll) * (1 - Math.exp(-3 * dt))
    shutter.value = f.calm || f.snap ? 0 : f.sweep >= 0 ? smooth(0, 0.6, f.sweep) * smooth(SWEEP_SECONDS, SWEEP_SECONDS - 1, f.sweep) : smooth(3.4, 4.8, speed)
    if (f.sweep >= 0) {
      f.sweep += dt
      aimSweep(f.sweep, portrait)
      camera.position.copy(goal)
      aimed.copy(look)
      eased.copy(goal); aimedAt.copy(look)
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-3 * dt))
      if (f.sweep >= SWEEP_SECONDS && game.bell === 'ringing') useGame.setState({ bell: 'rung' })
    } else if (f.snap) {
      camera.position.copy(goal)
      aimed.copy(look)
      eased.copy(goal); aimedAt.copy(look)
      camera.fov = fov
      f.snap-- // a few frames, until the physics has moved the body too
    } else {
      // Twice eased: the camera gathers speed and gives it up again, instead of jerking into motion
      camera.position.lerp(eased.lerp(goal, 1 - Math.exp(-8.5 * f.glide * dt)), 1 - Math.exp(-8.5 * f.glide * dt))
      const wide = Math.hypot(camera.position.x - p.x, camera.position.z - p.z)
      if (f.glide < 1 && wide < 5.5) { // swing round the trekker, not through them
        camera.position.x = p.x + ((camera.position.x - p.x) / wide) * 5.5
        camera.position.z = p.z + ((camera.position.z - p.z) / wide) * 5.5
      }
      camera.position.y = Math.max(camera.position.y, terrainAt(camera.position.x, camera.position.z) + 0.8)
      aimed.lerp(aimedAt.lerp(look, 1 - Math.exp(-13 * f.glide * dt)), 1 - Math.exp(-13 * f.glide * dt))
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-3 * dt))
    }
    camera.lookAt(aimed)
    camera.rotateZ(f.roll)
    camera.position.y += f.nod = f.calm || f.sweep >= 0 ? 0 : f.dip * 0.22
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
      camera.updateMatrixWorld()
      const ray = { origin: from, dir: { x: (to.x - from.x) / far, y: (to.y - from.y) / far, z: (to.z - from.z) / far } }
      Object.assign(window, { __trek: {
        x: p.x, y: p.y, z: p.z, speed: h!.moveSpeed, grounded: h!.isOnGround, progress: f.progress, distance,
        checkpoint: useGame.getState().checkpoint, payment: useGame.getState().payment, atBridge: useGame.getState().atBridge, bell: useGame.getState().bell, atBell: useGame.getState().atBell, returns: useGame.getState().returns,
        seen: !world.castRay(ray as never, far, true, undefined, undefined, undefined, h!.body), triangles: stats.triangles, calls: stats.calls, quality: game.quality, near: game.near, across: onScreen.copy(p).project(camera).x, geometries: state.gl.info.memory.geometries, frames: stats.frames, heard, audio: audioState(),
      } })
    }
  })

  return (
    <Ecctrl ref={body} capsuleHalfHeight={0.55} maxWalkVel={2} maxRunVel={5} enableToggleRun={false} useCustomForward lockForward slopeMaxAngle={0.9}>
      <group ref={figure} position-y={-STAND}><Trekker ref={rig} /></group>
    </Ecctrl>
  )
}
