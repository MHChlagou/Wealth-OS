import { use } from 'react'
import type { WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import { buildFinancialInsights, type FinancialInsightReport } from '../insights'
import { Donut } from '../ui/donut'
import { Callout, Card, CardHead, EmptyState, Figures, Meter } from '../ui/display'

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
      <Figures
        items={[
          { label: tr('Average monthly expenses'), value: money(report.averageMonthlyExpenses) },
          { label: tr('Recurring monthly run-rate'), value: money(report.recurringMonthly) },
          { label: tr('Average savings rate'), value: percent(report.averageSavingsRate, 1) },
        ]}
      />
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
