import { useSyncExternalStore } from 'react'

export const TABS = [
  { id: 'chase', label: 'Chase' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'add', label: '+ Add' },
  { id: 'visuals', label: 'Visuals' },
  { id: 'more', label: 'More' },
] as const

export type TabId = (typeof TABS)[number]['id']

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

// The URL hash holds the tab, so the phone's Back button works.
const read = (): TabId => TABS.find((t) => t.id === location.hash.slice(1).split('/')[0])?.id ?? 'chase'

export const useTab = () => useSyncExternalStore(subscribe, read)

// '#ledger/<contact id>' opens one contact.
export const useDetailId = () =>
  useSyncExternalStore(subscribe, () => location.hash.split('/')[1])
