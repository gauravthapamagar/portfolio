import { describe, expect, it } from 'vitest'
import { profile } from '../content/profile'
import { clearInput, input, pushStick } from './player/input'
import { SHIN, STANCE, THIGH, cyclePerMetre, newPose, pose, type Pose } from './player/pose'
import { CHECKPOINTS, hasFallen, parseFound, parseSaved, reach } from './state/checkpoints'
import { nearAt, type Area } from './state/near'
import { judge, newPace, pinned, type Pace } from './state/quality'
import { takes, useGame } from './state/store'
import { groundAt } from './world/terrain'
import { TRAIL_LENGTH, deckAt, progressAt, steer, tapTarget, trailAt } from './world/trail'

const at = (s: number) => trailAt(s, { x: 0, y: 0, z: 0 })

describe('trail', () => {
  it('finds its own progress all the way up, with and without a hint', () => {
    for (let s = 0; s <= TRAIL_LENGTH; s += 1) {
      const p = at(s)
      expect(Math.abs(progressAt(p.x, p.y, p.z) - s)).toBeLessThan(0.2)
      expect(Math.abs(progressAt(p.x, p.y, p.z, s - 1) - s)).toBeLessThan(0.2)
    }
  })
  it('has ground under every step, with no ledge a walker cannot take', () => {
    let last = groundAt(at(0).x, at(0).z)
    for (let s = 0; s <= TRAIL_LENGTH; s += 0.25) {
      const p = at(s)
      const y = groundAt(p.x, p.z)
      expect(Math.abs(y - p.y), `ground at ${s} m`).toBeLessThan(0.6)
      expect(Math.abs(y - last), `step at ${s} m`).toBeLessThan(0.3)
      last = y
    }
  })
  it('leaves the gorge open beside the bridge', () => {
    expect(deckAt(18, 29)).toBeGreaterThan(6)
    expect(deckAt(18, 32)).toBeNull()
    expect(hasFallen(groundAt(18, 33), 3)).toBe(true)
  })
})

describe('steering', () => {
  const run = (want: [number, number], distance: number) => steer({ x: want[0], z: want[1] }, { x: 1, z: 0 }, { x: 0, z: 1 }, distance, { x: 0, z: 0 })
  it('follows the trail forwards and backwards', () => {
    expect(run([0.8, 0.6], 0).x).toBeGreaterThan(0.85)
    expect(run([-0.8, 0.6], 0).x).toBeLessThan(-0.85)
  })
  it('pulls back when walking along, off centre', () => expect(run([1, 0], 3).z).toBeGreaterThan(0.2))
  it('never stops the visitor leaving', () => expect(run([0, -1], 10).z).toBeLessThan(-0.9))
})

describe('tap to walk', () => {
  it('goes to a tap on the trail, however far', () => {
    for (let s = 0; s <= TRAIL_LENGTH; s += 5) {
      const p = at(s)
      expect(Math.abs(tapTarget(p.x, p.y, p.z, 0).s - s)).toBeLessThan(0.3)
    }
  })
  it('never leaves the trail, wherever the tap is', () => {
    for (let x = -60; x <= 60; x += 6) for (let z = -50; z <= 50; z += 6) for (const progress of [7, 60, 140, 200]) {
      const to = tapTarget(x, groundAt(x, z), z, progress), p = at(to.s)
      expect(Math.hypot(to.x - p.x, to.z - p.z)).toBeLessThan(2.21)
      if (deckAt(p.x, p.z) !== null) expect(deckAt(to.x, to.z, 0.1), 'stays on the bridge').not.toBeNull()
    }
  })
  it('takes a tap on a rock wall as the trail close by, not a far coil', () => {
    const wall = at(60)
    expect(Math.abs(tapTarget(wall.x, wall.y + 5, wall.z - 5, 45).s - 45)).toBeLessThanOrEqual(25)
  })
})

describe('joystick', () => {
  it('rests near the middle, walks, and runs near the edge', () => {
    pushStick(0.1, -0.1)
    expect(input.stick).toMatchObject({ x: 0, run: false })
    pushStick(0, -0.5)
    expect(input.stick).toEqual({ x: 0, y: 0.5, run: false })
    pushStick(3, 0) // a thumb far outside the ring
    expect(input.stick.x).toBe(1)
    expect(input.stick.run).toBe(true)
  })
  it('takes over from a tap, and lets go when the keys do', () => {
    input.tap.on = true
    pushStick(0, -1)
    expect(input.tap.on).toBe(false)
    clearInput()
    expect(input.stick.y).toBeCloseTo(0)
    expect(input.stick.run).toBe(false)
  })
})

