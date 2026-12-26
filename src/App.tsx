import { t as translate } from './lib/i18n'
import { useEffect } from 'react'
import { useLedger } from './db/useLedger'
import { useBackupStatus } from './sync/status'
import { useOnline } from './hooks/useOnline'
import { TABS, useTab } from './hooks/useTab'
import { Screen } from './screens/Screens'

const ICONS = {
  chase: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  ledger: 'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 0v18',
  add: 'M12 5v14M5 12h14',
  visuals: 'M5 20V11M12 20V4M19 20v-6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}

export function App() {
  const tab = useTab()
  const online = useOnline()
  const { entries, contacts } = useLedger()
  // Syncs at start, on reconnecting and after changes. A failure is retried next time.
  const changes = JSON.stringify([
    contacts?.map((c) => [c.id, c.credit_limit_pesewas]),
    entries?.length,
    entries?.filter((e) => e.is_voided).length,
  ])
  const backup = useBackupStatus()
  useEffect(() => {
    if (!online || !contacts) return
    const timer = setTimeout(() => {
      import('./sync/cloud').then((cloud) => cloud.syncNow()).catch(() => {})
    }, 2000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, changes])

  return (
    <div className="mx-auto min-h-dvh max-w-md border-l-2 border-margin">
      <header className="flex items-center justify-between bg-ink px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white">
        <h1 className="text-lg font-bold">Credit Book</h1>
        <div className="flex items-center gap-3 text-sm">
          {backup.state === 'failed' && <a href="#more" className="underline">Backup failed</a>}
          <p role="status">{online ? 'Online' : 'Offline'}</p>
        </div>
      </header>

      <main className="px-5 pb-28 pt-5">
        <Screen tab={tab} />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 mx-auto grid max-w-md grid-cols-5 border-t border-rule bg-white pb-[env(safe-area-inset-bottom)]"
      >
        {TABS.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            aria-current={t.id === tab ? 'page' : undefined}
            className="flex flex-col items-center gap-1 py-2 text-xs text-muted aria-[current=page]:font-bold aria-[current=page]:text-ink"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
              className={t.id === 'add' ? '-mt-7 size-14 rounded-full border-4 border-paper bg-ink p-2.5 text-white' : 'size-6'}>
              <path d={ICONS[t.id]} />
            </svg>
            {translate(t.label).replace('+ ', '')}
          </a>
        ))}
      </nav>
    </div>
  )
}

export default App
