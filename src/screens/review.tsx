import { use, useState, type ReactNode } from 'react'
import { Download } from 'lucide-react'
import { addDays } from '../calendar'
import { shopName } from '../categorize'
import { CATEGORIES, newestFirst, type WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import { budgetUse } from '../schedule'
import { buildWealthSnapshot } from '../wealth'
import { hasPlan, weekSummary } from '../weekly'
import { Button } from '../ui/controls'
import { Meter } from '../ui/display'
import { AmountField } from '../ui/fields'
import { FileButton } from '../ui/file-button'

/** Older rows without a category stay as they are: the check looks at what is new. */
const SORT_DAYS = 45
const SPENDING = CATEGORIES.filter(
  name => !['Salary', 'Side income', 'Investment income', 'Other'].includes(name),
)

export function Review({
  state,
  today,
  onImport,
  onCategorize,
  onConfirmValues,
  onFinish,
  onExport,
  onLeave,
}: {
  state: WealthState
  today: string
  onImport: (file: File) => void
  onCategorize: (ids: string[], category: string) => void
  /** New amounts by record id. Every listed amount becomes today's amount. */
  onConfirmValues: (values: Map<string, number>) => void
  onFinish: (action: string) => void
  onExport: () => void
  onLeave: () => void
}) {
  const { tr } = use(I18nContext)
  const [step, setStep] = useState(0)
  const [values, setValues] = useState(() => new Map<string, number>())
  const [action, setAction] = useState('')
  const [done, setDone] = useState(false)
  const steps: ReactNode[] = [
    <StatementStep onImport={onImport} />,
    <SortStep state={state} today={today} onCategorize={onCategorize} />,
    <ValuesStep state={state} onChange={(id, minor) => setValues(new Map(values).set(id, minor))} />,
    <ChangesStep state={state} today={today} />,
    <ActionStep state={state} today={today} action={action} onPick={setAction} />,
  ]
  const isLast = step === steps.length - 1
  const forward = () => {
    if (step === 2) onConfirmValues(values)
    if (isLast) {
      onFinish(action)
      setDone(true)
    } else setStep(step + 1)
    window.scrollTo(0, 0)
  }
  if (done)
    return (
      <div className="review">
        <section className="field-panel hero">
          <h2>{tr('Your week is up to date')}</h2>
          <p>{tr('Keep a copy of your data before you leave. Browsers can clear what they store.')}</p>
          <div className="actions">
            <Button variant="primary" onClick={onExport}>
              <Download size={18} /> {tr('Save a copy')}
            </Button>
            <Button className="button-field-outline" onClick={onLeave}>
              {tr('Back to my week')}
            </Button>
          </div>
        </section>
      </div>
    )
  return (
    <div className="review">
      <p
        className="steps"
        role="img"
        aria-label={tr('Step {step} of {count}', { step: step + 1, count: steps.length })}
      >
        {steps.map((_, index) => (
          <i key={index} data-done={index <= step || undefined} />
        ))}
      </p>
      <section className="panel review-step" key={step}>
        {steps[step]}
      </section>
      <div className="actions">
        <Button variant="primary" onClick={forward}>
          {tr(isLast ? 'Finish' : step === 2 ? 'These amounts are right' : 'Continue')}
        </Button>
        {step === 2 && state.assets.length + state.liabilities.length > 0 && (
          <Button
            onClick={() => {
              setValues(new Map())
              setStep(step + 1)
              window.scrollTo(0, 0)
            }}
          >
            {tr('Not now')}
          </Button>
        )}
        <Button variant="ghost" onClick={() => (step ? setStep(step - 1) : onLeave())}>
          {tr(step ? 'Back' : 'Later')}
        </Button>
      </div>
    </div>
  )
}

function StatementStep({ onImport }: { onImport: (file: File) => void }) {
  const { tr } = use(I18nContext)
  return (
    <>
      <h2>{tr('Bring in your bank statement')}</h2>
      <p>{tr('The CSV file as your bank gives it. What you noted already is not counted twice.')}</p>
      <FileButton accept=".csv,.txt,text/csv,text/plain" onFile={onImport}>
        {tr('Choose the file')}
      </FileButton>
      <p className="fine-print">
        {tr('It is read here, in the app, and sent nowhere. No file this week? Continue without it.')}
      </p>
    </>
  )
}

function SortStep({
  state,
  today,
  onCategorize,
}: {
  state: WealthState
  today: string
  onCategorize: (ids: string[], category: string) => void
}) {
  const { tr, label, fmt, day } = use(I18nContext)
  const [skipped, setSkipped] = useState<string[]>([])
  const since = addDays(today, -SORT_DAYS)
  const waiting = newestFirst(state.transactions).filter(
    item =>
      item.kind === 'expense' &&
      item.category === 'Other' &&
      item.date >= since &&
      !skipped.includes(item.id),
  )
  const current = waiting[0]
  if (!current)
    return (
      <>
        <h2>{tr('Everything is sorted')}</h2>
        <p>{tr('The next purchases in the same shops are sorted the same way.')}</p>
      </>
    )
  const shop = shopName(current.description)
  const same = shop ? waiting.filter(item => shopName(item.description) === shop) : [current]
  return (
    <>
      <p className="field-hint">
        {tr('{count} to sort', { count: waiting.length })}, {day(current.date)}
      </p>
      <h2 className="review-item numeric">
        {current.description}
        <br />
        {fmt(current.amountMinor, current.currency)}
      </h2>
      {same.length > 1 && (
        <p>{tr('Your choice applies to {count} purchases in this shop.', { count: same.length })}</p>
      )}
      <div className="chips">
        {SPENDING.map(category => (
          <Button
            key={category}
            onClick={() =>
              onCategorize(
                same.map(item => item.id),
                category,
              )
            }
          >
            {label(category)}
          </Button>
        ))}
        <Button variant="ghost" onClick={() => setSkipped([...skipped, current.id])}>
          {tr('Leave as it is')}
        </Button>
      </div>
    </>
  )
}

function ValuesStep({
  state,
  onChange,
}: {
  state: WealthState
  onChange: (id: string, minor: number) => void
}) {
  const { tr, date } = use(I18nContext)
  const items = [
    ...state.assets.map(item => ({
      id: item.id,
      name: item.name,
      minor: item.marketValueMinor,
      currency: item.currency,
      seen: item.valuationDate,
    })),
    ...state.liabilities.map(item => ({
      id: item.id,
      name: item.name,
      minor: item.balanceMinor,
      currency: item.currency,
      seen: item.updatedAt,
    })),
  ]
  if (!items.length)
    return (
      <>
        <h2>{tr('No accounts yet')}</h2>
        <p>{tr('Add your accounts in Wealth when you want to follow what you own.')}</p>
      </>
    )
  return (
    <>
      <h2>{tr('Are these amounts still right?')}</h2>
      <div className="stack">
        {items.map(item => (
          <AmountField
            key={item.id}
            label={item.name}
            hint={tr('Seen on {date}', { date: date(item.seen) })}
            currency={item.currency}
            minor={item.minor}
            onChange={minor => onChange(item.id, minor)}
          />
        ))}
      </div>
    </>
  )
}

const overLimits = (state: WealthState, today: string) =>
  budgetUse(state, today.slice(0, 7), state.preferences.currency)
    .filter(item => item.remaining < 0)
    .sort((a, b) => a.remaining - b.remaining)

function ChangesStep({ state, today }: { state: WealthState; today: string }) {
  const { tr, label, fmt, date } = use(I18nContext)
  const { currency } = state.preferences
  const over = overLimits(state, today)
  const { netWorth } = buildWealthSnapshot(state, currency)
  const last = state.wealthHistory
    .filter(item => item.currency === currency && item.date < today)
    .sort((a, b) => b.date.localeCompare(a.date))[0]
  const change = last && netWorth - last.netWorth
  const lastWeek = hasPlan(state) ? weekSummary(state, addDays(today, -7)) : null
  return (
    <>
      <h2>{tr('What changed')}</h2>
      <ul className="observations numeric">
        {lastWeek && (
          <li>
            {tr('Last week you spent {spent} of {allowance}.', {
              spent: fmt(lastWeek.spent, state.plan.currency),
              allowance: fmt(Math.max(0, lastWeek.allowance), state.plan.currency),
            })}
          </li>
        )}
        {last && (
          <li>
            {tr(
              change >= 0
                ? 'Your wealth is up {amount} since {date}.'
                : 'Your wealth is down {amount} since {date}.',
              {
                amount: fmt(Math.abs(change), currency),
                date: date(last.date),
              },
            )}
          </li>
        )}
        {over.map(({ budget, spent, ratio }) => (
          <li key={budget.id}>
            {tr('{category} is over its limit: {spent} of {limit}.', {
              category: label(budget.category),
              spent: fmt(spent, currency),
              limit: fmt(budget.limitMinor, currency),
            })}
            <Meter ratio={ratio} tone="warning" />
          </li>
        ))}
        {!over.length && state.budgets.length > 0 && <li>{tr('All your monthly limits hold.')}</li>}
        {!lastWeek && !last && !state.budgets.length && (
          <li>{tr('There is not enough recorded data to compare yet.')}</li>
        )}
      </ul>
    </>
  )
}

function ActionStep({
  state,
  today,
  action,
  onPick,
}: {
  state: WealthState
  today: string
  action: string
  onPick: (action: string) => void
}) {
  const { tr, label, fmt } = use(I18nContext)
  const over = overLimits(state, today)[0]
  const subscription = state.recurring
    .filter(item => item.active && ['Subscriptions', 'Leisure'].includes(item.category))
    .sort((a, b) => b.amountMinor / b.intervalMonths - a.amountMinor / a.intervalMonths)[0]
  const choices = [
    ...(over
      ? [
          {
            action: tr('Spend less on {category} this week', { category: label(over.budget.category) }),
            text: tr('{amount} over the limit this month', {
              amount: fmt(-over.remaining, over.budget.currency),
            }),
          },
          {
            action: tr('Raise the limit for {category}', { category: label(over.budget.category) }),
            text: tr('If {amount} does not match your life', {
              amount: fmt(over.budget.limitMinor, over.budget.currency),
            }),
          },
        ]
      : []),
    ...(subscription
      ? [
          {
            action: tr('Decide whether to keep {name}', { name: subscription.name }),
            text: tr('{amount} each time', { amount: fmt(subscription.amountMinor, subscription.currency) }),
          },
        ]
      : []),
    { action: tr('Note every expense for seven days'), text: tr('It takes a few seconds each time') },
  ]
  return (
    <>
      <h2>{tr('Pick one step, or none')}</h2>
      <div className="picks">
        {choices.map(choice => (
          <button
            key={choice.action}
            type="button"
            aria-pressed={action === choice.action}
            onClick={() => onPick(action === choice.action ? '' : choice.action)}
          >
            <b>{choice.action}</b>
            <small className="numeric">{choice.text}</small>
          </button>
        ))}
      </div>
    </>
  )
}
