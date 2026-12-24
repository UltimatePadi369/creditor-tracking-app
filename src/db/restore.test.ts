// @vitest-environment node
import sqlite3InitModule from '@sqlite.org/sqlite-wasm'
import { describe, expect, it } from 'vitest'
import { addSampleData, migrate, restore, snapshot } from './ledger'

describe('restore', () => {
  it('rebuilds an empty phone from a backup file and never duplicates', async () => {
    const sqlite3 = await sqlite3InitModule()
    const [a, b] = [new sqlite3.oo1.DB(':memory:'), new sqlite3.oo1.DB(':memory:')]
    migrate(a)
    migrate(b)
    addSampleData(a)
    const file = JSON.parse(JSON.stringify(snapshot(a)))
    expect(restore(b, file.contacts, file.entries)).toEqual({ added: 3, voided: 0 })
    expect(restore(b, file.contacts, file.entries)).toEqual({ added: 0, voided: 0 })
    expect(snapshot(b).totals).toEqual(snapshot(a).totals)
  })
})

describe('backup safety', () => {
  async function database() {
    const sqlite3 = await sqlite3InitModule()
    const db = new sqlite3.oo1.DB(':memory:')
    migrate(db)
    return db
  }
  it('preserves notes, original timestamps and archived contacts', async () => {
    const { exportBackup } = await import('./ledger')
    const a = await database(), b = await database()
    addSampleData(a)
    a.exec("UPDATE contacts SET notes = 'Deliver Fridays', created_at = '2026-01-01T00:00:00.000Z', deleted_at = '2026-12-01T00:00:00.000Z'")
    const backup = exportBackup(a)
    restore(b, backup.contacts, backup.entries)
    expect(exportBackup(b).contacts).toEqual(backup.contacts)
    expect(exportBackup(b).entries).toEqual(backup.entries)
    a.close(); b.close()
  })
  it('applies a restored void but never unvoids an existing entry', async () => {
    const { exportBackup, voidEntry } = await import('./ledger')
    const a = await database(), b = await database()
    addSampleData(a)
    const original = exportBackup(a)
    restore(b, original.contacts, original.entries)
    voidEntry(a, original.entries[0].id, 'Duplicate')
    const corrected = exportBackup(a)
    expect(restore(b, corrected.contacts, corrected.entries)).toEqual({ added: 0, voided: 1 })
    expect(restore(b, original.contacts, original.entries)).toEqual({ added: 0, voided: 0 })
    expect(exportBackup(b).entries.find(e => e.id === original.entries[0].id)?.is_voided).toBe(1)
    a.close(); b.close()
  })
  it('rejects conflicting amounts and rolls back the whole import', async () => {
    const { exportBackup } = await import('./ledger')
    const a = await database(), b = await database()
    addSampleData(a)
    const backup = exportBackup(a)
    restore(b, backup.contacts, backup.entries)
    const before = exportBackup(b)
    backup.contacts.push({ ...backup.contacts[0], id: 'new-contact' })
    backup.entries[0].amount_pesewas++
    expect(() => restore(b, backup.contacts, backup.entries)).toThrow('conflicts')
    expect(exportBackup(b).contacts).toEqual(before.contacts)
    expect(exportBackup(b).entries).toEqual(before.entries)
    a.close(); b.close()
  })
  it('validates malformed backups before writing anything', async () => {
    const { exportBackup } = await import('./ledger')
    const a = await database(), b = await database()
    addSampleData(a)
    const backup = exportBackup(a)
    backup.entries[0].amount_pesewas = -100
    expect(() => restore(b, backup.contacts, backup.entries)).toThrow('Invalid entry')
    expect(exportBackup(b).contacts).toHaveLength(0)
    a.close(); b.close()
  })
})
