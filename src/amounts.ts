import { CURRENCIES, minorDigits, type Currency } from './domain'

/** Larger amounts are typing mistakes, and totals must stay within safe integers. */
const MAX_AMOUNT = 10_000_000_000

/**
 * Turns "1234,50" or "1.234,50" into a plain decimal. The last separator marks the decimals, except when
 * the groups can only be thousands: "1,234,567", or three digits after a single separator in a currency
 * without three decimals ("3,000" in EUR, not in TND).
 */
function withDecimalPoint(value: string, currency: Currency) {
  const separators = value.match(/[.,]/g)?.length ?? 0
  if (!separators) return value
  const index = Math.max(value.lastIndexOf('.'), value.lastIndexOf(','))
  const onlyThousands =
    separators === 1
      ? value.length - index === 4 && minorDigits(currency) !== 3 && !/^-?0/.test(value)
      : /^-?\d{1,3}(?:(?:,\d{3})+|(?:\.\d{3})+)$/.test(value)
  if (onlyThousands) return value.replace(/[.,]/g, '')
  return value.slice(0, index).replace(/[.,]/g, '') + '.' + value.slice(index + 1)
}

const SIGNS: Record<string, Currency> = { '€': 'EUR', EURO: 'EUR', EUROS: 'EUR', '£': 'GBP' }
const usesDollarSign = (currency: Currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .some(part => part.type === 'currency' && part.value === '$')
/** The currency behind a code or a sign, or null. "$" is the user's own currency when it is a dollar. */
export function readCurrency(text: string, own: Currency): Currency | null {
  const code = text.trim().toUpperCase()
  if (code === '$') return usesDollarSign(own) ? own : 'USD'
  return CURRENCIES.find(currency => currency === code) ?? SIGNS[code] ?? null
}

/** Reads an amount as people and banks write it: "1 234,50 €", "-45,20", "(12.00)". NaN when it is none. */
export function parseAmount(text: string, currency: Currency): number {
  let value = text.replace(/[\u2010-\u2015\u2212\ufe63\uff0d]/g, '-').replace(/[^\d.,()-]/g, '')
  const isNegative = (value.startsWith('(') && value.endsWith(')')) || value.endsWith('-')
  value = value.replace(/[()]|-$/g, '')
  if (!/\d/.test(value)) return Number.NaN
  const amount = Number(withDecimalPoint(value, currency))
  if (!Number.isFinite(amount) || Math.abs(amount) > MAX_AMOUNT) return Number.NaN
  return isNegative ? -Math.abs(amount) : amount
}
