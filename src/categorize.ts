import { CURRENCIES, toMinor, type Currency, type Transaction, type TransactionKind } from './domain'
import { parseAmount, readCurrency } from './amounts'
import { plainText } from './text-match'

/** Words found in bank labels and typed entries, in French and English. The first match wins. */
const EXPENSE_WORDS: [RegExp, string][] = [
  [/\b(loyer|rent|foncia|syndic|mortgage)\b/, 'Housing'],
  [
    /\b(edf|engie|electricite|electricity|gaz|gas|eau|water|veolia|internet|fibre|orange|sfr|bouygues|sosh|free mobile|telephone|phone|mobile)\b/,
    'Utilities',
  ],
  [/\b(assurance|insurance|maif|macif|axa|allianz|matmut|mutuelle)\b/, 'Insurance'],
  [/\b(netflix|spotify|deezer|disney|canal|icloud|youtube|prime|abonnement|subscription)\b/, 'Subscriptions'],
  [
    /\b(supermarche|supermarket|carrefour|leclerc|auchan|lidl|aldi|intermarche|monoprix|franprix|casino|tesco|marche|market|boulangerie|bakery|epicerie|grocer\w*|courses|biocoop|picard)\b/,
    'Groceries',
  ],
  [
    /\b(restaurant|resto|cafe|coffee|pizza|pizzeria|brasserie|bar|bistro\w*|sushi|burger|mcdo\w*|mcdonald\w*|kfc|uber eats|deliveroo|dejeuner|lunch|dinner|diner)\b/,
    'Restaurants',
  ],
  [/\b(hotel|airbnb|booking|vol|flight|air france|easyjet|ryanair)\b/, 'Travel'],
  [
    /\b(sncf|ratp|tcl|train|metro|tram|bus|taxi|uber|essence|carburant|fuel|petrol|total|parking|peage|toll|velo)\b/,
    'Transport',
  ],
  [/\b(pharmacie|pharmacy|medecin|doctor|dentiste|dentist|docteur|doctolib|hopital|hospital)\b/, 'Health'],
  [/\b(cinema|concert|musee|museum|theatre|sport|gym|basic fit|piscine|jeu|game\w*|steam)\b/, 'Leisure'],
  [/\b(ecole|school|cours|udemy|coursera|universite|university|formation)\b/, 'Education'],
  [
    /\b(amazon|mktp|fnac|darty|decathlon|ikea|zara|h m|vinted|librairie|bookshop|vetement\w*|clothes|chaussures|shoes)\b/,
    'Shopping',
  ],
]
/** Card and transfer codes, dates and numbers around the name of the shop. */
const BANK_NOISE =
  /\b(cb|carte|card|achat|paiement|payment|prlv|prelevement|sepa|vir|virement|inst|facture|du|de|le|la|en|\w*\d\w*)\b/g
/** The part of a bank label that stays the same from one visit to the next. */
export const shopName = (description: string) =>
  plainText(description).replace(BANK_NOISE, ' ').split(' ').filter(Boolean).slice(0, 2).join(' ')

/** The category last chosen for the same shop, then a word in the label, then Other. */
export function guessCategory(description: string, kind: TransactionKind, history: Transaction[]): string {
  const shop = shopName(description)
  if (shop) {
    let latest: Transaction | undefined
    for (const item of history)
      if (
        item.kind === kind &&
        item.category !== 'Other' &&
        shopName(item.description) === shop &&
        (!latest || item.date > latest.date)
      )
        latest = item
    if (latest) return latest.category
  }
  const text = plainText(description)
  if (kind === 'income') return /\b(salaire|salary|paie|payroll|wages)\b/.test(text) ? 'Salary' : 'Other'
  return EXPENSE_WORDS.find(([words]) => words.test(text))?.[1] ?? 'Other'
}

/** Codes people type in lower case. Others, such as TOP or ALL, are also words and need capitals. */
const COMMON_CODES: readonly string[] = CURRENCIES.slice(0, 5)
const isCurrencyWord = (word: string) =>
  /^(?:[€$£]|euros?)$/i.test(word) ||
  COMMON_CODES.includes(word.toUpperCase()) ||
  (CURRENCIES as readonly string[]).includes(word)

const AMOUNT = /^[€$£]?\d[\d.,]*[€$£]?$/
/**
 * Reads "Coffee 4.50", "4,50 café" or "Rent 1 200". The last run of numbers is the amount, the rest is the
 * name. A currency next to the amount applies to it. Null when the name or the amount is missing.
 */
export function parseQuickEntry(text: string, own: Currency) {
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  let end = tokens.length - 1
  while (end >= 0 && !AMOUNT.test(tokens[end])) end--
  if (end < 0) return null
  let start = end
  // "1 200" is one amount, written with a space between thousands.
  while (
    start > 0 &&
    /^\d{3}(?:[.,]\d+)?[€$£]?$/.test(tokens[start]) &&
    /^[€$£]?\d{1,3}$/.test(tokens[start - 1])
  )
    start--
  const typed = tokens.slice(start, end + 1).join('')
  const before = tokens.slice(0, start)
  const after = tokens.slice(end + 1)
  let sign = /[€$£]/.exec(typed)?.[0]
  if (after.length && isCurrencyWord(after[0])) sign = after.shift()
  else if (before.length && isCurrencyWord(before[before.length - 1])) sign = before.pop()
  const currency = (sign && readCurrency(sign, own)) || own
  const amount = parseAmount(typed, currency)
  const description = [...before, ...after].join(' ')
  if (!description || !Number.isFinite(amount)) return null
  const amountMinor = toMinor(amount, currency)
  return amountMinor > 0 ? { description: description.slice(0, 120), amountMinor, currency } : null
}
