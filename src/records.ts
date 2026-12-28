import type { WealthState } from './domain'

export type RecordKey =
  'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring'
/** Adds a record, or replaces the one with the same id. Returns false when it would not load again. */
export type SaveRecord = <Key extends RecordKey>(key: Key, record: WealthState[Key][number]) => boolean
/** Deletes at once and offers to undo. */
export type RemoveRecord = (key: RecordKey, id: string, name: string) => void

/** What a screen can ask the record dialog to show: a new record, or a saved one to change. */
type Records = {
  transaction: WealthState['transactions'][number]
  asset: WealthState['assets'][number]
  liability: WealthState['liabilities'][number]
  budget: WealthState['budgets'][number]
  trade: WealthState['trades'][number]
  note: WealthState['marketNotes'][number]
  recurring: WealthState['recurring'][number]
}
export type RecordType = keyof Records
export type RecordOf<Type extends RecordType> = Records[Type]
export type OpenRecord = <Type extends RecordType>(type: Type, record?: Records[Type]) => void
