import { describe, expect, it } from 'vitest'
import { calculatePositionSize } from '../src/risk'

describe('position sizing', () => {
  it('calculates size from explicit risk and stop inputs', () => {
    const result = calculatePositionSize(10000, 1, 0.002, 100000)
    expect(result.riskAmount).toBe(100)
    expect(result.lossPerUnit).toBe(200)
    expect(result.positionSize).toBe(0.5)
  })
  it('rejects missing or invalid risk parameters', () => {
    expect(() => calculatePositionSize(10000, 0, 10, 1)).toThrow()
    expect(() => calculatePositionSize(10000, 101, 10, 1)).toThrow()
    expect(() => calculatePositionSize(10000, 1, 0, 1)).toThrow()
  })
})
