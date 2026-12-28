import {
  currentDay,
  monthlyCashFlow,
  monthlyEquivalentMinor,
  type Currency,
  type WealthState,
} from './domain'
import { createI18n } from './i18n'

export interface FinancialInsightReport {
  history: { month: string; income: number; expenses: number; net: number }[]
  categories: { category: string; amount: number }[]
  averageMonthlyExpenses: number
  /** How many months the averages cover. Zero without any recorded month. */
  averagedMonths: number
  averageSavingsRate: number
  recurringMonthly: number
  maxCashFlow: number
  observations: string[]
}
function monthKeys(now: Date, count: number) {
  const out: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    out.push(d.toISOString().slice(0, 7))
  }
  return out
}
type MonthTotals = FinancialInsightReport['history'][number]
/**
 * Months the averages cover: the last three finished months that hold records. An empty month is missing
 * data, not a month without spending, and the current month is not over yet, so it counts only when it is
 * the only one with records.
 */
export function averagedMonths(history: MonthTotals[]): MonthTotals[] {
  const hasRecords = (month: MonthTotals) => month.income > 0 || month.expenses > 0
  const finished = history.slice(-4, -1).filter(hasRecords)
  return finished.length ? finished : history.slice(-1).filter(hasRecords)
}
export function buildFinancialInsights(
  state: WealthState,
  currency: Currency,
  now = currentDay(state.preferences.timezone),
): FinancialInsightReport {
  const keys = monthKeys(now, 6)
  const history = keys.map(month => ({ month, ...monthlyCashFlow(state, month, currency) }))
  const recent = history.slice(-3)
  const averaged = averagedMonths(history)
  const totalIncome = averaged.reduce((sum, month) => sum + month.income, 0)
  const totalExpenses = averaged.reduce((sum, month) => sum + month.expenses, 0)
  const averageMonthlyExpenses = averaged.length ? Math.round(totalExpenses / averaged.length) : 0
  const averageSavingsRate = totalIncome > 0 ? (totalIncome - totalExpenses) / totalIncome : 0
  const currentMonth = keys[keys.length - 1]
  const totals = new Map<string, number>()
  for (const t of state.transactions) {
    if (t.currency === currency && t.kind === 'expense' && t.date.slice(0, 7) === currentMonth)
      totals.set(t.category, (totals.get(t.category) ?? 0) + t.amountMinor)
  }
  const categories = [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
  const recurringMonthly = state.recurring
    .filter(x => x.active && x.currency === currency)
    .reduce((n, x) => n + monthlyEquivalentMinor(x), 0)
  const maxCashFlow = Math.max(1, ...history.flatMap(x => [x.income, x.expenses]))
  const observations: string[] = []
  const { tr, label, fmt, monthName } = createI18n(state.preferences.locale, state.preferences.hideAmounts)
  const current = history[history.length - 1]
  if (!state.transactions.length)
    observations.push(
      tr('No transactions are recorded yet. Add verified income and expenses before relying on any summary.'),
    )
  else {
    if (current.net < 0)
      observations.push(
        tr(
          'Recorded expenses exceed recorded income for {month}. Review the largest categories and upcoming recurring commitments.',
          { month: monthName(current.month) },
        ),
      )
    if (current.income === 0 && current.expenses > 0)
      observations.push(
        tr(
          'Expenses are recorded but no income is recorded for {month}. The savings-rate figure is therefore not meaningful.',
          { month: monthName(current.month) },
        ),
      )
    if (categories[0])
      observations.push(
        tr('The largest recorded expense category this month is {category}.', {
          category: label(categories[0].category),
        }),
      )
    if (recurringMonthly > 0)
      observations.push(
        tr(
          'Active recurring commitments represent about {amount} per month, based on their configured billing intervals.',
          { amount: fmt(recurringMonthly, currency) },
        ),
      )
    if (recent.every(x => x.income === 0 && x.expenses === 0))
      observations.push(
        tr(
          'The last three months contain no cash-flow activity. The averages may not reflect your current situation.',
        ),
      )
  }
  return {
    history,
    categories,
    averageMonthlyExpenses,
    averagedMonths: averaged.length,
    averageSavingsRate,
    recurringMonthly,
    maxCashFlow,
    observations,
  }
}
