import type { Contact, Entry } from '../db/ledger'
import { unpaidCredits } from './chase'

export const BUCKETS = ['Not due', 'Due today', '1–7 days', '8–30 days', '31–60 days', 'Over 60 days']
export const bucketOf = (late: number) =>
  late < 0 ? 0 : late === 0 ? 1 : late <= 7 ? 2 : late <= 30 ? 3 : late <= 60 ? 4 : 5

const DAY = 86_400_000
const day = (iso: string) => iso.slice(0, 10)

/** First day of the window; days = 0 means all time, from the first entry. */
export function windowStart(entries: Entry[], days: number, today: string) {
  if (days) return day(new Date(Date.parse(today) - (days - 1) * DAY).toISOString())
  return entries.reduce((first, e) => (day(e.occurred_at) < first ? day(e.occurred_at) : first), today)
}

/** Splits the window into at most seven equal periods. */
export function cashFlow(entries: Entry[], start: string, today: string) {
  const length = Math.round((Date.parse(today) - Date.parse(start)) / DAY) + 1
  const size = Math.ceil(length / 7)
  const periods = Array.from({ length: Math.ceil(length / size) }, (_, i) => ({
    from: day(new Date(Date.parse(start) + i * size * DAY).toISOString()),
    given: 0,
    collected: 0,
  }))
  for (const e of entries) {
    const index = Math.floor((Date.parse(day(e.occurred_at)) - Date.parse(start)) / DAY / size)
    const period = periods[index]
    if (!period || e.is_voided) continue
    if (e.direction === 'credit_given') period.given += e.amount_pesewas
    if (e.direction === 'payment_received') period.collected += e.amount_pesewas
  }
  return periods
}

/** Of the credit promised for a date in the window, how much has been paid. */
export function recovery(contacts: Contact[], entries: Entry[], start: string, today: string) {
  let due = 0
  let paid = 0
  for (const c of contacts) {
    const mine = entries.filter((e) => e.contact_id === c.id)
    const left = new Map(unpaidCredits(mine).map((u) => [u.entry.id, u.left]))
    for (const e of mine) {
      const date = e.promised_due_date
      if (e.is_voided || e.direction !== 'credit_given' || !date || date < start || date > today) continue
      due += e.amount_pesewas
      paid += e.amount_pesewas - (left.get(e.id) ?? 0)
    }
  }
  return { due, paid }
}
export const todayIso = () => new Date().toISOString().slice(0, 10)
