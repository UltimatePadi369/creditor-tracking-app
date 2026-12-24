import { t } from '../lib/i18n'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { checkPin, hasPin, removePin } from '../lib/pin'

const field = 'mt-1 block w-full border border-rule bg-white p-3'

export function Lock({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState(hasPin)
  const [forgot, setForgot] = useState(false)
  const [message, setMessage] = useState('')
  const [wrong, setWrong] = useState(0)
  const [waiting, setWaiting] = useState(false)

  // Locks again after a minute away, so a quick trip to WhatsApp does not.
  useEffect(() => {
    let hiddenAt = 0
    function onChange() {
      if (document.hidden) hiddenAt = Date.now()
      else if (hasPin() && hiddenAt && Date.now() - hiddenAt > 60_000) setLocked(true)
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])

  if (!locked) return children

  function open() {
    setLocked(false)
    setForgot(false)
    setWrong(0)
    setMessage('')
  }

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const value = String(new FormData(form).get('secret'))
    form.reset()
    if (forgot) {
      const { supabase } = await import('../sync/cloud')
      const { data } = await supabase.auth.getSession()
      const email = data.session?.user.email
      if (!email) return setMessage('This phone is not signed in to cloud backup, so the PIN cannot be reset.')
      const { error } = await supabase.auth.signInWithPassword({ email, password: value })
      if (error) return setMessage(error.message)
      removePin()
      return open()
    }
    if (await checkPin(value)) return open()
    setMessage(t('Wrong PIN'))
    setWrong(wrong + 1)
    if ((wrong + 1) % 5 === 0) {
      setMessage('Too many tries. Wait 30 seconds.')
      setWaiting(true)
      setTimeout(() => setWaiting(false), 30_000)
    }
  }

  return (
    <form onSubmit={unlock} className="mx-auto max-w-xs space-y-4 p-6">
      <h1 className="text-2xl font-bold">Credit Book is locked</h1>
      <label className="block">{forgot ? 'Cloud backup password' : 'PIN'}
        <input key={String(forgot)} name="secret" type="password" required className={field}
          inputMode={forgot ? 'text' : 'numeric'} />
      </label>
      <button disabled={waiting} className="w-full bg-ink p-3 text-white disabled:opacity-40">Unlock</button>
      <button type="button" className="underline" onClick={() => { setForgot(!forgot); setMessage('') }}>
        {forgot ? 'Use PIN' : 'Forgot PIN?'}
      </button>
      <p role="alert">{message}</p>
    </form>
  )
}
