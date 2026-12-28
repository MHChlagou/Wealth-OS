import { currentDay, type WealthState } from './domain'
import { createI18n } from './i18n'
import { buildFinancialInsights } from './insights'
import { buildWealthSnapshot } from './wealth'

/** The first match wins. Accents are removed from the question before matching. */
const TOPICS = [
  { topic: 'recurring', words: /recurr|subscription|abonnement|bill|facture/ },
  { topic: 'wealth', words: /net worth|patrimoine|wealth|actif|passif|asset|liabilit/ },
  { topic: 'goal', words: /saving|epargne|goal|objectif/ },
  { topic: 'cash', words: /expense|spend|depense|charge|income|revenu|cash.?flow|tresorerie/ },
] as const

/** Answers a question from recorded data with fixed rules. Nothing leaves the browser. */
export function answerQuestion(
  state: WealthState,
  question: string,
  now = currentDay(state.preferences.timezone),
): string {
  const { currency, locale, hideAmounts } = state.preferences
  const { tr, fmt, date, monthName } = createI18n(locale, hideAmounts)
  const text = question
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
  const topic = TOPICS.find(({ words }) => words.test(text))?.topic
  if (topic === 'wealth') {
    const { netWorth, totalAssets, totalLiabilities } = buildWealthSnapshot(state, currency, now)
    return tr(
      'Your recorded net worth in {currency} is {net} ({assets} in assets and {liabilities} in liabilities). This excludes other currencies and uses your manual valuations.',
      {
        currency,
        net: fmt(netWorth, currency),
        assets: fmt(totalAssets, currency),
        liabilities: fmt(totalLiabilities, currency),
      },
    )
  }
  if (topic === 'goal') {
    // The goal has its own currency, which can differ from the primary one.
    const { goal } = state
    if (!goal.targetMinor) return tr('No savings goal is set yet. Choose one in Settings.')
    const saved = buildWealthSnapshot(state, goal.currency, now).liquidGoalTotal
    return tr(
      'Your eligible liquid savings recorded for the goal are {saved}. The remaining gap is {remaining} by {date}. Unrealized gains and trading P/L are not counted as eligible liquid savings.',
      {
        saved: fmt(saved, goal.currency),
        remaining: fmt(Math.max(0, goal.targetMinor - saved), goal.currency),
        date: date(goal.deadline),
      },
    )
  }
  if (topic === 'recurring')
    return tr(
      'Your active recurring commitments cost about {amount} per month. These are planning records and are not automatically posted as expenses.',
      { amount: fmt(buildFinancialInsights(state, currency, now).recurringMonthly, currency) },
    )
  if (topic === 'cash') {
    const { history, observations } = buildFinancialInsights(state, currency, now)
    const current = history[history.length - 1]
    const summary = tr(
      'For {month}, recorded income is {income}, expenses are {expenses}, and net cash flow is {net}.',
      {
        month: monthName(current.month),
        income: fmt(current.income, currency),
        expenses: fmt(current.expenses, currency),
        net: fmt(current.net, currency),
      },
    )
    return [summary, ...observations.slice(0, 1)].join(' ')
  }
  return tr(
    'I can explain recorded cash flow, spending, recurring commitments, net worth and your savings objective. Try asking about one of these topics.',
  )
}