describe('stops that are built when near', () => {
  // Measured on 23 Dec 2026 at 1440x900 and 844x390: each place painted one flat colour, and its pixels counted all the way up.
  // Left out: the tents from the village and the teahouse from 93 m, never more than a 500th of the screen.
  const SEEN: [Area, number, number][] = [
    ['village', 0, 19], ['village', 134, 141], ['teahouse', 7, 29], ['teahouse', 132, 132], ['bridge', 11, 107], ['bridge', 160, 176],
    ['tents', 90, 135], ['tents', 160, 170], ['candeo', 90, 147], ['stupa', 49, 102], ['summit', 155, TRAIL_LENGTH],
  ]
  it('are always there before they show, and stay until they are gone', () => {
    for (const [area, from, to] of SEEN) for (let s = Math.max(0, from - 5); s <= to + 5; s++) expect(nearAt(s)[area], `${area} at ${s} m`).toBe(true)
  })
  it('go away when far, and do not flicker on a border', () => {
    expect(nearAt(60)).toMatchObject({ village: false, teahouse: false, bridge: true, summit: false })
    const near = nearAt(28)
    expect(nearAt(29).village).toBe(false)
    expect(nearAt(29, near)).toBe(near) // the same object: nothing is redrawn
  })
})

describe('quality', () => {
  const run = (rates: number[], phone: boolean) => rates.reduce((p: Pace, fps) => judge(p, fps, phone), newPace(phone))
  it('starts high on a laptop and medium on a phone, and stays when fast enough', () => {
    expect(run([60, 58, 60], false).quality).toBe(2)
    expect(run([31, 35, 40, 33], true).quality).toBe(1)
  })
  it('steps down one level at a time while too slow', () => {
    expect(run([40], false).quality).toBe(1)
    expect(run([20, 26], true).quality).toBe(0)
    expect(run([12, 14, 15, 9, 8], true).quality).toBe(0)
  })
  it('steps up on a fast phone, and does not come back after high was too heavy', () => {
    expect(run([60, 60], true).quality).toBe(1)
    expect(run([60, 60, 60], true).quality).toBe(2)
    expect(run([60, 60, 60, 38, 60, 60, 60, 60], true).quality).toBe(1)
  })
  it('gives the better picture back when less drawing did not help, such as with a battery saver', () => {
    expect(run([30, 30, 30, 29, 30], false).quality).toBe(2)
    expect(run([30, 30, 15], false).quality).toBe(1)
  })
  it('can be held from the address', () => expect(['?quality=0', '?a=1&quality=2', '?quality=9', ''].map(pinned)).toEqual([0, 2, null, null]))
})

describe('checkpoints', () => {
  it('has one for each stop, in trail order', () => {
    expect(CHECKPOINTS).toHaveLength(profile.stops.length)
    expect([...CHECKPOINTS].sort((a, b) => a - b)).toEqual(CHECKPOINTS)
  })
  it('is reached on the trail only, and never lost', () => {
    expect(reach(0, CHECKPOINTS[1], 0)).toBe(1)
    expect(reach(0, CHECKPOINTS[1], 6)).toBe(0)
    expect(reach(3, CHECKPOINTS[1], 0)).toBe(3)
    expect(reach(1, CHECKPOINTS[1] + 8, 0)).toBe(1)
  })
  it('ignores bad saves', () => {
    expect(parseSaved('4')).toBe(4)
    for (const bad of [null, '', '9', '-1', 'NaN', '2.5']) expect(parseSaved(bad)).toBe(0)
  })
})

describe('bell and trail map', () => {
  const game = useGame.getState
  it('rings only when the bell is in reach', () => {
    game().use()
    expect(game().bell).toBe('quiet')
    useGame.setState({ atBell: true })
    game().use()
    expect(game().bell).toBe('ringing')
  })
  it('goes to any stop, up or down, and starts the payment over', () => {
    useGame.setState({ paused: true, map: true })
    game().pay('pick up')
    for (const stop of [5, 1]) {
      const { returns } = game()
      game().visit(stop)
      expect(game()).toMatchObject({ checkpoint: stop, returns: returns + 1, paused: false, map: false })
      expect(game().payment.step).toBe('waiting')
    }
  })
})

