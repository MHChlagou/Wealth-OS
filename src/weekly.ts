import { addDays, addMonths, dayOfMonth, daysBetween, daysInMonth, weekStart } from './calendar'
import {
  monthlyEquivalentMinor,
  sumMinor,
  type RecurringPayment,
  type Transaction,
  type WealthState,
} from './domain'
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

const dueIn = (bill: RecurringPayment, month: string) =>
  dueDateIn(bill, month) ?? dayOfMonth(month, Number(bill.nextDue.slice(8)))
const isNear = (due: string, date: string) => Math.abs(daysBetween(due, date)) <= DUE_WINDOW_DAYS

/** How well an expense fits a bill due on a day. Zero when it is something else. */
function billScore(bill: RecurringPayment, item: Transaction, due: string) {
  const difference = Math.abs(item.amountMinor - bill.amountMinor) / bill.amountMinor
  const description = plainText(item.description).split(' ')
  const isNamed = plainText(bill.name)
    .split(' ')
    .some(word => word.length > 3 && description.includes(word))
  const near = isNear(due, item.date)
  // Of two payments with the right name, the one close to the due date is this month's.
  if (isNamed && difference <= NAME_TOLERANCE) return 2 - difference + (near ? 1 : 0)
  return difference === 0 && (near || item.category === bill.category) ? 1 : 0
}
/** The due date of the month before or after that a payment is close to, when it is not close to its own. */
function neighbourDue(bill: RecurringPayment, date: string) {
  const month = date.slice(0, 7)
  const own = dueDateIn(bill, month)
  if (own && isNear(own, date)) return null
  for (const offset of [-1, 1]) {
    const due = dueDateIn(bill, addMonths(month, offset))
    if (due && isNear(due, date)) return due
  }
  return null
}
const billsOf = (state: WealthState) =>
  state.recurring
    .filter(item => item.active && item.currency === state.plan.currency)
    .sort((a, b) => b.amountMinor - a.amountMinor)
const expensesOf = (state: WealthState, month: string) =>
  state.transactions.filter(
    item => item.kind === 'expense' && item.currency === state.plan.currency && item.date.startsWith(month),
  )

/** One payment per bill for the bills of a month, among the expenses dated in that month. */
function paymentsWithin(state: WealthState, month: string): Map<string, string> {
  const bills = billsOf(state)
  const matches = new Map<string, string>()
  const candidates: Transaction[] = []
  const paid = new Set<string>()
  for (const item of expensesOf(state, month)) {
    if (item.recurringId === undefined) {
      candidates.push(item)
      continue
    }
    const bill = bills.find(({ id }) => id === item.recurringId)
    if (!bill) continue
    matches.set(item.id, bill.id)
    if (!neighbourDue(bill, item.date)) paid.add(bill.id)
  }
  for (const bill of bills) {
    if (paid.has(bill.id)) continue
    const due = dueIn(bill, month)
    let best: { id: string; score: number } | undefined
    for (const item of candidates) {
      if (matches.has(item.id)) continue
      const score = billScore(bill, item, due)
      if (score > (best?.score ?? 0)) best = { id: item.id, score }
    }
    if (best) matches.set(best.id, bill.id)
  }
  return matches
}

/**
 * Expenses of a month that pay a recurring bill, by transaction id. The bill is already taken off the
 * weekly amount, so counting its payment too would take it off twice. A choice made by the user wins.
 *
 * A bill due on the 1st can leave the account on the 31st, and one due on the 31st can leave it on the 2nd.
 * Such a payment belongs to the month of its due date, unless that month has its own.
 */
export function billPayments(state: WealthState, month: string): Map<string, string> {
  const matches = paymentsWithin(state, month)
  const bills = billsOf(state)
  const settled = new Set<string>()
  for (const item of expensesOf(state, month)) {
    if (item.recurringId !== undefined || matches.has(item.id)) continue
    for (const bill of bills) {
      const due = neighbourDue(bill, item.date)
      if (!due || settled.has(bill.id + due) || !billScore(bill, item, due)) continue
      const dueMonth = due.slice(0, 7)
      const others = paymentsWithin(state, dueMonth)
      const hasOwn = expensesOf(state, dueMonth).some(
        other => others.get(other.id) === bill.id && isNear(due, other.date),
      )
      if (hasOwn) continue
      settled.add(bill.id + due)
      matches.set(item.id, bill.id)
      break
    }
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
