import { use, useState, type FormEvent, type ReactNode } from 'react'
import { FileCheck2, Lock, Plus, Shuffle, Sparkles } from 'lucide-react'
import { CURRENCIES, monthlyEquivalentMinor, sumMinor, type Currency, type WealthState } from '../domain'
import type { Locale, Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import { applyPlan, type PlanAnswers } from '../plan'
import { Button } from '../ui/controls'
import { minorFrom, MoneyField, SelectField, TextField } from '../ui/fields'
import { FileButton } from '../ui/file-button'
import { InstallOffer } from '../ui/install-offer'
import { typicalWeek } from '../weekly'

const SUGGESTED_BILLS: Text[] = ['Rent', 'Electricity', 'Internet', 'Phone', 'Transport pass', 'Insurance']
const LAST_STEP = 3
const REPOSITORY = 'https://github.com/MHChlagou/Wealth-OS'
type BillDraft = { name: string; amount: string; day: string }

/** The first screen: what the app does, then three questions that give a result at once. */
export function Start({
  state,
  today,
  isNew,
  onFinish,
  onLocale,
  onExample,
  onImport,
  onLeave,
}: {
  state: WealthState
  today: string
  /** False when records exist already and only the weekly amount is missing. */
  isNew: boolean
  onFinish: (answers: PlanAnswers) => void
  onLocale: (locale: Locale) => void
  onExample: () => void
  onImport: (file: File) => void
  onLeave: () => void
}) {
  const { tr, whole, fmt, amountText, monthName, locale } = use(I18nContext)
  const saved = state.plan
  const [step, setStep] = useState(0)
  const [currency, setCurrency] = useState<Currency>(
    saved.startedOn ? saved.currency : state.preferences.currency,
  )
  const [income, setIncome] = useState(() =>
    saved.incomeMinor ? amountText(saved.incomeMinor, saved.currency) : '',
  )
  const [saving, setSaving] = useState(() =>
    saved.savingMinor ? amountText(saved.savingMinor, saved.currency) : '',
  )
  const [goalName, setGoalName] = useState(state.goal.name)
  const [goalTarget, setGoalTarget] = useState('')
  const known = state.recurring.filter(item => item.active && item.currency === currency)
  const [bills, setBills] = useState<BillDraft[]>(() =>
    known.length ? [] : SUGGESTED_BILLS.map(name => ({ name: tr(name), amount: '', day: '1' })),
  )
  const [error, setError] = useState('')
  const read = (text: string) => (text.trim() ? minorFrom(text, currency) : 0)
  const answers: PlanAnswers = {
    currency,
    incomeMinor: read(income) || 0,
    savingMinor: read(saving) || 0,
    bills: bills.map(bill => ({
      name: bill.name,
      amountMinor: read(bill.amount) || 0,
      day: Math.min(31, Math.max(1, Math.trunc(Number(bill.day)) || 1)),
    })),
    goalName,
    goalTargetMinor: read(goalTarget) || 0,
  }
  const planned = applyPlan(state, answers, today)
  const week = typicalWeek(planned, today.slice(0, 7))
  const changeBill = (index: number, patch: Partial<BillDraft>) =>
    setBills(bills.map((bill, position) => (position === index ? { ...bill, ...patch } : bill)))

  const next = (event: FormEvent) => {
    event.preventDefault()
    const typed = [[income], bills.map(bill => bill.amount), [saving, goalTarget], []][step]
    if (typed.some(text => !(read(text) >= 0))) return setError(tr('Enter an amount, such as 12.50.'))
    if (step === 0 && answers.incomeMinor <= 0) return setError(tr('Enter what you receive each month.'))
    setError('')
    if (step === LAST_STEP) onFinish(answers)
    else setStep(step + 1)
  }

  const questions: ReactNode[] = [
    <>
      <h2>{tr('How much do you receive each month?')}</h2>
      <MoneyField
        label={tr('Net income')}
        hint={tr('A rough figure is enough. You can correct it later.')}
        currency={currency}
        value={income}
        onChange={setIncome}
        required
      />
      <SelectField
        label={tr('Currency')}
        value={currency}
        options={CURRENCIES.map(code => ({
          value: code,
          label: code + ' · ' + new Intl.DisplayNames(locale, { type: 'currency' }).of(code),
        }))}
        onChange={setCurrency}
      />
    </>,
    <>
      <h2>{tr('What goes out by itself?')}</h2>
      {known.length > 0 && (
        <p>
          {tr(
            '{count} recorded {count:payment|payments} already {count:counts|count}, {amount} per month. Add what is missing.',
            {
              count: known.length,
              amount: fmt(sumMinor(known.map(monthlyEquivalentMinor)), currency),
            },
          )}
        </p>
      )}
      <div className="start-bills">
        {bills.map((bill, index) => (
          <fieldset key={index}>
            <legend className="visually-hidden">{bill.name || tr('Another payment')}</legend>
            <input
              className="input"
              aria-label={tr('Name')}
              placeholder={tr('Name')}
              maxLength={80}
              value={bill.name}
              onChange={event => changeBill(index, { name: event.target.value })}
            />
            <input
              className="input numeric"
              aria-label={tr('Amount') + ' (' + currency + ')'}
              placeholder={currency}
              inputMode="decimal"
              autoComplete="off"
              value={bill.amount}
              onChange={event => changeBill(index, { amount: event.target.value })}
            />
            <input
              className="input numeric"
              aria-label={tr('Day of the month')}
              type="number"
              min="1"
              max="31"
              value={bill.day}
              onChange={event => changeBill(index, { day: event.target.value })}
            />
          </fieldset>
        ))}
      </div>
      <p className="field-hint">
        {tr('Name, amount, then the day it is taken. Leave empty what you do not have.')}
      </p>
      <Button onClick={() => setBills([...bills, { name: '', amount: '', day: '1' }])}>
        <Plus size={18} /> {tr('Another payment')}
      </Button>
    </>,
    <>
      <h2>{tr('What do you want to put aside?')}</h2>
      <MoneyField
        label={tr('Amount per month')}
        hint={tr('Zero is a valid answer.')}
        currency={currency}
        value={saving}
        onChange={setSaving}
      />
      <TextField
        label={tr('What for (optional)')}
        placeholder={tr('A trip, a deposit, a reserve…')}
        maxLength={60}
        value={goalName}
        onChange={setGoalName}
      />
      {!state.goal.targetMinor && (
        <MoneyField
          label={tr('How much it takes (optional)')}
          currency={currency}
          value={goalTarget}
          onChange={setGoalTarget}
        />
      )}
    </>,
    <>
      <h2>{tr('What you can spend each week')}</h2>
      <p className="hero-figure numeric" data-long>
        {whole(Math.max(0, week), currency)}
      </p>
      {week > 0 ? (
        <p>
          {tr('Once your bills are paid and {amount} is put aside each month.', {
            amount: whole(answers.savingMinor, currency),
          })}
          {planned.goal.targetMinor > 0 && !state.goal.targetMinor && answers.savingMinor > 0 && (
            <>
              {' '}
              {tr('At this pace you reach {goal} in {month}.', {
                goal: planned.goal.name || tr('your goal'),
                month: monthName(planned.goal.deadline.slice(0, 7)),
              })}
            </>
          )}
        </p>
      ) : (
        <p>{tr('Your bills and savings use up your income. Go back and lower one of them.')}</p>
      )}
    </>,
  ]

  return (
    <div className="start">
      <div className="field-panel start-top">
        <div className="start-pitch">
          <h1>{tr(isNew ? 'Know what is left this week' : 'How much can you spend this week?')}</h1>
          <p className="start-lead">
            {tr('Three questions, no account to create and no access to your bank.')}
          </p>
          <p>{tr('Your figures stay on this device. The code is public, so anyone can check.')}</p>
          <div className="actions">
            {isNew ? (
              <Button className="button-field-outline" onClick={onExample}>
                <Sparkles size={18} /> {tr('See it with an example')}
              </Button>
            ) : (
              <Button className="button-field-outline" onClick={onLeave}>
                {tr('Not now')}
              </Button>
            )}
            {(['fr', 'en'] as const)
              .filter(code => code !== locale)
              .map(code => (
                <Button
                  key={code}
                  className="button-field-outline"
                  lang={code}
                  onClick={() => onLocale(code)}
                >
                  {code === 'fr' ? 'Français' : 'English'}
                </Button>
              ))}
          </div>
        </div>
        <form className="sheet" onSubmit={next} noValidate>
          <p
            className="steps"
            role="img"
            aria-label={tr('Step {step} of {count}', { step: step + 1, count: 4 })}
          >
            {questions.map((_, index) => (
              <i key={index} data-done={index <= step || undefined} />
            ))}
          </p>
          {questions[step]}
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          {step > 0 && step < LAST_STEP && week > 0 && (
            <p className="field-hint numeric" role="status">
              {tr('So far: {amount} per week', { amount: whole(week, currency) })}
            </p>
          )}
          <div className="actions">
            <Button type="submit" variant="primary">
              {tr(step === LAST_STEP ? 'Open my week' : 'Continue')}
            </Button>
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                {tr('Back')}
              </Button>
            )}
          </div>
        </form>
      </div>
      {isNew && (
        <div className="start-more">
          <ul className="reasons">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon size={24} />
                <h2>{tr(title)}</h2>
                <p>{tr(text)}</p>
              </li>
            ))}
          </ul>
          <InstallOffer />
          <section className="start-return">
            <h2>{tr('Already have your data?')}</h2>
            <p>{tr('Bring back a Wealth OS backup. The other formats are in Settings.')}</p>
            <div className="actions">
              <FileButton accept=".json,application/json" onFile={onImport}>
                {tr('Import Wealth OS backup')}
              </FileButton>
              <Button variant="ghost" onClick={onLeave}>
                {tr('Skip the questions')}
              </Button>
            </div>
          </section>
          <p className="fine-print">
            <a href={REPOSITORY} target="_blank" rel="noreferrer">
              {tr('Read the source code on GitHub')}
            </a>
          </p>
        </div>
      )}
    </div>
  )
}

const REASONS: { icon: typeof Lock; title: Text; text: Text }[] = [
  {
    icon: Lock,
    title: 'Nobody else sees your money',
    text: 'There is no server and no account. Your records are kept by your browser, on your device.',
  },
  {
    icon: FileCheck2,
    title: 'Your bank file is enough',
    text: 'Bring in the CSV statement as your bank gives it. It is read here, sorted, and never counted twice.',
  },
  {
    icon: Shuffle,
    title: 'A bad week is not a failure',
    text: 'Spend more one week and the next ones adjust. Spend less and the difference carries over.',
  },
]
