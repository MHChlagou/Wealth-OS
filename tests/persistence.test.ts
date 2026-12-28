import { describe, it, expect } from 'vitest'
import { DEFAULT_STATE, type WealthState } from '../src/domain'
import { hasRecords, keepStorage, needsBackup } from '../src/persistence'

const state = (patch: Partial<WealthState> = {}): WealthState => ({
  ...structuredClone(DEFAULT_STATE),
  ...patch,
})
const transactions: WealthState['transactions'] = [
  {
    id: 't',
    date: '2027-01-05',
    kind: 'expense',
    amountMinor: 100,
    currency: 'EUR',
    category: 'Other',
    description: 'Tea',
    account: 'main',
    createdAt: '2027-01-05T10:00:00.000Z',
  },
]
describe('keeping the data', () => {
  it('reminds about a copy after a month, and never without records', () => {
    expect(needsBackup(state(), '2027-06-01')).toBe(false)
    expect(needsBackup(state({ transactions }), '2027-01-20')).toBe(false)
    expect(needsBackup(state({ transactions }), '2027-02-04')).toBe(true)
    expect(needsBackup(state({ transactions, backup: { lastOn: '2027-02-01' } }), '2027-02-04')).toBe(false)
  })
  it('tells an empty app from a used one', () => {
    expect(hasRecords(state())).toBe(false)
    expect(hasRecords(state({ transactions }))).toBe(true)
  })
  it('accepts a browser that refuses or cannot protect the storage', async () => {
    expect(await keepStorage({ persist: async () => true })).toBe(true)
    expect(await keepStorage({ persist: async () => Promise.reject(new Error('no')) })).toBe(false)
    expect(await keepStorage(undefined)).toBe(false)
  })
})
