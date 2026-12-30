// Feet that stay where they land and lie flat on whatever is under them. Runs after pose.ts, which says where each foot would like to be. Plain numbers, no scene.
import { SHIN, THIGH, foot, path, type Pose } from './pose'

/** Height of the hip bone, of the hip joints under it and of the ankle, standing, and how far each foot is from the middle. */
export const HIPS = 0.94, JOINT = 0.02, ANKLE = 0.085, WIDE = 0.1
const REACH = THIGH + SHIN - 0.004
const LET_GO = 0.32, STEP_SECONDS = 0.3 // how far a foot may be left behind, and how long a step on the spot takes
const clamp = (x: number, most: number) => Math.min(most, Math.max(-most, x))

/** A boot rolls over its ball as the heel lifts, and over its heel as it lands: how far that carries the ankle ahead, and how far up in landing. pose.ts lifts it with the heel. */
const BALL = 0.1, HEEL = 0.09, SOLE = 0.07
const rolled = (pitch: number) => (pitch > 0 ? BALL * (1 - Math.cos(pitch)) : -HEEL * (1 - Math.cos(pitch))) + SOLE * Math.sin(pitch)
const perched = (pitch: number) => Math.max(0, HEEL * Math.sin(-pitch))

/** `x`, `z`, `yaw`: where it stands. `dx`, `dz`, `turn`: how far that is from where the pose wants it. `step`: 1 to 0 while it steps on the spot. `high`: the ground under it, on the map, and `up`: the same above the body's own. */
const newFoot = () => ({ held: false, x: 0, z: 0, yaw: 0, dx: 0, dz: 0, turn: 0, step: 0, high: NaN, up: 0, toe: 0, pitch: 0, roll: 0 })
export const newFeet = () => ({ feet: [newFoot(), newFoot()], drop: 0 })
export type Feet = ReturnType<typeof newFeet>

/** `x`, `y`, `z`: the point on the ground under the body. `yaw`: the way it faces. `dip`: how far knees give, minus is down. */
type Body = { x: number; y: number; z: number; yaw: number; cycle: number; speed: number; dip: number; dt: number; ground: (x: number, z: number) => number }

/** In the air nothing is held, and each foot starts again from where the pose has it. */
export function lift(state: Feet) {
  for (const f of state.feet) Object.assign(f, { held: false, dx: 0, dz: 0, turn: 0, step: 0, high: NaN })
}

