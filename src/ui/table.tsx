import { use, useState, type ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { I18nContext } from '../i18n-context'
import { Button, IconButton } from './controls'

/** Rows added at a time. A few hundred rows at once would make opening a screen stutter on a phone. */
const PAGE_SIZE = 50

export type Column<Row> = {
  id: string
  header: string
  cell: (row: Row) => ReactNode
  /** On small screens the title and the figure share the first line; other cells follow with their header. */
  role?: 'title' | 'figure'
  numeric?: boolean
  /** The value explains itself, so small screens show it without its header. */
  plain?: boolean
}

/** A table that turns each row into a compact block when its container is narrow. */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  edit,
  wide = false,
}: {
  label: string
  columns: Column<Row>[]
  rows: Row[]
  rowKey: (row: Row) => string
  /** Opens a row. A press anywhere on it works too, but the button is what the keyboard reaches. */
  edit?: { name: (row: Row) => string; onOpen: (row: Row) => void }
  wide?: boolean
}) {
  const { tr } = use(I18nContext)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const hidden = rows.length - limit
  // The roles keep the table semantics that `display: flex` would remove on small screens.
  return (
    <div className="table-container">
      <table className={'table' + (wide ? ' table-wide' : '')} role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map(column => (
              <th
                key={column.id}
                role="columnheader"
                scope="col"
                data-role={column.role}
                data-numeric={column.numeric || column.role === 'figure' || undefined}
              >
                {column.header}
              </th>
            ))}
            {edit && (
              <th role="columnheader" scope="col" data-role="action">
                <span className="visually-hidden">{tr('Edit')}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.slice(0, limit).map(row => (
            <tr
              key={rowKey(row)}
              role="row"
              data-open={edit ? '' : undefined}
              onClick={event => {
                // Switches and buttons in a row keep their own job.
                if (edit && !(event.target as Element).closest('button, label, input')) edit.onOpen(row)
              }}
            >
              {columns.map(column => (
                <td
                  key={column.id}
                  role="cell"
                  data-role={column.role}
                  data-label={column.role || column.plain ? undefined : column.header}
                  data-plain={column.plain || undefined}
                  data-numeric={column.numeric || column.role === 'figure' || undefined}
                >
                  {column.cell(row)}
                </td>
              ))}
              {edit && (
                <td role="cell" data-role="action">
                  <IconButton
                    label={tr('Edit {name}', { name: edit.name(row) })}
                    onClick={() => edit.onOpen(row)}
                  >
                    <Pencil size={18} />
                  </IconButton>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {hidden > 0 && (
        <Button className="table-more" onClick={() => setLimit(limit + PAGE_SIZE)}>
          {tr('Show {count} more', { count: Math.min(hidden, PAGE_SIZE) })}
        </Button>
      )}
    </div>
  )
}
