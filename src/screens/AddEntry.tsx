import { useState, type FormEvent } from 'react'
import { send, useLedger } from '../db/useLedger'
import type { Direction } from '../db/ledger'
import { parseGhsToPesewas } from '../lib/money'
import { LABELS } from '../lib/labels'

const field = 'mt-1 block w-full border border-rule bg-white p-3'

export function AddEntry() {
  const { contacts = [] } = useLedger()
  const [contactId, setContactId] = useState('')
  const [message, setMessage] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (key: string) => String(data.get(key) ?? '').trim()
    const pesewas = parseGhsToPesewas(text('amount'))
    if (!pesewas) return setMessage('Enter an amount above zero, such as 12.50')
    if (!contactId && !text('name')) return setMessage('Enter a name')
    try {
      await send({
        op: 'entry', contactId, pesewas, name: text('name'), phone: text('phone'),
        direction: text('direction') as Direction, note: text('note'), due: text('due'),
      })
      form.reset()
      setContactId('')
      setMessage('Saved')
    } catch (error) {
      setMessage(`Not saved. ${String(error)}`)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <h2 className="text-2xl font-bold">Add an entry</h2>
      <label className="block">What happened
        <select name="direction" className={field}>
          {Object.entries(LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label className="block">Who
        <select value={contactId} onChange={(e) => setContactId(e.target.value)} className={field}>
          <option value="">New person</option>
          {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {!contactId && (
        <>
          <label className="block">Name<input name="name" className={field} /></label>
          <label className="block">Phone (optional)<input name="phone" type="tel" className={field} /></label>
        </>
      )}
      <label className="block">Amount (GHS)<input name="amount" inputMode="decimal" className={field} /></label>
      <label className="block">Note (optional)<input name="note" className={field} /></label>
      <label className="block">Promised pay date (optional)<input name="due" type="date" className={field} /></label>
      <button className="w-full bg-ink p-4 font-bold text-white">Save entry</button>
      <p role="alert">{message}</p>
    </form>
  )
}
