// How the trekker's joints bend. Plain numbers, so it can be tested without a scene.
const clamp = (x: number) => Math.min(1, Math.max(0, x))

export type Pose = { hips: number; lean: number; twist: number; thighL: number; thighR: number; shinL: number; shinR: number; armL: number; armR: number; elbowL: number; elbowR: number; spread: number; head: number }
export const newPose = (): Pose => ({ hips: 0, lean: 0, twist: 0, thighL: 0, thighR: 0, shinL: 0, shinR: 0, armL: 0, armR: 0, elbowL: 0, elbowR: 0, spread: 0, head: 0 })

const LEG = 0.9
const running = (speed: number) => clamp((speed - 2.3) / 2.2)
const swing = (speed: number) => (0.48 + 0.34 * running(speed)) * clamp(speed / 1.4)
/** How far the step cycle turns per metre. It matches the length of a step, so feet do not slide. */
export const cyclePerMetre = (speed: number) => Math.PI / (2 * LEG * Math.sin(Math.max(0.3, swing(speed))) + running(speed) * 0.5)

/** Angles in radians, minus is forwards. `cycle` turns once every two steps, `rise` is the vertical speed. */
export function pose(out: Pose, { cycle, speed, air, rise, time }: { cycle: number; speed: number; air: boolean; rise: number; time: number }) {
  const run = running(speed), reach = swing(speed), go = clamp(speed / 1.4), s = Math.sin(cycle), c = Math.cos(cycle)
  if (air) {
    const up = clamp(rise / 4 + 0.5) // 1 while going up, 0 while coming down
    return Object.assign(out, { hips: 0, lean: 0.12 + 0.1 * up, twist: 0, head: 0, thighL: -0.35 - 0.75 * up, shinL: 0.3 + 0.9 * up, thighR: 0.1 + 0.25 * up, shinR: 0.35 + 0.5 * up, armL: -0.5 - 0.5 * up, armR: -0.3 - 0.9 * up, elbowL: -0.7, elbowR: -0.6, spread: 0.9 - 0.4 * up })
  }
  out.thighL = -s * reach
  out.thighR = s * reach
  out.shinL = Math.max(0, c) * (0.65 + 0.75 * run) * go + 0.04
  out.shinR = Math.max(0, -c) * (0.65 + 0.75 * run) * go + 0.04
  out.armL = s * reach * 1.05 - 0.35 * run
  out.armR = -s * reach * 1.05 - 0.35 * run
  // Elbows bend as an arm comes forward, and stay bent while running
  out.elbowL = -0.2 - 0.95 * run - Math.max(0, -s) * 0.45 * go
  out.elbowR = -0.42 - 0.7 * run - Math.max(0, s) * 0.35 * go
  out.spread = 0.07 + 0.1 * run
  out.hips = -LEG * (1 - Math.cos(reach * s)) + Math.abs(c) * 0.07 * run + (1 - go) * Math.sin(time * 1.7) * 0.018
  out.lean = 0.04 + go * 0.05 + run * 0.17 + (1 - go) * Math.sin(time * 1.7 - 0.6) * 0.035
  // Standing still, the trekker looks around at the view
  out.head = (1 - go) * (Math.sin(time * 0.6) * 0.5 + Math.sin(time * 0.23) * 0.35)
  out.twist = -s * reach * 0.3 + out.head * 0.4
  return out
}
