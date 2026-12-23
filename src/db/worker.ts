// SQLite runs in a worker because browser file storage (OPFS) needs one.
import sqlite3InitModule from '@sqlite.org/sqlite-wasm'
import * as ledger from './ledger'
import { merge, pendingRows, type Rows } from '../sync/merge'

async function open() {
  const sqlite3 = await sqlite3InitModule()
  const pool = await sqlite3.installOpfsSAHPoolVfs({})
  const db = new pool.OpfsSAHPoolDb('/credit-book.db')
  ledger.migrate(db)
  return db
}

const ready = open()

export type Request =
  | { op: 'load' | 'sample' }
  | { op: 'pending'; userId: string }
  | { op: 'merge'; sent: Rows; remote: Rows }
  | { op: 'entry'; contactId: string; name: string; phone: string; direction: ledger.Direction
      pesewas: number; note: string; due: string; channel: string }
  | { op: 'limit'; contactId: string; pesewas: number | null }
  | { op: 'void'; entryId: string; reason: string }

self.onmessage = async ({ data }: MessageEvent<Request & { id: number }>) => {
  try {
    const db = await ready
    const result = data.op === 'pending' ? pendingRows(db, data.userId) : undefined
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
    self.postMessage({ id: data.id, snapshot: ledger.snapshot(db), result })
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) })
  }
}
