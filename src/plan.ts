import { addMonths, dayOfMonth } from './calendar'
import { guessCategory } from './categorize'
import { makeId, type Currency, type WealthState } from './domain'

export interface PlanAnswers {
  currency: Currency
  incomeMinor: number
  savingMinor: number
  bills: { name: string; amountMinor: number; day: number }[]
  goalName: string
  goalTargetMinor: number
}
/** The month a target is reached at a steady pace, or null when the pace is zero or takes over 50 years. */
export function monthReached(missingMinor: number, monthlyMinor: number, fromMonth: string) {
  if (missingMinor <= 0) return fromMonth
  const months = Math.ceil(missingMinor / monthlyMinor)
  return monthlyMinor > 0 && months <= 600 ? addMonths(fromMonth, months) : null
}

/** Adds the first answers to a state. Records that exist already are kept. */
export function applyPlan(state: WealthState, answers: PlanAnswers, today: string): WealthState {
  const { currency, incomeMinor, savingMinor, goalName, goalTargetMinor } = answers
  const month = today.slice(0, 7)
  const bills = answers.bills
    .filter(bill => bill.name.trim() && bill.amountMinor > 0)
    .map(bill => {
      const thisMonth = dayOfMonth(month, bill.day)
      return {
        id: makeId(),
        name: bill.name.trim().slice(0, 80),
        amountMinor: bill.amountMinor,
        currency,
        category: guessCategory(bill.name, 'expense', []),
        intervalMonths: 1,
        nextDue: thisMonth >= today ? thisMonth : dayOfMonth(addMonths(month, 1), bill.day),
        active: true,
      }
    })
  // An existing goal is only replaced by a new target, never emptied.
  const goal =
    goalTargetMinor > 0
      ? {
          name: goalName.trim().slice(0, 60),
          targetMinor: goalTargetMinor,
          currency,
          deadline: dayOfMonth(monthReached(goalTargetMinor, savingMinor, month) ?? addMonths(month, 12), 31),
          startingMinor: 0,
        }
      : { ...state.goal, name: goalName.trim().slice(0, 60) || state.goal.name }
  return {
    ...state,
    recurring: [...bills, ...state.recurring],
    goal,
    plan: { incomeMinor, savingMinor, currency, startedOn: today },
    preferences: { ...state.preferences, currency },
  }
}
