import { describe, it, expect } from 'vitest'
import { answerQuestion } from '../src/assistant'
import { DEFAULT_STATE, type Currency, type WealthState } from '../src/domain'
import { FR } from '../src/fr'
const now = new Date('2027-01-15T12:00:00Z')
const asset = (currency: Currency, marketValueMinor: number) => ({
  id: currency,
  name: currency,
  symbol: '',
  assetClass: 'savings' as const,
  quantity: 1,
  costBasisMinor: marketValueMinor,
  marketValueMinor,
  currency,
  valuationDate: '2027-01-01',
  includeInLiquidGoal: true,
})
const state = (preferences: Partial<WealthState['preferences']> = {}): WealthState => ({
  ...structuredClone(DEFAULT_STATE),
  assets: [asset('EUR', 100000), asset('TND', 7000000)],
  liabilities: [{ id: 'l', name: 'Loan', balanceMinor: 25000, currency: 'EUR', updatedAt: '2027-01-01' }],
  recurring: [
    {
      id: 'r',
      name: 'Insurance',
      amountMinor: 12000,
      currency: 'EUR',
      category: 'Insurance',
      intervalMonths: 12,
      nextDue: '2027-02-01',
      active: true,
    },
  ],
  goal: { name: '', targetMinor: 500000, currency: 'EUR', deadline: '2027-12-31', startingMinor: 50000 },
  preferences: { ...DEFAULT_STATE.preferences, ...preferences },
})
describe('local assistant', () => {
  it('reports net worth in the primary currency only', () => {
    const answer = answerQuestion(state(), 'Explain my net worth', now)
    expect(answer).toContain('€750.00')
    expect(answer).toContain('€1,000.00 in assets')
  })
  it('counts the goal in its own currency when the primary currency differs', () => {
    const answer = answerQuestion(state({ currency: 'TND' }), 'How is my savings goal?', now)
    expect(answer).toContain('goal are €1,500.00')
    expect(answer).toContain('gap is €3,500.00 by 31 Dec 2027')
  })
  it('does not invent a goal', () => {
    const none = { ...state(), goal: { ...state().goal, targetMinor: 0 } }
    expect(answerQuestion(none, 'How is my savings goal?', now)).toContain('No savings goal is set')
  })
  it('keeps amounts hidden in answers', () => {
    expect(answerQuestion(state({ hideAmounts: true }), 'Explain my net worth', now)).not.toContain('€')
  })
  it('spreads recurring payments over their interval', () => {
    expect(answerQuestion(state(), 'recurring expenses', now)).toContain('€10.00 per month')
  })
  it('answers cash-flow questions without inventing records', () => {
    const answer = answerQuestion(state(), 'What did I spend?', now)
    expect(answer).toContain('For January 2027, recorded income is €0.00')
    expect(answer).toContain('No transactions are recorded yet')
  })
  it('names its topics when it does not understand', () => {
    expect(answerQuestion(state(), 'Will gold rise?', now)).toMatch(/^I can explain/)
  })
  it.each([
    ['Explain my net worth', 'patrimoine net enregistré'],
    ['How am I doing on my savings goal?', 'épargne liquide'],
    ['Analyse my monthly expenses', 'flux net'],
    ['Summarise my recurring payments', 'engagements récurrents actifs'],
  ] as const)('understands the French suggestion for "%s"', (question, expected) => {
    expect(answerQuestion(state({ locale: 'fr' }), FR[question], now)).toContain(expected)
  })
})
