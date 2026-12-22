import { useOnline } from './hooks/useOnline'
import { TABS, useTab } from './hooks/useTab'
import { Screen } from './screens/Screens'

export function App() {
  const tab = useTab()
  const online = useOnline()

  return (
    <div className="mx-auto min-h-dvh max-w-md border-l-2 border-margin">
      <header className="flex items-center justify-between border-b border-rule px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <h1 className="text-lg font-bold">Credit Book</h1>
        <p role="status" className="text-sm text-muted">
          {online ? 'Online' : 'Offline'}
        </p>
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
            className="border-t-4 border-transparent py-4 text-center text-sm aria-[current=page]:border-ink aria-[current=page]:font-bold"
          >
            {t.label}
          </a>
        ))}
      </nav>
    </div>
  )
}

export default App
