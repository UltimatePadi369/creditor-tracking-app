// All SQL lives here. It runs on any SQLite handle, so tests can use an in-memory database.
import type { Database } from '@sqlite.org/sqlite-wasm'
import { validateBackup, type Backup, type BackupContact, type BackupEntry } from '../lib/backup'

const MIGRATIONS = [
  `CREATE TABLE contacts (
     id TEXT PRIMARY KEY, business_id TEXT NOT NULL,
     type TEXT NOT NULL CHECK (type IN ('customer','supplier','both')),
     name TEXT NOT NULL CHECK (trim(name) <> ''), phone TEXT, notes TEXT,
     credit_limit_pesewas INTEGER,
     created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT,
     sync_status TEXT NOT NULL DEFAULT 'pending');
   CREATE TABLE transactions (
     id TEXT PRIMARY KEY, client_uuid TEXT NOT NULL UNIQUE, business_id TEXT NOT NULL,
     contact_id TEXT NOT NULL REFERENCES contacts(id),
     direction TEXT NOT NULL CHECK (direction IN
       ('credit_given','payment_received','credit_taken','payment_made')),
     amount_pesewas INTEGER NOT NULL CHECK (typeof(amount_pesewas) = 'integer' AND amount_pesewas > 0),
     channel TEXT CHECK (channel IN ('cash','momo','bank')),
     note TEXT, promised_due_date TEXT,
     is_voided INTEGER NOT NULL DEFAULT 0, void_reason TEXT,
     occurred_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
     sync_status TEXT NOT NULL DEFAULT 'pending');
   CREATE TRIGGER no_delete BEFORE DELETE ON transactions
     BEGIN SELECT RAISE(ABORT, 'transactions are never deleted'); END;
   CREATE TRIGGER no_rewrite BEFORE UPDATE OF amount_pesewas, direction, contact_id, occurred_at
     ON transactions BEGIN SELECT RAISE(ABORT, 'void the entry instead'); END;`,
  'CREATE TABLE sync_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
]

const BUSINESS = 'local' // replaced by the cloud shop id in Step 6

export function migrate(db: Database) {
  db.exec('PRAGMA foreign_keys = ON')
  const version = Number(db.selectValue('PRAGMA user_version'))
  MIGRATIONS.slice(version).forEach((sql, i) => {
    db.transaction(() => {
      db.exec(sql)
      db.exec(`PRAGMA user_version = ${version + i + 1}`)
    })
  })
}

export type ContactType = 'customer' | 'supplier' | 'both'

export function addContact(db: Database, name: string, type: ContactType, phone = '') {
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  db.exec({
    sql: `INSERT INTO contacts (id, business_id, type, name, phone, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?)`,
    bind: [id, BUSINESS, type, name.trim(), phone.trim(), now, now],
  })
  return id
}

export type Direction = 'credit_given' | 'payment_received' | 'credit_taken' | 'payment_made'

