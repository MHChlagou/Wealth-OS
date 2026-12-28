import { use, useState, type FormEvent } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { newestFirst, type Transaction, type WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { Page } from '../navigation'
import type { OpenRecord } from '../records'
import { upcomingPayments } from '../schedule'
import { Button } from '../ui/controls'
import { Card, CardHead, EmptyState } from '../ui/display'
import { InstallOffer } from '../ui/install-offer'
import { MonthStrip } from '../ui/month-strip'
import { hasPlan, monthDays, monthlyFree, nextReviewOn, weekSummary, type DaySummary } from '../weekly'

type TodayProps = {
  state: WealthState
  /** YYYY-MM-DD */
  today: string
  isExample: boolean
  onNavigate: (page: Page) => void
  onOpen: OpenRecord
  /** Returns false when the text has no name or no amount. */
  onQuickAdd: (text: string) => boolean
}

export function Today(props: TodayProps) {
  const { state } = props
  return (
    <div className="today">
      {hasPlan(state) ? <WeekHero {...props} /> : <PlanInvitation {...props} />}
      <div className="today-columns">
        <div className="today-main">
          <QuickEntry {...props} />
          <RecentCard {...props} />
        </div>
        <div className="today-side">
          <ReviewCard {...props} />
          {!props.isExample && <InstallOffer />}
          <UpcomingCard {...props} />
        </div>
      </div>
    </div>
  )
}

/** Longer amounts are set smaller, so that they stay on one line on a phone. */
export const LONG_FIGURE = 8

function PlanInvitation({ onNavigate }: TodayProps) {
  const { tr } = use(I18nContext)
  return (
    <section className="field-panel hero">
      <h1>{tr('How much can you spend this week?')}</h1>
      <p>{tr('Three questions are enough to know. Your existing records stay as they are.')}</p>
      <Button variant="primary" onClick={() => onNavigate('start')}>
        {tr('Answer the three questions')}
      </Button>
    </section>
  )
}

function WeekHero({ state, today }: TodayProps) {
  const { tr, fmt, whole, day } = use(I18nContext)
  const { currency } = state.plan
  const [selected, setSelected] = useState(today)
  const week = weekSummary(state, today)
  const days = monthDays(state, today.slice(0, 7))
  const isOver = week.left < 0
  const left = whole(Math.abs(week.left), currency)
  const goal = state.goal.name
  const describe = ({ date, spent, expenses, bills }: DaySummary) => {
    const parts = [
      ...(spent ? [tr('{amount} spent', { amount: fmt(spent, currency) })] : []),
      ...(expenses.length > 1 ? [tr('{count} expenses', { count: expenses.length })] : []),
      ...bills.map(bill => tr('{name} due', { name: bill.name })),
    ]
    return tr('{day}: {detail}', { day: day(date), detail: parts.join(', ') || tr('nothing recorded') })
  }
  const shown = days.find(item => item.date === selected) ?? days[0]
  const message =
    monthlyFree(state) <= 0
      ? tr('Your bills and savings are higher than your income. Lower one of them in Settings.')
      : isOver
        ? tr('The coming weeks adjust by themselves. No need to catch up in one go.')
        : goal
          ? tr(
              'Until Sunday. What you do not spend carries over, then goes to {goal} at the end of the month.',
              {
                goal,
              },
            )
          : tr('Until Sunday. What you do not spend carries over to the coming weeks.')
  return (
    <section className="field-panel hero">
      <h1>{tr(isOver ? 'This week you are over by' : 'Left to spend this week')}</h1>
      <p className="hero-figure numeric" data-long={left.length > LONG_FIGURE || undefined}>
        {left}
      </p>
      <p>{message}</p>
      <p className="hero-detail numeric">
        {tr('{spent} spent of {allowance} this week', {
          spent: fmt(week.spent, currency),
          allowance: whole(Math.max(0, week.allowance), currency),
        })}
      </p>
      <MonthStrip
        days={days}
        today={today}
        selected={selected}
        label={tr('Spending by day this month')}
        describe={describe}
        onSelect={setSelected}
      />
      <p className="hero-day numeric" aria-hidden="true">
        {describe(shown)}
      </p>
    </section>
  )
}

function QuickEntry({ onQuickAdd }: TodayProps) {
  const { tr } = use(I18nContext)
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const added = onQuickAdd(text)
    setInvalid(!added)
    if (added) setText('')
  }
  return (
    <section>
      <h2>
        <label htmlFor="quick-entry">{tr('Note an expense')}</label>
      </h2>
      <form className="quick-entry" onSubmit={submit}>
        <input
          id="quick-entry"
          className="input"
          placeholder={tr('Coffee 3.20')}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={140}
          aria-describedby="quick-entry-hint"
          aria-invalid={invalid || undefined}
          value={text}
          onChange={event => {
            setText(event.target.value)
            setInvalid(false)
          }}
        />
        <Button type="submit" variant="primary">
          {tr('Add')}
        </Button>
      </form>
      <p id="quick-entry-hint" className={invalid ? 'field-error' : 'field-hint'} role="status">
        {invalid
          ? tr('Write a name and a price, such as Coffee 3.20.')
          : tr('Write the name and the price. The category is found for you.')}
      </p>
    </section>
  )
}

