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
  it('averages the finished months that hold records, not the empty ones', () => {
    const month = (date: string, kind: 'income' | 'expense', amountMinor: number) => ({
      id: date + kind,
      date,
      kind,
      amountMinor,
      currency: 'EUR' as const,
      category: 'Other',
      description: kind,
      account: 'main',
      createdAt: '',
    })
    const report = (transactions: WealthState['transactions']) =>
      buildFinancialInsights(
        { ...structuredClone(DEFAULT_STATE), transactions },
        'EUR',
        new Date('2027-04-15'),
      )
    // One month recorded: its 900 is the average, not a third of it.
    const single = report([month('2027-04-03', 'expense', 90000)])
    expect(single).toMatchObject({ averageMonthlyExpenses: 90000, averagedMonths: 1 })
    // February is missing and April has only started, so only January and March count.
    const several = report([
      month('2027-01-05', 'income', 200000),
      month('2027-01-06', 'expense', 100000),
      month('2027-03-05', 'income', 200000),
      month('2027-03-06', 'expense', 140000),
      month('2027-04-02', 'expense', 1000),
    ])
    expect(several).toMatchObject({ averageMonthlyExpenses: 120000, averagedMonths: 2 })
    expect(several.averageSavingsRate).toBeCloseTo(0.4, 8)
    expect(report([])).toMatchObject({ averageMonthlyExpenses: 0, averagedMonths: 0 })
  })
  it('names the month in observations', () => {
    const { observations } = buildFinancialInsights(
      {
        ...structuredClone(DEFAULT_STATE),
        preferences: { ...DEFAULT_STATE.preferences, locale: 'en' },
        transactions: [
          {
            id: '1',
            date: '2027-01-04',
            kind: 'expense',
            amountMinor: 80000,
            currency: 'EUR',
            category: 'Housing',
            description: 'rent',
            account: 'main',
            createdAt: '',
          },
        ],
      },
      'EUR',
      new Date('2027-01-15'),
    )
    expect(observations[0]).toContain('January 2027')
    expect(observations.join()).not.toContain('2027-01')
  })
  it('does not fabricate observations without records', () => {
    const report = buildFinancialInsights(structuredClone(DEFAULT_STATE), 'EUR', new Date('2027-01-15'))
    expect(report.history).toHaveLength(6)
    expect(report.observations[0]).toContain('No transactions')
  })
})
