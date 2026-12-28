import { describe, it, expect } from 'vitest'
import { axisTicks } from '../src/ui/line-chart'
describe('chart axis', () => {
  it.each([
    [2_510_000, 3_380_535],
    [-90_000, 40_000],
    [-500, -100],
    [0, 0],
    [7, 7],
  ])('covers %i to %i and includes zero', (low, high) => {
    const ticks = axisTicks(low, high)
    expect(ticks).toContain(0)
    expect(ticks[0]).toBeLessThanOrEqual(Math.min(low, 0))
    expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(Math.max(high, 0))
    expect(ticks.length).toBeGreaterThanOrEqual(2)
    expect(ticks.length).toBeLessThanOrEqual(6)
  })
})
