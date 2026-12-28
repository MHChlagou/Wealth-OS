export const RESERVE_FORMAT = 'reserve-backup'
export const RESERVE_BACKUP_VERSION = 1
export const RESERVE_STATE_VERSION = 4
export const CONTRACT_VERSION = '1.0.0'
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024

/** ISO 4217 decimals other than two. Keep in step with MINOR_DIGITS in src/domain.ts; Intl differs from ISO. */
const MINOR_DIGITS = new Map([
  ...['BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW'].map(code => [code, 0]),
  ...['PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'].map(code => [code, 0]),
  ...['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'].map(code => [code, 3]),
])

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key)
const safeId = value => typeof value === 'string' && value.trim().length > 0
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}
const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

function assertSafeObject(value, path) {
  assert(isRecord(value), `${path} must be an object`)
  for (const key of Object.keys(value)) {
    assert(!['__proto__', 'prototype', 'constructor'].includes(key), `${path} contains an unsafe property`)
  }
}

/** Number of decimals used by minor-unit amounts in this currency. */
export function currencyDigits(currency) {
  assert(
    typeof currency === 'string' && /^[A-Z]{3}$/.test(currency),
    'currency must be a three-letter uppercase ISO code',
  )
  return MINOR_DIGITS.get(currency) ?? 2
}

/** Convert Reserve's persisted major-unit number to an integer minor-unit amount. */
export function toMinorUnits(amount, currency) {
  assert(typeof amount === 'number' && Number.isFinite(amount), 'amount must be a finite number')
  const digits = currencyDigits(currency)
  const factor = 10 ** digits
  const units = Math.sign(amount) * Math.round((Math.abs(amount) + Number.EPSILON) * factor)
  assert(Number.isSafeInteger(units), 'amount exceeds the safe integer range')
  return units
}

function validateState(state) {
  assertSafeObject(state, 'Reserve state')
  assert(
    state.version === RESERVE_STATE_VERSION,
    `Unsupported Reserve state version: expected v${RESERVE_STATE_VERSION}`,
  )
  const currency = state.currency ?? 'EUR'
  currencyDigits(currency)
  for (const key of ['recurring', 'categories', 'pots', 'accounts', 'ledger']) {
    if (state[key] !== undefined) assert(Array.isArray(state[key]), `${key} must be an array`)
  }
  assert(isRecord(state.months), 'months must be an object')
  for (const [month, record] of Object.entries(state.months)) {
    assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(month), `invalid month key: ${month}`)
    assertSafeObject(record, `months.${month}`)
    assert(Array.isArray(record.oneOffs ?? []), `months.${month}.oneOffs must be an array`)
    assert(isRecord(record.overrides ?? {}), `months.${month}.overrides must be an object`)
  }
  const accountIds = new Set()
  for (const [index, account] of (state.accounts ?? []).entries()) {
    assertSafeObject(account, `accounts[${index}]`)
    assert(safeId(account.id) && !accountIds.has(account.id), 'account ids must be non-empty and unique')
    assert(safeId(account.name), `accounts[${index}].name is required`)
    assert(['bank', 'cash', 'savings', 'credit'].includes(account.type), `accounts[${index}].type is invalid`)
    toMinorUnits(account.openingBalance, currency)
    assert(
      typeof account.createdAt === 'string' && !Number.isNaN(Date.parse(account.createdAt)),
      `accounts[${index}].createdAt is invalid`,
    )
    accountIds.add(account.id)
  }
  const transactionIds = new Set()
  const transferGroups = new Map()
  for (const [index, entry] of (state.ledger ?? []).entries()) {
    assertSafeObject(entry, `ledger[${index}]`)
    assert(
      safeId(entry.id) && !transactionIds.has(entry.id),
      'ledger transaction ids must be non-empty and unique',
    )
    assert(accountIds.has(entry.accountId), `ledger[${index}] references an unknown account`)
    assert(validDate(entry.date), `ledger[${index}].date is invalid`)
    const amount = toMinorUnits(entry.amount, currency)
    assert(amount !== 0, `ledger[${index}].amount must not be zero`)
    assert(
      ['income', 'expense', 'transfer', 'adjustment'].includes(entry.type),
      `ledger[${index}].type is invalid`,
    )
    assert(safeId(entry.description), `ledger[${index}].description is required`)
    assert(
      typeof entry.createdAt === 'string' && !Number.isNaN(Date.parse(entry.createdAt)),
      `ledger[${index}].createdAt is invalid`,
    )
    if (entry.type === 'income') assert(amount > 0, 'income amounts must be positive')
    if (entry.type === 'expense') assert(amount < 0, 'expense amounts must be negative')
    if (entry.type === 'transfer') {
      assert(safeId(entry.transferId), 'transfer entries require transferId')
      const group = transferGroups.get(entry.transferId) ?? []
      group.push({ accountId: entry.accountId, amount })
      transferGroups.set(entry.transferId, group)
    }
    transactionIds.add(entry.id)
  }
  for (const [transferId, entries] of transferGroups) {
    assert(entries.length === 2, `transfer ${transferId} must contain exactly two entries`)
    assert(entries[0].accountId !== entries[1].accountId, `transfer ${transferId} must use two accounts`)
    assert(entries[0].amount + entries[1].amount === 0, `transfer ${transferId} must balance to zero`)
  }
  for (const [index, item] of (state.recurring ?? []).entries()) {
    assertSafeObject(item, `recurring[${index}]`)
    toMinorUnits(item.amount, currency)
  }
  for (const [index, pot] of (state.pots ?? []).entries()) {
    assertSafeObject(pot, `pots[${index}]`)
    assert(Array.isArray(pot.contributions ?? []), `pots[${index}].contributions must be an array`)
    for (const [contributionIndex, contribution] of (pot.contributions ?? []).entries()) {
      assertSafeObject(contribution, `pots[${index}].contributions[${contributionIndex}]`)
      toMinorUnits(contribution.amount, currency)
      assert(
        validDate(contribution.date),
        `pots[${index}].contributions[${contributionIndex}].date is invalid`,
      )
    }
  }
  return { currency, accountIds }
}

