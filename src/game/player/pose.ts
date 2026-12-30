// How the trekker's joints bend. Plain numbers, so it can be tested without a scene.
// Each foot follows a path: planted and carried back by the ground, then swung forward. The hip and knee bend to reach it.
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (from: number, to: number, x: number) => { const t = clamp((x - from) / (to - from)); return t * t * (3 - 2 * t) }

export const newPose = () => ({ hips: 0, lean: 0, twist: 0, roll: 0, tilt: 0, bank: 0, thighL: 0, thighR: 0, outL: 0, outR: 0, turnL: 0, turnR: 0, rollL: 0, rollR: 0, shinL: 0, shinR: 0, footL: 0, footR: 0, armL: 0, armR: 0, elbowL: 0, elbowR: 0, spread: 0, pole: 0, head: 0 })
export type Pose = ReturnType<typeof newPose>

/** Thigh and shin, and the height of the hip joint above the ankle when standing. */
export const THIGH = 0.42, SHIN = 0.415, STANCE = 0.835

/** `down`: share of a cycle one foot is on the ground. Under a half means both feet leave the ground, which is what makes it a run. */
type Gait = { down: number; ahead: number; z: number[]; lift: number[]; pitch: number[] }
// The swing in six even moments, from toe-off to landing: metres ahead of the hip, metres up, and radians of heel-up
const WALK: Gait = { down: 0.56, ahead: 0.38, z: [-0.48, -0.37, -0.08, 0.22, 0.39, 0.38], lift: [0.045, 0.13, 0.12, 0.07, 0.05, 0], pitch: [0.55, 0.62, 0.3, 0, -0.24, -0.26] }
const RUN: Gait = { down: 0.29, ahead: 0.36, z: [-0.51, -0.52, -0.22, 0.2, 0.44, 0.36], lift: [0.05, 0.34, 0.46, 0.36, 0.15, 0], pitch: [0.75, 1.2, 0.85, 0.25, -0.1, -0.1] }

const running = (speed: number) => ease(2.3, 4.2, speed)
const pace = (speed: number) => clamp(speed / 1.4)
const down = (run: number) => mix(WALK.down, RUN.down, run)
const carried = (run: number) => mix(WALK.ahead - WALK.z[0], RUN.ahead - RUN.z[0], run)
/** A foot on its path: metres ahead of the hip, metres up, heel up in radians, and if it stands on the ground. */
export const foot = { z: 0, lift: 0, pitch: 0, down: true }
/** How far the cycle turns per metre, so that a planted foot stays where it is. */
export const cyclePerMetre = (speed: number) => { const run = running(speed); return (Math.PI * 2 * down(run)) / (carried(run) * Math.max(0.4, pace(speed))) }

/** A smooth line through the six moments. `before` and `after` are where it comes from and goes to. */
function swing(walk: number[], fast: number[], run: number, u: number, before: number, after: number) {
  const at = (k: number) => (k < 0 ? before : k > 5 ? after : mix(walk[k], fast[k], run))
  const k = Math.min(4, Math.floor(u * 5)), t = u * 5 - k, a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2)
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

/** Where one foot is. `at` runs from 0 to 1, starting where it lands. */
export function path(at: number, speed: number) {
  const run = running(speed), go = pace(speed)
  const planted = down(run), far = carried(run), front = mix(WALK.ahead, RUN.ahead, run), toe = { lift: mix(WALK.lift[0], RUN.lift[0], run), pitch: mix(WALK.pitch[0], RUN.pitch[0], run) }
  let z: number, lift: number, pitch: number
  if (at < planted) {
    const t = at / planted, heelUp = ease(0.5, 1, t)
    z = front - far * t
    lift = toe.lift * heelUp
    pitch = mix(WALK.pitch[5], RUN.pitch[5], run) * (1 - ease(0, 0.2, t)) + toe.pitch * heelUp
  } else {
    const u = (at - planted) / (1 - planted), slip = (far / planted) * (1 - planted) * 0.2 // the ground's pull at each end
    z = swing(WALK.z, RUN.z, run, u, front - far + slip, front - slip)
    lift = Math.max(0, swing(WALK.lift, RUN.lift, run, u, 0, 0))
    pitch = swing(WALK.pitch, RUN.pitch, run, u, toe.pitch * 0.4, 0)
  }
  foot.z = z * go; foot.lift = lift * go; foot.pitch = pitch * go; foot.down = at < planted
}

