import {
  CURRENCIES,
  DEFAULT_STATE,
  STORAGE_KEY,
  validateState,
  validDate,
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

/** Reserve stores category ids. Custom categories keep theirs. */
const RESERVE_CATEGORIES: Record<string, string> = {
  housing: 'Housing',
  utilities: 'Utilities',
  groceries: 'Groceries',
  transport: 'Transport',
  insurance: 'Insurance',
  health: 'Health',
  restaurants: 'Restaurants',
  shopping: 'Shopping',
  travel: 'Travel',
  entertainment: 'Leisure',
  education: 'Education',
  other: 'Other',
}
const reserveCategory = (id: unknown) => {
  const name = String(id ?? 'Other')
  return Object.hasOwn(RESERVE_CATEGORIES, name) ? RESERVE_CATEGORIES[name] : name.slice(0, 60)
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
    typeof raw.currency === 'string' && (CURRENCIES as readonly string[]).includes(raw.currency)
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
    if (!validDate(date) || !Number.isFinite(amount) || toMinor(amount, c) <= 0) return
    tx.push({
      id: makeId(),
      date,
      kind,
      amountMinor: toMinor(amount, c),
      currency: c,
      category: reserveCategory(category),
      description: description.trim().slice(0, 120) || 'Reserve',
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
  const salary = Number(raw.defaultSalary)
  if (Number.isFinite(salary) && toMinor(salary, c) > 0)
    out.plan = { incomeMinor: toMinor(salary, c), savingMinor: 0, currency: c, startedOn: todayISO() }
  out.recurring = (raw.recurring as Record<string, unknown>[]).flatMap(item => {
    const amount = Number(item.amount),
      start = String(item.startMonth ?? todayISO().slice(0, 7)),
      interval = Number(item.intervalMonths ?? 1)
    if (!Number.isFinite(amount) || toMinor(amount, c) <= 0 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(start))
      return []
    const year = Number(start.slice(0, 4)),
      month = Number(start.slice(5, 7)),
      lastDay = new Date(year, month, 0).getDate(),
      day = Math.min(lastDay, Math.max(1, Math.trunc(Number(item.dayOfMonth ?? 1))))
    return [
      {
        id: makeId(),
        name:
          String(item.name ?? '')
            .trim()
            .slice(0, 80) || 'Reserve',
        amountMinor: toMinor(amount, c),
        currency: c,
        category: reserveCategory(item.categoryId ?? item.category),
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

export function parseCsv(text: string, delimiter = ','): string[][] {
  // Excel starts a UTF-8 file with a byte order mark.
  text = text.replace(/^\uFEFF/, '')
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
    else if (ch === delimiter && !quoted) {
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

const ENCRYPTED_BACKUP_FORMAT = 'wealth-os-encrypted'
const ENCRYPTION_ITERATIONS = 310000

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
  }
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

async function deriveBackupKey(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ENCRYPTION_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptBackup(state: WealthState, password: string): Promise<Blob> {
  if (password.length < 12) throw new Error('Use a backup password with at least 12 characters')
  if (!globalThis.crypto?.subtle) throw new Error('Secure Web Crypto is unavailable in this browser context')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveBackupKey(password, salt)
  const plaintext = new TextEncoder().encode(
    JSON.stringify({
      ...state,
      product: 'Wealth OS',
      exportedAt: new Date().toISOString(),
    }),
  )
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext)
  const envelope = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iterations: ENCRYPTION_ITERATIONS,
    cipher: 'AES-256-GCM',
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
  }
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' })
  if (blob.size > 10 * 1024 * 1024) throw new Error('Encrypted backup exceeds the 10 MB safety limit')
  return blob
}

export async function decryptBackup(file: Blob, password: string): Promise<WealthState> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Encrypted backup exceeds the 10 MB safety limit')
  if (!globalThis.crypto?.subtle) throw new Error('Secure Web Crypto is unavailable in this browser context')
  if (password.length < 12) throw new Error('Backup password must contain at least 12 characters')
  const envelope = JSON.parse(await file.text()) as Record<string, unknown>
  if (
    envelope.format !== ENCRYPTED_BACKUP_FORMAT ||
    envelope.version !== 1 ||
    envelope.kdf !== 'PBKDF2-SHA256' ||
    envelope.iterations !== ENCRYPTION_ITERATIONS ||
    envelope.cipher !== 'AES-256-GCM' ||
    typeof envelope.salt !== 'string' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Unsupported or malformed encrypted backup')
  }
  const salt = fromBase64(envelope.salt)
  const iv = fromBase64(envelope.iv)
  const ciphertext = fromBase64(envelope.ciphertext)
  if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16) {
    throw new Error('Encrypted backup integrity check failed')
  }
  let plaintext: ArrayBuffer
  try {
    const key = await deriveBackupKey(password, salt)
    plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  } catch {
    throw new Error('Incorrect password or damaged encrypted backup')
  }
  return validateState(JSON.parse(new TextDecoder().decode(plaintext)))
}

export async function exportEncryptedBackup(state: WealthState, password: string): Promise<void> {
  const blob = await encryptBackup(state, password)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'wealth-os-encrypted-' + new Date().toISOString().slice(0, 10) + '.wos.json'
  link.click()
  URL.revokeObjectURL(url)
}
