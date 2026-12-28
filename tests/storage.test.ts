import { describe, it, expect } from 'vitest'
import { DEFAULT_STATE, validateState } from '../src/domain'
import { parseCsv, importReserveBackup, encryptBackup, decryptBackup } from '../src/storage'
describe('data imports', () => {
  it('parses quoted CSV fields and escaped quotes', () => {
    expect(parseCsv('date,description\n2027-01-01,"Rent, apartment"\n2027-01-02,"He said ""ok"""')).toEqual([
      ['date', 'description'],
      ['2027-01-01', 'Rent, apartment'],
      ['2027-01-02', 'He said "ok"'],
    ])
  })
  it('encrypts and decrypts a backup and rejects a wrong password', async () => {
    const blob = await encryptBackup(structuredClone(DEFAULT_STATE), 'correct horse battery staple')
    const restored = await decryptBackup(blob, 'correct horse battery staple')
    expect(restored.schemaVersion).toBe(1)
    await expect(decryptBackup(blob, 'incorrect horse battery staple')).rejects.toThrow('Incorrect password')
  })
  it('imports Reserve backup ledger and recurring payments', async () => {
    const payload = {
      format: 'reserve-backup',
      backupVersion: 1,
      data: {
        currency: 'EUR',
        recurring: [
          {
            id: 'r',
            name: 'Internet',
            amount: 30,
            categoryId: 'utilities',
            startMonth: '2027-01',
            intervalMonths: 1,
            active: true,
          },
        ],
        months: {},
        accounts: [{ id: 'a', name: 'Bank', type: 'bank', openingBalance: 1000, createdAt: '2027-01-01' }],
        ledger: [
          {
            id: 't1',
            accountId: 'a',
            date: '2027-01-02',
            amount: 100,
            type: 'income',
            description: 'Salary',
            createdAt: '2027-01-02',
          },
        ],
        pots: [],
      },
    }
    const file = new File([JSON.stringify(payload)], 'reserve.json', { type: 'application/json' })
    const state = await importReserveBackup(file, 'EUR')
    expect(state.transactions).toHaveLength(1)
    expect(state.recurring[0].name).toBe('Internet')
    expect(state.assets[0].marketValueMinor).toBe(110000)
  })
  it('names Reserve categories, reads the salary and skips what would not load again', async () => {
    const entry = { type: 'expense', description: ' ', amount: -20 }
    const file = new File(
      [
        JSON.stringify({
          currency: 'EUR',
          defaultSalary: 2000,
          recurring: [{ name: 'Gym', amount: 30, categoryId: 'entertainment', startMonth: '2027-01' }],
          months: {},
          ledger: [
            { ...entry, date: '2027-01-02', categoryId: 'groceries' },
            { ...entry, date: '2027-02-30', categoryId: 'groceries' },
            { ...entry, date: '2027-01-03', categoryId: 'my-own' },
          ],
        }),
      ],
      'reserve.json',
    )
    const state = await importReserveBackup(file, 'EUR')
    expect(state.transactions.map(item => item.category)).toEqual(['Groceries', 'my-own'])
    expect(state.recurring[0].category).toBe('Leisure')
    expect(state.plan.incomeMinor).toBe(200000)
    expect(() => validateState(structuredClone(state))).not.toThrow()
  })
  it('keeps the Reserve currency and skips amounts below its smallest unit', async () => {
    const entry = { date: '2027-01-02', type: 'income', description: 'Pay' }
    const read = (currency: string) =>
      importReserveBackup(
        new File(
          [
            JSON.stringify({
              currency,
              recurring: [],
              months: {},
              ledger: [
                { ...entry, amount: 100 },
                { ...entry, amount: 0.4 },
              ],
            }),
          ],
          'reserve.json',
        ),
        'EUR',
      )
    const chf = await read('CHF')
    expect(chf.transactions.map(t => [t.currency, t.amountMinor])).toEqual([
      ['CHF', 10000],
      ['CHF', 40],
    ])
    const jpy = await read('JPY')
    expect(jpy.transactions.map(t => [t.currency, t.amountMinor])).toEqual([['JPY', 100]])
  })
})
