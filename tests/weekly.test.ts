import { describe, it, expect } from 'vitest'
import { addDays, addMonths, daysBetween, daysInMonth, weekStart } from '../src/calendar'
import { DEFAULT_STATE, type RecurringPayment, type Transaction, type WealthState } from '../src/domain'
import { applyPlan, monthReached } from '../src/plan'
import {
  budgetsInForce,
  budgetUse,
  dueDateIn,
  nextDueOn,
  upcomingPayments,
  withBudget,
} from '../src/schedule'
import {
  billPayments,
  hasPlan,
  monthDays,
  monthlyFree,
  nextReviewOn,
  typicalWeek,
  variableExpenses,
  weekSummary,
} from '../src/weekly'

const bill = (patch: Partial<RecurringPayment> = {}): RecurringPayment => ({
  id: 'rent',
  name: 'Loyer',
  amountMinor: 80000,
  currency: 'EUR',
  category: 'Housing',
  intervalMonths: 1,
  nextDue: '2027-04-02',
  active: true,
  ...patch,
})
let count = 0
const expense = (date: string, amountMinor: number, patch: Partial<Transaction> = {}): Transaction => ({
  id: 'x' + ++count,
  date,
  kind: 'expense',
  amountMinor,
  currency: 'EUR',
  category: 'Groceries',
  description: 'Market',
  account: 'main',
  createdAt: '',
  ...patch,
})
/** 2,000 in, 800 of rent and 300 put aside: 900 are free each month. April 2027 starts on a Thursday. */
const planned = (patch: Partial<WealthState> = {}): WealthState => ({
  ...structuredClone(DEFAULT_STATE),
  recurring: [bill()],
  plan: { incomeMinor: 200000, savingMinor: 30000, currency: 'EUR', startedOn: '2027-03-01' },
  ...patch,
})

describe('calendar', () => {
  it('starts weeks on Monday and crosses months and years', () => {
    expect(weekStart('2027-04-15')).toBe('2027-04-12')
    expect(weekStart('2027-04-12')).toBe('2027-04-12')
    expect(weekStart('2027-04-18')).toBe('2027-04-12')
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(daysInMonth('2028-02')).toBe(29)
  })
})

describe('weekly amount', () => {
  it('takes bills and savings off the income, and spreads yearly bills over the months', () => {
    expect(monthlyFree(planned())).toBe(90000)
    const insured = planned({
      recurring: [bill(), bill({ id: 'i', name: 'Insurance', amountMinor: 12000, intervalMonths: 12 })],
    })
    expect(monthlyFree(insured)).toBe(89000)
    expect(monthlyFree(planned({ recurring: [bill({ active: false })] }))).toBe(170000)
    expect(monthlyFree(planned({ recurring: [bill({ currency: 'TND' })] }))).toBe(170000)
  })
  it('gives an even week when nothing was spent before', () => {
    // From Monday 5 April, 900 over 26 days: 1 to 4 April left nothing recorded.
    expect(weekSummary(planned(), '2027-04-07')).toEqual({
      start: '2027-04-05',
      end: '2027-04-11',
      allowance: Math.floor((90000 / 26) * 7),
      spent: 0,
      left: Math.floor((90000 / 26) * 7),
    })
    expect(typicalWeek(planned(), '2027-04')).toBe(21000)
  })
  it('lowers the next weeks after spending more, without counting this week twice', () => {
    const state = planned({
      transactions: [expense('2027-04-03', 38000), expense('2027-04-13', 5000), expense('2027-04-14', 2500)],
    })
    const week = weekSummary(state, '2027-04-15')
    expect(week.allowance).toBe(Math.floor(((90000 - 38000) / 19) * 7))
    expect(week.spent).toBe(7500)
    expect(week.left).toBe(week.allowance - 7500)
  })
  it('goes below zero when the month is already overspent', () => {
    const state = planned({ transactions: [expense('2027-04-03', 100000)] })
    expect(weekSummary(state, '2027-04-15').left).toBeLessThan(0)
  })
  it('does not free a whole month for someone who starts near its end', () => {
    const state = planned({ plan: { ...planned().plan, startedOn: '2027-04-28' } })
    const week = weekSummary(state, '2027-04-28')
    // 26 to 30 April at April's pace, 1 and 2 May at May's.
    expect(week.allowance).toBe(Math.floor((90000 / 30) * 5 + (90000 / 31) * 2))
    expect(week.allowance).toBeLessThan(21100)
  })
  it('uses what was recorded before the start when it is more than an even pace', () => {
    const plan = { ...planned().plan, startedOn: '2027-04-15' }
    const even = weekSummary(planned({ plan }), '2027-04-15')
    expect(even.allowance).toBe(21000)
    const more = planned({ plan, transactions: [expense('2027-04-05', 60000)] })
    expect(weekSummary(more, '2027-04-15').allowance).toBe(Math.floor((30000 / 19) * 7))
    const less = planned({ plan, transactions: [expense('2027-04-05', 100)] })
    expect(weekSummary(less, '2027-04-15').allowance).toBe(21000)
  })
  it('shares a week between two months', () => {
    // Monday 29 March to Sunday 4 April: three days left in March, four in April.
    const march = expense('2027-03-10', 60000)
    const week = weekSummary(planned({ transactions: [march] }), '2027-04-01')
    expect(week.start).toBe('2027-03-29')
    expect(week.allowance).toBe(Math.floor(30000 + (90000 / 30) * 4))
  })
  it('ignores transfers, income and other currencies', () => {
    const state = planned({
      transactions: [
        expense('2027-04-13', 5000, { kind: 'transfer' }),
        expense('2027-04-13', 5000, { kind: 'income' }),
        expense('2027-04-13', 5000, { currency: 'TND' }),
      ],
    })
    expect(weekSummary(state, '2027-04-15').spent).toBe(0)
  })
  it('is only shown once an income is known', () => {
    expect(hasPlan(planned())).toBe(true)
    expect(hasPlan(structuredClone(DEFAULT_STATE))).toBe(false)
    expect(hasPlan(planned({ plan: { ...planned().plan, incomeMinor: 0 } }))).toBe(false)
  })
})

