import { use, useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { answerQuestion } from '../assistant'
import type { WealthState } from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import { buildFinancialInsights, type FinancialInsightReport } from '../insights'
import { Button } from '../ui/controls'
import { Badge, Callout, Card, CardHead, EmptyState, Figures, Meter } from '../ui/display'
import { Donut } from '../ui/donut'

export function Insights({ state }: { state: WealthState }) {
  const { tr, fmt, percent } = use(I18nContext)
  const currency = state.preferences.currency
  const report = buildFinancialInsights(state, currency)
  const money = (minor: number) => fmt(minor, currency)
  return (
    <div className="screen">
      <Callout
        title={tr('Deterministic financial insights')}
        text={tr('Rule-based summaries from your records. No AI provider or external data is connected.')}
        tag={tr('DATA ONLY')}
      />
      <AssistantCard state={state} />
      <Figures
        items={[
          { label: tr('Average monthly expenses'), value: money(report.averageMonthlyExpenses) },
          { label: tr('Recurring monthly run-rate'), value: money(report.recurringMonthly) },
          { label: tr('Average savings rate'), value: percent(report.averageSavingsRate, 1) },
        ]}
      />
      {report.averagedMonths > 0 && (
        <p className="fine-print">
          {tr('Averages cover {count} {count:month|months} with records. Empty months are left out.', {
            count: report.averagedMonths,
          })}
        </p>
      )}
      <div className="split">
        <MonthsCard report={report} money={money} />
        <CategoriesCard report={report} money={money} />
      </div>
      <Card>
        <CardHead
          title={tr('Observations & actions')}
          description={tr('Transparent rules, not predictions')}
        />
        {report.observations.length ? (
          <ul className="observations">
            {report.observations.map(observation => (
              <li key={observation}>{observation}</li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={tr('Nothing to flag')}
            text={tr('There is not enough recorded data to generate observations yet.')}
          />
        )}
      </Card>
      <p className="fine-print">
        {tr(
          'Insights are descriptive, not financial advice. Missing transactions, manual valuations and unrecorded accounts can materially change the picture.',
        )}
      </p>
    </div>
  )
}

const SUGGESTIONS: { label: Text; question: Text }[] = [
  { label: 'Net worth', question: 'Explain my net worth' },
  { label: 'Savings goal', question: 'How am I doing on my savings goal?' },
  { label: 'Monthly cash flow', question: 'Analyse my monthly expenses' },
  { label: 'Recurring costs', question: 'Summarise my recurring payments' },
]
function AssistantCard({ state }: { state: WealthState }) {
  const { tr } = use(I18nContext)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const ask = (event: FormEvent) => {
    event.preventDefault()
    if (!question.trim()) return
    setAnswer(answerQuestion(state, question))
    setQuestion('')
  }
  return (
    <Card>
      <CardHead
        title={tr('Financial intelligence')}
        description={tr('Private, local analysis · grounded in your recorded data')}
      >
        <Badge>{tr('LOCAL ENGINE')}</Badge>
      </CardHead>
      <div className="stack">
        <div className="actions">
          {SUGGESTIONS.map(({ label, question }) => (
            <Button key={label} onClick={() => setQuestion(tr(question))}>
              {tr(label)}
            </Button>
          ))}
        </div>
        <form className="ask" onSubmit={ask}>
          <input
            className="input"
            aria-label={tr('Ask a financial question')}
            placeholder={tr('Ask about your finances…')}
            maxLength={200}
            autoComplete="off"
            value={question}
            onChange={event => setQuestion(event.target.value)}
          />
          <Button type="submit" variant="primary">
            <Send size={18} /> {tr('Ask')}
          </Button>
        </form>
        <p className="answer numeric" role="status">
          {answer}
        </p>
        <p className="fine-print">
          {tr(
            'Not investment advice. No predictions, trading signals, external market data or AI-generated recommendations.',
          )}
        </p>
      </div>
    </Card>
  )
}

type ReportCardProps = { report: FinancialInsightReport; money: (minor: number) => string }

function MonthsCard({ report, money }: ReportCardProps) {
  const { tr, monthName } = use(I18nContext)
  const hasActivity = report.history.some(item => item.income > 0 || item.expenses > 0)
  return (
    <Card>
      <CardHead title={tr('Six-month cash flow')} description={tr('Recorded income and expenses only')} />
      {hasActivity ? (
        <>
          <ul className="legend" aria-hidden="true">
            <li data-tone="accent">{tr('Income')}</li>
            <li data-tone="neutral">{tr('Expenses')}</li>
          </ul>
          <ul className="bar-list numeric">
            {report.history.map(item => (
              <li key={item.month}>
                <div>
                  <b>{monthName(item.month)}</b>
                  <span>{tr('{amount} net', { amount: money(item.net) })}</span>
                </div>
                <Meter ratio={item.income / report.maxCashFlow} />
                <Meter ratio={item.expenses / report.maxCashFlow} tone="neutral" />
                <span className="visually-hidden">
                  {tr('Income')}: {money(item.income)}. {tr('Expenses')}: {money(item.expenses)}.
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState
          title={tr('No financial history')}
          text={tr('Add transactions to generate cash-flow insights.')}
        />
      )}
    </Card>
  )
}

function CategoriesCard({ report, money }: ReportCardProps) {
  const { tr, label, percent } = use(I18nContext)
  const total = report.categories.reduce((sum, item) => sum + item.amount, 0)
  return (
    <Card>
      <CardHead title={tr('Top spending categories')} description={tr('Current month · recorded expenses')} />
      {report.categories.length ? (
        <Donut
          totalLabel={tr('Expenses')}
          total={money(total)}
          items={report.categories.map(item => ({
            id: item.category,
            label: label(item.category),
            value: item.amount,
            amount: money(item.amount),
            share: percent(item.amount / total),
          }))}
        />
      ) : (
        <EmptyState
          title={tr('No category data')}
          text={tr('Expense categories will appear when you record transactions.')}
        />
      )}
    </Card>
  )
}