describe('stops', () => {
  const game = useGame.getState
  it('ignores bad saves', () => {
    expect(parseFound('[4,1,1,9,"2"]')).toEqual([1, 4])
    for (const bad of [null, '', '3', '{}', 'x']) expect(parseFound(bad)).toEqual([])
  })
  it('open their panel, and let the broken bridge go first', () => {
    game().restart()
    useGame.setState({ atBell: false, atBridge: true, atStop: 2 })
    game().pay('pick up'); game().pay('halfway')
    game().use() // the bridge is broken
    expect(game()).toMatchObject({ reading: false, found: [], payment: { step: 'answered' } })
    game().use() // whole again, and this panel was never read
    expect(game()).toMatchObject({ reading: true, paused: true, found: [2] })
    useGame.setState({ reading: false, paused: false })
    game().use()
    expect(game()).toMatchObject({ reading: false, found: [2] })
    useGame.setState({ atBridge: false })
    game().use()
    expect(game()).toMatchObject({ reading: true, found: [2] })
    game().restart()
    expect(game().found).toEqual([])
  })
  it('do their thing first, and a second E does not wait for it', () => {
    game().restart()
    useGame.setState({ atBell: false, atBridge: false, atStop: 3, reading: false, paused: false })
    game().use()
    expect(game()).toMatchObject({ acting: 3, reading: false, paused: false })
    game().use()
    expect(game()).toMatchObject({ acting: null, reading: true, paused: true, found: [3] })
    // The tents fall every time. The doors and the map stay open once seen
    expect([0, 1, 2, 3, 4].map((stop) => takes(stop, [0, 1, 2, 3, 4]) > 0)).toEqual([false, true, false, true, false])
    useGame.setState({ reading: false, paused: false })
    game().use()
    game().visit(1) // leaves in the middle of it
    expect(game()).toMatchObject({ acting: null, reading: false })
  })
})

describe('trekker', () => {
const step = (cycle: number, speed: number, slope = 0) => pose(newPose(), { cycle, speed, air: false, rise: 0, time: 1, slope })
  /** Where the ankle is: metres ahead of the hip, and metres above where it stands. */
  const ankle = (p: Pose, thigh = p.thighL, shin = p.shinL) => ({ z: -THIGH * Math.sin(thigh) - SHIN * Math.sin(thigh + shin), y: STANCE + p.hips - THIGH * Math.cos(thigh) - SHIN * Math.cos(thigh + shin) })
  const cycle = Array.from({ length: 120 }, (_, i) => (i / 120) * Math.PI * 2)
  it('moves both legs the same way, half a cycle apart, and each arm against its leg', () => {
    for (const speed of [2, 5]) {
      expect(step(0.7, speed).thighL).toBeCloseTo(step(0.7 + Math.PI, speed).thighR)
      const together = cycle.map((c) => step(c, speed)).reduce((sum, p) => sum + ankle(p).z * p.armL, 0)
      expect(together, 'the arm is back while the leg is ahead').toBeGreaterThan(0)
    }
  })
  it('keeps a planted foot still on the ground, walking and running', () => {
    for (const [speed, planted] of [[2, 0.5], [5, 0.27]]) {
      const from = ankle(step(0.02, speed)).z, to = ankle(step(planted * Math.PI * 2, speed)).z, travelled = (planted * Math.PI * 2 - 0.02) / cyclePerMetre(speed)
      expect(Math.abs(from - to - travelled), `slides at ${speed} m/s`).toBeLessThan(0.04)
    }
  })
  it('really runs: both feet leave the ground, and a heel kicks up. Walking never does', () => {
    const airborne = (speed: number) => cycle.filter((c) => { const p = step(c, speed); return ankle(p).y > 0.05 && ankle(p, p.thighR, p.shinR).y > 0.05 && p.footL + p.thighL + p.shinL < 2 }).length / cycle.length
    expect(airborne(5)).toBeGreaterThan(0.2)
    expect(airborne(2)).toBeLessThan(0.06)
    const kick = (speed: number) => Math.max(...cycle.map((c) => step(c, speed).shinL))
    expect(kick(5)).toBeGreaterThan(1.6)
    expect(kick(2)).toBeLessThan(1.3)
  })
  it('never bends a knee forwards or jumps between frames, at any speed or slope', () => {
    for (const slope of [-0.4, 0, 0.4]) for (let speed = 0; speed <= 5; speed += 0.5) {
      let last = step(0, speed, slope)
      for (let c = 0.05; c < 13; c += 0.05) {
        const p = step(c, speed, slope)
        expect(p.shinL).toBeGreaterThanOrEqual(0)
        for (const key of Object.keys(p) as (keyof Pose)[]) { expect(p[key]).not.toBeNaN(); expect(Math.abs(p[key] - last[key]), `${key} at ${c}, ${speed} m/s`).toBeLessThan(0.35) }
        last = p
      }
    }
  })
  it('stands still when stopped', () => { expect(step(1, 0).thighL).toBeCloseTo(step(4, 0).thighL); expect(Math.abs(ankle(step(1, 0)).z)).toBeLessThan(0.01) })
})
