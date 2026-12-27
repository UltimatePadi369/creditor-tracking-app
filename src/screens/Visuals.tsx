import { useState, type ReactNode } from 'react'
import { useLedger } from '../db/useLedger'
import { chaseList } from '../lib/chase'
import { formatGhs } from '../lib/money'
import { BUCKETS, bucketOf, cashFlow, recovery, windowStart, todayIso } from '../lib/stats'

const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All time']] as const

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card mt-4">
      <h3 className="mb-2 font-bold">{title}</h3>
      {children}
    </section>
  )
}

function Bar({ share, colour }: { share: number; colour: string }) {
  return (
    <span className="mt-1 block h-3 overflow-hidden rounded-full bg-rule/40">
      <span className={`block h-3 rounded-full ${colour}`} style={{ width: `${Math.min(share, 1) * 100}%` }} />
    </span>
  )
}

export function Visuals() {
  const { contacts = [], entries = [], totals } = useLedger()
  const [days, setDays] = useState<number>(30)
  const [overdueOnly, setOverdueOnly] = useState(false)
  const today = todayIso()
  const start = windowStart(entries, days, today)
  const all = chaseList(contacts, entries, today)
  const due = overdueOnly ? all.filter((d) => d.daysLate > 0) : all
  const chosen = overdueOnly ? due.map((d) => d.contact) : contacts
  const ids = new Set(chosen.map((c) => c.id))
  const mine = entries.filter((e) => ids.has(e.contact_id))

  const periods = cashFlow(mine, start, today)
  const peak = Math.max(1, ...periods.flatMap((p) => [p.given, p.collected]))
  const gap = periods.reduce((sum, p) => sum + p.given - p.collected, 0)
  const owed = due.reduce((sum, d) => sum + d.contact.theyOwe, 0)
  const top = [...due].sort((a, b) => b.contact.theyOwe - a.contact.theyOwe).slice(0, 10)
  const rate = recovery(chosen, mine, start, today)
  const payments = mine.filter(
    (e) => !e.is_voided && e.direction === 'payment_received' && e.occurred_at.slice(0, 10) >= start,
  )
  const paidTotal = payments.reduce((sum, e) => sum + e.amount_pesewas, 0)
  const methods = [['momo', 'MoMo'], ['cash', 'Cash'], ['bank', 'Bank'], ['', 'Not recorded']].map(
    ([key, label]) => ({
      label,
      amount: payments.filter((e) => (e.channel ?? '') === key).reduce((s, e) => s + e.amount_pesewas, 0),
    }),
  )
  const suppliers = contacts.filter((c) => c.youOwe > 0).sort((a, b) => b.youOwe - a.youOwe).slice(0, 3)

  return (
    <>
      <h2 className="text-2xl font-bold">Visuals</h2>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {RANGES.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}
            className="border border-ink bg-white py-2 text-sm aria-pressed:bg-ink aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      <label className="mt-3 flex gap-2 py-2">
        <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} />
        Overdue customers only
      </label>

      <Card title="Cash collected and credit given">
        <p className="mb-2">
          {gap === 0 ? 'You collected as much as you lent.' : gap > 0
            ? `You gave ${formatGhs(gap)} more credit than you collected.`
            : `You collected ${formatGhs(-gap)} more than you lent.`}
        </p>
        <p className="text-sm"><span className="text-margin">■</span> Given <span className="text-got">■</span> Collected</p>
        {periods.filter((p) => p.given || p.collected).map((p) => (
          <div key={p.from} className="mt-2 text-sm">
            <span>From {new Date(p.from).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: {formatGhs(p.given)} / {formatGhs(p.collected)}</span>
            <Bar share={p.given / peak} colour="bg-margin" />
            <Bar share={p.collected / peak} colour="bg-got" />
          </div>
        ))}
      </Card>

      <Card title="How late is the money owed to you (today)">
        {BUCKETS.map((label, i) => {
          const amount = due.filter((d) => bucketOf(d.daysLate) === i).reduce((s, d) => s + d.contact.theyOwe, 0)
          return (
            <a key={label} href={`#chase/${i}`} className="block min-h-11 py-2 text-sm">
              <span className="flex justify-between underline"><span>{label}</span><span>{formatGhs(amount)}</span></span>
              <Bar share={owed ? amount / owed : 0} colour="bg-ink" />
            </a>
          )
        })}
      </Card>

      <Card title="Who owes the most (today)">
        {top.length === 0 && <p className="text-muted">Nobody owes you.</p>}
        {top.map(({ contact }) => {
          const used = contact.credit_limit_pesewas ? contact.theyOwe / contact.credit_limit_pesewas : null
          const colour = used === null ? 'bg-ink' : used >= 1 ? 'bg-margin' : used >= 0.7 ? 'bg-warn' : 'bg-got'
          return (
            <a key={contact.id} href={`#ledger/${contact.id}`} className="block min-h-11 py-2 text-sm">
              <span className="flex justify-between"><span>{contact.name}</span><span>{formatGhs(contact.theyOwe)}</span></span>
              <span className="text-muted">{used === null ? 'No credit limit set' : `${Math.round(used * 100)}% of limit`}</span>
              <Bar share={used ?? contact.theyOwe / top[0].contact.theyOwe} colour={colour} />
            </a>
          )
        })}
      </Card>

      <Card title="Promises kept and payment method">
        <p>
          {rate.due
            ? `${Math.round((rate.paid / rate.due) * 100)}% collected of ${formatGhs(rate.due)} promised in this period.`
            : 'No promised payments fell due in this period.'}
        </p>
        {methods.filter((m) => m.amount > 0).map((m) => (
          <div key={m.label} className="mt-2 text-sm">
            {m.label}: {formatGhs(m.amount)}
            <Bar share={m.amount / paidTotal} colour="bg-ink" />
          </div>
        ))}
      </Card>

      <Card title="What you owe">
        <p>{formatGhs(totals?.youOwe ?? 0)}</p>
        {suppliers.map((c) => (
          <a key={c.id} href={`#ledger/${c.id}`} className="flex min-h-11 items-center text-sm underline">
            {c.name}: {formatGhs(c.youOwe)}
          </a>
        ))}
      </Card>
    </>
  )
}
