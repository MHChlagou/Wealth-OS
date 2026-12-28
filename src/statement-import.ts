import { parseAmount, readCurrency } from './amounts'
import { daysBetween } from './calendar'
import { guessCategory } from './categorize'
import { readTransactionCsv } from './csv-import'
import { makeId, toMinor, validDate, type Currency, type Transaction } from './domain'
import type { createI18n, Text } from './i18n'
import { parseCsv } from './storage'
import { plainText } from './text-match'

type Translate = ReturnType<typeof createI18n>['tr']
/** `duplicate`: recorded already. `possible`: same amount within a few days under another name. */
export type RowStatus = 'new' | 'possible' | 'duplicate'
export interface StatementRow {
  transaction: Transaction
  status: RowStatus
}
export interface Statement {
  rows: StatementRow[]
  /** Lines that could not be read, counted from the top of the file. */
  unread: { line: number; reason: Text }[]
}

const MAX_BYTES = 10 * 1024 * 1024
/** Some banks put the account and its balance above the column names. */
const MAX_LINES_ABOVE_HEADER = 20
/** A card payment typed on the day can reach the statement a few days later. */
const POSSIBLE_WINDOW_DAYS = 3

/** French banks often export Windows-1252, where accented headers are not valid UTF-8. */
export function decodeStatement(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** Accepts 2027-01-31, 31/01/2027, 31.01.27 and similar. The day comes before the month, as in Europe. */
export function parseStatementDate(text: string): string | null {
  const value = text.trim()
  if (validDate(value.slice(0, 10)) && /^\S{10}(?:[T ].*)?$/.test(value)) return value.slice(0, 10)
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(value)
  if (!match) return null
  const [, day, month, year] = match
  const date = [year.padStart(4, '20'), month.padStart(2, '0'), day.padStart(2, '0')].join('-')
  return validDate(date) ? date : null
}

type Columns = {
  date: number
  description: number
  amount: number
  debit: number
  credit: number
  currency: number
}
/** Column names, best first. They are compared without accents, spaces or case. */
const NAMES: Record<keyof Columns, RegExp[]> = {
  date: [/^(date|dateoperation|datedoperation|datedeloperation|transactiondate)$/, /^date|date$/],
  description: [
    /^(description|libelle|label|libelleoperation|libellesimplifie)$/,
    /^(libelle|intitule|operation|motif|details?|name|payee|communication)/,
  ],
  amount: [/^(amount|montant)$/, /^(amount|montant|value|total)/],
  debit: [/^(debit|withdrawal|paidout|moneyout)/],
  credit: [/^(credit|deposit|paidin|moneyin)/],
  currency: [/^(currency|devise)$/],
}
function findColumns(row: string[]): Columns | null {
  const headers = row.map(name => plainText(name).replaceAll(' ', ''))
  const find = (patterns: RegExp[]) => {
    for (const pattern of patterns) {
      const index = headers.findIndex(header => pattern.test(header))
      if (index >= 0) return index
    }
    return -1
  }
  const columns = Object.fromEntries(
    Object.entries(NAMES).map(([key, patterns]) => [key, find(patterns)]),
  ) as Columns
  const hasAmount = columns.amount >= 0 || (columns.debit >= 0 && columns.credit >= 0)
  return columns.date >= 0 && columns.description >= 0 && hasAmount ? columns : null
}
function readTable(text: string) {
  for (const delimiter of [';', ',', '\t', '|']) {
    let rows: { cells: string[]; line: number }[]
    try {
      rows = parseCsv(text, delimiter).map((cells, index) => ({ cells, line: index + 1 }))
    } catch {
      continue
    }
    for (let index = 0; index < Math.min(rows.length, MAX_LINES_ABOVE_HEADER); index++) {
      const columns = findColumns(rows[index].cells)
      if (columns) return { header: rows[index].cells, columns, rows: rows.slice(index + 1) }
    }
  }
  return null
}

/** Money moved to one's own savings is a transfer, not an expense. */
const isOwnTransfer = (description: string) =>
  /\b(vir|virement|transfer)\b.*\b(livret|epargne|savings|ldds?|pel|pea)\b/.test(plainText(description))

/** Marks rows already recorded. Two equal lines stay two purchases when only one of them is recorded. */
export function markDuplicates(added: Transaction[], existing: Transaction[]): StatementRow[] {
  const key = (item: Transaction) =>
    [item.date, item.kind, item.amountMinor, item.currency, plainText(item.description)].join('|')
  const recorded = new Map<string, Transaction[]>()
  for (const item of existing) recorded.set(key(item), [...(recorded.get(key(item)) ?? []), item])
  const matched = new Set<Transaction>()
  const rows = added.map((transaction): StatementRow => {
    const same = recorded.get(key(transaction))?.pop()
    if (same) matched.add(same)
    return { transaction, status: same ? 'duplicate' : 'new' }
  })
  for (const row of rows) {
    if (row.status !== 'new') continue
    const { date, kind, amountMinor, currency } = row.transaction
    const similar = existing.find(
      item =>
        !matched.has(item) &&
        item.kind === kind &&
        item.amountMinor === amountMinor &&
        item.currency === currency &&
        Math.abs(daysBetween(item.date, date)) <= POSSIBLE_WINDOW_DAYS,
    )
    if (!similar) continue
    matched.add(similar)
    row.status = 'possible'
  }
  return rows
}

/** Reads a statement as the bank exports it. Nothing leaves the browser, and nothing is saved yet. */
export async function readStatement(
  file: File,
  { existing, currency: defaultCurrency, tr }: { existing: Transaction[]; currency: Currency; tr: Translate },
): Promise<Statement> {
  if (file.size > MAX_BYTES) throw new Error(tr('CSV exceeds 10 MB'))
  const table = readTable(decodeStatement(await file.arrayBuffer()))
  // Wealth OS's own format names the kind of each row.
  if (!table || table.header.some(name => plainText(name) === 'kind')) {
    if (!table) throw new Error(tr('This file has no date, label and amount columns.'))
    const rows = await readTransactionCsv(file, { existing, currency: defaultCurrency, tr })
    return { rows: rows.map(transaction => ({ transaction, status: 'new' })), unread: [] }
  }
  const { columns, rows } = table
  const added: Transaction[] = []
  const unread: Statement['unread'] = []
  const createdAt = new Date().toISOString()
  for (const { cells, line } of rows) {
    const cell = (column: keyof Columns) => (columns[column] < 0 ? '' : (cells[columns[column]] ?? ''))
    const code = cell('currency')
    const known = code ? readCurrency(code, defaultCurrency) : defaultCurrency
    const currency = known ?? defaultCurrency
    const date = parseStatementDate(cell('date'))
    const description = cell('description').replace(/\s+/g, ' ').trim()
    let amount = parseAmount(cell('amount'), currency)
    if (columns.amount < 0 || Number.isNaN(amount)) {
      // Some banks sign the debit column and some do not. Either way it is money going out.
      const debit = Math.abs(parseAmount(cell('debit'), currency)) || 0
      const credit = parseAmount(cell('credit'), currency) || 0
      amount = debit && credit ? Number.NaN : credit || -debit
    }
    const amountMinor = Number.isFinite(amount) ? toMinor(Math.abs(amount), currency) : 0
    if (!date) unread.push({ line, reason: 'Date not recognised' })
    else if (!known) unread.push({ line, reason: 'Currency not recognised' })
    else if (!description) unread.push({ line, reason: 'Label missing' })
    else if (!amountMinor) unread.push({ line, reason: 'Amount missing or zero' })
    else {
      const kind = isOwnTransfer(description) ? 'transfer' : amount > 0 ? 'income' : 'expense'
      added.push({
        id: makeId(),
        date,
        kind,
        amountMinor,
        currency,
        category: guessCategory(description, kind, existing),
        description: description.slice(0, 120),
        account: 'Imported account',
        createdAt,
      })
    }
  }
  if (!added.length && !unread.length) throw new Error(tr('This file has no transactions.'))
  return { rows: markDuplicates(added, existing), unread }
}
