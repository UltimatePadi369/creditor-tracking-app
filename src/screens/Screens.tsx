import type { ReactNode } from 'react'
import { formatGhs } from '../lib/money'
import type { TabId } from '../hooks/useTab'

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 border-y border-rule py-4 text-muted">{children}</p>
    </>
  )
}

function Total({ label, colour }: { label: string; colour: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-rule py-3">
      <dt>{label}</dt>
      <dd className={`text-2xl font-bold tabular-nums ${colour}`}>{formatGhs(0)}</dd>
    </div>
  )
}

const SCREENS: Record<TabId, () => ReactNode> = {
  chase: () => (
    <>
      <dl className="mb-6">
        <Total label="You are owed" colour="text-got" />
        <Total label="You owe" colour="text-margin" />
      </dl>
      <Empty title="Who to chase today">
        Nobody to chase yet. Saving credit entries is not built yet.
      </Empty>
    </>
  ),
  ledger: () => <Empty title="Ledger">Your customers and suppliers will be listed here.</Empty>,
  add: () => <Empty title="Add an entry">Recording credit and payments is coming soon.</Empty>,
  visuals: () => <Empty title="Visuals">Charts will appear once there are entries.</Empty>,
  more: () => <Empty title="More">Settings, backup and sync are coming soon.</Empty>,
}

export function Screen({ tab }: { tab: TabId }) {
  return SCREENS[tab]()
}
