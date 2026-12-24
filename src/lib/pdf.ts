import fontUrl from '../assets/pdf-font.ttf?url'
import type { Contact, Entry } from '../db/ledger'
import { formatGhs } from './money'

export type DocKind = 'Statement' | 'Receipt'

// Worded for the customer or supplier who will read it.
const WORDS = {
  credit_given: 'Credit from shop',
  payment_received: 'Payment to shop',
  credit_taken: 'Credit to shop',
  payment_made: 'Payment from shop',
}

/** The preview and the PDF both use these lines, so they always match. */
export function documentLines(kind: DocKind, contact: Contact, entries: Entry[]) {
  const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB')
  const lines = [`${kind}: ${contact.name}`, `Date: ${date(new Date().toISOString())}`, '']
  for (const e of [...entries].reverse()) {
    if (e.is_voided) continue
    const note = e.note ? ` (${e.note})` : ''
    lines.push(`${date(e.occurred_at)}  ${WORDS[e.direction]}: ${formatGhs(e.amount_pesewas)}${note}`)
  }
  if (kind === 'Statement') {
    lines.push('')
    const add = (amount: number, due: string, ahead: string) => {
      if (amount) lines.push(`${amount > 0 ? due : ahead}: ${formatGhs(Math.abs(amount))}`)
    }
    add(contact.theyOwe, 'Balance due to shop', 'Paid ahead')
    add(contact.youOwe, 'Shop owes', 'Shop paid ahead')
  }
  return lines
}

export async function makePdf(lines: string[], name: string) {
  const { jsPDF } = await import('jspdf') // loaded only when needed
  const doc = new jsPDF()
  // The built-in PDF fonts cannot draw ɛ or ɔ.
  const bytes = new Uint8Array(await (await fetch(fontUrl)).arrayBuffer())
  doc.addFileToVFS('font.ttf', Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
  doc.addFont('font.ttf', 'twi', 'normal', 'Identity-H')
  doc.setFont('twi')
  let y = 20
  for (const line of lines) {
    for (const part of doc.splitTextToSize(line || ' ', 180) as string[]) {
      if (y > 280) { doc.addPage(); y = 20 }
      doc.text(part, 15, y)
      y += 7
    }
  }
  return new File([doc.output('blob')], name, { type: 'application/pdf' })
}
