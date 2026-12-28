import { use } from 'react'
import { Pencil, Plus } from 'lucide-react'
import type { WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { OpenRecord } from '../records'
import { budgetUse } from '../schedule'
import { Button, IconButton } from '../ui/controls'
import { Badge, Card, CardHead, EmptyState, Meter } from '../ui/display'
import { MonthPicker } from '../ui/month-picker'

export function Budgets({
  state,
  month,
  onShiftMonth,
  onOpen,
}: {
  state: WealthState
  /** YYYY-MM */
  month: string
  onShiftMonth: (months: number) => void
  onOpen: OpenRecord
}) {
  const { tr, monthName } = use(I18nContext)
  const currencies = [...new Set(state.budgets.map(budget => budget.currency))]
  const uses = currencies.flatMap(currency => budgetUse(state, month, currency))
  const add = (
    <Button variant="primary" onClick={() => onOpen('budget')}>
      <Plus size={18} /> {tr('Set a monthly limit')}
    </Button>
  )
  return (
    <div className="screen">
      <div className="toolbar">
        <MonthPicker month={month} onShift={onShiftMonth} />
        {uses.length > 0 && add}
      </div>
      <Card>
        <CardHead
          title={tr('Monthly limits')}
          description={tr('A limit carries over each month until you change it.')}
        />
        {uses.length ? (
          <ul className="budget-list numeric">
            {uses.map(item => (
              <BudgetRow key={item.budget.id} {...item} onOpen={() => onOpen('budget', item.budget)} />
            ))}
          </ul>
        ) : (
          <EmptyState
            title={
              state.budgets.length
                ? tr('No limits in {month}', { month: monthName(month) })
                : tr('No budgets yet')
            }
            text={tr('Two or three limits are enough, on what tends to run away.')}
            action={add}
          />
        )}
      </Card>
    </div>
  )
}

function BudgetRow({
  budget,
  spent,
  remaining,
  ratio,
  onOpen,
}: ReturnType<typeof budgetUse>[number] & { onOpen: () => void }) {
  const { tr, label, fmt, percent } = use(I18nContext)
  const isOver = remaining < 0
  const category = label(budget.category)
  return (
    <li>
      <h3>{category}</h3>
      <div className="budget-use">
        <p>
          <strong>{fmt(spent, budget.currency)}</strong>{' '}
          <span>{tr('of {amount}', { amount: fmt(budget.limitMinor, budget.currency) })}</span>
        </p>
        <Meter ratio={ratio} tone={isOver ? 'warning' : 'accent'} />
        <p>
          <span>{tr('{percent} used', { percent: percent(ratio) })}</span>
          <Badge tone={isOver ? 'warning' : 'neutral'}>
            {tr(isOver ? '{amount} over' : '{amount} remaining', {
              amount: fmt(Math.abs(remaining), budget.currency),
            })}
          </Badge>
        </p>
      </div>
      <IconButton label={tr('Edit {name}', { name: category })} onClick={onOpen}>
        <Pencil size={18} />
      </IconButton>
    </li>
  )
}
