import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('app shell', () => {
  it('opens on Chase and follows the URL hash', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Who to chase today' })).toBeTruthy()
    await act(async () => {
      location.hash = '#ledger'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('heading', { name: 'Ledger' })).toBeTruthy()
  })

  it('shows when the phone goes offline', async () => {
    render(<App />)
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    await act(async () => {
      window.dispatchEvent(new Event('offline'))
    })
    expect(screen.getByRole('status').textContent).toBe('Offline')
  })
})
