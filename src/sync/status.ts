import { useSyncExternalStore } from 'react'

export type BackupStatus = { state: 'idle' | 'syncing' | 'done' | 'failed'; error?: string }

let status: BackupStatus = { state: 'idle' }
const listeners = new Set<() => void>()

export function setBackupStatus(next: BackupStatus) {
  status = next
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useBackupStatus = () => useSyncExternalStore(subscribe, () => status)
