// @vitest-environment node
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm'
import { beforeEach, describe, expect, it } from 'vitest'
import { addContact, addEntry, addSampleData, migrate, snapshot, totals, voidEntry } from './ledger'

let db: Database
beforeEach(async () => {
  const sqlite3 = await sqlite3InitModule()
  db = new sqlite3.oo1.DB(':memory:')
  migrate(db)
})

describe('ledger', () => {
  it('keeps what you are owed apart from what you owe', () => {
    addSampleData(db)
    expect(totals(db)).toEqual({ owedToYou: 10000, youOwe: 30000 })
  })
  it('ignores voided entries and refuses to delete or rewrite them', () => {
    const c = addContact(db, 'Esi', 'customer')
    const e = addEntry(db, c, 'credit_given', 500)
    voidEntry(db, e, 'typed twice')
    expect(totals(db).owedToYou).toBe(0)
    expect(() => db.exec('DELETE FROM transactions')).toThrow()
    expect(() => db.exec('UPDATE transactions SET amount_pesewas = 1')).toThrow()
  })
  it("does not let one overpayment hide another customer's debt", () => {
    addEntry(db, addContact(db, 'A', 'customer'), 'payment_received', 900)
    addEntry(db, addContact(db, 'B', 'customer'), 'credit_given', 400)
    expect(totals(db).owedToYou).toBe(400)
  })
  it('rejects zero amounts and can migrate twice', () => {
    migrate(db)
    const c = addContact(db, 'Yaw', 'customer')
    expect(() => addEntry(db, c, 'credit_given', 0)).toThrow()
  })
})

describe('snapshot', () => {
  it('lists balances per contact, shows overpayment as negative and keeps voided rows', () => {
    const c = addContact(db, ' Adwoa ', 'customer', '0240000000')
    addEntry(db, c, 'credit_given', 500, 'rice', '2027-01-05')
    addEntry(db, c, 'payment_received', 800)
    voidEntry(db, addEntry(db, c, 'credit_given', 100), 'mistake')
    const s = snapshot(db)
    expect(s.contacts[0]).toMatchObject({ name: 'Adwoa', theyOwe: -300, youOwe: 0 })
    expect(s.entries).toHaveLength(3)
  })
})
