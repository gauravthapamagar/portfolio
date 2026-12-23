// Slow game state only. Position, speed and camera stay in refs.
import { create } from 'zustand'
import { profile } from '../../content/profile'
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
  arrive: (checkpoint: number) => void
  goBack: (message?: string) => void
  restart: () => void
  say: (message: string) => void
}

export const useGame = create<State>()((set) => ({
  ready: false,
  moved: false,
  paused: false,
  debug: false,
  checkpoint: 0,
  returns: 0,
  message: '',
  arrive: (checkpoint) => { save(checkpoint); set({ checkpoint, message: checkpoint < CHECKPOINTS.length - 1 ? profile.game.reached : '' }) },
  goBack: (message = '') => set((s) => ({ returns: s.returns + 1, paused: false, message })),
  restart: () => { save(0); set((s) => ({ checkpoint: 0, returns: s.returns + 1, paused: false, message: '' })) },
  say: (message) => set({ message }),
}))