const leg = { thigh: 0, shin: 0, foot: 0 }
/** Bends one leg to reach its foot. */
function step(at: number, speed: number, hips: number, slope: number) {
  path(at, speed)
  const { z, lift, pitch, down } = foot, y = STANCE + hips - lift - z * slope, reach = Math.min(Math.hypot(z, y), THIGH + SHIN - 0.002)
  const knee = Math.PI - Math.acos((THIGH * THIGH + SHIN * SHIN - reach * reach) / (2 * THIGH * SHIN))
  leg.shin = knee
  leg.thigh = -Math.atan2(z, y) - Math.asin((SHIN * Math.sin(knee)) / reach)
  leg.foot = pitch - Math.atan(slope) * (down ? 1 : 0.5) - leg.thigh - knee
}

type Motion = { cycle: number; speed: number; air: boolean; rise: number; time: number; slope?: number }
/** Angles in radians, minus is forwards. `cycle` turns once every two steps and is 0 as the left foot lands, `rise` is the vertical speed, `slope` metres up per metre ahead. */
export function pose(out: Pose, { cycle, speed, air, rise, time, slope = 0 }: Motion) {
  const run = running(speed), go = pace(speed), at = cycle / (Math.PI * 2)
  out.tilt = out.bank = 0
  if (air) {
    // Pushing off, then knees drawn up and arms out where it hangs in the air, then legs reaching for the ground
    const up = ease(0.5, 4.5, rise), top = 1 - clamp(Math.abs(rise + 0.4) / 3.2), fall = ease(-1, -4.5, rise)
    return Object.assign(out, {
      hips: 0, lean: 0.1 + 0.1 * up + 0.12 * top + 0.1 * fall, twist: 0.08 * up, roll: 0, head: 0, outL: 0.05, outR: -0.05, turnL: 0, turnR: 0, rollL: 0, rollR: 0,
      thighL: -0.5 - 0.35 * up - 0.45 * top, shinL: 0.55 + 0.5 * up + 0.6 * top - 0.2 * fall, footL: 0.1 + 0.3 * up - 0.12 * fall,
      thighR: 0.05 + 0.3 * up - 0.35 * top - 0.35 * fall, shinR: 0.3 + 0.1 * up + 0.85 * top + 0.05 * fall, footR: 0.15 + 0.5 * up + 0.15 * top - 0.05 * fall,
      armL: -0.35 - 0.75 * up - 0.2 * top + 0.15 * fall, armR: -0.2 - 0.9 * up - 0.1 * top + 0.1 * fall, elbowL: -0.7 - 0.2 * top, elbowR: -0.65 - 0.2 * top, spread: 0.3 + 0.4 * top + 0.5 * fall, pole: 0.2 + 0.6 * run,
    })
  }
  // Walking, the body is highest over a planted leg. Running, it is lowest there and flies between steps.
  const bob = mix(-0.06 - 0.025 * Math.cos(at * Math.PI * 4), -0.085 - 0.05 * Math.cos((at - RUN.down / 2) * Math.PI * 4), run)
  out.hips = go * (bob - Math.abs(slope) * 0.16) + (1 - go) * (Math.sin(time * 1.7) * 0.006 - 0.022)
  step(at - Math.floor(at), speed, out.hips, slope)
  out.thighL = leg.thigh; out.shinL = leg.shin; out.footL = leg.foot
  step(at + 0.5 - Math.floor(at + 0.5), speed, out.hips, slope)
  out.thighR = leg.thigh; out.shinR = leg.shin; out.footR = leg.foot
  out.outL = out.outR = out.turnL = out.turnR = out.rollL = out.rollR = 0
  // Arms swing against the legs: hanging loose in a walk, bent and driving back in a run
  const s = Math.cos(cycle + 0.35), far = go * mix(0.42, 0.85, run)
  out.armL = s * far + 0.12 * run
  out.armR = -s * far * mix(0.8, 1, run) + 0.12 * run
  out.elbowL = -mix(0.22, 1.6, run) + s * go * mix(0.16, 0.32, run)
  out.elbowR = -mix(0.42, 1.6, run) - s * go * mix(0.12, 0.28, run)
  out.spread = mix(0.07, 0.32, run) // elbows out, so the arms show from behind
  out.pole = mix(out.armR * 0.3 * go, 1.15, run) // planted beside the step, or carried level with its tip behind
  out.lean = 0.04 + go * 0.05 + run * 0.2 + go * slope * 0.25 + run * 0.035 * Math.cos((at - 0.1) * Math.PI * 4) + (1 - go) * Math.sin(time * 1.7 - 0.6) * 0.035
  // Standing still, the trekker looks around at the view
  out.head = (1 - go) * (Math.sin(time * 0.6) * 0.5 + Math.sin(time * 0.23) * 0.35)
  out.twist = s * go * mix(0.13, 0.27, run) + out.head * 0.12 // mostly the neck: a bigger turn pushes the hips through the jacket
  out.roll = -Math.sin(cycle + 0.4) * go * mix(0.025, 0.055, run)
  return out
}
