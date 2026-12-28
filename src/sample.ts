import { addDays, addMonths, dayOfMonth } from './calendar'
import { DEFAULT_STATE, type Transaction, type WealthState } from './domain'

/** Expenses that come back every week: days before today, label in French and English, cents, category. */
const WEEK: [number, string, string, number, string][] = [
  [0, 'Boulangerie', 'Bakery', 410, 'Groceries'],
  [1, 'Déjeuner', 'Lunch', 1450, 'Restaurants'],
  [2, 'Supermarché', 'Supermarket', 4860, 'Groceries'],
  [4, 'Café', 'Coffee', 320, 'Restaurants'],
  [5, 'Marché', 'Market', 2140, 'Groceries'],
]
/** One-off expenses, spread over the last weeks. */
const ONCE: [number, string, string, number, string][] = [
  [3, 'Pharmacie', 'Pharmacy', 1290, 'Health'],
  [6, 'Cinéma', 'Cinema', 1900, 'Leisure'],
  [9, 'Restaurant', 'Restaurant', 4200, 'Restaurants'],
  [13, 'Librairie', 'Bookshop', 2300, 'Shopping'],
  [18, 'Train', 'Train', 3850, 'Transport'],
  [24, 'Chaussures', 'Shoes', 7900, 'Shopping'],
  [33, 'Concert', 'Concert', 3500, 'Leisure'],
  [41, 'Dentiste', 'Dentist', 6000, 'Health'],
]
const BILLS: [string, string, number, number, string][] = [
  ['Loyer', 'Rent', 78000, 2, 'Housing'],
  ['Électricité', 'Electricity', 6500, 6, 'Utilities'],
  ['Internet', 'Internet', 3000, 9, 'Utilities'],
  ['Transports', 'Transport pass', 7200, 14, 'Transport'],
  ['Téléphone', 'Phone', 1500, 18, 'Utilities'],
  ['Musique', 'Music', 1200, 21, 'Subscriptions'],
  ['Salle de sport', 'Gym', 3500, 25, 'Leisure'],
]

/** Invented data for the example. It is only shown, never saved. */
export function sampleState(current: WealthState, today: string): WealthState {
  const { locale, theme, timezone } = current.preferences
  const text = (french: string, english: string) => (locale === 'fr' ? french : english)
  const month = today.slice(0, 7)
  const account = text('Compte courant', 'Current account')
  let count = 0
  const row = (
    date: string,
    description: string,
    amountMinor: number,
    category: string,
    kind: Transaction['kind'] = 'expense',
  ): Transaction => ({
    id: 'sample-' + ++count,
    date,
    kind,
    amountMinor,
    currency: 'EUR',
    category,
    description,
    account,
    createdAt: date + 'T12:00:00.000Z',
  })
  const transactions: Transaction[] = []
  for (let week = 0; week < 11; week++)
    for (const [ago, french, english, amount, category] of WEEK)
      transactions.push(
        // The amounts vary a little from week to week, always in the same way.
        row(
          addDays(today, -ago - week * 7),
          text(french, english),
          amount + ((week * 137 + ago * 53) % 7) * 35,
          category,
        ),
      )
  for (const [ago, french, english, amount, category] of ONCE)
    transactions.push(row(addDays(today, -ago), text(french, english), amount, category))
  transactions.push(row(addDays(today, -2), 'CB SUMUP 4821', 1850, 'Other'))
  for (let back = 0; back < 3; back++) {
    const past = addMonths(month, -back)
    for (const [french, english, amount, day, category] of BILLS)
      if (dayOfMonth(past, day) <= today)
        transactions.push(row(dayOfMonth(past, day), text(french, english), amount, category))
    if (dayOfMonth(past, 1) <= today)
      transactions.push(row(dayOfMonth(past, 1), text('Salaire', 'Salary'), 245000, 'Salary', 'income'))
  }
  const holding = (
    id: string,
    name: string,
    assetClass: 'cash' | 'savings' | 'etf',
    value: number,
    cost: number,
    ago: number,
    goal = false,
  ) => ({
    id,
    name,
    symbol: '',
    assetClass,
    quantity: 1,
    costBasisMinor: cost,
    marketValueMinor: value,
    currency: 'EUR' as const,
    valuationDate: addDays(today, -ago),
    includeInLiquidGoal: goal,
  })
  const history = [862000, 895000, 924000, 941000, 976000].map((netWorth, index, all) => {
    const date = dayOfMonth(addMonths(month, index - all.length), 31)
    return {
      id: 'EUR:' + date,
      date,
      currency: 'EUR' as const,
      totalAssets: netWorth + 310000,
      totalLiabilities: 310000,
      netWorth,
      liquidGoalTotal: 110000 + index * 20000,
      capturedAt: date + 'T12:00:00.000Z',
      source: 'manual' as const,
    }
  })
  return {
    ...structuredClone(DEFAULT_STATE),
    transactions,
    recurring: BILLS.map(([french, english, amountMinor, day, category], index) => ({
      id: 'sample-bill-' + index,
      name: text(french, english),
      amountMinor,
      currency: 'EUR',
      category,
      intervalMonths: 1,
      nextDue: dayOfMonth(month, day),
      active: true,
    })),
    budgets: (
      [
        ['Groceries', 32000],
        ['Restaurants', 9000],
        ['Leisure', 8000],
      ] as const
    ).map(([category, limitMinor], index) => ({
      id: 'sample-limit-' + index,
      month: addMonths(month, -2),
      category,
      limitMinor,
      currency: 'EUR',
    })),
    assets: [
      holding('sample-cash', account, 'cash', 131800, 131800, 1),
      holding('sample-savings', text('Livret', 'Savings account'), 'savings', 500000, 500000, 4),
      holding('sample-goal', text('Cagnotte voyage', 'Travel fund'), 'savings', 190000, 190000, 4, true),
      holding('sample-etf', text('ETF Monde', 'World ETF'), 'etf', 498000, 451000, 38),
    ],
    liabilities: [
      {
        id: 'sample-loan',
        name: text('Prêt étudiant', 'Student loan'),
        balanceMinor: 310000,
        currency: 'EUR',
        updatedAt: addDays(today, -12),
      },
    ],
    wealthHistory: history,
    goal: {
      name: text('Voyage au Japon', 'Trip to Japan'),
      targetMinor: 350000,
      currency: 'EUR',
      deadline: dayOfMonth(addMonths(month, 4), 31),
      startingMinor: 0,
    },
    plan: {
      incomeMinor: 245000,
      savingMinor: 40000,
      currency: 'EUR',
      startedOn: dayOfMonth(addMonths(month, -2), 1),
    },
    review: { lastDoneOn: addDays(today, -8), action: '' },
    backup: { lastOn: addDays(today, -4) },
    preferences: { ...DEFAULT_STATE.preferences, locale, theme, timezone },
  }
}