describe('payments of recurring bills', () => {
  const paidBy = (transactions: Transaction[], recurring = [bill()]) => {
    const state = planned({ transactions, recurring })
    return transactions.map(item => billPayments(state, '2027-04').get(item.id))
  }
  it('recognises a bill by its name, even when the amount moved a little', () => {
    expect(paidBy([expense('2027-04-20', 81000, { description: 'PRLV SEPA LOYER AVRIL' })])).toEqual(['rent'])
    expect(paidBy([expense('2027-04-20', 20000, { description: 'Loyer garage' })])).toEqual([undefined])
  })
  it('recognises the exact amount near the due date or in the same category', () => {
    expect(paidBy([expense('2027-04-04', 80000, { description: 'SCI LES PINS' })])).toEqual(['rent'])
    expect(paidBy([expense('2027-04-25', 80000, { description: 'SCI', category: 'Housing' })])).toEqual([
      'rent',
    ])
    expect(paidBy([expense('2027-04-25', 80000, { description: 'Laptop' })])).toEqual([undefined])
  })
  it('covers one payment per bill and month, the best match first', () => {
    const rows = [
      expense('2027-04-02', 80000, { description: 'SCI LES PINS' }),
      expense('2027-04-03', 80000, { description: 'Loyer' }),
    ]
    expect(paidBy(rows)).toEqual([undefined, 'rent'])
  })
  it('recognises a payment just before or after the month of its due date', () => {
    const rent = (date: string, patch: Partial<Transaction> = {}) =>
      expense(date, 80000, { description: 'Loyer', ...patch })
    const covered = (nextDue: string, month: string, rows: Transaction[]) => {
      const state = planned({ recurring: [bill({ nextDue })], transactions: rows })
      const matches = billPayments(state, month)
      return rows.filter(item => matches.has(item.id)).map(item => item.date)
    }
    // Newest first, as the app stores them.
    const early = [rent('2027-04-30'), rent('2027-04-01')]
    expect(covered('2027-04-01', '2027-04', early)).toEqual(['2027-04-30', '2027-04-01'])
    // The payment of June, made at the end of May, does not take the place of the one of May.
    const drifting = [rent('2027-05-31'), ...early]
    expect(covered('2027-04-01', '2027-04', drifting)).toEqual(['2027-04-30', '2027-04-01'])
    const late = [rent('2027-05-31'), rent('2027-05-02')]
    expect(covered('2027-04-30', '2027-05', late)).toEqual(['2027-05-31', '2027-05-02'])
    // May has its own payment, so the one of 30 April is a real extra expense.
    expect(covered('2027-04-01', '2027-04', [rent('2027-05-01'), ...early])).toEqual(['2027-04-01'])
    const chosen = [rent('2027-04-30', { recurringId: 'rent' }), rent('2027-04-01')]
    expect(covered('2027-04-01', '2027-04', chosen)).toEqual(['2027-04-30', '2027-04-01'])
  })
  it('follows the choice of the user', () => {
    expect(paidBy([expense('2027-04-02', 80000, { description: 'Loyer', recurringId: '' })])).toEqual([
      undefined,
    ])
    expect(paidBy([expense('2027-04-19', 1234, { recurringId: 'rent' })])).toEqual(['rent'])
    // The bill was deleted since: the expense counts again.
    expect(paidBy([expense('2027-04-19', 1234, { recurringId: 'gone' })])).toEqual([undefined])
  })
  it('keeps a covered payment out of the week and of the daily bars', () => {
    const rent = expense('2027-04-02', 80000, { description: 'Loyer' })
    const state = planned({ transactions: [rent, expense('2027-04-02', 1500)] })
    expect(variableExpenses(state, '2027-04-01', '2027-04-30').map(item => item.amountMinor)).toEqual([1500])
    const day = monthDays(state, '2027-04')[1]
    expect(day).toMatchObject({ date: '2027-04-02', spent: 1500, bills: [{ name: 'Loyer' }] })
    expect(monthDays(state, '2027-04')).toHaveLength(30)
  })
})

