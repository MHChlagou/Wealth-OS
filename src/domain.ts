export type Currency = (typeof CURRENCIES)[number]
export type TransactionKind = 'income' | 'expense' | 'transfer'
export type AssetClass =
  'cash' | 'savings' | 'equity' | 'etf' | 'bond' | 'crypto' | 'commodity' | 'real-estate' | 'other'
/** Real money first. Results of different environments are never added together. */
export const TRADE_ENVIRONMENTS = ['live', 'paper', 'backtest'] as const
export type TradeEnvironment = (typeof TRADE_ENVIRONMENTS)[number]
export type TradeSide = 'buy' | 'sell'
export interface Transaction {
  id: string
  date: string
  kind: TransactionKind
  amountMinor: number
  currency: Currency
  category: string
  description: string
  account: string
  createdAt: string
  /**
   * The recurring payment this expense pays, so that the weekly amount does not count it twice. Empty means
   * none. Missing means that the app decides.
   */
  recurringId?: string
}
export interface Budget {
  id: string
  month: string
  category: string
  limitMinor: number
  currency: Currency
}
export interface RecurringPayment {
  id: string
  name: string
  amountMinor: number
  currency: Currency
  category: string
  intervalMonths: number
  nextDue: string
  active: boolean
}
export interface Asset {
  id: string
  name: string
  symbol: string
  assetClass: AssetClass
  quantity: number
  costBasisMinor: number
  marketValueMinor: number
  currency: Currency
  valuationDate: string
  includeInLiquidGoal: boolean
}
export interface Liability {
  id: string
  name: string
  balanceMinor: number
  currency: Currency
  updatedAt: string
}
export interface Trade {
  id: string
  date: string
  symbol: string
  strategy: string
  side: TradeSide
  pnlMinor: number
  feesMinor: number
  currency: Currency
  environment: TradeEnvironment
}
export interface MarketNote {
  id: string
  symbol: string
  thesis: string
  bias: 'bullish' | 'bearish' | 'neutral'
  horizon: string
  updatedAt: string
}
export interface WealthHistorySnapshot {
  id: string
  date: string
  currency: Currency
  totalAssets: number
  totalLiabilities: number
  netWorth: number
  liquidGoalTotal: number
  capturedAt: string
  source: 'manual'
}
export type ThemePreference = 'system' | 'light' | 'dark'
export interface WealthState {
  schemaVersion: 1
  transactions: Transaction[]
  budgets: Budget[]
  recurring: RecurringPayment[]
  assets: Asset[]
  liabilities: Liability[]
  trades: Trade[]
  marketNotes: MarketNote[]
  wealthHistory: WealthHistorySnapshot[]
  /** A target of zero means that no goal is set. */
  goal: { name: string; targetMinor: number; currency: Currency; deadline: string; startingMinor: number }
  /** Monthly answers behind the weekly amount. `startedOn` is empty until the first questions are answered. */
  plan: { incomeMinor: number; savingMinor: number; currency: Currency; startedOn: string }
  /** The weekly check. Dates are empty until the first one. */
  review: { lastDoneOn: string; action: string }
  backup: { lastOn: string }
  preferences: {
    currency: Currency
    locale: 'en' | 'fr'
    displayName: string
    theme: ThemePreference
    email: string
    country: string
    timezone: string
    hideAmounts: boolean
    /** Shows the trading lab and the market journal. */
    tradingLab: boolean
  }
}
export const STORAGE_KEY = 'wealth-os:v1'
/** The language of the device, when the app has it. */
export function deviceLocale(languages = globalThis.navigator?.languages ?? []): 'en' | 'fr' {
  const known = languages
    .map(code => code.slice(0, 2).toLowerCase())
    .find(code => code === 'fr' || code === 'en')
  return known === 'fr' ? 'fr' : 'en'
}
const DEVICE_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
export const DEFAULT_STATE: WealthState = {
  schemaVersion: 1,
  transactions: [],
  budgets: [],
  recurring: [],
  assets: [],
  liabilities: [],
  trades: [],
  marketNotes: [],
  wealthHistory: [],
  goal: { name: '', targetMinor: 0, currency: 'EUR', deadline: '2027-12-31', startingMinor: 0 },
  plan: { incomeMinor: 0, savingMinor: 0, currency: 'EUR', startedOn: '' },
  review: { lastDoneOn: '', action: '' },
  backup: { lastOn: '' },
  preferences: {
    currency: 'EUR',
    locale: deviceLocale(),
    displayName: '',
    theme: 'system',
    email: '',
    country: '',
    timezone: DEVICE_TIMEZONE,
    hideAmounts: false,
    tradingLab: false,
  },
}
export const CATEGORIES = [
  'Housing',
  'Groceries',
  'Transport',
  'Utilities',
  'Insurance',
  'Health',
  'Restaurants',
  'Shopping',
  'Travel',
  'Leisure',
  'Subscriptions',
  'Education',
  'Business',
  'Salary',
  'Side income',
  'Investment income',
  'Other',
]
export const ASSET_CLASSES: AssetClass[] = [
  'cash',
  'savings',
  'equity',
  'etf',
  'bond',
  'crypto',
  'commodity',
  'real-estate',
  'other',
]
/** Active ISO 4217 currencies: the most used here first, then alphabetical. */
export const CURRENCIES = [
  'EUR',
  'USD',
  'GBP',
  'CHF',
  'TND',
  'AED',
  'AFN',
  'ALL',
  'AMD',
  'AOA',
  'ARS',
  'AUD',
  'AWG',
  'AZN',
  'BAM',
  'BBD',
  'BDT',
  'BHD',
  'BIF',
  'BMD',
  'BND',
  'BOB',
  'BRL',
  'BSD',
  'BTN',
  'BWP',
  'BYN',
  'BZD',
  'CAD',
  'CDF',
  'CLP',
  'CNY',
  'COP',
  'CRC',
  'CUP',
  'CVE',
  'CZK',
  'DJF',
  'DKK',
  'DOP',
  'DZD',
  'EGP',
  'ERN',
  'ETB',
  'FJD',
  'FKP',
  'GEL',
  'GHS',
  'GIP',
  'GMD',
  'GNF',
  'GTQ',
  'GYD',
  'HKD',
  'HNL',
  'HTG',
  'HUF',
  'IDR',
  'ILS',
  'INR',
  'IQD',
  'IRR',
  'ISK',
  'JMD',
  'JOD',
  'JPY',
  'KES',
  'KGS',
  'KHR',
  'KMF',
  'KPW',
  'KRW',
  'KWD',
  'KYD',
  'KZT',
  'LAK',
  'LBP',
  'LKR',
  'LRD',
  'LSL',
  'LYD',
  'MAD',
  'MDL',
  'MGA',
  'MKD',
  'MMK',
  'MNT',
  'MOP',
  'MRU',
  'MUR',
  'MVR',
  'MWK',
  'MXN',
  'MYR',
  'MZN',
  'NAD',
  'NGN',
  'NIO',
  'NOK',
  'NPR',
  'NZD',
  'OMR',
  'PAB',
  'PEN',
  'PGK',
  'PHP',
  'PKR',
  'PLN',
  'PYG',
  'QAR',
  'RON',
  'RSD',
  'RUB',
  'RWF',
  'SAR',
  'SBD',
  'SCR',
  'SDG',
  'SEK',
  'SGD',
  'SHP',
  'SLE',
  'SOS',
  'SRD',
  'SSP',
  'STN',
  'SVC',
  'SYP',
  'SZL',
  'THB',
  'TJS',
  'TMT',
  'TOP',
  'TRY',
  'TTD',
  'TWD',
  'TZS',
  'UAH',
  'UGX',
  'UYU',
  'UZS',
  'VED',
  'VES',
  'VND',
  'VUV',
  'WST',
  'XAF',
  'XCD',
  'XCG',
  'XOF',
  'XPF',
  'YER',
  'ZAR',
  'ZMW',
  'ZWG',
] as const
/**
 * ISO 4217 minor-unit exponents that differ from two. Stored amounts depend on these values, so they are
 * fixed here and not read from Intl, whose digits differ from ISO for some currencies and vary by browser.
 */
