import { use, useState } from 'react'
import { CATEGORIES, type Transaction } from '../domain'
import { I18nContext } from '../i18n-context'
import type { Statement } from '../statement-import'
import { Button } from '../ui/controls'
import { TextField } from '../ui/fields'
import { Dialog } from '../ui/overlay'

/** More rows than this are imported all the same. Listing them would only slow the phone down. */
const LISTED = 100

/** Shows what a statement would add before anything is saved. */
export function StatementDialog({
  statement,
  account: knownAccount,
  open,
  onImport,
  onClose,
}: {
  statement: Statement
  account: string
  open: boolean
  onImport: (transactions: Transaction[]) => void
  onClose: () => void
}) {
  const { tr, label, title, fmt, date } = use(I18nContext)
  const { rows, unread } = statement
  const offered = rows.filter(row => row.status !== 'duplicate')
  const [picked, setPicked] = useState(
    () => new Set(offered.filter(row => row.status === 'new').map(row => row.transaction.id)),
  )
  const [categories, setCategories] = useState<Record<string, string>>({})
  const [account, setAccount] = useState(knownAccount)
  const known = rows.length - offered.length
  const toggle = (id: string) => {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
  }
  const save = () =>
    onImport(
      offered
        .filter(row => picked.has(row.transaction.id))
        .map(({ transaction }) => ({
          ...transaction,
          category: categories[transaction.id] ?? transaction.category,
          // A file that names its own accounts keeps them.
          account:
            transaction.account === 'Imported account'
              ? account.trim().slice(0, 60) || transaction.account
              : transaction.account,
        })),
    )
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={tr('{count} new {count:transaction|transactions}', { count: offered.length })}
      closeLabel={tr('Close')}
      footer={
        <>
          <Button onClick={onClose}>{tr('Cancel')}</Button>
          <Button variant="primary" disabled={!picked.size} onClick={save}>
            {tr('Add {count}', { count: picked.size })}
          </Button>
        </>
      }
    >
      {known > 0 && <p>{tr('{count} already recorded and left out.', { count: known })}</p>}
      {unread.length > 0 && (
        <details className="unread">
          <summary>{tr('{count} {count:row|rows} could not be read', { count: unread.length })}</summary>
          <ul>
            {unread.slice(0, LISTED).map(item => (
              <li key={item.line}>
                {tr('Row {line}', { line: item.line })}: {tr(item.reason)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {offered.length > 0 && (
        <>
          <TextField label={tr('Account')} value={account} onChange={setAccount} maxLength={60} />
          <ul className="statement-rows">
            {offered.slice(0, LISTED).map(({ transaction, status }) => (
              <li key={transaction.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={picked.has(transaction.id)}
                    onChange={() => toggle(transaction.id)}
                  />
                  <span>
                    <b>{transaction.description}</b>
                    <small>
                      {date(transaction.date)}
                      {status === 'possible' && ' · ' + tr('Noted already under another name?')}
                    </small>
                  </span>
                  <strong className="numeric">
                    {transaction.kind === 'income' ? '+' : ''}
                    {fmt(transaction.amountMinor, transaction.currency)}
                  </strong>
                </label>
                {transaction.kind === 'transfer' ? (
                  <small>{title(transaction.kind)}</small>
                ) : (
                  <select
                    className="input select"
                    aria-label={tr('Category') + ': ' + transaction.description}
                    value={categories[transaction.id] ?? transaction.category}
                    onChange={event => setCategories({ ...categories, [transaction.id]: event.target.value })}
                  >
                    {[...new Set([transaction.category, ...CATEGORIES])].map(category => (
                      <option key={category} value={category}>
                        {label(category)}
                      </option>
                    ))}
                  </select>
                )}
              </li>
            ))}
          </ul>
          {offered.length > LISTED && (
            <p className="fine-print">
              {tr('The first {count} are listed. The others are added too.', { count: LISTED })}
            </p>
          )}
        </>
      )}
    </Dialog>
  )
}
