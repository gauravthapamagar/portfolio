import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newPayment, next, type PaymentEvent } from '../stops/bridge/payment'
import { CHECKPOINTS } from '../state/checkpoints'
import { parseVolumes } from '../state/volumes'
import { SUMMIT, trailAt } from '../world/trail'
import cues from './cues.json'
import { cuesFor, flagsAt, groundAt, windAt } from './rules'

const place = (s: number) => trailAt(s, { x: 0, y: 0, z: 0 })
const ground = (s: number) => { const { x, y, z } = place(s); return groundAt(x, y, z) }

describe('what is heard', () => {
  it('has grass, then planks, then stone, then snow under the boots', () => {
    const all = Array.from({ length: 205 }, (_, s) => ground(s))
    expect(all.filter((g, i) => g !== all[i - 1])).toEqual(['grass', 'wood', 'grass', 'stone', 'snow'])
    expect(ground(CHECKPOINTS[5])).toBe('snow')
  })
  it('blows harder higher up, and flaps only near flags', () => {
    expect(windAt(3)).toBeLessThan(0.25)
    expect(windAt(SUMMIT.y)).toBeCloseTo(1)
    const at = (s: number, open = false) => { const { x, y, z } = place(s); return flagsAt(x, y, z, open) }
    expect(at(7)).toBe(0)
    expect(at(CHECKPOINTS[2] + 8)).toBeGreaterThan(0.5)
    expect(at(CHECKPOINTS[4])).toBeGreaterThan(0.5)
    expect([at(CHECKPOINTS[5]), at(CHECKPOINTS[5], true)]).toEqual([0, 1])
  })
  it('plays each part of the payment story once, and the answer on every retry', () => {
    let payment = newPayment()
    const played = (['pick up', 'pick up', 'halfway', 'retry', 'retry', 'arrive'] as PaymentEvent[]).map((event) => {
      const before = payment
      payment = next(before, event)
      return cuesFor({ payment, bell: 'quiet' }, { payment: before, bell: 'quiet' })
    })
    expect(played).toEqual([['pickup'], [], ['crash'], ['reply'], ['reply'], []])
    expect(cuesFor({ payment: newPayment(), bell: 'quiet' }, { payment, bell: 'quiet' }), 'starting over is silent').toEqual([])
  })
  it('rings the bell on every ring, and opens the flags on the first', () => {
    const payment = newPayment(), ring = (now: string, before: string) => cuesFor({ payment, bell: now }, { payment, bell: before })
    expect(ring('ringing', 'quiet')).toEqual(['bell', 'unfurl'])
    expect(ring('ringing', 'done')).toEqual(['bell'])
    expect(ring('rung', 'ringing')).toEqual([])
    expect(ring('rung', 'quiet'), 'reduced motion').toEqual(['bell', 'unfurl'])
  })
})

describe('sound files', () => {
  it('has every sound the game asks for, under 3 MB in total', () => {
    const many = (name: string, n: number) => Array.from({ length: n }, (_, i) => name + i)
    const wanted = [...['grass', 'wood', 'stone', 'snow'].flatMap((g) => many(g, 6)), ...many('creak', 4), 'jump', 'land', 'pickup', 'crash', 'reply', 'bell', 'unfurl', 'wind', 'flags']
    expect(Object.keys(cues.effects).sort()).toEqual(wanted.sort())
    const files = ['public/sound/music.mp3', 'public/sound/effects.mp3']
    expect(files.every((f) => existsSync(f))).toBe(true)
    expect(files.reduce((sum, f) => sum + statSync(f).size, 0)).toBeLessThan(3e6)
  })
  it('reads saved volumes, and ignores odd ones', () => {
    expect(parseVolumes('{"music":0,"effects":0.3}')).toEqual({ music: 0, effects: 0.3 })
    for (const odd of [null, 'x', '3', '{"music":7,"effects":"loud"}']) expect(parseVolumes(odd)).toEqual({ music: 0.7, effects: 0.8 })
  })
})