const MINOR_DIGITS: Partial<Record<Currency, number>> = {
  BIF: 0,
  CLP: 0,
  DJF: 0,
  GNF: 0,
  ISK: 0,
  JPY: 0,
  KMF: 0,
  KRW: 0,
  PYG: 0,
  RWF: 0,
  UGX: 0,
  VND: 0,
  VUV: 0,
  XAF: 0,
  XOF: 0,
  XPF: 0,
  BHD: 3,
  IQD: 3,
  JOD: 3,
  KWD: 3,
  LYD: 3,
  OMR: 3,
  TND: 3,
}
export function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? 'wos-' + Date.now() + '-' + Math.random().toString(36).slice(2)
}
function calendarFormat(timeZone: string) {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' } as const
  try {
    return new Intl.DateTimeFormat('en', { ...options, timeZone })
  } catch {
    // A zone name from a backup can be unknown to this browser.
    return new Intl.DateTimeFormat('en', { ...options, timeZone: DEVICE_TIMEZONE })
  }
}
/** The calendar day in a timezone, as YYYY-MM-DD. */
export function todayISO(timezone = DEVICE_TIMEZONE, now = new Date()) {
  const parts = calendarFormat(timezone).formatToParts(now)
  const part = (type: string) => parts.find(item => item.type === type)?.value
  return [part('year'), part('month'), part('day')].join('-')
}
/** The same day as a date at noon UTC. Calculations read its UTC fields, so the device timezone has no effect. */
export function currentDay(timezone: string, now = new Date()) {
  return new Date(todayISO(timezone, now) + 'T12:00:00Z')
}
export function minorDigits(currency: Currency) {
  return MINOR_DIGITS[currency] ?? 2
}
/** Smallest representable amount in major units, for number input `min` and `step`. */
export function minorStep(currency: Currency) {
  return fromMinor(1, currency)
}
export function toMinor(value: number, currency: Currency = 'EUR') {
  if (!Number.isFinite(value)) throw new Error('Amount must be finite')
  const factor = 10 ** minorDigits(currency)
  return Math.round((value + Number.EPSILON) * factor)
}
export function fromMinor(value: number, currency: Currency = 'EUR') {
  return value / 10 ** minorDigits(currency)
}
/** Creating a formatter is slow enough to delay a long table, so each one is kept. */
const moneyFormats = new Map<string, Intl.NumberFormat>()
export function formatMoney(minor: number, currency: Currency, locale = 'en') {
  const key = locale + currency
  let format = moneyFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', {
      style: 'currency',
      currency,
      minimumFractionDigits: minorDigits(currency),
      maximumFractionDigits: minorDigits(currency),
    })
    moneyFormats.set(key, format)
  }
  return format.format(fromMinor(minor, currency))
}
export function sumMinor(values: number[]) {
  return values.reduce((a, b) => a + b, 0)
}
export function netWorth(s: WealthState, c: Currency) {
  return (
    s.assets.filter(a => a.currency === c).reduce((n, a) => n + a.marketValueMinor, 0) -
    s.liabilities.filter(l => l.currency === c).reduce((n, l) => n + l.balanceMinor, 0)
  )
}
export function monthlyCashFlow(s: WealthState, m: string, c: Currency) {
  const rows = s.transactions.filter(t => t.date.startsWith(m) && t.currency === c && t.kind !== 'transfer')
  const income = sumMinor(rows.filter(t => t.kind === 'income').map(t => t.amountMinor))
  const expenses = sumMinor(rows.filter(t => t.kind === 'expense').map(t => t.amountMinor))
  return {
    income,
    expenses,
    net: income - expenses,
    savingsRate: income > 0 ? (income - expenses) / income : 0,
  }
}
/** Newest first. Entries of the same day keep the order they were added in, latest on top. */
export function newestFirst(transactions: Transaction[]) {
  return [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  )
}
export function monthlyEquivalentMinor(item: RecurringPayment) {
  return Math.round(item.amountMinor / item.intervalMonths)
}
/** Results of one environment only: a backtest gain never offsets a real loss. */
export function tradingMetrics(trades: Trade[], c: Currency, environment: TradeEnvironment) {
  const rows = trades.filter(t => t.currency === c && t.environment === environment)
  const pnls = rows.map(t => t.pnlMinor - t.feesMinor)
  const wins = pnls.filter(v => v > 0),
    losses = pnls.filter(v => v < 0)
  const grossProfit = sumMinor(wins),
    grossLoss = Math.abs(sumMinor(losses)),
    net = sumMinor(pnls)
  return {
    count: rows.length,
    wins: wins.length,
    losses: losses.length,
    winRate: rows.length ? wins.length / rows.length : 0,
    grossProfit,
    grossLoss,
    averageWin: wins.length ? grossProfit / wins.length : 0,
    averageLoss: losses.length ? grossLoss / losses.length : 0,
    net,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? null : 0,
    expectancy: rows.length ? net / rows.length : 0,
  }
}
export function requiredMonthlySaving(current: number, target: number, deadline: string, now: Date) {
  const remaining = Math.max(0, target - current)
  const end = new Date(deadline + 'T00:00:00Z')
  const months = Math.max(
    1,
    (end.getUTCFullYear() - now.getUTCFullYear()) * 12 + (end.getUTCMonth() - now.getUTCMonth()) + 1,
  )
  return Math.ceil(remaining / months)
}
/** A real calendar date as YYYY-MM-DD. Anything else in stored data makes the whole state fail to load. */
export function validDate(x: unknown): x is string {
  return (
    typeof x === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    !Number.isNaN(new Date(x + 'T00:00:00.000Z').getTime()) &&
    new Date(x + 'T00:00:00.000Z').toISOString().slice(0, 10) === x
  )
}
export function validateState(input: unknown): WealthState {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid backup object')
  const v = input as Partial<WealthState>
  if (v.schemaVersion !== 1) throw new Error('Unsupported backup schema version')
  const record = (x: unknown, path: string): Record<string, unknown> => {
    if (!x || typeof x !== 'object' || Array.isArray(x))
      throw new Error('Invalid backup: ' + path + ' must be an object')
    const obj = x as Record<string, unknown>
    if (Object.keys(obj).some(k => ['__proto__', 'prototype', 'constructor'].includes(k)))
      throw new Error('Invalid backup: unsafe property in ' + path)
    return obj
  }
  const validCurrency = (x: unknown): x is Currency =>
    typeof x === 'string' && (CURRENCIES as readonly string[]).includes(x)
  const safeInt = (x: unknown) => typeof x === 'number' && Number.isSafeInteger(x)
  const arrays = [
    'transactions',
    'budgets',
    'recurring',
    'assets',
    'liabilities',
    'trades',
    'marketNotes',
  ] as const
  for (const key of arrays)
    if (!Array.isArray(v[key])) throw new Error('Invalid backup: ' + key + ' must be an array')
  const unique = (items: unknown[], path: string) => {
    const ids = new Set<string>()
    items.forEach((item, i) => {
      const r = record(item, path + '[' + i + ']')
      if (typeof r.id !== 'string' || !r.id || ids.has(r.id))
        throw new Error('Invalid backup: ' + path + ' ids must be unique')
      ids.add(r.id)
    })
  }
  for (const key of arrays) unique(v[key] as unknown[], key)
  const history = v.wealthHistory ?? []
  if (!Array.isArray(history)) throw new Error('Invalid backup: wealthHistory must be an array')
  unique(history, 'wealthHistory')
  for (const [i, x] of (v.transactions as unknown[]).entries()) {
    const r = record(x, 'transactions[' + i + ']')
    if (
      !validDate(r.date) ||
      !['income', 'expense', 'transfer'].includes(String(r.kind)) ||
      !safeInt(r.amountMinor) ||
      Number(r.amountMinor) <= 0 ||
      !validCurrency(r.currency) ||
      typeof r.description !== 'string' ||
      !r.description.trim() ||
      typeof r.category !== 'string' ||
      typeof r.account !== 'string' ||
      !['string', 'undefined'].includes(typeof r.recurringId)
    )
      throw new Error('Invalid backup: malformed transaction')
  }
  for (const [i, x] of (v.budgets as unknown[]).entries()) {
    const r = record(x, 'budgets[' + i + ']')
    if (
      typeof r.month !== 'string' ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month) ||
      typeof r.category !== 'string' ||
      !safeInt(r.limitMinor) ||
      Number(r.limitMinor) <= 0 ||
      !validCurrency(r.currency)
    )
      throw new Error('Invalid backup: malformed budget')
  }
  for (const [i, x] of (v.recurring as unknown[]).entries()) {
    const r = record(x, 'recurring[' + i + ']')
    if (
      typeof r.name !== 'string' ||
      !r.name.trim() ||
      !validCurrency(r.currency) ||
      !safeInt(r.amountMinor) ||
      Number(r.amountMinor) <= 0 ||
      typeof r.category !== 'string' ||
      !safeInt(r.intervalMonths) ||
      ![1, 2, 3, 6, 12].includes(Number(r.intervalMonths)) ||
      !validDate(r.nextDue) ||
      typeof r.active !== 'boolean'
    )
      throw new Error('Invalid backup: malformed recurring payment')
  }
  for (const [i, x] of (v.assets as unknown[]).entries()) {
    const r = record(x, 'assets[' + i + ']')
    if (
      typeof r.name !== 'string' ||
      !r.name.trim() ||
      !validCurrency(r.currency) ||
      !safeInt(r.marketValueMinor) ||
      Number(r.marketValueMinor) < 0 ||
      !safeInt(r.costBasisMinor) ||
      Number(r.costBasisMinor) < 0 ||
      typeof r.includeInLiquidGoal !== 'boolean' ||
      !validDate(r.valuationDate)
    )
      throw new Error('Invalid backup: malformed asset')
  }
  for (const [i, x] of (v.liabilities as unknown[]).entries()) {
    const r = record(x, 'liabilities[' + i + ']')
    if (
      typeof r.name !== 'string' ||
      !r.name.trim() ||
      !validCurrency(r.currency) ||
      !safeInt(r.balanceMinor) ||
      Number(r.balanceMinor) < 0 ||
      !validDate(r.updatedAt)
    )
      throw new Error('Invalid backup: malformed liability')
  }
  for (const [i, x] of (v.trades as unknown[]).entries()) {
    const r = record(x, 'trades[' + i + ']')
    if (
      !validDate(r.date) ||
      typeof r.symbol !== 'string' ||
      !r.symbol.trim() ||
      typeof r.strategy !== 'string' ||
      !['buy', 'sell'].includes(String(r.side)) ||
      !safeInt(r.pnlMinor) ||
      !safeInt(r.feesMinor) ||
      Number(r.feesMinor) < 0 ||
      !validCurrency(r.currency) ||
      !['backtest', 'paper', 'live'].includes(String(r.environment))
    )
      throw new Error('Invalid backup: malformed trade')
  }
  for (const [i, x] of (v.marketNotes as unknown[]).entries()) {
    const r = record(x, 'marketNotes[' + i + ']')
    if (
      typeof r.symbol !== 'string' ||
      !r.symbol.trim() ||
      typeof r.thesis !== 'string' ||
      !['bullish', 'bearish', 'neutral'].includes(String(r.bias)) ||
      typeof r.horizon !== 'string' ||
      !validDate(r.updatedAt)
    )
      throw new Error('Invalid backup: malformed market note')
  }
  for (const [i, x] of history.entries()) {
    const r = record(x, 'wealthHistory[' + i + ']')
    if (
      !validDate(r.date) ||
      !validCurrency(r.currency) ||
      !safeInt(r.totalAssets) ||
      Number(r.totalAssets) < 0 ||
      !safeInt(r.totalLiabilities) ||
      Number(r.totalLiabilities) < 0 ||
      !safeInt(r.netWorth) ||
      !safeInt(r.liquidGoalTotal) ||
      Number(r.liquidGoalTotal) < 0 ||
      typeof r.capturedAt !== 'string' ||
      Number.isNaN(Date.parse(r.capturedAt)) ||
      r.source !== 'manual'
    )
      throw new Error('Invalid backup: malformed wealth history snapshot')
  }
  const optionalDate = (x: unknown) => x === '' || validDate(x)
  const amount = (x: unknown) => safeInt(x) && Number(x) >= 0
  const goal: Record<string, unknown> = { name: '', ...record(v.goal, 'goal') },
    saved = record(v.preferences, 'preferences'),
    // Missing in data saved before these fields existed.
    prefs: Record<string, unknown> = {
      ...saved,
      theme: saved.theme ?? DEFAULT_STATE.preferences.theme,
      email: saved.email ?? DEFAULT_STATE.preferences.email,
      country: saved.country ?? DEFAULT_STATE.preferences.country,
      timezone: saved.timezone ?? DEFAULT_STATE.preferences.timezone,
      hideAmounts: saved.hideAmounts ?? false,
      // Someone who already journals trades keeps the lab. For anyone else it is off until switched on.
      tradingLab: saved.tradingLab ?? (v.trades!.length > 0 || v.marketNotes!.length > 0),
    },
    plan = record(v.plan ?? { ...DEFAULT_STATE.plan, currency: saved.currency }, 'plan'),
    review = record(v.review ?? DEFAULT_STATE.review, 'review'),
    backup = record(v.backup ?? DEFAULT_STATE.backup, 'backup')
  if (
    typeof goal.name !== 'string' ||
    !safeInt(goal.targetMinor) ||
    Number(goal.targetMinor) < 0 ||
    !safeInt(goal.startingMinor) ||
    Number(goal.startingMinor) < 0 ||
    !validCurrency(goal.currency) ||
    !validDate(goal.deadline)
  )
    throw new Error('Invalid backup: malformed savings goal')
  if (
    !validCurrency(prefs.currency) ||
    !['en', 'fr'].includes(String(prefs.locale)) ||
    typeof prefs.displayName !== 'string' ||
    !['system', 'light', 'dark'].includes(String(prefs.theme)) ||
    typeof prefs.email !== 'string' ||
    typeof prefs.country !== 'string' ||
    typeof prefs.timezone !== 'string' ||
    typeof prefs.hideAmounts !== 'boolean' ||
    typeof prefs.tradingLab !== 'boolean'
  )
    throw new Error('Invalid backup: malformed preferences')
  if (
    !amount(plan.incomeMinor) ||
    !amount(plan.savingMinor) ||
    !validCurrency(plan.currency) ||
    !optionalDate(plan.startedOn)
  )
    throw new Error('Invalid backup: malformed weekly plan')
  if (!optionalDate(review.lastDoneOn) || typeof review.action !== 'string')
    throw new Error('Invalid backup: malformed weekly check')
  if (!optionalDate(backup.lastOn)) throw new Error('Invalid backup: malformed backup date')
  return {
    ...v,
    wealthHistory: history,
    goal,
    plan,
    review,
    backup,
    preferences: prefs,
  } as unknown as WealthState
}
