import type { ReactNode } from 'react'
import { formatGhs } from '../lib/money'
import { AddEntry } from './AddEntry'
import { Ledger } from './Ledger'
import { send, useLedger } from '../db/useLedger'
import type { TabId } from '../hooks/useTab'

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 border-y border-rule py-4 text-muted">{children}</p>
    </>
  )
}

function Total({ label, colour, value }: { label: string; colour: string; value?: number }) {
  return (
    <div className="flex items-baseline justify-between border-b border-rule py-3">
      <dt>{label}</dt>
      <dd className={`text-2xl font-bold tabular-nums ${colour}`}>{value === undefined ? '…' : formatGhs(value)}</dd>
    </div>
  )
}

function Chase() {
  const { totals, error } = useLedger()
  return (
    <>
      {error && (
        <p role="alert" className="mb-4 border-l-4 border-margin pl-3">
          Your records could not be opened. Close other tabs with Credit Book, then reload.
          <span className="block text-sm text-muted">{error}</span>
        </p>
      )}
      <dl className="mb-6">
        <Total label="You are owed" colour="text-got" value={totals?.owedToYou} />
        <Total label="You owe" colour="text-margin" value={totals?.youOwe} />
      </dl>
      <Empty title="Who to chase today">The chase list is not built yet.</Empty>
      {import.meta.env.DEV && (
        <button type="button" onClick={() => send({ op: 'sample' })} className="mt-4 border border-ink px-4 py-3">
          Add sample data
        </button>
      )}
    </>
  )
}

function More() {
  const { contacts, entries } = useLedger()

  function download() {
    const file = new Blob([JSON.stringify({ contacts, entries }, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = `credit-book-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <>
      <Empty title="More">
        Keep a copy of your records somewhere safe. Restoring from a copy is not built yet.
      </Empty>
      <button type="button" disabled={!contacts} onClick={download} className="mt-4 border border-ink px-4 py-3">
        Download backup
      </button>
    </>
  )
}

const SCREENS: Record<TabId, () => ReactNode> = {
  chase: () => <Chase />,
  ledger: () => <Ledger />,
  add: () => <AddEntry />,
  visuals: () => <Empty title="Visuals">Charts will appear once there are entries.</Empty>,
  more: () => <More />,
}

export function Screen({ tab }: { tab: TabId }) {
  return SCREENS[tab]()
}