describe('due dates', () => {
  it('moves a past due date to the next one', () => {
    expect(nextDueOn(bill({ nextDue: '2026-12-02' }), '2026-12-28')).toBe('2027-01-02')
    expect(nextDueOn(bill({ nextDue: '2026-12-02' }), '2026-12-02')).toBe('2026-12-02')
    expect(nextDueOn(bill({ nextDue: '2027-06-02' }), '2026-12-28')).toBe('2027-06-02')
    expect(nextDueOn(bill({ nextDue: '2025-11-30', intervalMonths: 3 }), '2027-01-10')).toBe('2027-02-28')
    expect(nextDueOn(bill({ nextDue: '2024-02-29', intervalMonths: 12 }), '2027-01-10')).toBe('2027-02-28')
  })
  it('keeps the 31st in long months after a short one', () => {
    const item = bill({ nextDue: '2027-01-31' })
    expect(nextDueOn(item, '2027-02-01')).toBe('2027-02-28')
    expect(nextDueOn(item, '2027-03-01')).toBe('2027-03-31')
  })
  it('knows the months of a payment', () => {
    const item = bill({ nextDue: '2027-01-15', intervalMonths: 3 })
    expect(dueDateIn(item, '2027-04')).toBe('2027-04-15')
    expect(dueDateIn(item, '2027-03')).toBeNull()
    expect(dueDateIn(item, '2026-10')).toBe('2026-10-15')
  })
  it('lists active payments of one currency, soonest first', () => {
    const state = planned({
      recurring: [
        bill({ id: 'a', nextDue: '2027-01-20' }),
        bill({ id: 'b', nextDue: '2027-01-05' }),
        bill({ id: 'c', nextDue: '2027-01-06', active: false }),
        bill({ id: 'd', nextDue: '2027-01-06', currency: 'USD' }),
        bill({ id: 'e', nextDue: '2027-09-06', intervalMonths: 12 }),
      ],
    })
    expect(upcomingPayments(state, 'EUR', '2027-01-10').map(({ item, due }) => item.id + ' ' + due)).toEqual([
      'a 2027-01-20',
      'b 2027-02-05',
    ])
  })
})

