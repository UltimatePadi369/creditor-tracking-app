import type { Contact, Entry } from '../db/ledger'

export type Due = { contact: Contact; date: string; daysLate: number }

const day = (iso: string) => iso.slice(0, 10) // Ghana is on UTC all year

/** Payments clear the oldest credit first; what is left decides the date to chase. */
export function chaseList(contacts: Contact[], entries: Entry[], today = day(new Date().toISOString())) {
  const list: Due[] = []
  for (const contact of contacts) {
    if (contact.theyOwe <= 0) continue
    const mine = entries.filter((e) => e.contact_id === contact.id && !e.is_voided)
    let paid = mine
      .filter((e) => e.direction === 'payment_received')
      .reduce((sum, e) => sum + e.amount_pesewas, 0)
    const unpaid = mine
      .filter((e) => e.direction === 'credit_given')
      .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
      .filter((e) => {
        const used = Math.min(paid, e.amount_pesewas)
        paid -= used
        return used < e.amount_pesewas
      })
    const promised = unpaid.flatMap((e) => e.promised_due_date ?? []).sort()
    const date = promised[0] ?? day(unpaid[0].occurred_at)
    const daysLate = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000)
    list.push({ contact, date, daysLate })
  }
  return list.sort((a, b) => b.daysLate - a.daysLate || b.contact.theyOwe - a.contact.theyOwe)
}
