import { t } from '../lib/i18n'
import { useState } from 'react'
import { send, useLedger } from '../db/useLedger'
import { useDetailId } from '../hooks/useTab'
import { formatGhs } from '../lib/money'
import type { Contact, Entry } from '../db/ledger'
import { Preview } from './Preview'
import { whatsappLink } from '../lib/whatsapp'
import { parseGhsToPesewas } from '../lib/money'
import { LABELS } from '../lib/labels'

function balance(c: Contact) {
  const lines = []
  if (c.theyOwe) lines.push(c.theyOwe > 0 ? `Owes you ${formatGhs(c.theyOwe)}` : `Paid ahead ${formatGhs(-c.theyOwe)}`)
  if (c.youOwe) lines.push(c.youOwe > 0 ? `You owe ${formatGhs(c.youOwe)}` : `You paid ahead ${formatGhs(-c.youOwe)}`)
  return lines.join(' · ') || t('Settled')
}

function Limit({ contact }: { contact: Contact }) {
  const saved = contact.credit_limit_pesewas
  const [value, setValue] = useState(saved ? (saved / 100).toFixed(2) : '')
  const [message, setMessage] = useState('')
  function save() {
    const pesewas = value.trim() ? parseGhsToPesewas(value) : null
    if (value.trim() && !pesewas) return setMessage('Enter an amount above zero, or leave it empty')
    send({ op: 'limit', contactId: contact.id, pesewas }).then(
      () => setMessage('Saved'), () => setMessage('Not saved'))
  }
  return (
    <div className="my-3">
      <label className="text-sm">Credit limit (GHS)
        <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)}
          className="ml-2 w-28 border border-rule p-2" />
      </label>
      <button type="button" onClick={save} className="chip ml-2">Save</button>
      <p role="alert" className="text-sm">{message}</p>
    </div>
  )
}

function Row({ entry, contact }: { entry: Entry; contact: Contact }) {
  const paid = entry.direction === 'payment_received'
  const confirm = paid || entry.direction === 'credit_given'
  const [voiding, setVoiding] = useState(false)
  const [preview, setPreview] = useState(false)
  const [reason, setReason] = useState('')
  return (
    <li className="card mt-3">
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
        <span className="flex flex-wrap gap-2 pt-3">
          {confirm && (
            <a className="chip chip-main" target="_blank" rel="noreferrer" href={whatsappLink(contact.phone,
              t(paid ? 'Hello {name}, we received your payment of {amount}. Thank you.'
                : 'Hello {name}, we recorded credit of {amount}. Thank you.',
                { name: contact.name, amount: formatGhs(entry.amount_pesewas) }))}>
              Send confirmation
            </a>
          )}
          <button type="button" onClick={() => setPreview(true)} className="chip">Receipt</button>
          <button type="button" onClick={() => setVoiding(true)} className="chip !border-margin text-margin">{t('Void')}</button>
        </span>
      )}
      {preview && <Preview kind="Receipt" contact={contact} entries={[entry]} onClose={() => setPreview(false)} />}
    </li>
  )
}

export function Ledger() {
  const { contacts = [], entries = [] } = useLedger()
  const id = useDetailId()
  const contact = contacts.find((c) => c.id === id)
  const [statement, setStatement] = useState(false)
  const [search, setSearch] = useState('')
  const found = contacts.filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(search.trim().toLowerCase()))

  if (contact) {
    return (
      <>
        <a href="#ledger" className="chip">← Back</a>
        <h2 className="mt-2 text-2xl font-bold">{contact.name}</h2>
        <p className="text-muted">{contact.phone}</p>
        <p className="my-2 font-bold">{balance(contact)}</p>
        <button type="button" className="border border-ink px-4 py-2"
          onClick={() => setStatement(true)}>
          Statement
        </button>
        <Limit key={contact.id} contact={contact} />
        {statement && (
          <Preview kind="Statement" contact={contact} onClose={() => setStatement(false)}
            entries={entries.filter((e) => e.contact_id === id)} />
        )}
        <ul>{entries.filter((e) => e.contact_id === id).map((e) => <Row key={e.id} entry={e} contact={contact} />)}</ul>
      </>
    )
  }
  return (
    <>
      <h2 className="text-2xl font-bold">Ledger</h2>
      {contacts.length === 0 && <p className="mt-2 text-muted">No one yet. Use + Add to record credit.</p>}
      {contacts.length > 0 && (
        <input type="search" aria-label="Search by name or phone" placeholder="Search by name or phone"
          value={search} onChange={(e) => setSearch(e.target.value)}
          className="mt-3 w-full border border-rule bg-white p-3" />
      )}
      {search && found.length === 0 && <p className="mt-3 text-muted">No one matches that search.</p>}
      <ul>
        {found.map((c) => (
          <li key={c.id} className="mt-3">
            <a href={`#ledger/${c.id}`} className="card flex items-center gap-3">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">
                {Array.from(c.name)[0]?.toUpperCase()}
              </span>
              <span>
                <strong className="block">{c.name}</strong>
                <span className="text-sm text-muted">{balance(c)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
