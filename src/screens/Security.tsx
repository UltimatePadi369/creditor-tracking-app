import { useState, type ChangeEvent, type FormEvent } from 'react'
import { send } from '../db/useLedger'
import { validateBackup } from '../lib/backup'
import { hasPin, removePin, setPin } from '../lib/pin'

export function PinSettings() {
  const [on, setOn] = useState(hasPin)
  const [message, setMessage] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const pin = String(new FormData(form).get('pin'))
    if (!/^\d{4}$/.test(pin)) return setMessage('Use exactly 4 digits')
    await setPin(pin)
    form.reset()
    setOn(true)
    setMessage('PIN saved. Remember it.')
  }

  return (
    <section className="card my-4">
      <h2 className="text-2xl font-bold">PIN lock</h2>
      <p className="text-sm text-muted">The PIN locks the screen. It does not encrypt your records.</p>
      <form onSubmit={save} className="mt-2 flex gap-2">
        <input name="pin" type="password" inputMode="numeric" maxLength={4} aria-label="New PIN"
          placeholder={on ? 'New PIN' : '4 digits'} className="w-28 border border-rule bg-white p-3" />
        <button className="border border-ink px-4">{on ? 'Change' : 'Turn on'}</button>
        {on && (
          <button type="button" className="underline" onClick={() => { removePin(); setOn(false); setMessage('PIN off') }}>
            Turn off
          </button>
        )}
      </form>
      <p role="status">{message}</p>
    </section>
  )
}

export function Restore() {
  const [message, setMessage] = useState('')

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const { contacts, entries } = validateBackup(JSON.parse(await file.text()))
      const result = await send({ op: 'restore', contacts, entries }) as { added: number; voided: number }
      setMessage(`Restored ${result.added} missing entries and applied ${result.voided} voids.`)
    } catch {
      setMessage('Nothing was restored. The backup is invalid, unsupported, or conflicts with an existing entry. Choose a valid Credit Book backup (.json).')
    }
    input.value = ''
  }

  return (
    <section className="mt-6">
      <label className="block font-bold">Restore from a backup
        <input type="file" accept=".json,application/json" onChange={restore} className="mt-2 block w-full font-normal" />
      </label>
      <p className="text-sm text-muted">Adds missing records and applies voids from the backup. It never rewrites amounts, unvoids entries, or removes records. Back up this phone first.</p>
      <p role="status">{message}</p>
    </section>
  )
}
