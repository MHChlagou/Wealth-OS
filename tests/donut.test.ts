import { describe, it, expect } from 'vitest'
import { donutSlices } from '../src/ui/donut'
describe('donut slices', () => {
  it('draws nothing without a total', () => {
    expect(donutSlices([])).toEqual([])
    expect(donutSlices([0, 0]).every(slice => slice.length === 0)).toBe(true)
  })
  it('closes the ring for a single part', () => {
    expect(donutSlices([500])).toEqual([{ start: 0, length: 100 }])
  })
  it('keeps every part visible, in proportion and without overlap', () => {
    const slices = donutSlices([75_000, 24_999, 1])
    expect(slices[1].start).toBeCloseTo(75)
    for (const [index, slice] of slices.entries()) {
      expect(slice.length).toBeGreaterThan(0)
      expect(slice.start + slice.length).toBeLessThan(slices[index + 1]?.start ?? 100.001)
    }
  })
})
