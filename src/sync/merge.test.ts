// @vitest-environment node
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm'
import { describe, expect, it } from 'vitest'
import { addContact, addEntry, migrate, snapshot, voidEntry } from '../db/ledger'
import { merge, pendingRows, type Rows } from './merge'

async function phone() {
  const sqlite3 = await sqlite3InitModule()
  const db = new sqlite3.oo1.DB(':memory:')
  migrate(db)
  return db
}

const server: Rows = { contacts: [], transactions: [] }
function sync(db: Database) {
  const sent = pendingRows(db, 'user-1')
  for (const table of ['contacts', 'transactions'] as const) {
    for (const row of sent[table]) {
      server[table] = [...server[table].filter((r) => r.id !== row.id), row]
    }
  }
  merge(db, sent, server)
}

describe('sync', () => {
  it('copies records to a second phone and carries a void back', async () => {
    const a = await phone()
    const b = await phone()
    const id = addEntry(a, addContact(a, 'Esi', 'customer'), 'credit_given', 500)
    sync(a)
    sync(b)
    expect(snapshot(b).totals.owedToYou).toBe(500)
    voidEntry(b, id, 'mistake')
    sync(b)
    sync(a)
    expect(snapshot(a).totals.owedToYou).toBe(0)
    expect(pendingRows(a, 'user-1')).toEqual({ contacts: [], transactions: [] })
  })
  it('refuses to send records to a different account', async () => {
    const db = await phone()
    pendingRows(db, 'user-1')
    expect(() => pendingRows(db, 'user-2')).toThrow('different account')
  })
})
