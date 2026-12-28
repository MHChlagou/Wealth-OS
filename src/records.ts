import type { WealthState } from './domain'

export type RecordKey =
  'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring'
/** Returns false when the record would not load again. */
export type SaveRecord = <Key extends RecordKey>(key: Key, record: WealthState[Key][number]) => boolean
export type RemoveRecord = (key: RecordKey, id: string) => void | Promise<void>
