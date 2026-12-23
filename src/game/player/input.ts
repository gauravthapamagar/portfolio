// Keys and taps end up here. Player reads it every frame; nothing here touches React state while walking.
import { useEffect } from 'react'
import { useGame } from '../state/store'

const KEYS: Record<string, 'forward' | 'back' | 'left' | 'right' | 'run' | 'jump'> = {
  ArrowUp: 'forward', KeyW: 'forward', ArrowDown: 'back', KeyS: 'back',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump',
}

const held = new Set<string>()
export const input = {
  has: (action: string) => { for (const code of held) if (KEYS[code] === action) return true; return false },
  /** Set by the Jump button; Player clears it once used. */
  jump: false,
  /** Where a tap asked the trekker to go: `s` metres along the trail, then to (x, z). */
  tap: { on: false, run: false, s: 0, x: 0, z: 0 },
  /** The joystick on touch screens, from -1 to 1. Up is forward. */
  stick: { x: 0, y: 0, run: false },
}
/** Moves the joystick to `x`, `y` of its reach from the middle, screen up being negative. Near the middle it rests, near the edge it runs. */
export function pushStick(x: number, y: number) {
  const far = Math.hypot(x, y), rest = far < 0.2
  Object.assign(input.stick, { x: rest ? 0 : x / Math.max(1, far), y: rest ? 0 : -y / Math.max(1, far), run: far > 0.8 })
  if (!rest) input.tap.on = false
}
export const clearInput = () => { held.clear(); input.jump = false; input.tap.on = false; pushStick(0, 0) }

export function useKeys() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const game = useGame.getState()
      const typing = (e.target as Element).closest?.('input,textarea,select,dialog,[role=dialog]')
      if (e.code === 'KeyM' && !e.repeat && (game.map || !(game.paused || typing))) return useGame.setState({ map: !game.map, paused: !game.map, bell: game.bell === 'ringing' ? 'rung' : game.bell })
      if (game.paused || typing) return
      if (game.bell === 'ringing') { // any key skips the sweep; keys still held from walking do not
        if (e.repeat || e.key === 'Tab' || e.key === 'Shift') return
        if ((e.code === 'Enter' || e.code === 'Space') && (e.target as Element).closest?.('button')) return // Skip or Sound
        e.preventDefault()
        return useGame.setState({ bell: 'rung' })
      }
      if (e.code === 'Escape') {
        e.preventDefault()
        if (!e.repeat) useGame.setState({ paused: true })
      } else if (e.code === 'KeyR') {
        if (!e.repeat) game.goBack()
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        // Enter still presses a focused button or link
        if (!e.repeat && !(e.code === 'Enter' && (e.target as Element).closest?.('button,a'))) game.use()
      } else if (KEYS[e.code]) {
        // Space still presses a focused button or link
        if (e.code === 'Space' && (e.target as Element).closest?.('button,a')) return
        e.preventDefault() // stops the page scrolling
        held.add(e.code)
        input.tap.on = false
      }
    }
    const up = (e: KeyboardEvent) => { held.delete(e.code) }
    const unsubscribe = useGame.subscribe((now, before) => { if (now.paused !== before.paused || (now.bell === 'ringing') !== (before.bell === 'ringing') || now.returns !== before.returns) clearInput() })
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearInput) // no stuck keys after switching tab
    return () => {
      clearInput()
      unsubscribe()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearInput)
    }
  }, [])
}
