import { use } from 'react'
import { Pencil, Plus } from 'lucide-react'
import type { MarketNote, WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { OpenRecord } from '../records'
import { Button, IconButton } from '../ui/controls'
import { Badge, Card, CardHead, EmptyState } from '../ui/display'

const BIAS_TONES = { bullish: 'positive', bearish: 'negative', neutral: 'neutral' } as const satisfies Record<
  MarketNote['bias'],
  string
>

export function Markets({ state, onOpen }: { state: WealthState; onOpen: OpenRecord }) {
  const { tr, title, date } = use(I18nContext)
  return (
    <div className="screen">
      <Card>
        <CardHead
          title={tr('Market hypotheses')}
          description={tr('No live prices, news feed, calendar or signals are connected.')}
        >
          <Button variant="primary" onClick={() => onOpen('note')}>
            <Plus size={18} /> {tr('New note')}
          </Button>
        </CardHead>
        {state.marketNotes.length ? (
          <ul className="note-list">
            {state.marketNotes.map(note => (
              <li key={note.id}>
                <div className="note-head">
                  <h3>{note.symbol}</h3>
                  <Badge tone={BIAS_TONES[note.bias]}>{title(note.bias)}</Badge>
                  <small className="numeric">
                    {note.horizon} · {date(note.updatedAt)}
                  </small>
                </div>
                <p>{note.thesis}</p>
                <IconButton
                  label={tr('Edit {name}', { name: note.symbol })}
                  onClick={() => onOpen('note', note)}
                >
                  <Pencil size={18} />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={tr('Your market journal is empty')}
            text={tr('Record a hypothesis, evidence, source and invalidation condition.')}
          />
        )}
      </Card>
      <p className="fine-print">
        {tr(
          'Record provider, timestamp and timezone in each note. This journal does not imply live market data.',
        )}
      </p>
    </div>
  )
}
