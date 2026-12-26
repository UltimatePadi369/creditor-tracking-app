// The local half of sync. Pending rows go up; everything on the server comes down.
import type { Database } from '@sqlite.org/sqlite-wasm'

export type Row = Record<string, string | number | null>
export type Rows = { contacts: Row[]; transactions: Row[] }

const COLUMNS = {
  contacts: ['id', 'type', 'name', 'phone', 'notes', 'credit_limit_pesewas', 'created_at', 'updated_at', 'deleted_at'],
  transactions: ['id', 'client_uuid', 'contact_id', 'direction', 'amount_pesewas', 'channel', 'note',
    'promised_due_date', 'is_voided', 'void_reason', 'occurred_at', 'created_at', 'updated_at'],
}
const TIMES = ['created_at', 'updated_at', 'deleted_at', 'occurred_at']

/** Returns unsent rows, after making sure this phone's records belong to this account. */
export function pendingRows(db: Database, userId: string): Rows {
  const owner = db.selectValue("SELECT value FROM sync_state WHERE key = 'owner'")
  if (owner && owner !== userId) {
    throw new Error('These records belong to a different account. Sign in with that account.')
  }
  db.exec({ sql: "INSERT OR IGNORE INTO sync_state VALUES ('owner', ?)", bind: [userId] })
  const pick = (table: keyof typeof COLUMNS) =>
    db.selectObjects(`SELECT ${COLUMNS[table]} FROM ${table} WHERE sync_status = 'pending'`) as Row[]
  return { contacts: pick('contacts'), transactions: pick('transactions') }
}

export function merge(db: Database, sent: Rows, remote: Rows) {
  db.transaction(() => {
    for (const table of ['contacts', 'transactions'] as const) {
      const columns = COLUMNS[table]
      // Matching updated_at keeps a row pending if it changed while being sent.
      for (const row of sent[table]) {
        db.exec({
          sql: `UPDATE ${table} SET sync_status = 'synced' WHERE id = ? AND updated_at = ?`,
          bind: [row.id, row.updated_at],
        })
      }
      // An entry only ever changes by being voided; a contact takes the server's copy.
      const update = table === 'contacts'
        ? `${columns.slice(1).map((c) => `${c} = excluded.${c}`)} WHERE contacts.sync_status <> 'pending'`
        : `is_voided = 1, void_reason = excluded.void_reason, updated_at = excluded.updated_at,
           sync_status = 'synced' WHERE excluded.is_voided = 1`
      for (const row of remote[table]) {
        const values = columns.map((c) => {
          const value = row[c] ?? null
          if (c === 'is_voided') return Number(value)
          return value && TIMES.includes(c) ? new Date(value).toISOString() : value
        })
        db.exec({
          sql: `INSERT INTO ${table} (${columns}, business_id, sync_status)
                VALUES (${columns.map(() => '?')}, 'local', 'synced')
                ON CONFLICT(id) DO UPDATE SET ${update}`,
          bind: values,
        })
      }
    }
  })
}

/** Chooses what may be written to the cloud, so an old backup cannot undo newer work. */
export function toUpload(sent: Rows, cloudContacts: Row[]) {
  const time = (row: Row) => Date.parse(String(row.updated_at))
  const cloud = new Map(cloudContacts.map((c) => [c.id, time(c)]))
  return {
    // A contact that is newer in the cloud is left alone, and then downloaded.
    contacts: sent.contacts.filter((c) => !((cloud.get(c.id) ?? 0) > time(c))),
    // Only added if missing: the cloud copy may already be voided.
    added: sent.transactions.filter((t) => !t.is_voided),
    voided: sent.transactions.filter((t) => t.is_voided),
  }
}
