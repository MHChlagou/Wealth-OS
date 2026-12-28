import test from 'node:test'
import assert from 'node:assert/strict'
import { buildImportPreview, parseReserveBackup, toMinorUnits } from '../src/index.js'

const state = {
  version: 4,
  currency: 'EUR',
  savingsGoalPct: 20,
  defaultSalary: 3000,
  categories: [],
  recurring: [
    {
      id: 'rent',
      name: 'Rent',
      amount: 900,
      kind: 'bill',
      categoryId: 'housing',
      startMonth: '2026-01',
      intervalMonths: 1,
      active: true,
    },
  ],
  months: {
    '2026-12': {
      salary: 3000,
      extraIncome: 100,
      overrides: {},
      oneOffs: [
        { id: 'groceries-once', name: 'Groceries', amount: 80.25, categoryId: 'food', date: '2026-12-10' },
      ],
    },
  },
  pots: [
    {
      id: 'emergency',
      name: 'Emergency',
      target: 5000,
      isEmergencyFund: true,
      contributions: [{ id: 'contrib-1', date: '2026-12-01', amount: 200 }],
    },
  ],
  accounts: [
    {
      id: 'bank',
      name: 'Main bank',
      type: 'bank',
      openingBalance: 1000,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    { id: 'cash', name: 'Cash', type: 'cash', openingBalance: 50, createdAt: '2026-01-01T00:00:00.000Z' },
  ],
  ledger: [
    {
      id: 'salary-1',
      accountId: 'bank',
      date: '2026-12-01',
      amount: 3000,
      type: 'income',
      description: 'Salary',
      createdAt: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 'transfer-out',
      accountId: 'bank',
      date: '2026-12-02',
      amount: -100,
      type: 'transfer',
      description: 'Cash withdrawal',
      transferId: 'transfer-1',
      createdAt: '2026-12-02T08:00:00.000Z',
    },
    {
      id: 'transfer-in',
      accountId: 'cash',
      date: '2026-12-02',
      amount: 100,
      type: 'transfer',
      description: 'Cash withdrawal',
      transferId: 'transfer-1',
      createdAt: '2026-12-02T08:00:00.000Z',
    },
  ],
}
const envelope = (data = state) => ({
  format: 'reserve-backup',
  backupVersion: 1,
  exportedAt: '2026-12-25T10:00:00.000Z',
  appVersion: '3.0.1',
  data,
})

test('parses a current Reserve v4 backup envelope', () => {
  const result = parseReserveBackup(JSON.stringify(envelope()))
  assert.equal(result.currency, 'EUR')
  assert.equal(result.state.version, 4)
  assert.equal(result.metadata.appVersion, '3.0.1')
})

test('rejects old state versions and unsupported envelope versions', () => {
  assert.throws(() => parseReserveBackup({ ...state, version: 3 }), /expected v4/)
  assert.throws(
    () => parseReserveBackup({ ...envelope(), backupVersion: 99 }),
    /unsupported Reserve backup envelope version/,
  )
})

test('converts supported currencies into integer minor units', () => {
  assert.equal(toMinorUnits(12.34, 'EUR'), 1234)
  assert.equal(toMinorUnits(12.345, 'KWD'), 12345)
  assert.equal(toMinorUnits(1200, 'JPY'), 1200)
  assert.equal(toMinorUnits(12.34, 'HUF'), 1234)
  assert.equal(toMinorUnits(1.234, 'IQD'), 1234)
})

test('maps ledger records without converting monthly snapshots into transactions', () => {
  const preview = buildImportPreview(envelope())
  assert.equal(preview.transactions.length, 3)
  assert.equal(preview.monthlySnapshots[0].salaryMinor, 300000)
  assert.equal(preview.monthlySnapshots[0].extraIncomeMinor, 10000)
  assert.equal(preview.monthlySnapshots[0].oneOffs[0].amountMinor, 8025)
  assert.equal(preview.summary.recurringCommitments, 1)
})

test('maps accounts and savings pots without double-counting goal contributions as cash', () => {
  const preview = buildImportPreview(envelope())
  assert.equal(preview.accounts[0].openingBalanceMinor, 100000)
  assert.equal(preview.savingsPots[0].targetMinor, 500000)
  assert.equal(preview.savingsPots[0].contributions[0].amountMinor, 20000)
  assert.ok(preview.warnings.some(warning => warning.includes('not additional cash assets')))
})

test('detects existing ledger duplicates by multiset fingerprint', () => {
  const preview = buildImportPreview(envelope(), {
    transactions: [
      {
        accountId: 'bank',
        date: '2026-12-01',
        amount: 3000,
        currency: 'EUR',
        type: 'income',
        description: ' salary ',
      },
    ],
  })
  assert.equal(preview.summary.duplicateTransactions, 1)
  assert.equal(preview.summary.transactionsToImport, 2)
})

test('does not mutate the source backup', () => {
  const original = structuredClone(envelope())
  buildImportPreview(original)
  assert.deepEqual(original, envelope())
})

test('rejects unknown account references and unbalanced transfers', () => {
  const unknownAccount = structuredClone(state)
  unknownAccount.ledger[0].accountId = 'missing'
  assert.throws(() => parseReserveBackup(envelope(unknownAccount)), /unknown account/)
  const unbalanced = structuredClone(state)
  unbalanced.ledger[2].amount = 99
  assert.throws(() => parseReserveBackup(envelope(unbalanced)), /must balance to zero/)
})

test('rejects prototype-pollution keys and malformed month keys', () => {
  const unsafe = JSON.parse(JSON.stringify(envelope()))
  unsafe.data.__proto__ = { polluted: true }
  // JSON serialization omits __proto__; use a parsed literal to exercise the guard.
  const polluted = JSON.parse(
    '{"format":"reserve-backup","backupVersion":1,"data":{"version":4,"__proto__":{},"months":{},"currency":"EUR"}}',
  )
  assert.throws(() => parseReserveBackup(polluted), /unsafe property/)
  const invalidMonth = structuredClone(state)
  invalidMonth.months['2026-13'] = {}
  assert.throws(() => parseReserveBackup(envelope(invalidMonth)), /invalid month key/)
})

test('rejects imports above the configured size limit', () => {
  assert.throws(() => parseReserveBackup(' '.repeat(10 * 1024 * 1024 + 1)), /10 MB limit/)
})

test('recognizes already-imported canonical transactions across a repeated export', () => {
  const first = buildImportPreview(envelope())
  const second = buildImportPreview(envelope(), { transactions: first.transactions })
  assert.equal(second.summary.duplicateTransactions, 3)
  assert.equal(second.summary.transactionsToImport, 0)
})

test('does not compare amounts across different currencies as duplicates', () => {
  const preview = buildImportPreview(envelope(), {
    transactions: [
      {
        accountId: 'reserve:bank',
        date: '2026-12-01',
        amountMinor: 300000,
        currency: 'USD',
        type: 'income',
        description: 'Salary',
      },
    ],
  })
  assert.equal(preview.summary.duplicateTransactions, 0)
})
