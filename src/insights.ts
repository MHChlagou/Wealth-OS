import {
  formatMoney,
  monthlyCashFlow,
  monthlyEquivalentMinor,
  type Currency,
  type WealthState,
} from './domain'

export interface FinancialInsightReport {
  history: { month: string; income: number; expenses: number; net: number }[]
  categories: { category: string; amount: number }[]
  averageMonthlyExpenses: number
  averageSavingsRate: number
  recurringMonthly: number
  maxCashFlow: number
  maxCategory: number
  observations: string[]
}
function monthKeys(now: Date, count: number) {
  const out: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'))
  }
  return out
}
export function buildFinancialInsights(
  state: WealthState,
  currency: Currency,
  now = new Date(),
): FinancialInsightReport {
  const keys = monthKeys(now, 6)
  const history = keys.map(month => ({ month, ...monthlyCashFlow(state, month, currency) }))
  const recent = history.slice(-3)
  const averageMonthlyExpenses = recent.length
    ? Math.round(recent.reduce((n, x) => n + x.expenses, 0) / recent.length)
    : 0
  const averageSavingsRate = recent.length ? recent.reduce((n, x) => n + x.savingsRate, 0) / recent.length : 0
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
  const maxCategory = Math.max(1, ...categories.map(x => x.amount))
  const observations: string[] = []
  const current = history[history.length - 1]
  if (!state.transactions.length)
    observations.push(
      'No transactions are recorded yet. Add verified income and expenses before relying on any summary.',
    )
  else {
    if (current.net < 0)
      observations.push(
        'Recorded expenses exceed recorded income for ' +
          current.month +
          '. Review the largest categories and upcoming recurring commitments.',
      )
    if (current.income === 0 && current.expenses > 0)
      observations.push(
        'Expenses are recorded but no income is recorded for ' +
          current.month +
          '. The savings-rate figure is therefore not meaningful.',
      )
    if (categories[0])
      observations.push('The largest recorded expense category this month is ' + categories[0].category + '.')
    if (recurringMonthly > 0)
      observations.push(
        'Active recurring commitments represent about ' +
          formatMoney(recurringMonthly, currency, state.preferences.locale) +
          ' per month, based on their configured billing intervals.',
      )
    if (recent.every(x => x.income === 0 && x.expenses === 0))
      observations.push(
        'The last three months contain no cash-flow activity. The averages may not reflect your current situation.',
      )
  }
  return {
    history,
    categories,
    averageMonthlyExpenses,
    averageSavingsRate,
    recurringMonthly,
    maxCashFlow,
    maxCategory,
    observations,
  }
}
