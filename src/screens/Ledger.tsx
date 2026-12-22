import { useState } from 'react'
import { send, useLedger } from '../db/useLedger'
import { useDetailId } from '../hooks/useTab'
import { formatGhs } from '../lib/money'
import type { Contact, Entry } from '../db/ledger'
import { LABELS } from '../lib/labels'

function balance(c: Contact) {
  const lines = []
  if (c.theyOwe) lines.push(c.theyOwe > 0 ? `Owes you ${formatGhs(c.theyOwe)}` : `Paid ahead ${formatGhs(-c.theyOwe)}`)
  if (c.youOwe) lines.push(c.youOwe > 0 ? `You owe ${formatGhs(c.youOwe)}` : `You paid ahead ${formatGhs(-c.youOwe)}`)
  return lines.join(' · ') || 'Settled'
}

function Row({ entry }: { entry: Entry }) {
  const [voiding, setVoiding] = useState(false)
  const [reason, setReason] = useState('')
  return (
    <li className="border-b border-rule py-3">
      <div className={entry.is_voided ? 'text-muted line-through' : ''}>
        <span className="flex justify-between">
          <span>{LABELS[entry.direction]}</span>
          <strong>{formatGhs(entry.amount_pesewas)}</strong>
        </span>
        <span className="block text-sm text-muted">
          {new Date(entry.occurred_at).toLocaleDateString('en-GB')}
          {entry.note && ` · ${entry.note}`}
          {entry.promised_due_date && ` · due ${entry.promised_due_date}`}
        </span>
      </div>
      {entry.is_voided ? (
        <span className="text-sm">Voided: {entry.void_reason}</span>
      ) : voiding ? (
        <span className="mt-2 flex gap-2">
          <input aria-label="Reason" placeholder="Reason" value={reason}
            onChange={(e) => setReason(e.target.value)} className="min-w-0 flex-1 border border-rule p-2" />
          <button type="button" disabled={!reason.trim()} className="border border-margin px-3 disabled:opacity-40"
            onClick={() => send({ op: 'void', entryId: entry.id, reason: reason.trim() })}>
            Confirm
          </button>
          <button type="button" onClick={() => setVoiding(false)}>Cancel</button>
        </span>
      ) : (
        <button type="button" onClick={() => setVoiding(true)} className="py-2 text-sm underline">Void</button>
      )}
    </li>
  )
}

export function Ledger() {
  const { contacts = [], entries = [] } = useLedger()
  const id = useDetailId()
  const contact = contacts.find((c) => c.id === id)

  if (contact) {
    return (
      <>
        <a href="#ledger" className="underline">Back</a>
        <h2 className="mt-2 text-2xl font-bold">{contact.name}</h2>
        <p className="text-muted">{contact.phone}</p>
        <p className="my-2 font-bold">{balance(contact)}</p>
        <ul>{entries.filter((e) => e.contact_id === id).map((e) => <Row key={e.id} entry={e} />)}</ul>
      </>
    )
  }
  return (
    <>
      <h2 className="text-2xl font-bold">Ledger</h2>
      {contacts.length === 0 && <p className="mt-2 text-muted">No one yet. Use + Add to record credit.</p>}
      <ul>
        {contacts.map((c) => (
          <li key={c.id} className="border-b border-rule">
            <a href={`#ledger/${c.id}`} className="block py-3">
              <strong className="block">{c.name}</strong>
              <span className="text-sm text-muted">{balance(c)}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
