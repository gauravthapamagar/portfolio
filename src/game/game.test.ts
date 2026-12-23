import { describe, expect, it } from 'vitest'
import { profile } from '../content/profile'
import { cyclePerMetre, newPose, pose } from './player/pose'
import { CHECKPOINTS, hasFallen, parseSaved, reach } from './state/checkpoints'
import { useGame } from './state/store'
import { groundAt } from './world/terrain'
import { TRAIL_LENGTH, deckAt, progressAt, steer, trailAt } from './world/trail'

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

describe('trekker', () => {
  const step = (cycle: number, speed: number) => pose(newPose(), { cycle, speed, air: false, rise: 0, time: 1 })
  it('swings legs in turn, and each arm against its leg', () => {
    for (const cycle of [0.5, 1.5, 4]) {
      const p = step(cycle, 2)
      expect(p.thighL).toBeCloseTo(-p.thighR)
      expect(p.thighL * p.armL).toBeLessThan(0)
    }
  })
  it('plants the walking foot without sliding', () => {
    // From the furthest forward to the furthest back, a foot covers the same ground as the body
    const stride = 0.8 * (Math.sin(step(Math.PI * 1.5, 2).thighL) - Math.sin(step(Math.PI / 2, 2).thighL))
    expect(stride).toBeCloseTo(Math.PI / cyclePerMetre(2), 1)
  })
  it('never bends a knee forwards, and stands still when stopped', () => {
    for (let cycle = 0; cycle < 7; cycle += 0.1) for (const speed of [0, 2, 5]) expect(step(cycle, speed).shinL).toBeGreaterThan(0)
    expect(step(1, 0).thighL).toBeCloseTo(0)
  })
})
