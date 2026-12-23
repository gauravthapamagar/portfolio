// What should be heard, and how loud. Plain rules, no audio code.
import type { Payment } from '../stops/bridge/payment'
import { smooth } from '../world/terrain'
import { SUMMIT, deckAt } from '../world/trail'

export type Ground = 'grass' | 'wood' | 'stone' | 'snow'
export type Cue = 'pickup' | 'crash' | 'reply' | 'bell' | 'unfurl'

/** Follows the colours of the mountain in World.tsx: rock from 22 m up, snow from 30 m. */
export const groundAt = (x: number, y: number, z: number): Ground => (deckAt(x, z) !== null && y < 12 ? 'wood' : y > 30 ? 'snow' : y > 22 ? 'stone' : 'grass')

/** A breeze in the village, a proper wind on the summit. */
export const windAt = (y: number) => 0.18 + 0.82 * smooth(3, SUMMIT.y, y)

// The bridge, Candeo camp and the stupa. The summit joins once its flags are open.
const FLAGS = [[18, 10, 29], [-22, 26, 11.5], [30, 16, 13]]
const near = (x: number, y: number, z: number, [a, b, c]: number[]) => 1 - smooth(4, 16, Math.hypot(x - a, y - b, z - c))
export const flagsAt = (x: number, y: number, z: number, open: boolean) =>
  FLAGS.reduce((most, spot) => Math.max(most, near(x, y, z, spot)), open ? near(x, y, z, [SUMMIT.x, SUMMIT.y, SUMMIT.z]) : 0)

type Story = { payment: Payment; bell: string }
/** The sounds that belong to a change in the game. */
export function cuesFor(now: Story, before: Story): Cue[] {
  const cues: Cue[] = []
  const { step, attempts } = now.payment
  if (step !== before.payment.step && step === 'carrying') cues.push('pickup')
  if (step !== before.payment.step && step === 'crashed') cues.push('crash')
  if (step === 'answered' && attempts.length > before.payment.attempts.length) cues.push('reply')
  // With reduced motion the bell goes straight to `rung`
  if (now.bell !== before.bell && (now.bell === 'ringing' || (now.bell === 'rung' && before.bell !== 'ringing'))) cues.push('bell', ...(before.bell === 'quiet' ? ['unfurl' as const] : []))
  return cues
}