/** Accept only the current, validated Reserve backup. Older backups should be opened and re-exported by Reserve first. */
export function parseReserveBackup(input) {
  let parsed = input
  if (typeof input === 'string') {
    assert(new TextEncoder().encode(input).byteLength <= MAX_IMPORT_BYTES, 'import exceeds the 10 MB limit')
    try {
      parsed = JSON.parse(input)
    } catch {
      throw new Error('import is not valid JSON')
    }
  }
  assertSafeObject(parsed, 'backup')
  let state
  let metadata = { sourceFormat: 'legacy-raw-state', exportedAt: null, appVersion: null }
  if (parsed.format === RESERVE_FORMAT) {
    assert(parsed.backupVersion === RESERVE_BACKUP_VERSION, 'unsupported Reserve backup envelope version')
    assertSafeObject(parsed.data, 'backup.data')
    state = parsed.data
    metadata = {
      sourceFormat: RESERVE_FORMAT,
      exportedAt: parsed.exportedAt ?? null,
      appVersion: parsed.appVersion ?? null,
    }
  } else {
    state = parsed
  }
  const validation = validateState(state)
  return { state, metadata, currency: validation.currency }
}

const fingerprint = (entry, fallbackCurrency) => {
  const currency = entry.currency ?? fallbackCurrency
  const amountMinor = Number.isSafeInteger(entry.amountMinor)
    ? entry.amountMinor
    : toMinorUnits(entry.amount, currency)
  const accountId = entry.accountId.startsWith('reserve:')
    ? entry.accountId.slice('reserve:'.length)
    : entry.accountId
  return [
    currency,
    accountId,
    entry.date,
    amountMinor,
    entry.type,
    entry.description.trim().toLocaleLowerCase('en').replace(/\s+/g, ' '),
  ].join('::')
}

