import { describe, it, expect } from 'vitest'
import {
  DEFAULT_STATE,
  toMinor,
  fromMinor,
  monthlyCashFlow,
  netWorth,
  budgetProgress,
  tradingMetrics,
  requiredMonthlySaving,
  validateState,
  type WealthState,
} from '../src/domain'
describe('financial domain', () => {
  it('uses integer minor units with currency-specific precision', () => {
    expect(toMinor(12.34)).toBe(1234)
    expect(toMinor(0.1 + 0.2)).toBe(30)
    expect(toMinor(1.234, 'TND')).toBe(1234)
    expect(fromMinor(1234, 'TND')).toBe(1.234)
    expect(() => toMinor(NaN)).toThrow()
  })
  it('excludes transfers from cash flow', () => {
    const s: WealthState = {
      ...structuredClone(DEFAULT_STATE),
      transactions: [
        {
          id: '1',
          date: '2027-01-02',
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
          date: '2027-01-03',
          kind: 'expense',
          amountMinor: 50000,
          currency: 'EUR',
          category: 'Housing',
          description: 'rent',
          account: 'main',
          createdAt: '',
        },
        {
          id: '3',
          date: '2027-01-04',
          kind: 'transfer',
          amountMinor: 25000,
          currency: 'EUR',
          category: 'Savings',
          description: 'save',
          account: 'main',
          createdAt: '',
        },
      ],
    }
    expect(monthlyCashFlow(s, '2027-01', 'EUR').net).toBe(250000)
  })
  it('calculates currency-scoped net worth', () => {
    const s: WealthState = {
      ...structuredClone(DEFAULT_STATE),
      assets: [
        {
          id: 'a',
          name: 'cash',
          symbol: '',
          assetClass: 'cash',
          quantity: 1,
          costBasisMinor: 100000,
          marketValueMinor: 100000,
          currency: 'EUR',
          valuationDate: '2027-01-01',
          includeInLiquidGoal: true,
        },
      ],
      liabilities: [
        { id: 'd', name: 'loan', balanceMinor: 25000, currency: 'EUR', updatedAt: '2027-01-01' },
        { id: 'u', name: 'usd', balanceMinor: 90000, currency: 'USD', updatedAt: '2027-01-01' },
      ],
    }
    expect(netWorth(s, 'EUR')).toBe(75000)
  })
  it('computes budget usage', () => {
    const s: WealthState = {
      ...structuredClone(DEFAULT_STATE),
      budgets: [{ id: 'b', month: '2027-01', category: 'Housing', limitMinor: 100000, currency: 'EUR' }],
      transactions: [
        {
          id: 't',
          date: '2027-01-02',
          kind: 'expense',
          amountMinor: 25000,
          currency: 'EUR',
          category: 'Housing',
          description: 'rent',
          account: 'main',
          createdAt: '',
        },
      ],
    }
    expect(budgetProgress(s, '2027-01', 'EUR')[0].ratio).toBe(0.25)
  })
  it('subtracts trading fees', () => {
    const t = [
      {
        id: '1',
        date: '2027-01-01',
        symbol: 'EURUSD',
        strategy: 'A',
        side: 'buy' as const,
        pnlMinor: 10000,
        feesMinor: 1000,
        currency: 'EUR' as const,
        environment: 'backtest' as const,
      },
      {
        id: '2',
        date: '2027-01-02',
        symbol: 'EURUSD',
        strategy: 'A',
        side: 'sell' as const,
        pnlMinor: -3000,
        feesMinor: 500,
        currency: 'EUR' as const,
        environment: 'paper' as const,
      },
    ]
    const m = tradingMetrics(t, 'EUR')
    expect(m.net).toBe(5500)
    expect(m.profitFactor).toBeCloseTo(9000 / 3500, 8)
    expect(m.averageWin).toBe(9000)
    expect(m.averageLoss).toBe(3500)
  })
  it('computes savings pace without returns', () => {
    expect(requiredMonthlySaving(100000, 500000, '2027-12-31', new Date('2027-01-01'))).toBe(33334)
  })
  it('rejects unknown backup versions and malformed transactions', () => {
    expect(() => validateState({ schemaVersion: 2 })).toThrow()
    const s = structuredClone(DEFAULT_STATE)
    s.transactions = [
      {
        id: 'x',
        date: 'bad',
        kind: 'income',
        amountMinor: 100,
        currency: 'EUR',
        category: 'Salary',
        description: 'Salary',
        account: 'Main',
        createdAt: '',
      },
    ]
    expect(() => validateState(s)).toThrow('malformed transaction')
  })
})
