import { describe, it, expect } from 'vitest'
import { parseAmount } from '../src/amounts'
import { guessCategory, parseQuickEntry } from '../src/categorize'
import { DEFAULT_STATE, validateState, type Transaction } from '../src/domain'
import { createI18n } from '../src/i18n'
import { parseStatementDate, readStatement } from '../src/statement-import'

const { tr } = createI18n('en')
const options = { existing: [] as Transaction[], currency: 'EUR' as const, tr }
const file = (...lines: string[]) => new File([lines.join('\r\n')], 'statement.csv')
const summary = ({ rows }: Awaited<ReturnType<typeof readStatement>>) =>
  rows.map(({ transaction: t, status }) => [t.date, t.kind, t.amountMinor, t.description, status])

describe('amounts as people write them', () => {
  it.each([
    ['12,50', 12.5],
    ['12.50', 12.5],
    ['1 234,56 €', 1234.56],
    ['1.234,56', 1234.56],
    ['1,234.56', 1234.56],
    ['1,234,567', 1234567],
    ['3,000', 3000],
    ['-45,20', -45.2],
    ['−45,20', -45.2],
    ['45,20-', -45.2],
    ['(12.00)', -12],
    ['+7', 7],
  ])('reads %s', (text, amount) => {
    expect(parseAmount(text, 'EUR')).toBeCloseTo(amount, 8)
  })
  it('knows that dinars have three decimals', () => {
    expect(parseAmount('3,250', 'TND')).toBe(3.25)
  })
  it.each(['', 'abc', '-', '99999999999999'])('refuses %j', text => {
    expect(parseAmount(text, 'EUR')).toBeNaN()
  })
})

describe('bank statements', () => {
  it('reads a French export with debit and credit columns', async () => {
    const statement = await readStatement(
      file(
        'Date;Libellé;Débit;Crédit',
        '22/12/2026;CB SUPERMARCHE;-45,20;',
        '28/12/2026;VIR SALAIRE;;2 450,00',
      ),
      options,
    )
    expect(summary(statement)).toEqual([
      ['2026-12-22', 'expense', 4520, 'CB SUPERMARCHE', 'new'],
      ['2026-12-28', 'income', 245000, 'VIR SALAIRE', 'new'],
    ])
    expect(statement.rows.map(row => row.transaction.category)).toEqual(['Groceries', 'Salary'])
    const transactions = statement.rows.map(row => row.transaction)
    expect(validateState({ ...DEFAULT_STATE, transactions }).transactions).toHaveLength(2)
  })
  it('reads Windows-1252 text and lines above the column names', async () => {
    const text =
      'Compte n° 0000;\r\nSolde;1 200,00\r\n\r\nDate opération;Libellé;Montant\r\n03/01/2027;CAFÉ;-3,20\r\n'
    const bytes = Uint8Array.from(text, character => character.charCodeAt(0))
    const statement = await readStatement(new File([bytes], 'statement.csv'), options)
    expect(summary(statement)).toEqual([['2027-01-03', 'expense', 320, 'CAFÉ', 'new']])
  })
  it('reads English and tab-separated exports, and the currency of each row', async () => {
    const english = await readStatement(
      file(
        'Date,Description,Paid out,Paid in,Currency',
        '2027-01-03,"Lunch, team",12.345,,TND',
        '2027-01-04,Refund,,8,XXX',
      ),
      options,
    )
    expect(english.rows.map(({ transaction: t }) => [t.amountMinor, t.currency, t.kind])).toEqual([
      [12345, 'TND', 'expense'],
    ])
    expect(english.unread).toEqual([{ line: 3, reason: 'Currency not recognised' }])
    const tabs = await readStatement(file('Date\tLabel\tAmount', '03.01.27\tBus\t-2.10'), options)
    expect(summary(tabs)).toEqual([['2027-01-03', 'expense', 210, 'Bus', 'new']])
  })
  it('lists the rows it cannot read and keeps the others', async () => {
    const statement = await readStatement(
      file(
        'Date;Libellé;Montant',
        '31/02/2027;Bad day;-5',
        '01/03/2027;;-5',
        '01/03/2027;Zero;0',
        '01/03/2027;Good;-5',
      ),
      options,
    )
    expect(statement.rows).toHaveLength(1)
    expect(statement.unread).toEqual([
      { line: 2, reason: 'Date not recognised' },
      { line: 3, reason: 'Label missing' },
      { line: 4, reason: 'Amount missing or zero' },
    ])
  })
  it('treats money moved to savings as a transfer', async () => {
    const statement = await readStatement(
      file('Date;Libellé;Montant', '01/03/2027;VIR VERS LIVRET A;-200'),
      options,
    )
    expect(statement.rows[0].transaction.kind).toBe('transfer')
  })
  it('leaves out recorded rows but keeps two equal purchases', async () => {
    const lines = ['Date;Libellé;Montant', '01/03/2027;Café;-3,20', '01/03/2027;Café;-3,20']
    const both = await readStatement(file(...lines), options)
    expect(both.rows.map(row => row.status)).toEqual(['new', 'new'])
    const existing = [both.rows[0].transaction]
    const again = await readStatement(file(...lines), { ...options, existing })
    expect(again.rows.map(row => row.status)).toEqual(['duplicate', 'new'])
    const all = await readStatement(file(...lines), {
      ...options,
      existing: both.rows.map(row => row.transaction),
    })
    expect(all.rows.map(row => row.status)).toEqual(['duplicate', 'duplicate'])
  })
  it('asks about an equal amount typed under another name a few days before', async () => {
    const [{ transaction }] = (
      await readStatement(file('Date;Libellé;Montant', '27/02/2027;Café;-3,20'), options)
    ).rows
    const statement = await readStatement(
      file('Date;Libellé;Montant', '01/03/2027;CB SUMUP 1234;-3,20', '20/03/2027;CB SUMUP 1234;-3,20'),
      { ...options, existing: [transaction] },
    )
    expect(statement.rows.map(row => row.status)).toEqual(['possible', 'new'])
  })
  it('still reads its own format', async () => {
    const statement = await readStatement(
      file('date,kind,amount,description,account', '2026-12-01,expense,5,Coffee,Joint'),
      options,
    )
    expect(statement.rows[0]).toMatchObject({
      status: 'new',
      transaction: { account: 'Joint', amountMinor: 500 },
    })
  })
  it('explains a file it cannot use', async () => {
    await expect(readStatement(file('a;b', '1;2'), options)).rejects.toThrow('no date, label and amount')
    await expect(readStatement(file('Date;Libellé;Montant'), options)).rejects.toThrow('no transactions')
  })
  it('reads European dates only when they exist', () => {
    expect(parseStatementDate('1/2/2027')).toBe('2027-02-01')
    expect(parseStatementDate('2027-02-01 10:30')).toBe('2027-02-01')
    expect(parseStatementDate('30/02/2027')).toBeNull()
    expect(parseStatementDate('soon')).toBeNull()
  })
})

