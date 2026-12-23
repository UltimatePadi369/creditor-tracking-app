import { useSyncExternalStore } from 'react'
import type { Snapshot } from './ledger'
import type { Request } from './worker'

type State = Partial<Snapshot> & { error?: string }
type Reply = { id: number; snapshot?: Snapshot; result?: unknown; error?: string }

let state: State = {}
let worker: Worker | undefined
let nextId = 0
const waiting = new Map<number, (reply: Reply) => void>()
const listeners = new Set<() => void>()

/** Resolves once saved; rejects so a form can keep what was typed. */
export function send(request: Request) {
  return new Promise<unknown>((resolve, reject) => {
    if (!worker) return reject(new Error('The database is not available.'))
    const id = ++nextId
    waiting.set(id, ({ error, result }) => (error ? reject(new Error(error)) : resolve(result)))
    worker.postMessage({ ...request, id })
  })
}

function start() {
  if (worker || typeof Worker === 'undefined') return
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    // A failed save keeps the records already on screen.
    state = data.snapshot ?? (state.contacts ? state : { error: data.error })
    listeners.forEach((l) => l())
    waiting.get(data.id)?.(data)
    waiting.delete(data.id)
  }
  send({ op: 'load' }).catch(() => {})
  // Another window may have added entries while this one was hidden.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) send({ op: 'load' }).catch(() => {})
  })
  // Ask the browser not to clear the data when space runs low.
  void navigator.storage?.persist?.()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  start()
  return () => listeners.delete(listener)
}

export const useLedger = () => useSyncExternalStore(subscribe, () => state)
