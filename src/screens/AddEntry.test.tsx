import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddEntry } from './AddEntry'
const { send } = vi.hoisted(() => ({ send: vi.fn() }))
vi.mock('../db/useLedger', () => ({ send, useLedger: () => ({ contacts: [] }) }))
vi.mock('../hooks/useTab', () => ({ useDetailId: () => undefined }))
afterEach(() => { cleanup(); vi.clearAllMocks() })
function form() {
  render(<AddEntry />)
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ama' } })
  fireEvent.change(screen.getByLabelText('Amount (GHS)'), { target: { value: '150.00' } })
  return screen.getByRole('button', { name: 'Save entry' }).closest('form')!
}
describe('saving entries', () => {
  it('sends only once while a save is pending, even for repeated form submissions', async () => {
    let finish!: () => void
    send.mockImplementation(() => new Promise<void>(resolve => { finish = resolve }))
    const node = form()
    fireEvent.submit(node); fireEvent.submit(node)
    expect(send).toHaveBeenCalledTimes(1)
    expect((screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled).toBe(true)
    await act(async () => finish())
    expect((screen.getByRole('button', { name: 'Save entry' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('retains entered values and permits retry after a failed save', async () => {
    send.mockRejectedValueOnce(new Error('Storage unavailable')).mockResolvedValueOnce(undefined)
    const node = form()
    await act(async () => { fireEvent.submit(node) })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ama')
    expect((screen.getByLabelText('Amount (GHS)') as HTMLInputElement).value).toBe('150.00')
    await act(async () => { fireEvent.submit(node) })
    expect(send).toHaveBeenCalledTimes(2)
  })
})
