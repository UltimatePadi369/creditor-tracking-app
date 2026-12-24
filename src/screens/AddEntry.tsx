import { t } from '../lib/i18n'
import { useRef, useState, type FormEvent } from 'react'
import { useDetailId } from '../hooks/useTab'
import { send, useLedger } from '../db/useLedger'
import type { Direction } from '../db/ledger'
import { parseGhsToPesewas } from '../lib/money'
import { LABELS } from '../lib/labels'

const field = 'mt-1 block w-full border border-rule bg-white p-3'

export function AddEntry() {
  const { contacts = [] } = useLedger()
  const preset = useDetailId() // set by 'Record payment'
  const [contactId, setContactId] = useState(preset ?? '')
  const [direction, setDirection] = useState<Direction>(preset ? 'payment_received' : 'credit_given')
  const [message, setMessage] = useState('')
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (key: string) => String(data.get(key) ?? '').trim()
    const pesewas = parseGhsToPesewas(text('amount'))
    if (!pesewas) return setMessage('Enter an amount above zero, such as 12.50')
    if (!contactId && !text('name')) return setMessage('Enter a name')
    saving.current = true
    setBusy(true)
    setMessage('Saving…')
    try {
      await send({
        op: 'entry', contactId, pesewas, name: text('name'), phone: text('phone'),
        direction, note: text('note'), due: text('due'), channel: text('channel'),
      })
      form.reset()
      setContactId('')
      setMessage(t('Saved'))
    } catch (error) {
      setMessage(`Not saved. ${String(error)}`)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} aria-busy={busy} className="space-y-4">
      <h2 className="text-2xl font-bold">Add an entry</h2>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">What happened</legend>
        {Object.entries(LABELS).map(([value, label]) => (
          <label key={value}
            className="flex min-h-16 items-center justify-center rounded-lg border border-ink bg-white p-2 text-center font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-margin">
            <input type="radio" name="direction" value={value} checked={direction === value}
              onChange={() => setDirection(value as Direction)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="block">{t('Who')}
        <select value={contactId} onChange={(e) => setContactId(e.target.value)} className={field}>
          <option value="">{t('New person')}</option>
          {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {!contactId && (
        <>
          <label className="block">{t('Name')}<input name="name" className={field} /></label>
          <label className="block">{t('Phone (optional)')}<input name="phone" type="tel" className={field} /></label>
        </>
      )}
      <label className="block">{t('Amount (GHS)')}<input name="amount" inputMode="decimal" placeholder="0.00" className={`${field} text-3xl font-bold`} /></label>
      {direction.startsWith('payment') && (
        <label className="block">Paid by
          <select name="channel" className={field}>
            <option value="cash">{t('Cash')}</option>
            <option value="momo">MoMo</option>
            <option value="bank">Bank</option>
          </select>
        </label>
      )}
      <label className="block">{t('Note (optional)')}<input name="note" className={field} /></label>
      <label className="block">{t('Promised pay date (optional)')}<input name="due" type="date" className={field} /></label>
      <button disabled={busy} className="w-full bg-ink p-4 font-bold text-white disabled:opacity-50">{busy ? 'Saving…' : t('Save entry')}</button>
      <p role="alert">{message}</p>
    </form>
  )
}
