import { useSyncExternalStore } from 'react'

type State = { totals?: { owedToYou: number; youOwe: number }; error?: string }

let state: State = {}
let worker: Worker | undefined
const listeners = new Set<() => void>()

function start() {
  if (worker || typeof Worker === 'undefined') return
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (event: MessageEvent<State>) => {
    state = event.data
    listeners.forEach((l) => l())
  }
  worker.postMessage('totals')
  // Ask the browser not to clear the data when space runs low.
  void navigator.storage?.persist?.()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  start()
  return () => listeners.delete(listener)
}

export const addSample = () => worker?.postMessage('sample')
export const useLedger = () => useSyncExternalStore(subscribe, () => state)
