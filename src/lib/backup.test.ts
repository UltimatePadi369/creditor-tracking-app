import { describe, expect, it } from 'vitest'
import { validateBackup } from './backup'
describe('backup format', () => {
  it('accepts the original unversioned empty backup', () => {
    expect(validateBackup({ contacts: [], entries: [] })).toEqual({ contacts: [], entries: [] })
  })
  it('rejects unsupported versions', () => {
    expect(() => validateBackup({ format: 'credit-book', version: 2, contacts: [], entries: [] })).toThrow('Unsupported')
  })
  it('rejects entries with missing contacts', () => {
    expect(() => validateBackup({ contacts: [], entries: [{ id: 'entry', contact_id: 'missing' }] })).toThrow('Invalid entry')
  })
})
