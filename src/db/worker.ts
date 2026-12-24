// SQLite runs in a worker because browser file storage (OPFS) needs one.
import sqlite3InitModule from '@sqlite.org/sqlite-wasm'
import * as ledger from './ledger'
import type { BackupContact, BackupEntry } from '../lib/backup'
import { merge, pendingRows, type Rows } from '../sync/merge'

type Sqlite = Awaited<ReturnType<typeof sqlite3InitModule>>
type Pool = Awaited<ReturnType<Sqlite['installOpfsSAHPoolVfs']>>

const loading = sqlite3InitModule()
// Lets a failed first open be retried. The library supports this; its types omit it.
const OPTIONS = { initialCapacity: 6, forceReinitIfPreviouslyFailed: true }
let pool: Pool | undefined

// Only one window can hold the database file, so each request takes its turn:
// lock, open, work, close and let go. The installed app and a browser tab can then share it.
function withDatabase<T>(work: (db: InstanceType<Pool['OpfsSAHPoolDb']>) => T) {
  return navigator.locks.request('credit-book-db', async () => {
    const sqlite3 = await loading
    if (pool) await pool.unpauseVfs()
    else pool = await sqlite3.installOpfsSAHPoolVfs(OPTIONS)
    try {
      const db = new pool.OpfsSAHPoolDb('/credit-book.db')
      try {
        ledger.migrate(db)
        return work(db)
      } finally {
        db.close()
      }
    } finally {
      pool.pauseVfs()
    }
  })
}

export type Request =
  | { op: 'load' | 'sample' | 'backup' }
  | { op: 'restore'; contacts: BackupContact[]; entries: BackupEntry[] }
  | { op: 'pending'; userId: string }
  | { op: 'merge'; sent: Rows; remote: Rows }
  | { op: 'entry'; contactId: string; name: string; phone: string; direction: ledger.Direction
      pesewas: number; note: string; due: string; channel: string }
  | { op: 'limit'; contactId: string; pesewas: number | null }
  | { op: 'void'; entryId: string; reason: string }

self.onmessage = async ({ data }: MessageEvent<Request & { id: number }>) => {
  try {
    const reply = await withDatabase((db) => {
        const result =
        data.op === 'pending' ? pendingRows(db, data.userId)
        : data.op === 'backup' ? ledger.exportBackup(db)
        : data.op === 'restore' ? ledger.restore(db, data.contacts, data.entries)
        : undefined
        if (data.op === 'merge') merge(db, data.sent, data.remote)
        if (data.op === 'sample') ledger.addSampleData(db)
        if (data.op === 'void') ledger.voidEntry(db, data.entryId, data.reason)
        if (data.op === 'limit') ledger.setLimit(db, data.contactId, data.pesewas)
        if (data.op === 'entry') {
          // One transaction, so a failed entry never leaves an empty contact behind.
          db.transaction(() => {
            const supplier = data.direction === 'credit_taken' || data.direction === 'payment_made'
            const contactId = data.contactId ||
              ledger.addContact(db, data.name, supplier ? 'supplier' : 'customer', data.phone)
            ledger.addEntry(db, contactId, data.direction, data.pesewas, data.note, data.due, data.channel)
          })
        }
      return { snapshot: ledger.snapshot(db), result }
    })
    self.postMessage({ id: data.id, ...reply })
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) })
  }
}
