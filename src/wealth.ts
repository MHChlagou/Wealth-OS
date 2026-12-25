import type { AssetClass, Currency, WealthState } from './domain'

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
  asOf = new Date(),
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
  const unrealizedPnl = safeSum(
    assets.map(asset => asset.marketValueMinor - asset.costBasisMinor),
  )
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
    liquidGoalTotal: safeSum([state.goal.startingMinor, liquidGoalAssets]),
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
