import type { Contact, Entry } from '../db/ledger'
import { LABELS } from './labels'
import { formatGhs } from './money'

/** A statement lists all of a contact's entries; a receipt is the same page with one. */
export async function savePdf(title: 'Statement' | 'Receipt', contact: Contact, entries: Entry[]) {
  const { jsPDF } = await import('jspdf') // loaded only when needed
  const doc = new jsPDF()
  let y = 20
  const line = (text: string) => {
    for (const part of doc.splitTextToSize(text, 180) as string[]) {
      if (y > 280) { doc.addPage(); y = 20 }
      doc.text(part, 15, y)
      y += 7
    }
  }
  line(`${title}: ${contact.name}`)
  line(`Date: ${new Date().toLocaleDateString('en-GB')}`)
  y += 5
  for (const e of [...entries].reverse().filter((e) => !e.is_voided)) {
    const note = e.note ? ` (${e.note})` : ''
    line(`${new Date(e.occurred_at).toLocaleDateString('en-GB')}  ${LABELS[e.direction].replace('I ', 'Shop ').replace('They', 'Customer').replace('them', 'supplier')}: ${formatGhs(e.amount_pesewas)}${note}`)
  }
  if (title === 'Statement') {
    y += 5
    if (contact.theyOwe) line(`${contact.theyOwe > 0 ? 'Balance due to shop' : 'Paid ahead'}: ${formatGhs(Math.abs(contact.theyOwe))}`)
    if (contact.youOwe) line(`${contact.youOwe > 0 ? 'Shop owes' : 'Shop paid ahead'}: ${formatGhs(Math.abs(contact.youOwe))}`)
  }
  doc.save(`${title.toLowerCase()}-${contact.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`)
}
