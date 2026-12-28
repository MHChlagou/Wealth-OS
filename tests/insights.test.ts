import { describe, it, expect } from 'vitest'
import { DEFAULT_STATE, type WealthState } from '../src/domain'
import { buildFinancialInsights } from '../src/insights'
describe('financial insight summaries', () => {
  it('summarizes only the selected currency and recorded transactions', () => {
    const s: WealthState = {
      ...structuredClone(DEFAULT_STATE),
      transactions: [
        {
          id: '1',
          date: '2027-01-03',
          kind: 'income',
          amountMinor: 300000,
          currency: 'EUR',
          category: 'Salary',
          description: 'salary',
          account: 'main',
          createdAt: '',
        },
        {
          id: '2',
          date: '2027-01-04',
          kind: 'expense',
          amountMinor: 80000,
          currency: 'EUR',
          category: 'Housing',
          description: 'rent',
          account: 'main',
          createdAt: '',
        },
        {
          id: '3',
          date: '2027-01-05',
          kind: 'expense',
          amountMinor: 50000,
          currency: 'USD',
          category: 'Food',
          description: 'food',
          account: 'main',
          createdAt: '',
        },
      ],
    }
    const report = buildFinancialInsights(s, 'EUR', new Date('2027-01-15'))
    expect(report.history[5].income).toBe(300000)
    expect(report.history[5].expenses).toBe(80000)
    expect(report.categories).toEqual([{ category: 'Housing', amount: 80000 }])
  })
  it.each([
    ['TND', 45500, '45.500'],
    ['CHF', 4550, '45.50'],
    ['JPY', 4550, '4,550'],
  ] as const)('reports recurring commitments in %s with its own decimals', (currency, amountMinor, text) => {
    const s: WealthState = {
      ...structuredClone(DEFAULT_STATE),
      transactions: [
        {
          id: '1',
          date: '2027-01-03',
          kind: 'income',
          amountMinor: 100000,
          currency,
          category: 'Salary',
          description: 'salary',
          account: 'main',
          createdAt: '',
        },
      ],
      recurring: [
        {
          id: 'r',
          name: 'Internet',
          amountMinor,
          currency,
          category: 'Utilities',
          intervalMonths: 1,
          nextDue: '2027-02-01',
          active: true,
        },
      ],
    }
    const { observations } = buildFinancialInsights(s, currency, new Date('2027-01-15'))
    const recurring = observations.find(x => x.startsWith('Active recurring'))
    expect(recurring).toContain(text + ' per month')
  })
  it('does not fabricate observations without records', () => {
    const report = buildFinancialInsights(structuredClone(DEFAULT_STATE), 'EUR', new Date('2027-01-15'))
    expect(report.history).toHaveLength(6)
    expect(report.observations[0]).toContain('No transactions')
  })
})
