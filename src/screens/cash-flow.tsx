import { use, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { monthlyCashFlow, type Transaction, type WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { RemoveRecord } from '../records'
import { Button } from '../ui/controls'
import { DeleteButton } from '../ui/delete-button'
import { Card, CardHead, EmptyState, Figures } from '../ui/display'
import { FileButton } from '../ui/file-button'
import { MonthPicker } from '../ui/month-picker'
import { DataTable, type Column } from '../ui/table'

export function CashFlow({
  state,
  month,
  onShiftMonth,
  onAdd,
  onImport,
  onRemove,
}: {
  state: WealthState
  month: string
  onShiftMonth: (months: number) => void
  onAdd: () => void
  onImport: (file: File) => void
  onRemove: RemoveRecord
}) {
  const { tr, fmt } = use(I18nContext)
  const currency = state.preferences.currency
  const summary = monthlyCashFlow(state, month, currency)
  return (
    <div className="screen">
      <div className="toolbar">
        <MonthPicker month={month} onShift={onShiftMonth} />
        <div className="actions">
          <FileButton accept=".csv,text/csv" onFile={onImport}>
            {tr('Import CSV')}
          </FileButton>
          <Button variant="primary" onClick={onAdd}>
            <Plus size={18} /> {tr('Add transaction')}
          </Button>
        </div>
      </div>
      <Figures
        items={[
          { label: tr('Net cash flow'), value: fmt(summary.net, currency) },
          { label: tr('Income'), value: fmt(summary.income, currency) },
          { label: tr('Expenses'), value: fmt(summary.expenses, currency) },
        ]}
      />
      <TransactionsCard
        transactions={state.transactions.filter(item => item.date.startsWith(month))}
        onRemove={onRemove}
      />
      <p className="fine-print">
        {tr('Transfers are excluded from income and expense totals to avoid double counting.')}
      </p>
    </div>
  )
}

function TransactionsCard({
  transactions,
  onRemove,
}: {
  transactions: Transaction[]
  onRemove: RemoveRecord
}) {
  const { tr, label, title, fmt, date } = use(I18nContext)
  const [search, setSearch] = useState('')
  const found = transactions
    .filter(item =>
      (item.description + item.category + label(item.category) + item.account)
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
  const columns: Column<Transaction>[] = [
    { id: 'description', header: tr('Description'), role: 'title', cell: item => item.description },
    { id: 'date', plain: true, header: tr('Date'), cell: item => date(item.date) },
    { id: 'category', plain: true, header: tr('Category'), cell: item => label(item.category) },
    { id: 'account', plain: true, header: tr('Account'), cell: item => label(item.account) },
    {
      id: 'kind',
      plain: true,
      header: tr('Type'),
      cell: item => title(item.kind),
    },
    {
      id: 'amount',
      header: tr('Amount'),
      role: 'figure',
      cell: item => (
        <span className="amount" data-kind={item.kind}>
          {item.kind === 'expense' ? '−' : ''}
          {fmt(item.amountMinor, item.currency)}
        </span>
      ),
    },
    {
      id: 'delete',
      header: tr('Delete'),
      role: 'action',
      cell: item => (
        <DeleteButton name={item.description} onClick={() => onRemove('transactions', item.id)} />
      ),
    },
  ]
  return (
    <Card>
      <CardHead
        title={tr('Transactions')}
        description={tr('{count} records', { count: transactions.length })}
      >
        {transactions.length > 0 && (
          <div className="search">
            <Search size={18} aria-hidden="true" />
            <input
              className="input"
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder={tr('Search description, category…')}
              aria-label={tr('Search description, category…')}
            />
          </div>
        )}
      </CardHead>
      {found.length > 0 && (
        <DataTable label={tr('Transactions')} columns={columns} rows={found} rowKey={item => item.id} />
      )}
      {!transactions.length && (
        <EmptyState
          title={tr('No transactions this month')}
          text={tr('Add one, or import a CSV file with date, kind, amount and description columns.')}
        />
      )}
      {transactions.length > 0 && !found.length && (
        <EmptyState
          title={tr('No matching transactions')}
          text={tr('Try another word, or clear the search.')}
          action={<Button onClick={() => setSearch('')}>{tr('Clear search')}</Button>}
        />
      )}
    </Card>
  )
}
