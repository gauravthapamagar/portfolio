// Slow game state only. Position, speed and camera stay in refs.
import { create } from 'zustand'
import { profile } from '../../content/profile'
import { canRetry, newPayment, next, type Payment, type PaymentEvent } from '../stops/bridge/payment'
import { CHECKPOINTS, parseFound, parseSaved } from './checkpoints'
import { nearAt, type Near } from './near'
import type { Quality } from './quality'
import { parseVolumes, type Volumes } from './volumes'

const SAVE = 'the-climb:checkpoint'
// Storage can be blocked. The game then simply starts at the Trailhead.
export const loadCheckpoint = () => { try { return parseSaved(localStorage.getItem(SAVE)) } catch { return 0 } }
const save = (checkpoint: number) => { try { localStorage.setItem(SAVE, String(checkpoint)) } catch {} }

const FOUND = 'the-climb:leaves' // its first name, kept so nobody loses what they saw
const loadFound = () => { try { return parseFound(localStorage.getItem(FOUND)) } catch { return [] } }
const keepFound = (found: number[]) => { try { localStorage.setItem(FOUND, JSON.stringify(found)) } catch {} ; return found }

const VOLUMES = 'the-climb:volumes'
const loadVolumes = () => { try { return parseVolumes(localStorage.getItem(VOLUMES)) } catch { return parseVolumes(null) } }

/** With reduced motion the camera never sweeps. */
export const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** E means "retry" while the bridge is broken. Once it is whole, a panel not read yet comes first. */
export const retryFirst = ({ atBridge, payment, atStop, found }: Pick<State, 'atBridge' | 'payment' | 'atStop' | 'found'>) => atBridge && canRetry(payment) && (payment.step === 'crashed' || atStop === null || found.includes(atStop))

const TAKES = [1.1, 1.2, 0, 4.4, 1.5]
/** Seconds from E until a stop's panel opens, while its thing happens: doors, phone, tents, map. The doors and the map stay open once seen. */
export const takes = (stop: number, found: number[]) => (found.includes(stop) && (stop === 0 || stop === 4) ? 0 : TAKES[stop])

type State = {
  ready: boolean
  moved: boolean
  paused: boolean
  checkpoint: number
  /** Goes up each time the trekker must return to the checkpoint. */
  returns: number
  message: string
  payment: Payment
  quality: Quality
  /** The places that are built right now. */
  near: Near
  /** The trekker is at the bridge, so its panels show. */
  atBridge: boolean
  /** The trail map is open. The game is paused too. */
  map: boolean
  /** `ringing` while the camera sweeps round the summit, then `rung` while the links show, then `done` once the visitor walks on. */
  bell: 'quiet' | 'ringing' | 'rung' | 'done'
  /** The trekker can reach the bell. */
  atBell: boolean
  /** Stops whose panel has been read. Saved. */
  found: number[]
  /** The stop whose thing to do is within reach. */
  atStop: number | null
  /** The stop whose thing is happening right now. Its panel opens after it. */
  acting: number | null
  /** A stop's panel is open. The game is paused too. */
  reading: boolean
  /** Off until the visitor turns it on, on every visit. */
  sound: boolean
  volumes: Volumes
  setVolume: (kind: keyof Volumes, value: number) => void
  pay: (event: PaymentEvent) => void
  /** E, Enter, or a tap on the prompt. */
  use: () => void
  /** Opens the panel of the stop in reach. */
  read: () => void
  find: (stop: number) => void
  /** Straight to a stop, from the trail map. */
  visit: (stop: number) => void
  arrive: (checkpoint: number) => void
  goBack: (message?: string) => void
  restart: () => void
  say: (message: string) => void
}

export const useGame = create<State>()((set, get) => ({
  ready: false,
  moved: false,
  paused: false,
  checkpoint: 0,
  returns: 0,
  message: '',
  payment: newPayment(),
  quality: 2,
  near: nearAt(CHECKPOINTS[0]),
  atBridge: false,
  map: false,
  bell: 'quiet',
  atBell: false,
  found: loadFound(),
  atStop: null,
  acting: null,
  reading: false,
  sound: false,
  volumes: loadVolumes(),
  setVolume: (kind, value) => {
    const volumes = { ...get().volumes, [kind]: value }
    try { localStorage.setItem(VOLUMES, JSON.stringify(volumes)) } catch {}
    set({ volumes })
  },
  pay: (event) => {
    const { payment, message } = get(), now = next(payment, event)
    if (now === payment) return
    const { broke, paid } = profile.game.bridge
    set({ payment: now, message: event === 'halfway' ? broke : payment.step === 'crashed' ? paid : message })
  },
  use: () => {
    const { atBell, atStop, acting, found } = get()
    if (atBell) { set({ bell: calm() ? 'rung' : 'ringing', message: '' }); get().find(CHECKPOINTS.length - 1) } // the summit's panel is the one with the links
    else if (retryFirst(get())) get().pay('retry')
    else if (atStop === null) return
    else if (acting !== null || calm() || !takes(atStop, found)) get().read() // a second E does not wait
    else set({ acting: atStop, message: '' })
  },
  read: () => { const { atStop } = get(); if (atStop !== null) { set({ acting: null, reading: true, paused: true, message: '' }); get().find(atStop) } },
  find: (stop) => { const { found } = get(); if (!found.includes(stop)) set({ found: keepFound([...found, stop].sort()) }) },
  // The payment story starts over, so a parcel never follows the trekker off the bridge
  visit: (stop) => { save(stop); set((s) => ({ checkpoint: stop, near: nearAt(CHECKPOINTS[stop]), payment: newPayment(), returns: s.returns + 1, moved: true, paused: false, map: false, acting: null, message: '' })) },
  arrive: (checkpoint) => { save(checkpoint); set({ checkpoint, message: checkpoint < CHECKPOINTS.length - 1 && get().found.includes(checkpoint) ? profile.game.reached : '' }) },
  goBack: (message = '') => set((s) => ({ returns: s.returns + 1, paused: false, acting: null, message })),
  restart: () => { save(0); set((s) => ({ checkpoint: 0, payment: newPayment(), bell: 'quiet', found: keepFound([]), returns: s.returns + 1, paused: false, acting: null, message: '' })) },
  say: (message) => set({ message }),
}))
