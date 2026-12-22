import type { Contact, Entry } from '../db/ledger'
import { LABELS } from './labels'

function cell(value: string) {
  // A leading = + - @ would run as a formula in Excel, so it is quoted as text.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export function toCsv(contacts: Contact[], entries: Entry[]) {
  const who = new Map(contacts.map((c) => [c.id, c]))
  const head = ['Date', 'Name', 'Phone', 'What happened', 'Amount (GHS)', 'Method', 'Note', 'Promised date', 'Voided', 'Void reason']
  const rows = [...entries].reverse().map((e) => [
    e.occurred_at.slice(0, 10),
    who.get(e.contact_id)?.name ?? '',
    // Spaces stop Excel reading a phone number as a number and dropping the 0.
    (who.get(e.contact_id)?.phone ?? '').replace(/^(0\d{2})(\d{3})(\d{4})$/, '$1 $2 $3'),
    LABELS[e.direction],
    (e.amount_pesewas / 100).toFixed(2),
    e.channel ?? '',
    e.note ?? '',
    e.promised_due_date ?? '',
    e.is_voided ? 'yes' : 'no',
    e.void_reason ?? '',
  ])
  // The first character tells Excel the file is UTF-8.
  return '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
}
