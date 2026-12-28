import { addDays, addMonths, dayOfMonth, daysBetween, daysInMonth, weekStart } from './calendar'
import { monthlyEquivalentMinor, sumMinor, type Transaction, type WealthState } from './domain'
import { dueDateIn } from './schedule'
import { plainText } from './text-match'

/** A bill's amount may move by this share from one month to the next and still be the same bill. */
const NAME_TOLERANCE = 0.25
/** An equal amount this close to the due date is the bill, whatever the bank calls it. */
const DUE_WINDOW_DAYS = 5

/** What is left each month once bills and savings are set aside. Negative when they exceed the income. */
export function monthlyFree(state: WealthState) {
  const { incomeMinor, savingMinor, currency } = state.plan
  const bills = state.recurring.filter(item => item.active && item.currency === currency)
  return incomeMinor - savingMinor - sumMinor(bills.map(monthlyEquivalentMinor))
}
/** An even week of the month, before looking at what was spent. */
export function typicalWeek(state: WealthState, month: string) {
  return Math.floor((monthlyFree(state) / daysInMonth(month)) * 7)
}
export function hasPlan(state: WealthState) {
  return state.plan.startedOn !== '' && state.plan.incomeMinor > 0
}

/**
 * Expenses of a month that pay a recurring bill, by transaction id. The bill is already taken off the
 * weekly amount, so counting its payment too would take it off twice. A choice made by the user wins.
 */
export function billPayments(state: WealthState, month: string): Map<string, string> {
  const { currency } = state.plan
  const bills = state.recurring.filter(item => item.active && item.currency === currency)
  const matches = new Map<string, string>()
  const candidates: Transaction[] = []
  for (const item of state.transactions) {
    if (item.kind !== 'expense' || item.currency !== currency || !item.date.startsWith(month)) continue
    if (item.recurringId === undefined) candidates.push(item)
    else if (bills.some(bill => bill.id === item.recurringId)) matches.set(item.id, item.recurringId)
  }
  const paid = new Set(matches.values())
  for (const bill of [...bills].sort((a, b) => b.amountMinor - a.amountMinor)) {
    if (paid.has(bill.id)) continue
    const words = plainText(bill.name)
      .split(' ')
      .filter(word => word.length > 3)
    const due = dueDateIn(bill, month) ?? dayOfMonth(month, Number(bill.nextDue.slice(8)))
    let best: { id: string; score: number } | undefined
    for (const item of candidates) {
      if (matches.has(item.id)) continue
      const difference = Math.abs(item.amountMinor - bill.amountMinor) / bill.amountMinor
      const description = plainText(item.description).split(' ')
      const isNamed = words.some(word => description.includes(word))
      const isNear = Math.abs(daysBetween(due, item.date)) <= DUE_WINDOW_DAYS
      const score =
        isNamed && difference <= NAME_TOLERANCE
          ? 2 - difference
          : difference === 0 && (isNear || item.category === bill.category)
            ? 1
            : 0
      if (score > (best?.score ?? 0)) best = { id: item.id, score }
    }
    if (best) matches.set(best.id, bill.id)
  }
  return matches
}

/** Daily spending, without the payments that a recurring bill already covers. */
export function variableExpenses(state: WealthState, from: string, to: string): Transaction[] {
  const { currency } = state.plan
  const covered = new Set<string>()
  for (let month = from.slice(0, 7); month <= to.slice(0, 7); month = addMonths(month, 1))
    for (const id of billPayments(state, month).keys()) covered.add(id)
  return state.transactions.filter(
    item =>
      item.kind === 'expense' &&
      item.currency === currency &&
      item.date >= from &&
      item.date <= to &&
      !covered.has(item.id),
  )
}
const spent = (state: WealthState, from: string, to: string) =>
  from > to ? 0 : sumMinor(variableExpenses(state, from, to).map(item => item.amountMinor))

export interface WeekSummary {
  /** Monday and Sunday of the week. */
  start: string
  end: string
  allowance: number
  spent: number
  left: number
}
/**
 * The weekly amount. Each month spreads what is still free over the days it has left, counted from Monday.
 * Spending less one week raises the next ones, spending more lowers them. A week across two months takes
 * days from both.
 *
 * Nothing is known about the days before the user started, so that part of the month counts as spent at an
 * even pace, or as recorded when more was recorded. Starting on the 28th must not free a whole month.
 */
export function weekSummary(state: WealthState, today: string): WeekSummary {
  const start = weekStart(today)
  const end = addDays(start, 6)
  const free = monthlyFree(state)
  const firstTracked = state.plan.startedOn ? weekStart(state.plan.startedOn) : start
  let allowance = 0
  for (const month of new Set([start.slice(0, 7), end.slice(0, 7)])) {
    const length = daysInMonth(month)
    const first = month + '-01'
    const from = start > first ? start : first
    const last = dayOfMonth(month, 31)
    const to = end < last ? end : last
    const trackedFrom = firstTracked < first ? first : firstTracked > from ? from : firstTracked
    const assumed = Math.max(
      spent(state, first, addDays(trackedFrom, -1)),
      Math.round((free * daysBetween(first, trackedFrom)) / length),
    )
    const before = assumed + spent(state, trackedFrom, addDays(from, -1))
    const daysLeft = daysBetween(from, last) + 1
    allowance += ((free - before) * (daysBetween(from, to) + 1)) / daysLeft
  }
  const spentSoFar = spent(state, start, end)
  const rounded = Math.floor(allowance)
  return { start, end, allowance: rounded, spent: spentSoFar, left: rounded - spentSoFar }
}

export interface DaySummary {
  date: string
  spent: number
  expenses: Transaction[]
  bills: { name: string; amountMinor: number }[]
}
/** Every day of a month with its spending and the bills due then. */
export function monthDays(state: WealthState, month: string): DaySummary[] {
  const last = daysInMonth(month)
  const expenses = variableExpenses(state, month + '-01', dayOfMonth(month, last))
  const bills = state.recurring.filter(item => item.active && item.currency === state.plan.currency)
  return Array.from({ length: last }, (_, index) => {
    const date = dayOfMonth(month, index + 1)
    const ofDay = expenses.filter(item => item.date === date)
    return {
      date,
      spent: sumMinor(ofDay.map(item => item.amountMinor)),
      expenses: ofDay,
      bills: bills
        .filter(item => dueDateIn(item, month) === date)
        .map(item => ({ name: item.name, amountMinor: item.amountMinor })),
    }
  })
}

/** The weekly check comes back every seven days, counted from the last one or from the first day. */
export const REVIEW_DAYS = 7
export function nextReviewOn(state: WealthState, today: string) {
  const last = state.review.lastDoneOn || state.plan.startedOn
  return last ? addDays(last, REVIEW_DAYS) : today
}
