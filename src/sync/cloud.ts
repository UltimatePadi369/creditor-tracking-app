import { createClient } from '@supabase/supabase-js'
import { send } from '../db/useLedger'
import type { Row, Rows } from './merge'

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

async function run() {
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user) return false
  const sent = (await send({ op: 'pending', userId: user.id })) as Rows
  // Contacts first, because entries refer to them.
  for (const table of ['contacts', 'transactions'] as const) {
    if (sent[table].length === 0) continue
    const rows = sent[table].map((row) => ({
      ...row,
      user_id: user.id,
      ...(table === 'transactions' && { is_voided: Boolean(row.is_voided) }),
    }))
    const { error } = await supabase.from(table).upsert(rows, { onConflict: 'user_id,id' })
    if (error) throw new Error(error.message)
  }
  const remote = { contacts: await fetchAll('contacts'), transactions: await fetchAll('transactions') }
  await send({ op: 'merge', sent, remote })
  localStorage.setItem('last-synced', new Date().toISOString())
  return true
}

let running: Promise<boolean> | undefined
/** Only one sync runs at a time. Resolves false when nobody is signed in. */
export const syncNow = () => (running ??= run().finally(() => (running = undefined)))
