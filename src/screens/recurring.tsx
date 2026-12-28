import { use } from 'react'
import { Plus } from 'lucide-react'
import { monthlyEquivalentMinor, type RecurringPayment, type WealthState } from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import type { OpenRecord } from '../records'
import { nextDueOn } from '../schedule'
import { Button, Switch } from '../ui/controls'
import { Card, CardHead, EmptyState, Figures } from '../ui/display'
import { DataTable, type Column } from '../ui/table'

const FREQUENCIES: Record<number, Text> = {
  1: 'Monthly',
  2: 'Every 2 months',
  3: 'Quarterly',
  6: 'Every 6 months',
  12: 'Yearly',
}

export function Recurring({
  state,
  today,
  onOpen,
  onToggle,
}: {
  state: WealthState
  /** YYYY-MM-DD */
  today: string
  onOpen: OpenRecord
  onToggle: (id: string) => void
}) {
  const { tr, label, fmt, date } = use(I18nContext)
  const currency = state.preferences.currency
  const active = state.recurring.filter(item => item.active && item.currency === currency)
  const monthly = active.reduce((total, item) => total + monthlyEquivalentMinor(item), 0)
  const annual = active.reduce(
    (total, item) => total + Math.round((item.amountMinor * 12) / item.intervalMonths),
    0,
  )
  const columns: Column<RecurringPayment>[] = [
    { id: 'name', header: tr('Name'), role: 'title', cell: item => item.name },
    { id: 'category', header: tr('Category'), cell: item => label(item.category) },
    {
      id: 'frequency',
      header: tr('Frequency'),
      cell: item => tr(FREQUENCIES[item.intervalMonths] ?? 'Yearly'),
    },
    {
      id: 'monthly',
      header: tr('Monthly equivalent'),
      numeric: true,
      cell: item => fmt(monthlyEquivalentMinor(item), item.currency),
    },
    { id: 'due', header: tr('Next due'), cell: item => date(nextDueOn(item, today)) },
    {
      id: 'status',
      header: tr('Status'),
      cell: item => (
        <Switch
          label={item.active ? tr('Active') : tr('Paused')}
          checked={item.active}
          aria-label={item.name + ': ' + tr('Active')}
          onChange={() => onToggle(item.id)}
        />
      ),
    },
    {
      id: 'amount',
      header: tr('Amount'),
      role: 'figure',
      cell: item => fmt(item.amountMinor, item.currency),
    },
  ]
  return (
    <div className="screen">
      <Figures
        items={[
          { label: tr('Monthly equivalent'), value: fmt(monthly, currency) },
          { label: tr('Annual run-rate'), value: fmt(annual, currency) },
          { label: tr('Active payments'), value: String(active.length) },
        ]}
      />
      <Card>
        <CardHead
          title={tr('Recurring bills & subscriptions')}
          description={tr('Due dates move on by themselves after each payment.')}
        >
          <Button variant="primary" onClick={() => onOpen('recurring')}>
            <Plus size={18} /> {tr('Add recurring item')}
          </Button>
        </CardHead>
        {state.recurring.length ? (
          <DataTable
            wide
            label={tr('Recurring bills & subscriptions')}
            columns={columns}
            rows={[...state.recurring].sort((a, b) => nextDueOn(a, today).localeCompare(nextDueOn(b, today)))}
            rowKey={item => item.id}
            edit={{ name: item => item.name, onOpen: item => onOpen('recurring', item) }}
          />
        ) : (
          <EmptyState
            title={tr('Nothing here yet')}
            text={tr('Add rent, subscriptions and bills so that they are set aside before you spend.')}
          />
        )}
      </Card>
      <p className="fine-print">
        {tr(
          'These payments are set aside before your weekly amount. When one shows up in your transactions, it is recognised and not counted twice.',
        )}
      </p>
    </div>
  )
}
