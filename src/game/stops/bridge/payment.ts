// The payment story as plain rules. The 3D bridge and the panels only send events and draw the result.

export const AMOUNT = 1500
export const KEY = 'trek-0042'

type Entry = { key: string; amount: number }
export type Payment = {
  step: 'waiting' | 'carrying' | 'crashed' | 'answered' | 'delivered'
  /** What came back from the server each time the payment was sent. */
  attempts: ('no reply' | 'same key found')[]
  ledger: Entry[]
}
export type PaymentEvent = 'pick up' | 'halfway' | 'retry' | 'arrive'

export const newPayment = (): Payment => ({ step: 'waiting', attempts: [], ledger: [] })

/** The server's side: a key it has already seen never moves money again. */
export function charge(ledger: Entry[], entry: Entry) {
  const found = ledger.some((e) => e.key === entry.key)
  return { found, ledger: found ? ledger : [...ledger, entry] }
}

/** An event that does not fit the current step changes nothing. */
export function next(p: Payment, event: PaymentEvent): Payment {
  const send = () => charge(p.ledger, { key: KEY, amount: AMOUNT })
  if (event === 'pick up' && p.step === 'waiting') return { ...p, step: 'carrying' }
  // The money moves, then the server crashes before it can say so
  if (event === 'halfway' && p.step === 'carrying') return { step: 'crashed', attempts: ['no reply'], ledger: send().ledger }
  if (event === 'retry' && canRetry(p)) {
    const { found, ledger } = send()
    return { step: 'answered', attempts: [...p.attempts, found ? 'same key found' : 'no reply'], ledger }
  }
  if (event === 'arrive' && p.step === 'answered') return { ...p, step: 'delivered' }
  return p
}

export const canRetry = (p: Payment) => p.step === 'crashed' || p.step === 'answered'
