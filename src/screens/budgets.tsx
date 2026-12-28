import { use } from 'react'
import { Plus } from 'lucide-react'
import type { Budget, Transaction, WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { RemoveRecord } from '../records'
import { Button } from '../ui/controls'
import { DeleteButton } from '../ui/delete-button'
import { Badge, Card, CardHead, EmptyState, Meter } from '../ui/display'

const spentOn = (budget: Budget, transactions: Transaction[]) =>
  transactions
    .filter(
      item =>
        item.kind === 'expense' &&
        item.currency === budget.currency &&
        item.category === budget.category &&
        item.date.startsWith(budget.month),
    )
    .reduce((total, item) => total + item.amountMinor, 0)

export function Budgets({
  state,
  onAdd,
  onRemove,
}: {
  state: WealthState
  onAdd: () => void
  onRemove: RemoveRecord
}) {
  const { tr } = use(I18nContext)
  const hasBudgets = state.budgets.length > 0
  return (
    <div className="screen">
      <Card>
        <CardHead
          title={tr('Monthly spending limits')}
          description={tr('Compare actual expenses with category budgets.')}
        >
          {hasBudgets && (
            <Button variant="primary" onClick={onAdd}>
              <Plus size={18} /> {tr('Create budget')}
            </Button>
          )}
        </CardHead>
        {hasBudgets ? (
          <ul className="budget-list numeric">
            {state.budgets.map(budget => (
              <BudgetRow
                key={budget.id}
                budget={budget}
                spent={spentOn(budget, state.transactions)}
                onRemove={() => onRemove('budgets', budget.id)}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            title={tr('No budgets yet')}
            text={tr('Create a monthly category limit to monitor spending.')}
            action={
              <Button variant="primary" onClick={onAdd}>
                <Plus size={18} /> {tr('Create first budget')}
              </Button>
            }
          />
        )}
      </Card>
    </div>
  )
}

function BudgetRow({ budget, spent, onRemove }: { budget: Budget; spent: number; onRemove: () => void }) {
  const { tr, label, fmt, percent, monthName } = use(I18nContext)
  const ratio = spent / Math.max(1, budget.limitMinor)
  const isOver = spent > budget.limitMinor
  const difference = fmt(Math.abs(budget.limitMinor - spent), budget.currency)
  const category = label(budget.category)
  return (
    <li>
      <div className="budget-name">
        <h3>{category}</h3>
        <small>{monthName(budget.month)}</small>
      </div>
      <div className="budget-use">
        <p>
          <strong>{fmt(spent, budget.currency)}</strong>{' '}
          <span>{tr('of {amount}', { amount: fmt(budget.limitMinor, budget.currency) })}</span>
        </p>
        <Meter ratio={ratio} tone={isOver ? 'warning' : 'accent'} />
        <p>
          <span>{tr('{percent} used', { percent: percent(ratio) })}</span>
          <Badge tone={isOver ? 'warning' : 'neutral'}>
            {tr(isOver ? '{amount} over' : '{amount} remaining', { amount: difference })}
          </Badge>
        </p>
      </div>
      <DeleteButton name={category + ', ' + monthName(budget.month)} onClick={onRemove} />
    </li>
  )
}
