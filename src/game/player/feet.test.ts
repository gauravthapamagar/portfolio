import { describe, expect, it } from 'vitest'
import { ANKLE, HIPS, JOINT, WIDE, lift, newFeet, plant } from './feet'
import { SHIN, THIGH, cyclePerMetre, newPose, pose, type Pose } from './pose'

type V = [number, number, number]
const rx = (a: number, [x, y, z]: V): V => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
const rz = (a: number, [x, y, z]: V): V => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]
/** Follows the joints down from the hips as the skeleton does. Left foot, seen from the body. */
function ankle(p: Pose): V {
  const knee = rx(p.shinL, [0, -SHIN, 0]), leg = rx(p.thighL, rz(p.outL, [0, knee[1] - THIGH, knee[2]]))
  const [x, y, z] = rx(p.tilt, rz(p.bank, [WIDE + leg[0], leg[1] - JOINT, leg[2]]))
  return [x - HIPS * Math.sin(p.bank), y + HIPS + p.hips, z + HIPS * Math.sin(p.tilt)]
}
const DT = 1 / 60
/** Walks straight ahead (+z) over `ground`, and gives the pose and the left ankle on the map for each frame. */
function walk(speed: (s: number) => number, ground: (x: number, z: number) => number, seconds: number, lean = 0) {
  const feet = newFeet(), out: { pose: Pose; at: V; held: boolean }[] = []
  let cycle = 0, z = 0
  for (let s = 0; s < seconds; s += DT) {
    const v = speed(s)
    z += v * DT; cycle += v * DT * cyclePerMetre(v)
    const p = pose(newPose(), { cycle, speed: v, air: false, rise: 0, time: s }), y = ground(0, z)
    p.tilt = lean; p.bank = lean
    plant(p, feet, { x: 0, y, z, yaw: 0, cycle, speed: v, dip: 0, dt: DT, ground })
    const a = ankle(p)
    out.push({ pose: p, at: [a[0], a[1] + y, a[2] + z], held: feet.feet[0].held })
  }
  return out
}
const flat = () => 0

describe('feet on the ground', () => {
  it('puts the ankle where it should be, also while the body leans', () => {
    for (const lean of [0, 0.15, -0.15]) {
      const [x, y, z] = walk(() => 0, flat, 1, lean).at(-1)!.at
      for (const [is, should] of [[x, WIDE], [y, ANKLE], [z, 0]]) expect(Math.abs(is - should)).toBeLessThan(0.013)
    }
  })
  it('keeps a flat standing boot still, walking and running', () => {
    for (const speed of [2, 5]) {
      const log = walk(() => speed, flat, 3).slice(60)
      const slides = log.flatMap((l, i) => (i && l.held && log[i - 1].held && l.at[1] < ANKLE + 0.004 && log[i - 1].at[1] < ANKLE + 0.004 ? [Math.abs(l.at[2] - log[i - 1].at[2])] : []))
      expect(slides.length).toBeGreaterThan(8)
      expect(Math.max(...slides), `metres a frame at ${speed} m/s`).toBeLessThan(0.006)
    }
  })
  it('steps back under the body after a stop, instead of sliding there', () => {
    const last = walk((s) => (s < 1.3 ? 4 : 0), flat, 3.5).at(-1)!
    expect(Math.hypot(last.pose.thighL - last.pose.thighR)).toBeLessThan(0.2)
    expect(last.held).toBe(true)
  })
  it('stands on a slope: boots tilt to it, and the hips come down to the lower one', () => {
    const { pose: p } = walk(() => 0, (_, z) => z * 0.4, 2).at(-1)!
    expect(p.thighL + p.shinL + p.footL).toBeCloseTo(-Math.atan(0.4), 1)
    const side = walk(() => 0, (x) => x * 0.5, 2).at(-1)!.pose
    expect(side.outL + side.rollL).toBeCloseTo(Math.atan(0.5), 1)
    expect(side.hips).toBeLessThan(-0.03)
    expect(side.shinL, 'the uphill knee bends more').toBeGreaterThan(side.shinR + 0.1)
  })
  it('never gives a broken number, at the edge of a drop or after a jump', () => {
    const feet = newFeet()
    for (let i = 0; i < 200; i++) {
      const p = pose(newPose(), { cycle: i * 0.2, speed: 4, air: false, rise: 0, time: i * DT })
      if (i % 50 === 0) lift(feet)
      plant(p, feet, { x: 0, y: 0, z: i * 0.05, yaw: i * 0.1, cycle: i * 0.2, speed: i % 80 < 40 ? 4 : 0, dip: -0.3, dt: DT, ground: (_, z) => (z > 2 ? -9 : 0) })
      for (const v of Object.values(p)) expect(Math.abs(v)).toBeLessThan(4)
    }
  })
})
