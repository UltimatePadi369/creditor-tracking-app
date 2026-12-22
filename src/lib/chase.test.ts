import { describe, expect, it } from 'vitest'
import type { Contact, Entry } from '../db/ledger'
import { chaseList } from './chase'
import { whatsappLink } from './whatsapp'

const contact = { id: 'c', theyOwe: 300 } as Contact
const entry = (direction: string, amount: number, on: string, due: string | null = null) =>
  ({ contact_id: 'c', direction, amount_pesewas: amount, occurred_at: on, promised_due_date: due, is_voided: 0 }) as Entry

describe('chaseList', () => {
  it('pays off the oldest credit first', () => {
    const entries = [
      entry('credit_given', 500, '2026-12-01'),
      entry('credit_given', 300, '2026-12-10'),
      entry('payment_received', 500, '2026-12-11'),
    ]
    expect(chaseList([contact], entries, '2026-12-20')[0]).toMatchObject({ date: '2026-12-10', daysLate: 10 })
  })
  it('treats a future promised date as not yet due', () => {
    const entries = [entry('credit_given', 300, '2026-12-01', '2026-12-25')]
    expect(chaseList([contact], entries, '2026-12-20')[0].daysLate).toBe(-5)
  })
})

describe('whatsappLink', () => {
  it('converts local Ghana numbers', () => {
    expect(whatsappLink('024 123 4567', 'Hi')).toBe('https://wa.me/233241234567?text=Hi')
    expect(whatsappLink('', 'Hi')).toBe('https://wa.me/?text=Hi')
  })
})
