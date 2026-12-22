import type { ReactNode } from 'react'
import { formatGhs } from '../lib/money'
import { addSample, useLedger } from '../db/useLedger'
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
        <button type="button" onClick={addSample} className="mt-4 border border-ink px-4 py-3">
          Add sample data
        </button>
      )}
    </>
  )
}

const SCREENS: Record<TabId, () => ReactNode> = {
  chase: () => <Chase />,
  ledger: () => <Empty title="Ledger">Your customers and suppliers will be listed here.</Empty>,
  add: () => <Empty title="Add an entry">Recording credit and payments is coming soon.</Empty>,
  visuals: () => <Empty title="Visuals">Charts will appear once there are entries.</Empty>,
  more: () => <Empty title="More">Settings, backup and sync are coming soon.</Empty>,
}

export function Screen({ tab }: { tab: TabId }) {
  return SCREENS[tab]()
}
