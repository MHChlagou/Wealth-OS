import { CURRENCIES, makeId, toMinor, validDate, type Currency, type Trade, type Transaction } from './domain'
import type { createI18n } from './i18n'
import { parseCsv } from './storage'

type Translate = ReturnType<typeof createI18n>['tr']
type ImportOptions<Row> = { existing: Row[]; currency: Currency; tr: Translate }
type Cell = (column: string, fallback?: string) => string

const MAX_BYTES = 10 * 1024 * 1024

async function readRows<Row>(
  file: File,
  required: string[],
  missingHeaders: string,
  tr: Translate,
  toRow: (cell: Cell, line: number) => Row,
): Promise<Row[]> {
  if (file.size > MAX_BYTES) throw new Error(tr('CSV exceeds 10 MB'))
  const rows = parseCsv(await file.text())
  const headers = (rows.shift() ?? []).map(name => name.toLowerCase().trim())
  if (required.some(name => !headers.includes(name))) throw new Error(missingHeaders)
  return rows.map((row, index) =>
    toRow((column, fallback = '') => row[headers.indexOf(column)] ?? fallback, index + 2),
  )
}

function withoutDuplicates<Row>(rows: Row[], existing: Row[], key: (row: Row) => string): Row[] {
  const seen = new Set(existing.map(key))
  return rows.filter(row => {
    const rowKey = key(row)
    if (seen.has(rowKey)) return false
    seen.add(rowKey)
    return true
  })
}

const transactionKey = (t: Transaction) =>
  [t.date, t.kind, t.amountMinor, t.currency, t.description, t.account].join('|')
const tradeKey = (t: Trade) =>
  [t.date, t.symbol, t.side, t.pnlMinor, t.feesMinor, t.currency, t.environment, t.strategy].join('|')

/** Reads new transactions from a CSV file. Rows already recorded are skipped. */
export async function readTransactionCsv(
  file: File,
  { existing, currency: defaultCurrency, tr }: ImportOptions<Transaction>,
): Promise<Transaction[]> {
  const rows = await readRows<Transaction>(
    file,
    ['date', 'kind', 'amount', 'description'],
    tr('Required headers: date,kind,amount,description. Optional: category,account,currency.'),
    tr,
    (cell, line) => {
      const date = cell('date')
      const kind = cell('kind').toLowerCase() as Transaction['kind']
      const amount = Number(cell('amount'))
      const currency = cell('currency', defaultCurrency) as Currency
      if (!validDate(date) || !Number.isFinite(amount) || amount <= 0)
        throw new Error(tr('Invalid date or amount on CSV row {row}', { row: line }))
      if (
        !['income', 'expense', 'transfer'].includes(kind) ||
        !CURRENCIES.includes(currency) ||
        !cell('description').trim()
      )
        throw new Error(tr('Invalid kind, currency or description on CSV row {row}', { row: line }))
      const amountMinor = toMinor(amount, currency)
      if (amountMinor <= 0)
        throw new Error(
          tr('Amount is below the smallest {currency} unit on CSV row {row}', { currency, row: line }),
        )
      return {
        id: makeId(),
        date,
        kind,
        amountMinor,
        currency,
        category: cell('category', 'Other').slice(0, 60),
        description: cell('description').slice(0, 120),
        account: cell('account', 'Imported account').slice(0, 60),
        createdAt: new Date().toISOString(),
      }
    },
  )
  const added = withoutDuplicates(rows, existing, transactionKey)
  if (!added.length) throw new Error(tr('No new transactions to import (all rows were duplicates).'))
  return added
}

/** Reads new closed trades from a CSV file. Rows already recorded are skipped. */
export async function readTradeCsv(
  file: File,
  { existing, currency: defaultCurrency, tr }: ImportOptions<Trade>,
): Promise<Trade[]> {
  const rows = await readRows<Trade>(
    file,
    ['date', 'symbol', 'side', 'pnl'],
    tr('Required CSV headers: date,symbol,side,pnl. Optional: strategy,fees,currency,environment.'),
    tr,
    (cell, line) => {
      const pnl = Number(cell('pnl'))
      const fees = Number(cell('fees', '0'))
      const currency = cell('currency', defaultCurrency) as Currency
      const environment = cell('environment', 'backtest') as Trade['environment']
      const side = cell('side').toLowerCase() as Trade['side']
      if (!validDate(cell('date')) || !Number.isFinite(pnl) || !Number.isFinite(fees) || fees < 0)
        throw new Error(tr('Invalid date or amount on CSV row {row}', { row: line }))
      if (
        !['buy', 'sell'].includes(side) ||
        !CURRENCIES.includes(currency) ||
        !['backtest', 'paper', 'live'].includes(environment)
      )
        throw new Error(tr('Invalid side, currency or environment on CSV row {row}', { row: line }))
      if (!cell('symbol').trim()) throw new Error(tr('Missing symbol on CSV row {row}', { row: line }))
      return {
        id: makeId(),
        date: cell('date'),
        symbol: cell('symbol').slice(0, 30),
        strategy: cell('strategy', 'Imported').slice(0, 80),
        side,
        pnlMinor: toMinor(pnl, currency),
        feesMinor: toMinor(fees, currency),
        currency,
        environment,
      }
    },
  )
  if (!rows.length) throw new Error(tr('No trade rows found.'))
  const added = withoutDuplicates(rows, existing, tradeKey)
  if (!added.length) throw new Error(tr('No new trades to import (all rows were duplicates).'))
  return added
}
