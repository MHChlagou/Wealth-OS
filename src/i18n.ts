import { formatMoney, fromMinor, minorDigits, type Currency, type WealthState } from './domain'
import { FR } from './fr'

export type Locale = WealthState['preferences']['locale']
/** English source text. A string without a translation is a type error. */
export type Text = keyof typeof FR
type Params = Record<string, string | number>

const TRANSLATIONS: Record<Exclude<Locale, 'en'>, Record<Text, string>> = { fr: FR }

/** Stands for every amount while amounts are hidden. */
const HIDDEN = '•••'

export function createI18n(locale: Locale, hideAmounts = false) {
  const intlLocale = locale === 'fr' ? 'fr-FR' : 'en-GB'
  const plural = new Intl.PluralRules(intlLocale)
  /** `{name}` is replaced by a value, `{name:one|many}` by the word that fits its number. */
  const tr = (text: Text, params: Params = {}) => {
    const template: string = locale === 'en' ? text : TRANSLATIONS[locale][text]
    return template
      .replace(/\{(\w+):([^|}]*)\|([^}]*)\}/g, (_, name: string, one: string, many: string) =>
        plural.select(Number(params[name])) === 'one' ? one : many,
      )
      .replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match))
  }
  const dayFormat = new Intl.DateTimeFormat(intlLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const weekdayFormat = new Intl.DateTimeFormat(intlLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
  const monthFormat = new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const isText = (value: string): value is Text => Object.hasOwn(FR, value)
  const label = (value: string) => (isText(value) ? tr(value) : value)
  return {
    locale,
    intlLocale,
    tr,
    /** Translates a stored value such as a category; user-defined values are returned unchanged. */
    label,
    /** The same with a capital, for stored values in lower case such as an asset class. */
    title: (value: string) => {
      const text = label(value)
      return text === 'etf' ? 'ETF' : text.slice(0, 1).toUpperCase() + text.slice(1)
    },
    fmt: (minor: number, currency: Currency) =>
      hideAmounts ? HIDDEN + ' ' + currency : formatMoney(minor, currency, locale),
    /** Without decimals, rounded down so that it never promises more than there is. */
    whole: (minor: number, currency: Currency) =>
      hideAmounts
        ? HIDDEN
        : new Intl.NumberFormat(intlLocale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          }).format(Math.floor(fromMinor(minor, currency))),
    /** The text of an amount field. Typing never shows a currency or thousands. */
    amountText: (minor: number, currency: Currency) => {
      const text = String(Number(fromMinor(minor, currency).toFixed(minorDigits(currency))))
      return locale === 'fr' ? text.replace('.', ',') : text
    },
    /** Short amount for chart axes, such as €30K. */
    compact: (minor: number, currency: Currency) =>
      hideAmounts
        ? HIDDEN
        : new Intl.NumberFormat(intlLocale, {
            style: 'currency',
            currency,
            notation: 'compact',
            maximumFractionDigits: 1,
          }).format(fromMinor(minor, currency)),
    date: (iso: string) => dayFormat.format(new Date(iso + 'T00:00:00Z')),
    /** With the weekday and without the year, for days close to today. */
    day: (iso: string) => weekdayFormat.format(new Date(iso + 'T00:00:00Z')),
    monthName: (month: string) => monthFormat.format(new Date(month + '-01T00:00:00Z')),
    percent: (ratio: number, digits = 0) =>
      new Intl.NumberFormat(intlLocale, {
        style: 'percent',
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: false,
      }).format(ratio),
    num: (value: number, minDigits = 0, maxDigits = minDigits) =>
      new Intl.NumberFormat(intlLocale, {
        minimumFractionDigits: minDigits,
        maximumFractionDigits: maxDigits,
        useGrouping: false,
      }).format(value),
    errorText: (error: unknown, fallback: Text) => {
      if (error instanceof SyntaxError) return tr('The file is not valid JSON.')
      if (!(error instanceof Error)) return tr(fallback)
      if (isText(error.message)) return tr(error.message)
      const detail = /^Invalid backup: (.*)$/.exec(error.message)?.[1]
      return detail ? tr('The backup contains invalid data ({detail})', { detail }) : error.message
    },
  }
}
