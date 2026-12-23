// Slow game state only. Position, speed and camera stay in refs.
import { create } from 'zustand'
import { profile } from '../../content/profile'
import { canRetry, newPayment, next, type Payment, type PaymentEvent } from '../stops/bridge/payment'
import { CHECKPOINTS, parseSaved } from './checkpoints'
import { nearAt, type Near } from './near'
import type { Quality } from './quality'
import { parseVolumes, type Volumes } from './volumes'

const SAVE = 'the-climb:checkpoint'
// Storage can be blocked. The game then simply starts at the Trailhead.
export const loadCheckpoint = () => { try { return parseSaved(localStorage.getItem(SAVE)) } catch { return 0 } }
const save = (checkpoint: number) => { try { localStorage.setItem(SAVE, String(checkpoint)) } catch {} }

const VOLUMES = 'the-climb:volumes'
const loadVolumes = () => { try { return parseVolumes(localStorage.getItem(VOLUMES)) } catch { return parseVolumes(null) } }

/** With reduced motion the camera never sweeps. */
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

type State = {
  ready: boolean
  moved: boolean
  paused: boolean
  debug: boolean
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
  /** Off until the visitor turns it on, on every visit. */
  sound: boolean
  volumes: Volumes
  setVolume: (kind: keyof Volumes, value: number) => void
  pay: (event: PaymentEvent) => void
  /** E, Enter, or a tap on the prompt. */
  use: () => void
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
  debug: false,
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
    const { atBell, atBridge, payment } = get()
    if (atBell) set({ bell: calm() ? 'rung' : 'ringing', message: '' })
    else if (atBridge && canRetry(payment)) get().pay('retry')
  },
  // The payment story starts over, so a parcel never follows the trekker off the bridge
  visit: (stop) => { save(stop); set((s) => ({ checkpoint: stop, near: nearAt(CHECKPOINTS[stop]), payment: newPayment(), returns: s.returns + 1, moved: true, paused: false, map: false, message: '' })) },
  arrive: (checkpoint) => { save(checkpoint); set({ checkpoint, message: checkpoint < CHECKPOINTS.length - 1 ? profile.game.reached : '' }) },
  goBack: (message = '') => set((s) => ({ returns: s.returns + 1, paused: false, message })),
  restart: () => { save(0); set((s) => ({ checkpoint: 0, payment: newPayment(), bell: 'quiet', returns: s.returns + 1, paused: false, message: '' })) },
  say: (message) => set({ message }),
}))