/** Sets the hips, both legs and both boots in `out`. `out.tilt` and `out.bank` must be set already: the whole body leans by them from the feet up. */
export function plant(out: Pose, state: Feet, { x, y, z, yaw, cycle, speed, dip, dt, ground }: Body) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw), at = cycle / (Math.PI * 2), still = speed < 0.35
  const near = (px: number, pz: number, from: number, most: number) => clamp(ground(px, pz) - from, most)
  let low = 0
  for (let i = 0; i < 2; i++) {
    const f = state.feet[i], own = at + i / 2, side = i ? -WIDE : WIDE
    path(own - Math.floor(own), speed)
    if (still && f.held && !f.step && !state.feet[1 - i].step && (Math.hypot(f.dx, f.dz) > 0.07 || Math.abs(f.turn) > 0.45)) f.step = 1
    if (!still) f.step = 0
    // Where the pose wants it, on the map
    const wx = x + cos * side + sin * foot.z, wz = z - sin * side + cos * foot.z
    if ((foot.down || still) && !f.step) {
      if (!f.held) Object.assign(f, { held: true, x: wx + f.dx, z: wz + f.dz, yaw: yaw + f.turn })
      f.dx = f.x - wx; f.dz = f.z - wz
      f.turn = Math.atan2(Math.sin(f.yaw - yaw), Math.cos(f.yaw - yaw))
      const far = Math.hypot(f.dx, f.dz)
      if (far > LET_GO) { f.dx *= LET_GO / far; f.dz *= LET_GO / far; f.x = wx + f.dx; f.z = wz + f.dz }
      if (Math.abs(f.turn) > 0.7) { f.turn = clamp(f.turn, 0.7); f.yaw = yaw + f.turn }
    } else {
      if (f.held) { const on = rolled(f.toe); f.dx += sin * on; f.dz += cos * on } // swings on from where the roll left it
      f.held = false
      f.step = Math.max(0, f.step - dt / STEP_SECONDS)
      const gone = Math.exp(-13 * dt)
      f.dx *= gone; f.dz *= gone; f.turn *= gone
    }
    f.toe = foot.pitch
    // The ground under it: how high, and which way it slopes
    const px = wx + f.dx, pz = wz + f.dz, follow = 1 - Math.exp(-28 * dt), here = near(px, pz, y, 0.34)
    const ahead = near(px + sin * 0.13, pz + cos * 0.13, y + here, 0.12) - near(px - sin * 0.1, pz - cos * 0.1, y + here, 0.12)
    const across = near(px + cos * 0.08, pz - sin * 0.08, y + here, 0.08) - near(px - cos * 0.08, pz + sin * 0.08, y + here, 0.08)
    f.high = Number.isNaN(f.high) ? y + here : f.high + (y + here - f.high) * follow // eased on the map, not in the falling body, or boots sink in on landing
    f.up = clamp(f.high - y, 0.4)
    f.pitch += (-Math.atan(ahead / 0.23) - f.pitch) * follow
    f.roll += (Math.atan(across / 0.16) - f.roll) * follow
    low = Math.min(low, f.up + foot.lift)
  }
  state.drop += (Math.max(-0.26, low * (still ? 1 : 0.6)) - state.drop) * (1 - Math.exp(-9 * dt))
  out.hips = Math.max(-0.4, out.hips + state.drop + dip - WIDE * Math.abs(Math.sin(out.bank))) // leaning lifts one hip, and that leg must still reach

  const ct = Math.cos(out.tilt), st = Math.sin(out.tilt), cb = Math.cos(out.bank), sb = Math.sin(out.bank)
  for (let i = 0; i < 2; i++) {
    const f = state.feet[i], own = at + i / 2, side = i ? -WIDE : WIDE, L = i ? 'R' : 'L'
    path(own - Math.floor(own), speed)
    const raise = Math.sin(Math.PI * f.step) * 0.07
    const on = f.held ? rolled(foot.pitch) : 0
    // From the hip joint to the ankle, seen from the leaning hips
    const jx = side * cb + JOINT * sb, jy = side * sb - JOINT * cb
    const dx = side + cos * f.dx - sin * f.dz + HIPS * sb - jx, dy = ANKLE + f.up + foot.lift + perched(foot.pitch) + raise - HIPS - out.hips - jy * ct, dz = foot.z + on + sin * f.dx + cos * f.dz - HIPS * st - jy * st
    const ry = dy * ct + dz * st, tz = dz * ct - dy * st, tx = dx * cb + ry * sb, ty = ry * cb - dx * sb
    const full = Math.sqrt(tx * tx + ty * ty + tz * tz), short = Math.min(1, REACH / full), reach = full * short
    const knee = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - reach * reach) / (2 * THIGH * SHIN), 1))
    const down = THIGH + SHIN * Math.cos(knee), out1 = Math.asin(clamp((tx * short) / down, 0.9))
    const thigh = Math.atan2(tz, ty) - Math.atan2(-SHIN * Math.sin(knee), -down * Math.cos(out1))
    const flat = foot.down || still ? 1 : 0.5
    out[`shin${L}`] = knee
    out[`thigh${L}`] = Math.atan2(Math.sin(thigh), Math.cos(thigh))
    out[`out${L}`] = out1
    out[`foot${L}`] = foot.pitch + raise * 3 + f.pitch * flat + Math.min(0.9, (full - reach) * 5) - out[`thigh${L}`] - knee - out.tilt // too far to reach: up on its toes
    out[`roll${L}`] = f.roll * flat - out1 - out.bank
    out[`turn${L}`] = f.turn
  }
}
