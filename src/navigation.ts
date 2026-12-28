import { ArrowLeftRight, Activity, House, Landmark, Settings, type LucideIcon } from 'lucide-react'
import type { Text } from './i18n'

export type Page =
  | 'overview'
  | 'start'
  | 'review'
  | 'finance'
  | 'budgets'
  | 'recurring'
  | 'insights'
  | 'wealth'
  | 'trading'
  | 'markets'
  | 'account'
  | 'settings'
export type Section = { id: Page; label: Text; icon: LucideIcon }
/** The whole menu. Everything else opens from one of these four. */
export const MAIN_SECTIONS: Section[] = [
  { id: 'overview', label: 'Today', icon: House },
  { id: 'finance', label: 'Spending', icon: ArrowLeftRight },
  { id: 'wealth', label: 'Wealth', icon: Landmark },
  { id: 'settings', label: 'Settings', icon: Settings },
]
/** Only there once the lab is switched on in Settings. */
export const LAB_SECTION: Section = { id: 'trading', label: 'Trading lab', icon: Activity }

/** Pages of one section, shown as tabs at its top. */
export const TABS: { section: Page; pages: { id: Page; label: Text }[] }[] = [
  {
    section: 'finance',
    pages: [
      { id: 'finance', label: 'Transactions' },
      { id: 'budgets', label: 'Limits' },
      { id: 'recurring', label: 'Recurring' },
      { id: 'insights', label: 'Analysis' },
    ],
  },
  {
    section: 'trading',
    pages: [
      { id: 'trading', label: 'Results' },
      { id: 'markets', label: 'Market journal' },
    ],
  },
]
export const tabsOf = (page: Page) => TABS.find(({ pages }) => pages.some(item => item.id === page))

/** The menu entry that stays marked while a page is open. */
export function sectionOf(page: Page): Page {
  if (page === 'review' || page === 'start') return 'overview'
  if (page === 'account') return 'settings'
  return tabsOf(page)?.section ?? page
}
/** A page left out here brings its own heading. */
export const TITLES: Partial<Record<Page, Text>> = {
  review: 'Weekly check',
  finance: 'Spending',
  budgets: 'Spending',
  recurring: 'Spending',
  insights: 'Spending',
  wealth: 'Wealth',
  trading: 'Trading lab',
  markets: 'Trading lab',
  account: 'My account',
  settings: 'Your data, your rules',
}