describe('monthly limits', () => {
  const limit = (id: string, month: string, limitMinor: number, category = 'Groceries') => ({
    id,
    month,
    category,
    limitMinor,
    currency: 'EUR' as const,
  })
  const budgets = [
    limit('new', '2027-03', 40000),
    limit('old', '2027-01', 30000),
    limit('fun', '2027-02', 9000, 'Leisure'),
  ]
  const ids = (month: string) => budgetsInForce(budgets, month).map(item => item.id)
  it('carries a limit over until another one replaces it', () => {
    expect(ids('2026-12')).toEqual([])
    expect(ids('2027-02')).toEqual(['old', 'fun'])
    expect(ids('2027-08')).toEqual(['new', 'fun'])
  })
  it('compares the spending of the month asked for', () => {
    const state = planned({
      budgets,
      transactions: [
        expense('2027-02-03', 33000),
        expense('2027-03-03', 10000),
        expense('2027-03-04', 500, { currency: 'TND' }),
      ],
    })
    expect(budgetUse(state, '2027-02', 'EUR')[0]).toMatchObject({
      spent: 33000,
      remaining: -3000,
      ratio: 1.1,
    })
    expect(budgetUse(state, '2027-03', 'EUR')[0]).toMatchObject({ spent: 10000, remaining: 30000 })
  })
  it('keeps past limits when a new one starts later', () => {
    const saved = withBudget(budgets, limit('next', '2027-05', 50000))
    expect(saved).toHaveLength(4)
    expect(budgetsInForce(saved, '2027-04')[0].id).toBe('new')
    expect(withBudget(budgets, limit('again', '2027-03', 45000)).map(item => item.id)).toEqual([
      'again',
      'old',
      'fun',
    ])
  })
  it('leaves no limit behind when its category changes', () => {
    const row = (id: string, month: string, category: string) => ({ ...limit(id, month, 100), category })
    const rows = [row('b', '2027-03', 'Groceries'), row('a', '2027-01', 'Groceries')]
    expect(withBudget(rows, row('b', '2027-04', 'Travel')).map(item => item.category)).toEqual(['Travel'])
  })
})

describe('first questions', () => {
  const answers = {
    currency: 'EUR' as const,
    incomeMinor: 200000,
    savingMinor: 30000,
    bills: [
      { name: 'Loyer', amountMinor: 80000, day: 2 },
      { name: 'Internet', amountMinor: 0, day: 5 },
      { name: ' ', amountMinor: 500, day: 5 },
      { name: 'Electricity', amountMinor: 6000, day: 31 },
    ],
    goalName: 'Trip',
    goalTargetMinor: 100000,
  }
  it('turns the answers into a plan, bills and a goal', () => {
    const state = applyPlan(structuredClone(DEFAULT_STATE), answers, '2027-04-15')
    expect(state.recurring.map(item => [item.name, item.category, item.nextDue])).toEqual([
      ['Loyer', 'Housing', '2027-05-02'],
      ['Electricity', 'Utilities', '2027-04-30'],
    ])
    expect(state.goal).toMatchObject({ name: 'Trip', targetMinor: 100000, deadline: '2027-08-31' })
    expect(monthlyFree(state)).toBe(84000)
    expect(state.plan.startedOn).toBe('2027-04-15')
  })
  it('keeps what an existing user already recorded', () => {
    const existing = planned({
      transactions: [expense('2027-04-01', 100)],
      goal: { name: '', targetMinor: 5000000, currency: 'EUR', deadline: '2027-12-31', startingMinor: 1000 },
    })
    const state = applyPlan(existing, { ...answers, goalTargetMinor: 0, goalName: '' }, '2027-04-15')
    expect(state.transactions).toEqual(existing.transactions)
    expect(state.goal).toEqual(existing.goal)
    expect(state.recurring.slice(-1)).toEqual(existing.recurring)
  })
  it('estimates the month a goal is reached', () => {
    expect(monthReached(100000, 30000, '2027-04')).toBe('2027-08')
    expect(monthReached(0, 0, '2027-04')).toBe('2027-04')
    expect(monthReached(100000, 0, '2027-04')).toBeNull()
  })
  it('brings the weekly check back seven days after the last one', () => {
    const state = planned()
    expect(nextReviewOn(state, '2027-04-15')).toBe('2027-03-08')
    state.review.lastDoneOn = '2027-04-11'
    expect(nextReviewOn(state, '2027-04-15')).toBe('2027-04-18')
    expect(nextReviewOn(structuredClone(DEFAULT_STATE), '2027-04-15')).toBe('2027-04-15')
  })
})
