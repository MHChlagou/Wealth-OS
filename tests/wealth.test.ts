import { describe, expect, it } from 'vitest'
import { DEFAULT_STATE, type WealthState } from '../src/domain'
import { buildWealthSnapshot, captureWealthHistory, upsertWealthHistory } from '../src/wealth'

function fixture(): WealthState {
  const state = structuredClone(DEFAULT_STATE)
  state.goal.startingMinor = 10_000
  state.assets = [
    {
      id: 'cash',
      name: 'Cash',
      symbol: '',
      assetClass: 'cash',
      quantity: 1,
      costBasisMinor: 50_000,
      marketValueMinor: 50_000,
      currency: 'EUR',
      valuationDate: '2027-01-01',
      includeInLiquidGoal: true,
    },
    {
      id: 'equity',
      name: 'ETF',
      symbol: 'ETF',
      assetClass: 'etf',
      quantity: 2,
      costBasisMinor: 80_000,
      marketValueMinor: 90_000,
      currency: 'EUR',
      valuationDate: '2027-02-20',
      includeInLiquidGoal: false,
    },
    {
      id: 'usd',
      name: 'USD cash',
      symbol: '',
      assetClass: 'cash',
      quantity: 1,
      costBasisMinor: 100_000,
      marketValueMinor: 100_000,
      currency: 'USD',
      valuationDate: '2027-02-20',
      includeInLiquidGoal: true,
    },
  ]
  state.liabilities = [
    { id: 'loan', name: 'Loan', balanceMinor: 20_000, currency: 'EUR', updatedAt: '2027-02-20' },
    { id: 'usd-debt', name: 'USD debt', balanceMinor: 5_000, currency: 'USD', updatedAt: '2027-02-20' },
  ]
  state.trades = [
    {
      id: 'trade',
      date: '2027-02-20',
      symbol: 'EURUSD',
      strategy: 'test',
      side: 'buy',
      pnlMinor: 999_999,
      feesMinor: 0,
      currency: 'EUR',
      environment: 'live',
    },
  ]
  return state
}

describe('wealth snapshot', () => {
  it('calculates assets, liabilities and net worth in one currency only', () => {
    const snapshot = buildWealthSnapshot(fixture(), 'EUR', new Date('2027-02-20T12:00:00Z'))
    expect(snapshot.totalAssets).toBe(140_000)
    expect(snapshot.totalLiabilities).toBe(20_000)
    expect(snapshot.netWorth).toBe(120_000)
  })

  it('counts only explicitly eligible assets toward the liquid savings goal', () => {
    const snapshot = buildWealthSnapshot(fixture(), 'EUR', new Date('2027-02-20T12:00:00Z'))
    expect(snapshot.liquidGoalAssets).toBe(50_000)
    expect(snapshot.liquidGoalTotal).toBe(60_000)
  })

  it('does not apply the savings goal starting amount to another currency', () => {
    const snapshot = buildWealthSnapshot(fixture(), 'USD', new Date('2027-02-20T12:00:00Z'))
    expect(snapshot.liquidGoalTotal).toBe(100_000)
  })

  it('reports unrealized asset P/L without adding trading journal P/L', () => {
    const snapshot = buildWealthSnapshot(fixture(), 'EUR', new Date('2027-02-20T12:00:00Z'))
    expect(snapshot.unrealizedPnl).toBe(10_000)
    expect(snapshot.netWorth).toBe(120_000)
  })

  it('identifies stale and future-dated valuations', () => {
    const snapshot = buildWealthSnapshot(fixture(), 'EUR', new Date('2027-02-20T12:00:00Z'), 30)
    expect(snapshot.staleAssetIds).toEqual(['cash'])
    expect(snapshot.futureValuationAssetIds).toEqual([])
  })

  it('returns a sorted asset-class allocation', () => {
    const snapshot = buildWealthSnapshot(fixture(), 'EUR', new Date('2027-02-20T12:00:00Z'))
    expect(snapshot.assetAllocation).toEqual([
      { assetClass: 'etf', value: 90_000 },
      { assetClass: 'cash', value: 50_000 },
    ])
  })

  it('rejects invalid freshness windows and unsafe totals', () => {
    expect(() => buildWealthSnapshot(fixture(), 'EUR', new Date(), -1)).toThrow()
    const state = fixture()
    state.assets[0].marketValueMinor = Number.MAX_SAFE_INTEGER
    state.assets[1].marketValueMinor = 1
    expect(() => buildWealthSnapshot(state, 'EUR')).toThrow('safe integer precision')
  })
})

describe('net worth history', () => {
  it('captures a dated currency-scoped point-in-time record', () => {
    const snapshot = captureWealthHistory(fixture(), 'EUR', '2027-02-20', '2027-02-20T12:00:00.000Z')
    expect(snapshot).toMatchObject({
      id: 'EUR:2027-02-20',
      date: '2027-02-20',
      currency: 'EUR',
      totalAssets: 140_000,
      totalLiabilities: 20_000,
      netWorth: 120_000,
      liquidGoalTotal: 60_000,
      source: 'manual',
    })
  })
  it('upserts the same currency/date and keeps other currencies and dates', () => {
    const first = captureWealthHistory(fixture(), 'EUR', '2027-02-20', '2027-02-20T12:00:00Z')
    const updated = { ...first, netWorth: 125_000, capturedAt: '2027-02-20T13:00:00Z' }
    const usd = captureWealthHistory(fixture(), 'USD', '2027-02-20', '2027-02-20T12:00:00Z')
    const older = captureWealthHistory(fixture(), 'EUR', '2027-01-31', '2027-01-31T12:00:00Z')
    const result = upsertWealthHistory([first, usd, older], updated)
    expect(result).toHaveLength(3)
    expect(result.find(item => item.id === first.id)?.netWorth).toBe(125_000)
    expect(result.map(item => item.id)).toEqual(['EUR:2027-01-31', 'EUR:2027-02-20', 'USD:2027-02-20'])
  })
  it('rejects invalid dates and timestamps', () => {
    expect(() => captureWealthHistory(fixture(), 'EUR', '2027-02-30')).toThrow('valid YYYY-MM-DD')
    expect(() => captureWealthHistory(fixture(), 'EUR', '2027-02-20', 'not-a-date')).toThrow('timestamp')
  })
})
