import { describe, expect, it } from 'vitest'
import type { Contact, Entry } from '../db/ledger'
import { toCsv } from './csv'
import { bucketOf, cashFlow, recovery, windowStart } from './stats'

const entry = (id: string, direction: string, amount: number, on: string, due: string | null = null) =>
  ({ id, contact_id: 'c', direction, amount_pesewas: amount, occurred_at: on, promised_due_date: due, is_voided: 0 }) as Entry
const entries = [
  entry('1', 'credit_given', 500, '2026-01-01', '2026-01-10'),
  entry('2', 'payment_received', 200, '2026-12-20'),
]
const contacts = [{ id: 'c', name: '=HYPERLINK("x")', phone: '' } as Contact]

describe('stats', () => {
  it('covers everything since the first entry for all time', () => {
    const start = windowStart(entries, 0, '2026-12-22')
    expect(start).toBe('2026-01-01')
    const periods = cashFlow(entries, start, '2026-12-22')
    expect(periods.length).toBeLessThanOrEqual(7)
    expect(periods.reduce((s, p) => s + p.given - p.collected, 0)).toBe(300)
  })
  it('measures recovery of promised credit', () => {
    expect(recovery(contacts, entries, '2026-01-01', '2026-12-22')).toEqual({ due: 500, paid: 200 })
  })
  it('buckets lateness at the edges', () => {
    expect([-1, 0, 7, 8, 60, 61].map(bucketOf)).toEqual([0, 1, 2, 3, 4, 5])
  })
  it('stops names running as spreadsheet formulas', () => {
    expect(toCsv(contacts, entries)).toContain(`"'=HYPERLINK(""x"")"`)
  })
})
