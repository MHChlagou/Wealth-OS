import { addDays, addMonths, dayOfMonth, monthsBetween } from './calendar'
import { sumMinor, type Budget, type Currency, type RecurringPayment, type WealthState } from './domain'

/** The due date in a month, or null when the payment is not due then. The saved date sets the rhythm. */
export function dueDateIn(item: RecurringPayment, month: string): string | null {
  const distance = monthsBetween(item.nextDue.slice(0, 7), month)
  if (distance % item.intervalMonths !== 0) return null
  return dayOfMonth(month, Number(item.nextDue.slice(8)))
}
/** The first due date on or after a day. A date saved in the past moves on by itself. */
export function nextDueOn(item: RecurringPayment, today: string): string {
  if (item.nextDue >= today) return item.nextDue
  const day = Number(item.nextDue.slice(8))
  let month = item.nextDue.slice(0, 7)
  const elapsed = monthsBetween(month, today.slice(0, 7))
  month = addMonths(month, Math.floor(elapsed / item.intervalMonths) * item.intervalMonths)
  while (dayOfMonth(month, day) < today) month = addMonths(month, item.intervalMonths)
  return dayOfMonth(month, day)
}
/** Active payments due from today, soonest first. */
export function upcomingPayments(state: WealthState, currency: Currency, today: string, days = 31) {
  const last = addDays(today, days)
  return state.recurring
    .filter(item => item.active && item.currency === currency)
    .map(item => ({ item, due: nextDueOn(item, today) }))
    .filter(({ due }) => due <= last)
    .sort((a, b) => a.due.localeCompare(b.due))
}
/** Limits in force for a month. A limit stays until a later one for the same category replaces it. */
export function budgetsInForce(budgets: Budget[], month: string): Budget[] {
  const latest = new Map<string, string>()
  const key = (budget: Budget) => budget.category + '|' + budget.currency
  for (const budget of budgets)
    if (budget.month <= month && budget.month > (latest.get(key(budget)) ?? ''))
      latest.set(key(budget), budget.month)
  return budgets.filter(budget => latest.get(key(budget)) === budget.month)
}
/**
 * Saves a limit for a month. A limit carried over from an earlier month keeps its own row, so past months
 * still show what applied then. Changing the category of a limit moves it: the old category has none left.
 */
export function withBudget(budgets: Budget[], saved: Budget): Budget[] {
  const before = budgets.find(item => item.id === saved.id)
  const isMoved = before !== undefined && before.category !== saved.category
  const others = budgets.filter(
    item =>
      item.id !== saved.id &&
      !(isMoved && item.category === before.category && item.currency === before.currency) &&
      !(item.month === saved.month && item.category === saved.category && item.currency === saved.currency),
  )
  return [saved, ...others]
}

/** What each limit in force allows and what was spent against it in a month. */
export function budgetUse(state: WealthState, month: string, currency: Currency) {
  return budgetsInForce(state.budgets, month)
    .filter(budget => budget.currency === currency)
    .map(budget => {
      const spent = sumMinor(
        state.transactions
          .filter(
            item =>
              item.kind === 'expense' &&
              item.currency === currency &&
              item.category === budget.category &&
              item.date.startsWith(month),
          )
          .map(item => item.amountMinor),
      )
      return { budget, spent, remaining: budget.limitMinor - spent, ratio: spent / budget.limitMinor }
    })
}
