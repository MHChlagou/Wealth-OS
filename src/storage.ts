import {
  DEFAULT_STATE,
  STORAGE_KEY,
  validateState,
  type WealthState,
  type Currency,
  type Transaction,
  toMinor,
  makeId,
  todayISO,
} from './domain'
export function loadState(): WealthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? validateState(JSON.parse(raw)) : structuredClone(DEFAULT_STATE)
  } catch {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw && !localStorage.getItem(STORAGE_KEY + ':recovery'))
        localStorage.setItem(STORAGE_KEY + ':recovery', raw)
    } catch {}
    return structuredClone(DEFAULT_STATE)
  }
}
export function saveState(s: WealthState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}
export function exportBackup(s: WealthState) {
  const blob = new Blob(
    [JSON.stringify({ ...s, exportedAt: new Date().toISOString(), product: 'Wealth OS' }, null, 2)],
    { type: 'application/json' },
  )
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'wealth-os-backup-' + new Date().toISOString().slice(0, 10) + '.json'
  a.click()
  URL.revokeObjectURL(url)
}
export async function importBackup(file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Backup exceeds 10 MB')
  return validateState(JSON.parse(await file.text()))
}

export async function importReserveBackup(file: File, defaultCurrency: Currency): Promise<WealthState> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Reserve backup exceeds 10 MB')
  const parsed = JSON.parse(await file.text()) as Record<string, unknown>
  if (parsed.format === 'reserve-backup' && parsed.backupVersion !== 1)
    throw new Error('Unsupported Reserve backup version')
  const raw = (parsed.format === 'reserve-backup' ? parsed.data : parsed) as Record<string, unknown>
  if (
    !raw ||
    typeof raw !== 'object' ||
    !Array.isArray(raw.recurring) ||
    !raw.months ||
    typeof raw.months !== 'object'
  )
    throw new Error('This does not look like a supported Reserve backup')
  const c = (
    typeof raw.currency === 'string' && ['EUR', 'USD', 'GBP', 'TND'].includes(raw.currency)
      ? raw.currency
      : defaultCurrency
  ) as Currency
  const out = structuredClone(DEFAULT_STATE)
  out.preferences.currency = c
  out.goal.currency = c
  const tx: Transaction[] = []
  const push = (
    date: string,
    kind: Transaction['kind'],
    amount: number,
    category: string,
    description: string,
    account = 'Reserve',
  ) => {
    if (!Number.isFinite(amount) || amount <= 0) return
    tx.push({
      id: makeId(),
      date,
      kind,
      amountMinor: toMinor(amount, c),
      currency: c,
      category,
      description: description.slice(0, 120),
      account,
      createdAt: new Date().toISOString(),
    })
  }
  const months = raw.months as Record<string, Record<string, unknown>>
  if (Array.isArray(raw.ledger) && raw.ledger.length) {
    for (const item of raw.ledger as Record<string, unknown>[]) {
      const date = String(item.date ?? '')
      const amount = Number(item.amount)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(amount)) continue
      const type = String(item.type)
      if (type === 'income' && amount > 0)
        push(
          date,
          'income',
          amount,
          String(item.categoryId ?? 'Other'),
          String(item.description ?? 'Imported income'),
          String(item.accountId ?? 'Reserve'),
        )
      else if (type === 'expense' && amount < 0)
        push(
          date,
          'expense',
          Math.abs(amount),
          String(item.categoryId ?? 'Other'),
          String(item.description ?? 'Imported expense'),
          String(item.accountId ?? 'Reserve'),
        )
    }
  } else {
    for (const [month, record] of Object.entries(months)) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) continue
      if (Number(record.salary ?? raw.defaultSalary) > 0)
        push(month + '-01', 'income', Number(record.salary ?? raw.defaultSalary), 'Salary', 'Reserve salary')
      if (Number(record.extraIncome) > 0)
        push(month + '-01', 'income', Number(record.extraIncome), 'Other', 'Reserve additional income')
      if (Array.isArray(record.oneOffs))
        for (const item of record.oneOffs as Record<string, unknown>[]) {
          const date = String(item.date ?? month + '-01')
          push(
            date,
            'expense',
            Number(item.amount),
            String(item.categoryId ?? item.category ?? 'Other'),
            String(item.name ?? 'Imported expense'),
          )
        }
    }
  }
  out.transactions = tx
  out.recurring = (raw.recurring as Record<string, unknown>[]).flatMap(item => {
    const amount = Number(item.amount),
      start = String(item.startMonth ?? todayISO().slice(0, 7)),
      interval = Number(item.intervalMonths ?? 1)
    if (!Number.isFinite(amount) || amount <= 0 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(start)) return []
    const year = Number(start.slice(0, 4)),
      month = Number(start.slice(5, 7)),
      lastDay = new Date(year, month, 0).getDate(),
      day = Math.min(lastDay, Math.max(1, Math.trunc(Number(item.dayOfMonth ?? 1))))
    return [
      {
        id: makeId(),
        name: String(item.name ?? 'Recurring payment').slice(0, 80),
        amountMinor: toMinor(amount, c),
        currency: c,
        category: String(item.categoryId ?? item.category ?? 'Other').slice(0, 60),
        intervalMonths: [1, 2, 3, 6, 12].includes(interval) ? interval : 1,
        nextDue: start + '-' + String(day).padStart(2, '0'),
        active: item.active !== false,
      },
    ]
  })
  const accounts = Array.isArray(raw.accounts) ? (raw.accounts as Record<string, unknown>[]) : []
  if (accounts.length) {
    for (const account of accounts) {
      if (account.archived === true) continue
      const opening = Number(account.openingBalance ?? 0),
        accountId = String(account.id ?? '')
      const movements = Array.isArray(raw.ledger)
        ? (raw.ledger as Record<string, unknown>[])
            .filter(x => x.accountId === accountId)
            .reduce((n, x) => n + Number(x.amount ?? 0), 0)
        : 0
      const balance = opening + movements
      const type = String(account.type)
      if (type === 'credit' && balance < 0) {
        out.liabilities.push({
          id: makeId(),
          name: 'Reserve account · ' + String(account.name ?? 'Credit'),
          balanceMinor: toMinor(Math.abs(balance), c),
          currency: c,
          updatedAt: todayISO(),
        })
      } else if (balance > 0 && type !== 'credit') {
        out.assets.push({
          id: makeId(),
          name: 'Reserve account · ' + String(account.name ?? 'Account'),
          symbol: '',
          assetClass: type === 'savings' ? 'savings' : 'cash',
          quantity: 1,
          costBasisMinor: toMinor(balance, c),
          marketValueMinor: toMinor(balance, c),
          currency: c,
          valuationDate: todayISO(),
          includeInLiquidGoal: true,
        })
      }
    }
  } else if (Array.isArray(raw.pots)) {
    for (const pot of raw.pots as Record<string, unknown>[]) {
      const contributions = Array.isArray(pot.contributions)
        ? (pot.contributions as Record<string, unknown>[])
        : []
      const balance = contributions.reduce((n, x) => n + Number(x.amount || 0), 0)
      if (balance > 0)
        out.assets.push({
          id: makeId(),
          name: 'Reserve · ' + String(pot.name ?? 'Savings pot'),
          symbol: '',
          assetClass: 'savings',
          quantity: 1,
          costBasisMinor: toMinor(balance, c),
          marketValueMinor: toMinor(balance, c),
          currency: c,
          valuationDate: todayISO(),
          includeInLiquidGoal: true,
        })
    }
  }
  return out
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"' && quoted && text[i + 1] === '"') {
      field += '"'
      i++
    } else if (ch === '"') quoted = !quoted
    else if (ch === ',' && !quoted) {
      row.push(field.trim())
      field = ''
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field.trim())
      field = ''
      if (row.some(Boolean)) rows.push(row)
      row = []
    } else field += ch
  }
  row.push(field.trim())
  if (row.some(Boolean)) rows.push(row)
  if (quoted) throw new Error('Unclosed quoted CSV field')
  return rows
}

export function hasRecoverySnapshot(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY + ':recovery') !== null
  } catch {
    return false
  }
}
export function exportRecoverySnapshot(): void {
  const raw = localStorage.getItem(STORAGE_KEY + ':recovery')
  if (!raw) throw new Error('No preserved recovery snapshot is available')
  const blob = new Blob([raw], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'wealth-os-recovery-' + new Date().toISOString().slice(0, 10) + '.json'
  link.click()
  URL.revokeObjectURL(url)
}
