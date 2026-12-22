import { describe, expect, it } from 'vitest'
import type { Contact, Entry } from '../db/ledger'
import { documentLines } from './pdf'

const contact = { name: 'Esi', theyOwe: 500, youOwe: 0 } as Contact
const entry = (amount: number, voided = 0) =>
  ({ direction: 'credit_given', amount_pesewas: amount, note: '', is_voided: voided, occurred_at: '2026-12-01T10:00:00Z' }) as Entry

describe('documentLines', () => {
  it('leaves out voided entries and shows a balance only on statements', () => {
    const statement = documentLines('Statement', contact, [entry(500), entry(900, 1)]).join('\n')
    expect(statement).toContain('Balance due to shop: GHS 5.00')
    expect(statement).not.toContain('9.00')
    expect(documentLines('Receipt', contact, [entry(500)]).join('\n')).not.toContain('Balance')
  })
})
