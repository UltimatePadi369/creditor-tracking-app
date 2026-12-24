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
    expect(restore(b, file.contacts, file.entries)).toBe(3)
    expect(restore(b, file.contacts, file.entries)).toBe(0)
    expect(snapshot(b).totals).toEqual(snapshot(a).totals)
  })
})
