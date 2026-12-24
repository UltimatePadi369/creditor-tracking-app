import type { Contact, Entry } from '../db/ledger'

export type BackupContact = Omit<Contact, 'theyOwe' | 'youOwe'> & {
  notes?: string | null; created_at?: string; updated_at?: string; deleted_at?: string | null
}
export type BackupEntry = Entry & { created_at?: string; updated_at?: string }
export type Backup = { format: 'credit-book'; version: 1; exported_at: string; contacts: BackupContact[]; entries: BackupEntry[] }

const directions = ['credit_given', 'payment_received', 'credit_taken', 'payment_made']
const validDate = (v: unknown) => typeof v === 'string' && v.trim() !== '' && Number.isFinite(Date.parse(v))
const text = (v: unknown) => typeof v === 'string' && v.trim() !== ''
const optionalText = (v: unknown) => v == null || typeof v === 'string'
function row(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Invalid backup record')
  return v as Record<string, unknown>
}
function timestamps(r: Record<string, unknown>) {
  for (const key of ['created_at', 'updated_at', 'deleted_at']) {
    if (r[key] != null && !validDate(r[key])) throw new Error('Invalid backup timestamp')
  }
}

/** Accepts original unversioned backups too; never trusts a file's TypeScript shape. */
export function validateBackup(value: unknown): { contacts: BackupContact[]; entries: BackupEntry[] } {
  const file = row(value)
  if ((file.version !== undefined && file.version !== 1) ||
      (file.format !== undefined && file.format !== 'credit-book')) throw new Error('Unsupported backup format')
  if (!Array.isArray(file.contacts) || !Array.isArray(file.entries)) throw new Error('Missing backup records')
  const contactIds = new Set<string>(), entryIds = new Set<string>(), clientIds = new Set<string>()
  for (const value of file.contacts) {
    const c = row(value)
    if (!text(c.id) || !text(c.name) || !['customer', 'supplier', 'both'].includes(String(c.type)) ||
        !optionalText(c.phone) || !optionalText(c.notes) ||
        (c.credit_limit_pesewas != null && (!Number.isSafeInteger(c.credit_limit_pesewas) || Number(c.credit_limit_pesewas) <= 0))) {
      throw new Error('Invalid contact in backup')
    }
    timestamps(c)
    if (contactIds.has(String(c.id))) throw new Error('Duplicate contact in backup')
    contactIds.add(String(c.id))
  }
  for (const value of file.entries) {
    const e = row(value), client = String(e.client_uuid ?? e.id)
    if (!text(e.id) || !text(e.contact_id) || !contactIds.has(String(e.contact_id)) ||
        !directions.includes(String(e.direction)) || !Number.isSafeInteger(e.amount_pesewas) || Number(e.amount_pesewas) <= 0 ||
        !validDate(e.occurred_at) || ![0, 1, false, true].includes(e.is_voided as number | boolean) ||
        !optionalText(e.note) || !optionalText(e.void_reason) ||
        (e.client_uuid != null && !text(e.client_uuid)) ||
        (e.channel != null && !['cash', 'momo', 'bank'].includes(String(e.channel))) ||
        (e.promised_due_date != null && (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.promised_due_date)) ||
          !validDate(e.promised_due_date) || new Date(String(e.promised_due_date)).toISOString().slice(0, 10) !== e.promised_due_date))) {
      throw new Error('Invalid entry in backup')
    }
    timestamps(e)
    if (entryIds.has(String(e.id)) || clientIds.has(client)) throw new Error('Duplicate entry in backup')
    entryIds.add(String(e.id)); clientIds.add(client)
  }
  return { contacts: file.contacts as BackupContact[], entries: file.entries as BackupEntry[] }
}
