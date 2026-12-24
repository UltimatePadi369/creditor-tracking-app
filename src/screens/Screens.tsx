import { language, setLanguage, t } from '../lib/i18n'
import type { ReactNode } from 'react'
import { formatGhs } from '../lib/money'
import { useDetailId } from '../hooks/useTab'
import { BUCKETS, bucketOf, todayIso } from '../lib/stats'
import { toCsv } from '../lib/csv'
import { download } from '../lib/download'
import { Visuals } from './Visuals'
import { Account } from './Account'
import { PinSettings, Restore } from './Security'
import { chaseList } from '../lib/chase'
import { whatsappLink } from '../lib/whatsapp'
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
  const { totals, error, contacts = [], entries = [] } = useLedger()
  const filter = useDetailId() // bucket number from the URL
  const all = chaseList(contacts, entries)
  const due = filter ? all.filter((d) => bucketOf(d.daysLate) === Number(filter)) : all
  return (
    <>
      {error && (
        <p role="alert" className="mb-4 border-l-4 border-margin pl-3">
          Your records could not be opened. Close other tabs with Credit Book, then reload.
          <span className="block text-sm text-muted">{error}</span>
        </p>
      )}
      <dl className="mb-6">
        <Total label={t('You are owed')} colour="text-got" value={totals?.owedToYou} />
        <Total label={t('You owe')} colour="text-margin" value={totals?.youOwe} />
      </dl>
      <h2 className="text-2xl font-bold">{t('Who to chase today')}</h2>
      <nav aria-label="Lateness" className="mt-2 flex flex-wrap gap-1">
        {['All', ...BUCKETS].map((label, i) => (
          <a key={label} href={i ? `#chase/${i - 1}` : '#chase'}
            aria-current={(filter ?? '') === (i ? String(i - 1) : '')}
            className="border border-ink px-2 py-1 text-sm aria-[current=true]:bg-ink aria-[current=true]:text-white">
            {label}
          </a>
        ))}
      </nav>
      {due.length === 0 && <p className="mt-2 text-muted">Nobody to chase here.</p>}
      <ul>
        {due.map(({ contact, date, daysLate }) => (
          <li key={contact.id} className="border-b border-rule py-3">
            <a href={`#ledger/${contact.id}`} className="flex justify-between font-bold">
              <span>{contact.name}</span>
              <span>{formatGhs(contact.theyOwe)}</span>
            </a>
            <span className={`text-sm ${daysLate > 0 ? 'text-margin' : 'text-muted'}`}>
              {daysLate > 0 ? `${daysLate} days overdue` : daysLate === 0 ? t('Due today') : `Due ${date}`}
            </span>
            <span className="flex gap-4 pt-2 underline">
              {contact.phone && <a href={`tel:${contact.phone}`}>{t('Call')}</a>}
              <a href={`#add/${contact.id}`}>{t('Record payment')}</a>
            </span>
            <a className="block py-2 underline" target="_blank" rel="noreferrer"
              href={whatsappLink(contact.phone, t('Hello {name}, a friendly reminder that your balance is {amount}. Thank you.',
                { name: contact.name, amount: formatGhs(contact.theyOwe) }))}>
              {t('Remind on WhatsApp')}
            </a>
          </li>
        ))}
      </ul>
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

  const stamp = todayIso()
  const backup = () =>
    download(JSON.stringify({ contacts, entries }, null, 2), `credit-book-${stamp}.json`, 'application/json')
  const sheet = () =>
    download(toCsv(contacts ?? [], entries ?? []), `credit-book-${stamp}.csv`, 'text/csv')

  return (
    <>
      <label className="mb-6 block font-bold">Language / Kasa
        <select value={language()} onChange={(e) => setLanguage(e.target.value as 'en' | 'tw')}
          className="mt-1 block w-full border border-rule bg-white p-3 font-normal">
          <option value="en">English</option>
          <option value="tw">Twi</option>
        </select>
      </label>
      <Account />
      <PinSettings />
      <Empty title="Files">
        Keep a copy of your records somewhere safe.
      </Empty>
      <button type="button" disabled={!contacts} onClick={backup} className="mt-4 border border-ink px-4 py-3">
        Download backup
      </button>
      <button type="button" disabled={!contacts} onClick={sheet} className="mt-4 block border border-ink px-4 py-3">
        Download spreadsheet
      </button>
      <Restore />
    </>
  )
}

const SCREENS: Record<TabId, () => ReactNode> = {
  chase: () => <Chase />,
  ledger: () => <Ledger />,
  add: () => <AddEntry />,
  visuals: () => <Visuals />,
  more: () => <More />,
}

export function Screen({ tab }: { tab: TabId }) {
  return SCREENS[tab]()
}
