import { describe, it, expect } from 'vitest'
import {
  DEFAULT_STATE,
  toMinor,
  formatMoney,
  minorDigits,
  minorStep,
  monthlyEquivalentMinor,
  CURRENCIES,
  fromMinor,
  monthlyCashFlow,
  newestFirst,
  netWorth,
  budgetProgress,
  tradingMetrics,
  requiredMonthlySaving,
  validateState,
  todayISO,
  currentDay,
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
  it('supports currencies with zero, two and three decimals', () => {
    expect(toMinor(1200, 'JPY')).toBe(1200)
    expect(toMinor(12.35, 'CHF')).toBe(1235)
    expect(toMinor(12.345, 'KWD')).toBe(12345)
    expect(minorDigits('HUF')).toBe(2)
    expect([minorStep('JPY'), minorStep('CHF'), minorStep('TND')]).toEqual([1, 0.01, 0.001])
    expect(formatMoney(1200, 'JPY')).toMatch(/1,200$/)
    expect(formatMoney(1250, 'HUF')).toMatch(/12\.50$/)
    expect(formatMoney(1234, 'TND')).toMatch(/1\.234$/)
  })
  it('round-trips, formats and validates every supported currency', () => {
    expect(new Set(CURRENCIES).size).toBe(CURRENCIES.length)
    for (const currency of CURRENCIES) {
      expect(toMinor(fromMinor(123457, currency), currency)).toBe(123457)
      expect(formatMoney(123457, currency)).toBeTruthy()
      const state = structuredClone(DEFAULT_STATE)
      state.preferences.currency = currency
      state.goal.currency = currency
      expect(validateState(state).goal.currency).toBe(currency)
    }
  })
  it.each([
    [1, 12000],
    [3, 4000],
    [12, 1000],
  ])('spreads a payment billed every %i months over each month', (intervalMonths, expected) => {
    const item = {
      id: 'r',
      name: 'Insurance',
      amountMinor: 12000,
      currency: 'CHF' as const,
      category: 'Insurance',
      intervalMonths,
      nextDue: '2027-02-01',
      active: true,
    }
    expect(monthlyEquivalentMinor(item)).toBe(expected)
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
        environment: 'backtest' as const,
      },
    ]
    const m = tradingMetrics(t, 'EUR', 'backtest')
    expect(m.net).toBe(5500)
    expect(m.profitFactor).toBeCloseTo(9000 / 3500, 8)
    expect(m.averageWin).toBe(9000)
    expect(m.averageLoss).toBe(3500)
  })
  it('never adds backtest, paper and live results together', () => {
    const trade = (environment: 'backtest' | 'paper' | 'live', pnlMinor: number) => ({
      id: environment,
      date: '2027-01-01',
      symbol: 'EURUSD',
      strategy: 'A',
      side: 'buy' as const,
      pnlMinor,
      feesMinor: 0,
      currency: 'EUR' as const,
      environment,
    })
    const trades = [trade('backtest', 25000), trade('paper', 2900), trade('live', -9900)]
    expect(tradingMetrics(trades, 'EUR', 'live')).toMatchObject({ net: -9900, count: 1, wins: 0 })
    expect(tradingMetrics(trades, 'EUR', 'backtest').net).toBe(25000)
    expect(tradingMetrics(trades, 'EUR', 'paper').net).toBe(2900)
    expect(tradingMetrics(trades, 'USD', 'live').count).toBe(0)
  })
  it('lists transactions newest first', () => {
    const row = (id: string, date: string, createdAt: string) => ({
      id,
      date,
      createdAt,
      kind: 'expense' as const,
      amountMinor: 100,
      currency: 'EUR' as const,
      category: 'Other',
      description: id,
      account: 'main',
    })
    const rows = [
      row('old', '2027-01-02', '2027-01-09T10:00:00Z'),
      row('new', '2027-01-08', '2027-01-08T10:00:00Z'),
      row('newer', '2027-01-08', '2027-01-08T12:00:00Z'),
    ]
    expect(newestFirst(rows).map(item => item.id)).toEqual(['newer', 'new', 'old'])
    expect(rows[0].id).toBe('old')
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
  it('loads data saved before the profile fields existed and rejects malformed ones', () => {
    const { currency, locale, displayName, theme } = DEFAULT_STATE.preferences
    const older = { currency, locale, displayName, theme }
    expect(validateState({ ...DEFAULT_STATE, preferences: older }).preferences).toEqual(
      DEFAULT_STATE.preferences,
    )
    const profile = { email: 'sam@example.com', country: 'France', timezone: 'Europe/Paris' }
    expect(
      validateState({ ...DEFAULT_STATE, preferences: { ...older, ...profile } }).preferences,
    ).toMatchObject(profile)
    for (const field of ['email', 'country', 'timezone'])
      expect(() => validateState({ ...DEFAULT_STATE, preferences: { ...older, [field]: 5 } })).toThrow(
        'malformed preferences',
      )
    expect(() => validateState({ ...DEFAULT_STATE, preferences: { ...older, currency: undefined } })).toThrow(
      'malformed preferences',
    )
  })
  it('takes the current day from the chosen timezone', () => {
    const lateEvening = new Date('2026-12-31T23:30:00Z')
    expect(todayISO('UTC', lateEvening)).toBe('2026-12-31')
    expect(todayISO('Europe/Paris', lateEvening)).toBe('2027-01-01')
    expect(todayISO('America/New_York', new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-31')
    expect(currentDay('Pacific/Kiritimati', lateEvening).toISOString()).toBe('2027-01-01T12:00:00.000Z')
    expect(todayISO('Not/AZone', lateEvening)).toMatch(/^202[67]-\d\d-\d\d$/)
  })
})
