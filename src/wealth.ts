import {
  currentDay,
  type AssetClass,
  type Currency,
  type WealthHistorySnapshot,
  type WealthState,
} from './domain'

export interface WealthSnapshot {
  currency: Currency
  totalAssets: number
  totalLiabilities: number
  netWorth: number
  liquidGoalAssets: number
  liquidGoalTotal: number
  unrealizedPnl: number
  staleAssetIds: string[]
  futureValuationAssetIds: string[]
  assetAllocation: { assetClass: AssetClass; value: number }[]
}

/**
 * Builds a currency-scoped wealth snapshot. It deliberately performs no FX
 * conversion and never treats trading journal P/L as an asset or cash balance.
 */
export function buildWealthSnapshot(
  state: WealthState,
  currency: Currency,
  asOf = currentDay(state.preferences.timezone),
  staleAfterDays = 30,
): WealthSnapshot {
  if (!Number.isInteger(staleAfterDays) || staleAfterDays < 0) {
    throw new Error('staleAfterDays must be a non-negative integer')
  }

  const assets = state.assets.filter(asset => asset.currency === currency)
  const liabilities = state.liabilities.filter(item => item.currency === currency)
  const totalAssets = safeSum(assets.map(asset => asset.marketValueMinor))
  const totalLiabilities = safeSum(liabilities.map(item => item.balanceMinor))
  const liquidGoalAssets = safeSum(
    assets.filter(asset => asset.includeInLiquidGoal).map(asset => asset.marketValueMinor),
  )
  const unrealizedPnl = safeSum(assets.map(asset => asset.marketValueMinor - asset.costBasisMinor))
  const asOfDay = Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate())
  const staleAssetIds: string[] = []
  const futureValuationAssetIds: string[] = []

  for (const asset of assets) {
    const valuationDay = Date.parse(asset.valuationDate + 'T00:00:00.000Z')
    const ageDays = Math.floor((asOfDay - valuationDay) / 86_400_000)
    if (ageDays < 0) futureValuationAssetIds.push(asset.id)
    else if (ageDays > staleAfterDays) staleAssetIds.push(asset.id)
  }

  const allocation = new Map<AssetClass, number>()
  for (const asset of assets) {
    allocation.set(asset.assetClass, (allocation.get(asset.assetClass) ?? 0) + asset.marketValueMinor)
  }

  return {
    currency,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
    liquidGoalAssets,
    liquidGoalTotal: safeSum([
      ...(state.goal.currency === currency ? [state.goal.startingMinor] : []),
      liquidGoalAssets,
    ]),
    unrealizedPnl,
    staleAssetIds,
    futureValuationAssetIds,
    assetAllocation: [...allocation.entries()]
      .map(([assetClass, value]) => ({ assetClass, value }))
      .sort((a, b) => b.value - a.value),
  }
}

function safeSum(values: number[]): number {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (!Number.isSafeInteger(total)) throw new Error('Wealth total exceeds safe integer precision')
  return total
}

/** Capture the current recorded balances as a dated, currency-scoped point-in-time record. */
export function captureWealthHistory(
  state: WealthState,
  currency: Currency,
  date: string,
  capturedAt = new Date().toISOString(),
): WealthHistorySnapshot {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date + 'T00:00:00.000Z')) ||
    new Date(date + 'T00:00:00.000Z').toISOString().slice(0, 10) !== date
  ) {
    throw new Error('Snapshot date must be a valid YYYY-MM-DD date')
  }
  if (Number.isNaN(Date.parse(capturedAt))) throw new Error('Capture timestamp must be valid')
  const snapshot = buildWealthSnapshot(state, currency, new Date(date + 'T12:00:00.000Z'))
  return {
    id: currency + ':' + date,
    date,
    currency,
    totalAssets: snapshot.totalAssets,
    totalLiabilities: snapshot.totalLiabilities,
    netWorth: snapshot.netWorth,
    liquidGoalTotal: snapshot.liquidGoalTotal,
    capturedAt,
    source: 'manual',
  }
}

/** Upsert one snapshot per currency and calendar date; never mixes currencies. */
export function upsertWealthHistory(
  history: WealthHistorySnapshot[],
  snapshot: WealthHistorySnapshot,
): WealthHistorySnapshot[] {
  return [...history.filter(item => item.id !== snapshot.id), snapshot].sort(
    (a, b) => a.date.localeCompare(b.date) || a.currency.localeCompare(b.currency),
  )
}
