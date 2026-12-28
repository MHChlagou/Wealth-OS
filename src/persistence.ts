import { daysBetween } from './calendar'
import type { WealthState } from './domain'

/** Without a copy for this long, the app reminds the user once per opening. */
const REMIND_AFTER_DAYS = 30

/**
 * Asks the browser not to clear the data when space runs low. Browsers may refuse, and some have no such
 * request, so the reminder to keep a copy stays either way. Some ask the user, so this follows a press.
 */
export async function keepStorage(storage: Pick<StorageManager, 'persist'> | undefined): Promise<boolean> {
  try {
    return (await storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
export const hasRecords = (state: WealthState) =>
  [
    state.transactions,
    state.assets,
    state.liabilities,
    state.recurring,
    state.budgets,
    state.trades,
    state.marketNotes,
    state.wealthHistory,
  ].some(rows => rows.length > 0)

/** Counted from the last copy, or from the oldest entry when there was none. */
export function needsBackup(state: WealthState, today: string): boolean {
  if (!hasRecords(state)) return false
  const since =
    state.backup.lastOn ||
    state.plan.startedOn ||
    state.transactions.reduce(
      (oldest, item) => (item.createdAt && item.createdAt < oldest ? item.createdAt.slice(0, 10) : oldest),
      today,
    )
  return daysBetween(since, today) >= REMIND_AFTER_DAYS
}
