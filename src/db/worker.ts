// SQLite runs in a worker because browser file storage (OPFS) needs one.
import sqlite3InitModule from '@sqlite.org/sqlite-wasm'
import { addSampleData, migrate, totals } from './ledger'

async function open() {
  const sqlite3 = await sqlite3InitModule()
  const pool = await sqlite3.installOpfsSAHPoolVfs({})
  const db = new pool.OpfsSAHPoolDb('/credit-book.db')
  migrate(db)
  return db
}

const ready = open()

self.onmessage = async (event: MessageEvent<'totals' | 'sample'>) => {
  try {
    const db = await ready
    if (event.data === 'sample') addSampleData(db)
    self.postMessage({ totals: totals(db) })
  } catch (error) {
    self.postMessage({ error: String(error) })
  }
}
