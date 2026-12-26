import { createClient } from '@supabase/supabase-js'
import { send } from '../db/useLedger'
import { toUpload, type Row, type Rows } from './merge'
import { setBackupStatus } from './status'

// Both values are public by design. Row level security protects the data.
export const supabase = createClient(
  'https://vtkgclakwlleyqfrzxvb.supabase.co',
  'sb_publishable_-wY1UdWT_ceA5OQTTjR1JQ_v2BLL2GY',
)

async function fetchAll(table: string) {
  const rows: Row[] = []
  for (;;) {
    const { data, error } = await supabase.from(table).select('*').order('id').range(rows.length, rows.length + 999)
    if (error) throw new Error(error.message)
    if (data.length === 0) return rows
    rows.push(...data)
  }
}

async function push(table: 'contacts' | 'transactions', list: Row[], userId: string, onlyNew = false) {
  if (list.length === 0) return
  const rows = list.map((row) => ({
    ...row,
    user_id: userId,
    ...(table === 'transactions' && { is_voided: Boolean(row.is_voided) }),
  }))
  const { error } = await supabase.from(table).upsert(rows, { onConflict: 'user_id,id', ignoreDuplicates: onlyNew })
  if (error) throw new Error(error.message)
}

async function run() {
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user) return false
  setBackupStatus({ state: 'syncing' })
  const sent = (await send({ op: 'pending', userId: user.id })) as Rows
  const upload = toUpload(sent, sent.contacts.length ? await fetchAll('contacts') : [])
  // Contacts first, because entries refer to them.
  await push('contacts', upload.contacts, user.id)
  await push('transactions', upload.added, user.id, true)
  await push('transactions', upload.voided, user.id)
  const remote = { contacts: await fetchAll('contacts'), transactions: await fetchAll('transactions') }
  await send({ op: 'merge', sent, remote })
  localStorage.setItem('last-synced', new Date().toISOString())
  return true
}

let running: Promise<boolean> | undefined
let again = false

async function runAll() {
  try {
    let signedIn: boolean
    do {
      again = false
      signedIn = await run()
    } while (again && signedIn)
    setBackupStatus({ state: signedIn ? 'done' : 'idle' })
    return signedIn
  } catch (error) {
    setBackupStatus({ state: 'failed', error: (error as Error).message })
    throw error
  }
}

/** One sync runs at a time; a request made meanwhile runs one more. False when signed out. */
export function syncNow() {
  if (running) again = true
  return (running ??= runAll().finally(() => (running = undefined)))
}
