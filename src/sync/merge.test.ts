// @vitest-environment node
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm'
import { describe, expect, it } from 'vitest'
import { addContact, addEntry, migrate, snapshot, voidEntry } from '../db/ledger'
import { merge, pendingRows, toUpload, type Rows } from './merge'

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

describe('toUpload', () => {
  it('cannot un-void an entry or replace a newer contact', () => {
    const sent = {
      contacts: [{ id: 'c', updated_at: '2026-12-01T00:00:00.000Z' }],
      transactions: [{ id: 'a', is_voided: 0 }, { id: 'b', is_voided: 1 }],
    }
    const upload = toUpload(sent, [{ id: 'c', updated_at: '2026-12-02T00:00:00+00:00' }])
    expect(upload.contacts).toEqual([])
    expect(upload.added.map((t) => t.id)).toEqual(['a'])
    expect(upload.voided.map((t) => t.id)).toEqual(['b'])
  })
})