/** One transaction as a line that opens it. */
export function TransactionLine({ item, onOpen }: { item: Transaction; onOpen: OpenRecord }) {
  const { label, fmt, day } = use(I18nContext)
  return (
    <li>
      <button type="button" className="line" onClick={() => onOpen('transaction', item)}>
        <span>
          <b>{item.description}</b>
          <small>
            {label(item.category)}, {day(item.date)}
          </small>
        </span>
        <strong className="numeric" data-kind={item.kind}>
          {item.kind === 'income' ? '+' : ''}
          {fmt(item.amountMinor, item.currency)}
        </strong>
      </button>
    </li>
  )
}

function RecentCard({ state, today, onNavigate, onOpen }: TodayProps) {
  const { tr } = use(I18nContext)
  const recent = newestFirst(state.transactions.filter(item => item.date <= today)).slice(0, 5)
  return (
    <Card>
      <CardHead title={tr('Recent activity')}>
        {recent.length > 0 && (
          <Button variant="ghost" onClick={() => onNavigate('finance')}>
            {tr('See all')} <ArrowRight size={16} className="flip-rtl" />
          </Button>
        )}
      </CardHead>
      {recent.length ? (
        <ul className="lines">
          {recent.map(item => (
            <TransactionLine key={item.id} item={item} onOpen={onOpen} />
          ))}
        </ul>
      ) : (
        <EmptyState
          title={tr('No activity recorded')}
          text={tr('Note your first expense above, or bring in the file your bank gives you.')}
          action={<Button onClick={() => onNavigate('finance')}>{tr('Import a statement')}</Button>}
        />
      )}
    </Card>
  )
}

function ReviewCard({ state, today, onNavigate }: TodayProps) {
  const { tr, day } = use(I18nContext)
  const next = nextReviewOn(state, today)
  if (next > today)
    return (
      <section className="panel">
        <h2>
          <Check size={20} /> {tr('Weekly check')}
        </h2>
        <p>
          {state.review.action ? tr('Your step: {action}.', { action: state.review.action }) + ' ' : ''}
          {tr('Next one on {date}.', { date: day(next) })}
        </p>
        <Button variant="ghost" onClick={() => onNavigate('review')}>
          {tr('Do it now')}
        </Button>
      </section>
    )
  return (
    <section className="panel panel-strong">
      <h2>{tr('Your weekly check is ready')}</h2>
      <p>{tr('Bring in your statement, sort what is new, check your amounts. About five minutes.')}</p>
      <Button className="button-field" onClick={() => onNavigate('review')}>
        {tr('Start')}
      </Button>
    </section>
  )
}

function UpcomingCard({ state, today, onNavigate, onOpen }: TodayProps) {
  const { tr, fmt, day } = use(I18nContext)
  const upcoming = upcomingPayments(state, state.plan.currency, today).slice(0, 6)
  return (
    <Card>
      <CardHead title={tr('Upcoming payments')}>
        <Button variant="ghost" onClick={() => onNavigate('recurring')}>
          {tr('See all')} <ArrowRight size={16} className="flip-rtl" />
        </Button>
      </CardHead>
      {upcoming.length ? (
        <ul className="lines">
          {upcoming.map(({ item, due }) => (
            <li key={item.id}>
              <button type="button" className="line" onClick={() => onOpen('recurring', item)}>
                <span>
                  <b>{item.name}</b>
                  <small>{day(due)}</small>
                </span>
                <strong className="numeric">{fmt(item.amountMinor, item.currency)}</strong>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={tr('Nothing due in the next month')}
          text={tr('Add rent, subscriptions and bills so that they are set aside before you spend.')}
          action={<Button onClick={() => onOpen('recurring')}>{tr('Add recurring payment')}</Button>}
        />
      )}
    </Card>
  )
}
