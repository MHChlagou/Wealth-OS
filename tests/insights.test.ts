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
  it('does not fabricate observations without records', () => {
    const report = buildFinancialInsights(structuredClone(DEFAULT_STATE), 'EUR', new Date('2027-01-15'))
    expect(report.history).toHaveLength(6)
    expect(report.observations[0]).toContain('No transactions')
  })
})
