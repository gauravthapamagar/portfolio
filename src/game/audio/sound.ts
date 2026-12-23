// The only file that plays audio. Nothing is downloaded before the visitor turns sound on.
import { Howl, Howler, type SoundSpriteDefinitions } from 'howler'
import cues from './cues.json' // where each sound starts and stops in effects.mp3
import type { Volumes } from '../state/volumes'
import type { Cue, Ground } from './rules'

const LOUD = { music: 0.65, wind: 0.5, flags: 0.4, grass: 0.45, wood: 0.5, stone: 0.45, snow: 0.6, creak: 0.35, jump: 0.8, land: 1, pickup: 0.55, crash: 0.85, reply: 0.7, bell: 1, unfurl: 0.6 }

let on = false
let volumes: Volumes = { music: 0, effects: 0 }
let music: Howl | null = null
let effects: Howl | null = null
const loops = { wind: { id: 0, now: -1 }, flags: { id: 0, now: -1 } }
/** How often each sound was played. Read by the browser tests. */
export const heard: Record<string, number> = {}
export const audioState = () => (effects?.state() === 'loading' ? 'loading' : Howler.ctx?.state)

function load(onFail: () => void) {
  Howler.volume(0.85) // room for the bell and the music at full volume together
  Howler.autoSuspend = false // `turn` pauses and resumes everything itself
  const failed = () => {
    if (!music) return // the other file already failed
    music.unload()
    effects?.unload()
    music = effects = null
    onFail()
  }
  const file = (name: 'music' | 'effects', onload: () => void) =>
    new Howl({ src: [`/sound/${name}.mp3`], sprite: cues[name] as unknown as SoundSpriteDefinitions, onload, onloaderror: failed })
  music = file('music', () => {
    music!.volume(LOUD.music * volumes.music)
    music!.play('loop')
  })
  effects = file('effects', () => {
    for (const name of ['wind', 'flags'] as const) {
      const id = effects!.play(name)
      effects!.volume(0, id)
      loops[name] = { id, now: 0 }
    }
  })
}

/** Turning sound off freezes everything, so it carries on from the same place. */
export function turn(next: boolean, wanted: Volumes, onFail: () => void) {
  on = next
  volumes = wanted
  if (on && !music) load(onFail)
  music?.volume(LOUD.music * volumes.music)
  if (!Howler.ctx) return
  if (on) void Howler.ctx.resume()
  else void Howler.ctx.suspend()
}

function play(name: string, loud: number, rate = 1) {
  if (!on || effects?.state() !== 'loaded') return
  const id = effects.play(name)
  effects.volume(loud * volumes.effects, id)
  if (rate !== 1) effects.rate(rate, id)
  heard[name] = (heard[name] ?? 0) + 1
}

/** The two sounds that never stop, from 0 to 1. Called every frame. */
export function surround(wind: number, flags: number) {
  if (!on || effects?.state() !== 'loaded') return
  level(effects, 'wind', wind)
  level(effects, 'flags', flags)
}
function level(howl: Howl, name: 'wind' | 'flags', loud: number) {
  const loop = loops[name], next = loud * LOUD[name] * volumes.effects
  if (Math.abs(next - loop.now) < 0.005 && (next > 0 || loop.now === 0)) return
  loop.now = next
  howl.volume(next, loop.id)
}

export const cue = (name: Cue) => play(name, LOUD[name])
export const jump = () => play('jump', LOUD.jump)
/** `air` is how many seconds the trekker was off the ground. */
export const land = (air: number) => play('land', LOUD.land * Math.min(1, 0.4 + air * 0.6))

let last = 0
let boards = 0
export function step(ground: Ground, speed: number) {
  last = (last + 1 + Math.floor(Math.random() * 5)) % 6 // never the same step twice in a row
  play(`${ground}${last}`, LOUD[ground] * (speed > 3 ? 1 : 0.7), 0.94 + Math.random() * 0.12)
  if (ground === 'wood' && boards++ % 3 === 0) play(`creak${boards % 4}`, LOUD.creak, 0.9 + Math.random() * 0.2)
}
