import { describe, expect, it } from 'vitest'
import { AMOUNT, KEY, charge, newPayment, next, type PaymentEvent } from './payment'

const play = (...events: PaymentEvent[]) => events.reduce(next, newPayment())

describe('payment', () => {
  it('moves the money before the crash, but gets no reply', () => {
    expect(play('pick up', 'halfway')).toEqual({ step: 'crashed', attempts: ['no reply'], ledger: [{ key: KEY, amount: AMOUNT }] })
  })
  it('moves the money once through ten retries', () => {
    const p = play('pick up', 'halfway', ...Array<PaymentEvent>(10).fill('retry'), 'arrive')
    expect(p.attempts).toEqual(['no reply', ...Array(10).fill('same key found')])
    expect(p.ledger).toEqual([{ key: KEY, amount: AMOUNT }])
    expect(p.step).toBe('delivered')
  })
  it('stays exact when falls and resets send events twice or out of order', () => {
    const p = play('retry', 'halfway', 'arrive', 'pick up', 'arrive', 'halfway', 'pick up', 'halfway', 'arrive', 'retry', 'halfway', 'arrive', 'retry', 'halfway')
    expect(p.step).toBe('delivered')
    expect(p.ledger).toHaveLength(1)
  })
  it('never moves money before the crossing, and never arrives without a reply', () => {
    expect(play('pick up', 'retry', 'arrive').ledger).toEqual([])
    expect(play('pick up', 'halfway', 'arrive').step).toBe('crashed')
  })
  it('would charge a different key', () => {
    expect(charge([{ key: KEY, amount: AMOUNT }], { key: 'trek-0043', amount: AMOUNT }).ledger).toHaveLength(2)
  })
})