describe('quick entry', () => {
  it.each([
    ['Café 3,20', 'Café', 320],
    ['3.20 coffee', 'coffee', 320],
    ['Rent 1 200', 'Rent', 120000],
    ['Pizza 2 pers 24 €', 'Pizza 2 pers', 2400],
    ['Taxi €12.50', 'Taxi', 1250],
  ])('reads %s', (text, description, amountMinor) => {
    expect(parseQuickEntry(text, 'EUR')).toEqual({ description, amountMinor, currency: 'EUR' })
  })
  it.each([
    ['Coffee 4.50 CHF', 'EUR', 'Coffee', 450, 'CHF'],
    ['café 4,50 chf', 'EUR', 'café', 450, 'CHF'],
    ['Taxi TND 3,500', 'EUR', 'Taxi', 3500, 'TND'],
    ['Lunch £8', 'EUR', 'Lunch', 800, 'GBP'],
    ['Lunch $8', 'EUR', 'Lunch', 800, 'USD'],
    ['Lunch $8', 'CAD', 'Lunch', 800, 'CAD'],
    ['Lunch 3 €', 'TND', 'Lunch', 300, 'EUR'],
    ['2 top 12', 'EUR', '2 top', 1200, 'EUR'],
  ] as const)('reads the currency of %s in %s', (text, own, description, amountMinor, currency) => {
    expect(parseQuickEntry(text, own)).toEqual({ description, amountMinor, currency })
  })
  it.each(['', 'Coffee', '3,20', 'Coffee 0', '0.001 x'])('refuses %j', text => {
    expect(parseQuickEntry(text, 'EUR')).toBeNull()
  })
})

describe('currency column', () => {
  it('leaves out rows in a currency it does not know', async () => {
    const csv =
      'Date,Description,Amount,Currency\n2027-01-02,Coins,-1000,XBT\n2027-01-02,Tea,-3,€\n2027-01-02,Bus,-2,'
    const { rows, unread } = await readStatement(new File([csv], 'a.csv'), options)
    expect(rows.map(row => [row.transaction.description, row.transaction.currency])).toEqual([
      ['Tea', 'EUR'],
      ['Bus', 'EUR'],
    ])
    expect(unread).toEqual([{ line: 2, reason: 'Currency not recognised' }])
  })
})

describe('categories', () => {
  const past = (description: string, category: string, date = '2027-01-01'): Transaction => ({
    id: description + date,
    date,
    kind: 'expense',
    amountMinor: 100,
    currency: 'EUR',
    category,
    description,
    account: 'main',
    createdAt: '',
  })
  it('knows common words in both languages', () => {
    expect(guessCategory('Boulangerie du coin', 'expense', [])).toBe('Groceries')
    expect(guessCategory('Pharmacy', 'expense', [])).toBe('Health')
    expect(guessCategory('Unknown shop', 'expense', [])).toBe('Other')
    expect(guessCategory('VIR SALAIRE MARS', 'income', [])).toBe('Salary')
  })
  it('follows the last choice made for the same shop', () => {
    const history = [
      past('CB 0412 COMPTOIR LYON 14/01', 'Shopping'),
      past('CB 0518 COMPTOIR LYON 02/02', 'Restaurants', '2027-02-02'),
    ]
    expect(guessCategory('CB 0611 COMPTOIR LYON 09/03', 'expense', history)).toBe('Restaurants')
    expect(guessCategory('CB 0611', 'expense', history)).toBe('Other')
  })
})
