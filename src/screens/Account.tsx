import { useEffect, useState, type FormEvent } from 'react'
import { supabase, syncNow } from '../sync/cloud'
import { useBackupStatus } from '../sync/status'

const field = 'mt-1 block w-full border border-rule bg-white p-3'

export function Account() {
  const [email, setEmail] = useState<string>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const backup = useBackupStatus()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setEmail(session?.user.email))
    return () => data.subscription.unsubscribe()
  }, [])

  async function sync() {
    setMessage('')
    // The result, including any error, is shown from the shared backup status.
    await syncNow().catch(() => {})
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const login = { email: String(data.get('email')), password: String(data.get('password')) }
    const creating = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'create'
    setBusy(true)
    const result = creating
      ? await supabase.auth.signUp({ ...login, options: { emailRedirectTo: location.href.split('#')[0] } })
      : await supabase.auth.signInWithPassword(login)
    setBusy(false)
    if (result.error) return setMessage(result.error.message)
    if (!result.data.session) return setMessage('Open the link we emailed you, then sign in.')
    await sync()
  }

  const last = localStorage.getItem('last-synced')

  return (
    <section className="card mb-4">
      <h2 className="text-2xl font-bold">Cloud backup</h2>
      {email ? (
        <>
          <p className="mt-2">Signed in as {email}</p>
          <p className="text-sm text-muted">Last synced: {last ? new Date(last).toLocaleString('en-GB') : 'never'}</p>
          <div className="mt-3 flex gap-4">
            <button type="button" disabled={backup.state === 'syncing'} onClick={sync} className="bg-ink px-4 py-3 text-white">
              {backup.state === 'syncing' ? 'Backing up…' : backup.state === 'failed' ? 'Retry backup' : 'Sync now'}
            </button>
            <button type="button" onClick={() => supabase.auth.signOut()} className="underline">Sign out</button>
          </div>
          <p className="mt-2 text-sm text-muted">Signing out leaves the records on this phone.</p>
        </>
      ) : (
        <form onSubmit={submit} className="mt-2 space-y-3">
          <label className="block">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
          <label className="block">Password<input name="password" type="password" required minLength={8} autoComplete="current-password" className={field} /></label>
          <div className="flex gap-2">
            <button disabled={busy} value="signin" className="flex-1 bg-ink p-3 text-white">Sign in</button>
            <button disabled={busy} value="create" className="flex-1 border border-ink p-3">Create account</button>
          </div>
        </form>
      )}
      <p role="status" className="mt-2">
        {message || (backup.state === 'done' ? 'Synced'
          : backup.state === 'failed' ? `Not backed up. Your records are still on this phone. ${backup.error}` : '')}
      </p>
    </section>
  )
}
