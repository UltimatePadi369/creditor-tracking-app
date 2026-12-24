import { afterEach, describe, expect, it } from 'vitest'
import { t } from './i18n'

afterEach(() => localStorage.clear())

describe('t', () => {
  it('fills names and amounts and falls back to English', () => {
    localStorage.setItem('language', 'tw')
    const message = t('Hello {name}, we recorded credit of {amount}. Thank you.', { name: 'Esi', amount: 'GHS 5.00' })
    expect(message).toContain('Agoo Esi')
    expect(message).toContain('GHS 5.00')
    expect(t('Credit limit')).toBe('Credit limit')
  })
})
