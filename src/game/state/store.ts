// Slow game state only. Position, speed and camera stay in refs.
import { create } from 'zustand'
import { profile } from '../../content/profile'
import { canRetry, newPayment, next, type Payment, type PaymentEvent } from '../stops/bridge/payment'
import { CHECKPOINTS, parseSaved } from './checkpoints'

const SAVE = 'the-climb:checkpoint'
// Storage can be blocked. The game then simply starts at the Trailhead.
export const loadCheckpoint = () => { try { return parseSaved(localStorage.getItem(SAVE)) } catch { return 0 } }
const save = (checkpoint: number) => { try { localStorage.setItem(SAVE, String(checkpoint)) } catch {} }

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
  /** The trekker is at the bridge, so its panels show. */
  atBridge: boolean
  pay: (event: PaymentEvent) => void
  /** E, Enter, or a tap on the prompt. */
  use: () => void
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
  atBridge: false,
  pay: (event) => {
    const { payment, message } = get(), now = next(payment, event)
    if (now === payment) return
    const { broke, paid } = profile.game.bridge
    set({ payment: now, message: event === 'halfway' ? broke : payment.step === 'crashed' ? paid : message })
  },
  use: () => { if (get().atBridge && canRetry(get().payment)) get().pay('retry') },
  arrive: (checkpoint) => { save(checkpoint); set({ checkpoint, message: checkpoint < CHECKPOINTS.length - 1 ? profile.game.reached : '' }) },
  goBack: (message = '') => set((s) => ({ returns: s.returns + 1, paused: false, message })),
  restart: () => { save(0); set((s) => ({ checkpoint: 0, payment: newPayment(), returns: s.returns + 1, paused: false, message: '' })) },
  say: (message) => set({ message }),
}))
