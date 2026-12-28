import { use } from 'react'
import { Plus } from 'lucide-react'
import { monthlyEquivalentMinor, type RecurringPayment, type WealthState } from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import type { RemoveRecord } from '../records'
import { Button, Switch } from '../ui/controls'
import { DeleteButton } from '../ui/delete-button'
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
  onAdd,
  onToggle,
  onRemove,
}: {
  state: WealthState
  onAdd: () => void
  onToggle: (id: string) => void
  onRemove: RemoveRecord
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
    { id: 'due', header: tr('Next due'), cell: item => date(item.nextDue) },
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
    {
      id: 'delete',
      header: tr('Delete'),
      role: 'action',
      cell: item => <DeleteButton name={item.name} onClick={() => onRemove('recurring', item.id)} />,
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
          description={tr('Planned commitments, separate from posted transactions.')}
        >
          <Button variant="primary" onClick={onAdd}>
            <Plus size={18} /> {tr('Add recurring item')}
          </Button>
        </CardHead>
        {state.recurring.length ? (
          <DataTable
            wide
            label={tr('Recurring bills & subscriptions')}
            columns={columns}
            rows={[...state.recurring].sort((a, b) => a.nextDue.localeCompare(b.nextDue))}
            rowKey={item => item.id}
          />
        ) : (
          <EmptyState title={tr('Nothing here yet')} text={tr('Add your first record to get started.')} />
        )}
      </Card>
      <p className="fine-print">
        {tr(
          'Recurring items are planning records only. They do not automatically create expenses or change cash balances. Update next due dates after each payment.',
        )}
      </p>
    </div>
  )
}