/** Pure preview builder. It never writes to storage or mutates the source object. */
export function buildImportPreview(input, existing = { transactions: [] }) {
  const { state, metadata, currency } = parseReserveBackup(input)
  const existingTransactions = Array.isArray(existing.transactions) ? existing.transactions : []
  const existingFingerprints = new Map()
  for (const item of existingTransactions) {
    const key = fingerprint(item, item.currency ?? currency)
    existingFingerprints.set(key, (existingFingerprints.get(key) ?? 0) + 1)
  }
  const duplicates = []
  const newTransactions = []
  for (const entry of state.ledger ?? []) {
    const key = fingerprint(entry, currency)
    const count = existingFingerprints.get(key) ?? 0
    if (count > 0) {
      duplicates.push({ sourceId: entry.id, fingerprint: key })
      existingFingerprints.set(key, count - 1)
    } else {
      newTransactions.push({
        id: `reserve:${entry.id}`,
        source: 'reserve',
        sourceRecordId: entry.id,
        accountId: `reserve:${entry.accountId}`,
        date: entry.date,
        amountMinor: toMinorUnits(entry.amount, currency),
        currency,
        type: entry.type,
        description: entry.description,
        categoryId: entry.categoryId ?? null,
        transferId: entry.transferId ? `reserve:${entry.transferId}` : null,
        createdAt: entry.createdAt,
      })
    }
  }
  const accounts = (state.accounts ?? []).map(account => ({
    id: `reserve:${account.id}`,
    sourceRecordId: account.id,
    name: account.name,
    type: account.type,
    openingBalanceMinor: toMinorUnits(account.openingBalance, currency),
    currency,
    createdAt: account.createdAt,
    archived: account.archived === true,
  }))
  const savingsPots = (state.pots ?? []).map(pot => ({
    id: `reserve:${pot.id}`,
    sourceRecordId: pot.id,
    name: pot.name,
    targetMinor: typeof pot.target === 'number' ? toMinorUnits(pot.target, currency) : null,
    isEmergencyFund: pot.isEmergencyFund === true,
    contributions: (pot.contributions ?? []).map(item => ({
      id: `reserve:${item.id}`,
      sourceRecordId: item.id,
      date: item.date,
      amountMinor: toMinorUnits(item.amount, currency),
      currency,
    })),
  }))
  const monthlySnapshots = Object.entries(state.months).map(([month, record]) => ({
    month,
    salaryMinor: record.salary === undefined ? null : toMinorUnits(record.salary, currency),
    extraIncomeMinor: toMinorUnits(record.extraIncome ?? 0, currency),
    recurringOverrides: structuredClone(record.overrides ?? {}),
    oneOffs: (record.oneOffs ?? []).map(item => ({
      id: `reserve:${item.id}`,
      sourceRecordId: item.id,
      name: item.name,
      amountMinor: toMinorUnits(item.amount, currency),
      categoryId: item.categoryId ?? null,
      date: item.date,
    })),
  }))
  const recurringCommitments = (state.recurring ?? []).map(item => ({
    id: `reserve:${item.id}`,
    sourceRecordId: item.id,
    name: item.name,
    amountMinor: toMinorUnits(item.amount, currency),
    currency,
    kind: item.kind,
    categoryId: item.categoryId ?? null,
    startMonth: item.startMonth,
    endMonth: item.endMonth ?? null,
    intervalMonths: item.intervalMonths,
    active: item.active !== false,
  }))
  return {
    contractVersion: CONTRACT_VERSION,
    source: { application: 'Reserve', ...metadata, stateVersion: state.version },
    currency,
    summary: {
      accounts: accounts.length,
      transactionsInSource: (state.ledger ?? []).length,
      transactionsToImport: newTransactions.length,
      duplicateTransactions: duplicates.length,
      savingsPots: savingsPots.length,
      monthlySnapshots: monthlySnapshots.length,
      recurringCommitments: recurringCommitments.length,
    },
    accounts,
    transactions: newTransactions,
    duplicates,
    savingsPots,
    monthlySnapshots,
    recurringCommitments,
    warnings: [
      'Monthly salary, extra income and one-off expenses are imported as planning snapshots, not ledger transactions, to prevent double counting.',
      'Reserve account balances are not copied as current balances; opening balances and ledger movements remain the source of truth.',
      'No currency conversion is performed. Each import retains its source currency.',
      'Savings-pot contributions are goal allocations, not additional cash assets; do not add them to account balances.',
      'Unrealized investment gains and trading profits are not part of this Reserve import.',
    ],
  }
}