export function addEntry(db: Database, contactId: string, direction: Direction, pesewas: number, note = '', due = '', channel = '') {
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  db.exec({
    sql: `INSERT INTO transactions (id, client_uuid, business_id, contact_id, direction,
          amount_pesewas, note, promised_due_date, occurred_at, created_at, updated_at, channel)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    bind: [id, crypto.randomUUID(), BUSINESS, contactId, direction, pesewas, note.trim(), due || null, now, now, now, channel || null],
  })
  return id
}

export function setLimit(db: Database, contactId: string, pesewas: number | null) {
  db.exec({
    sql: `UPDATE contacts SET credit_limit_pesewas = ?, updated_at = ?, sync_status = 'pending'
          WHERE id = ?`,
    bind: [pesewas, new Date().toISOString(), contactId],
  })
}

/** Includes archived contacts and metadata, not just the visible balance snapshot. */
export function exportBackup(db: Database): Backup {
  return {
    format: 'credit-book', version: 1, exported_at: new Date().toISOString(),
    contacts: db.selectObjects('SELECT id, type, name, phone, notes, credit_limit_pesewas, created_at, updated_at, deleted_at FROM contacts ORDER BY id') as BackupContact[],
    entries: db.selectObjects('SELECT id, client_uuid, contact_id, direction, amount_pesewas, channel, note, promised_due_date, is_voided, void_reason, occurred_at, created_at, updated_at FROM transactions ORDER BY occurred_at') as BackupEntry[],
  }
}

/** Adds missing records and carries voids forward, atomically; never rewrites amounts. */
export function restore(db: Database, contacts: BackupContact[], entries: BackupEntry[]) {
  validateBackup({ contacts, entries })
  const now = new Date().toISOString()
  let added = 0, voided = 0
  db.transaction(() => {
    for (const c of contacts) {
      db.exec({
        sql: `INSERT INTO contacts (id, business_id, type, name, phone, notes, credit_limit_pesewas,
              created_at, updated_at, deleted_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
        bind: [c.id, BUSINESS, c.type, c.name, c.phone ?? '', c.notes ?? null, c.credit_limit_pesewas ?? null,
          c.created_at ?? now, c.updated_at ?? now, c.deleted_at ?? null],
      })
    }
    for (const e of entries) {
      const existing = db.selectObjects('SELECT * FROM transactions WHERE id = ? OR client_uuid = ?',
        [e.id, e.client_uuid ?? e.id])[0] as BackupEntry | undefined
      if (existing) {
        if (existing.id !== e.id || existing.contact_id !== e.contact_id || existing.direction !== e.direction ||
            existing.amount_pesewas !== e.amount_pesewas ||
            Date.parse(existing.occurred_at) !== Date.parse(e.occurred_at) ||
            (e.client_uuid != null && existing.client_uuid !== e.client_uuid)) {
          throw new Error('Backup conflicts with an existing financial entry. Nothing was restored.')
        }
        if (e.is_voided && !existing.is_voided) {
          voidEntry(db, e.id, e.void_reason ?? 'Voided in restored backup')
          voided++
        }
        continue
      }
      db.exec({
        sql: `INSERT INTO transactions (id, client_uuid, business_id, contact_id, direction,
              amount_pesewas, channel, note, promised_due_date, is_voided, void_reason,
              occurred_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        bind: [e.id, e.client_uuid ?? e.id, BUSINESS, e.contact_id, e.direction, e.amount_pesewas, e.channel ?? null,
          e.note ?? '', e.promised_due_date ?? null, e.is_voided ? 1 : 0, e.void_reason ?? null,
          e.occurred_at, e.created_at ?? now, e.updated_at ?? now],
      })
      added++
    }
  })
  return { added, voided }
}

export function voidEntry(db: Database, id: string, reason: string) {
  db.exec({
    sql: `UPDATE transactions SET is_voided = 1, void_reason = ?, updated_at = ?,
          sync_status = 'pending' WHERE id = ?`,
    bind: [reason, new Date().toISOString(), id],
  })
}

// Balances are per contact first, so one person's overpayment never hides another's debt.
export function totals(db: Database) {
  const sum = (plus: Direction, minus: Direction) =>
    Number(
      db.selectValue(
        `SELECT COALESCE(SUM(MAX(balance, 0)), 0) FROM (
           SELECT SUM(CASE direction WHEN ? THEN amount_pesewas WHEN ? THEN -amount_pesewas
                      ELSE 0 END) AS balance
           FROM transactions WHERE is_voided = 0 GROUP BY contact_id)`,
        [plus, minus],
      ),
    )
  return {
    owedToYou: sum('credit_given', 'payment_received'),
    youOwe: sum('credit_taken', 'payment_made'),
  }
}

export function addSampleData(db: Database) {
  db.transaction(() => {
    const ama = addContact(db, 'Ama (sample)', 'customer')
    addEntry(db, ama, 'credit_given', 15000)
    addEntry(db, ama, 'payment_received', 5000)
    addEntry(db, addContact(db, 'Kofi Supplies (sample)', 'supplier'), 'credit_taken', 30000)
  })
}

export type Contact = {
  id: string; name: string; phone: string; type: ContactType
  credit_limit_pesewas: number | null
  theyOwe: number; youOwe: number // negative means they, or you, paid ahead
}
export type Entry = {
  id: string; client_uuid?: string; contact_id: string; direction: Direction; amount_pesewas: number
  channel: string | null; note: string; promised_due_date: string | null
  is_voided: number; void_reason: string | null; occurred_at: string
}

export function snapshot(db: Database) {
  return {
    totals: totals(db),
    contacts: db.selectObjects(
      `SELECT c.id, c.name, c.phone, c.type, c.credit_limit_pesewas,
         COALESCE(SUM(CASE t.direction WHEN 'credit_given' THEN t.amount_pesewas
           WHEN 'payment_received' THEN -t.amount_pesewas END), 0) AS theyOwe,
         COALESCE(SUM(CASE t.direction WHEN 'credit_taken' THEN t.amount_pesewas
           WHEN 'payment_made' THEN -t.amount_pesewas END), 0) AS youOwe
       FROM contacts c LEFT JOIN transactions t ON t.contact_id = c.id AND t.is_voided = 0
       WHERE c.deleted_at IS NULL GROUP BY c.id ORDER BY c.name COLLATE NOCASE`,
    ) as unknown as Contact[],
    entries: db.selectObjects(
      'SELECT * FROM transactions ORDER BY occurred_at DESC',
    ) as unknown as Entry[],
  }
}
export type Snapshot = ReturnType<typeof snapshot>
