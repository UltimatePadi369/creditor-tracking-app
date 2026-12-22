import type { Contact, Entry } from '../db/ledger'

export type Due = { contact: Contact; date: string; daysLate: number }

const day = (iso: string) => iso.slice(0, 10) // Ghana is on UTC all year

/** Each credit with what is still unpaid, after payments clear the oldest first. */
export function unpaidCredits(entries: Entry[]) {
  const live = entries.filter((e) => !e.is_voided)
  let paid = live
    .filter((e) => e.direction === 'payment_received')
    .reduce((sum, e) => sum + e.amount_pesewas, 0)
  return live
    .filter((e) => e.direction === 'credit_given')
    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
    .flatMap((entry) => {
      const used = Math.min(paid, entry.amount_pesewas)
      paid -= used
      return used < entry.amount_pesewas ? [{ entry, left: entry.amount_pesewas - used }] : []
    })
}

/** Payments clear the oldest credit first; what is left decides the date to chase. */
export function chaseList(contacts: Contact[], entries: Entry[], today = day(new Date().toISOString())) {
  const list: Due[] = []
  for (const contact of contacts) {
    if (contact.theyOwe <= 0) continue
    const mine = entries.filter((e) => e.contact_id === contact.id && !e.is_voided)
    const unpaid = unpaidCredits(mine).map((u) => u.entry)
    const promised = unpaid.flatMap((e) => e.promised_due_date ?? []).sort()
    const date = promised[0] ?? day(unpaid[0].occurred_at)
    const daysLate = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000)
    list.push({ contact, date, daysLate })
  }
  return list.sort((a, b) => b.daysLate - a.daysLate || b.contact.theyOwe - a.contact.theyOwe)
}
