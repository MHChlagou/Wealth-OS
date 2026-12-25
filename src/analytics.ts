import type { Trade } from './domain'
export function equityCurve(trades: Trade[]) {
  let equity = 0,
    peak = 0
  return [...trades]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(t => {
      equity += t.pnlMinor - t.feesMinor
      peak = Math.max(peak, equity)
      return { date: t.date, equity, drawdown: peak - equity }
    })
}
export function groupByStrategy(trades: Trade[]) {
  const map = new Map<string, { count: number; net: number; wins: number }>()
  for (const t of trades) {
    const r = map.get(t.strategy) ?? { count: 0, net: 0, wins: 0 }
    const p = t.pnlMinor - t.feesMinor
    r.count++
    r.net += p
    if (p > 0) r.wins++
    map.set(t.strategy, r)
  }
  return [...map.entries()].map(([strategy, r]) => ({
    strategy,
    ...r,
    winRate: r.count ? r.wins / r.count : 0,
  }))
}
