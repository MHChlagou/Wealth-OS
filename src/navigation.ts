import {
  Activity,
  ArrowLeftRight,
  CalendarSync,
  ChartPie,
  House,
  Landmark,
  Lightbulb,
  NotebookPen,
  Settings,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import type { Text } from './i18n'

export type Page =
  | 'overview'
  | 'insights'
  | 'finance'
  | 'recurring'
  | 'budgets'
  | 'wealth'
  | 'trading'
  | 'markets'
  | 'account'
  | 'settings'
type NavItem = { id: Page; label: Text; icon: LucideIcon; group: Text }
export const NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: House, group: 'Workspace' },
  { id: 'insights', label: 'Financial insights', icon: Lightbulb, group: 'Workspace' },
  { id: 'finance', label: 'Cash flow', icon: ArrowLeftRight, group: 'Workspace' },
  { id: 'budgets', label: 'Budgets', icon: ChartPie, group: 'Workspace' },
  { id: 'recurring', label: 'Recurring payments', icon: CalendarSync, group: 'Workspace' },
  { id: 'wealth', label: 'Assets & liabilities', icon: Landmark, group: 'Wealth' },
  { id: 'trading', label: 'Trading lab', icon: Activity, group: 'Intelligence' },
  { id: 'markets', label: 'Market journal', icon: NotebookPen, group: 'Intelligence' },
  { id: 'account', label: 'My account', icon: UserRound, group: 'System' },
  { id: 'settings', label: 'Settings & data', icon: Settings, group: 'System' },
]
export const NAV_GROUPS: Text[] = ['Workspace', 'Wealth', 'Intelligence', 'System']
/** Shown in the bottom bar on small screens, with labels short enough for a fifth of its width. */
export const TAB_BAR: { id: Page; label: Text }[] = [
  { id: 'overview', label: 'Home' },
  { id: 'finance', label: 'Cash' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'wealth', label: 'Wealth' },
]
