import { describe, it, expect } from 'vitest'
import { readTradeCsv, readTransactionCsv } from '../src/csv-import'
import { DEFAULT_STATE, validateState } from '../src/domain'
import { createI18n } from '../src/i18n'
const { tr } = createI18n('en')
const csv = (...lines: string[]) => new File([lines.join('\n')], 'rows.csv')
const options = { existing: [], currency: 'EUR' as const, tr }
const TRANSACTIONS = 'date,kind,amount,description'
const TRADES = 'date,symbol,side,pnl'
describe('transaction CSV', () => {
  it('fills defaults, keeps currency decimals and loads back', async () => {
    const rows = await readTransactionCsv(
      csv(
        TRANSACTIONS + ',currency',
        '2026-12-01,Expense,12.345,Lunch,TND',
        '2026-12-02,income,10,Refund,EUR',
      ),
      options,
    )
    expect(rows[0]).toMatchObject({ kind: 'expense', amountMinor: 12345, currency: 'TND', category: 'Other' })
    expect(rows[1]).toMatchObject({ amountMinor: 1000, account: 'Imported account' })
    expect(validateState({ ...DEFAULT_STATE, transactions: rows }).transactions).toHaveLength(2)
  })
  it('skips rows already recorded and repeated rows', async () => {
    const line = '2026-12-01,expense,5,Coffee'
    const existing = await readTransactionCsv(csv(TRANSACTIONS, line, line), options)
    expect(existing).toHaveLength(1)
    await expect(readTransactionCsv(csv(TRANSACTIONS, line), { ...options, existing })).rejects.toThrow(
      'all rows were duplicates',
    )
  })
  it.each([
    ['date,amount', '2026-12-01,5', 'Required headers'],
    [TRANSACTIONS, '2026-02-30,expense,5,Lunch', 'Invalid date or amount on CSV row 2'],
    [TRANSACTIONS, '2026-12-01,expense,-5,Lunch', 'Invalid date or amount on CSV row 2'],
    [TRANSACTIONS, '2026-12-01,gift,5,Lunch', 'Invalid kind'],
    [TRANSACTIONS, '2026-12-01,expense,5, ', 'Invalid kind'],
    [TRANSACTIONS, '2026-12-01,expense,0.001,Lunch', 'below the smallest EUR unit'],
  ])('rejects %s / %s', async (header, line, message) => {
    await expect(readTransactionCsv(csv(header, line), options)).rejects.toThrow(message)
  })
})
describe('trade CSV', () => {
  it('reads losses and fees and loads back', async () => {
    const trades = await readTradeCsv(csv(TRADES + ',fees', '2026-12-01,XAUUSD,BUY,-20.5,1.2'), options)
    expect(trades[0]).toMatchObject({ pnlMinor: -2050, feesMinor: 120, environment: 'backtest', side: 'buy' })
    expect(validateState({ ...DEFAULT_STATE, trades }).trades).toHaveLength(1)
  })
  it.each([
    ['2026-99-99,XAUUSD,buy,5', 'Invalid date or amount on CSV row 2'],
    ['2026-12-01, ,buy,5', 'Missing symbol on CSV row 2'],
    ['2026-12-01,XAUUSD,hold,5', 'Invalid side'],
  ])('rejects %s', async (line, message) => {
    await expect(readTradeCsv(csv(TRADES, line), options)).rejects.toThrow(message)
  })
  it('reports an empty file', async () => {
    await expect(readTradeCsv(csv(TRADES), options)).rejects.toThrow('No trade rows found')
  })
})
