import { use, useEffect, useState, type CSSProperties } from 'react'
import { ArrowRight, Camera, ChevronLeft, ChevronRight, ShieldCheck, TriangleAlert } from 'lucide-react'
import { monthlyCashFlow, requiredMonthlySaving, tradingMetrics, type WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { Page } from '../navigation'
import { buildWealthSnapshot } from '../wealth'
import { Button, IconButton } from '../ui/controls'
import { Card, CardHead, EmptyState, Meter } from '../ui/display'
import { LineChart } from '../ui/line-chart'

type OverviewProps = {
  state: WealthState
  month: string
  onShiftMonth: (months: number) => void
  onCapture: () => void
  onNavigate: (page: Page) => void
}

/** The cards rise in one after another the first time the app opens, and never again. */
let introPlayed = false

export function Overview(props: OverviewProps) {
  const [intro] = useState(() => !introPlayed)
  useEffect(() => {
    introPlayed = true
  }, [])
  return (
    <div className="overview" data-intro={intro || undefined}>
      <ValuationAlert {...props} />
      <NetWorthCard {...props} />
      <MonthCard {...props} />
      <div className="overview-side">
        <GoalCard {...props} />
        <AllocationCard {...props} />
      </div>
      <Shortcuts {...props} />
    </div>
  )
}

function ValuationAlert({ state, onNavigate }: OverviewProps) {
  const { tr } = use(I18nContext)
  const { staleAssetIds, futureValuationAssetIds } = buildWealthSnapshot(state, state.preferences.currency)
  if (!staleAssetIds.length && !futureValuationAssetIds.length) return null
  return (
    <div className="alert" role="status">
      <TriangleAlert size={18} />
      <p>
        <b>{tr('Asset valuations need attention.')}</b>{' '}
        {staleAssetIds.length > 0 &&
          tr('{count} valuation(s) are older than 30 days.', { count: staleAssetIds.length }) + ' '}
        {futureValuationAssetIds.length > 0 &&
          tr('{count} valuation date(s) are in the future.', { count: futureValuationAssetIds.length })}
      </p>
      <Button variant="ghost" onClick={() => onNavigate('wealth')}>
        {tr('Review assets')}
      </Button>
    </div>
  )
}

function NetWorthCard({ state, onCapture }: OverviewProps) {
  const { tr, fmt, compact, date } = use(I18nContext)
  const currency = state.preferences.currency
  const wealth = buildWealthSnapshot(state, currency)
  const history = state.wealthHistory
    .filter(item => item.currency === currency)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)
  return (
    <Card className="net-worth">
      <CardHead title={tr('Net worth')}>
        <Button onClick={onCapture}>
          <Camera size={18} /> {tr('Capture today')}
        </Button>
      </CardHead>
      <p className="figure numeric">{fmt(wealth.netWorth, currency)}</p>
      <p className="net-worth-parts numeric">
        {tr('Assets {assets} · Liabilities {liabilities}', {
          assets: fmt(wealth.totalAssets, currency),
          liabilities: fmt(wealth.totalLiabilities, currency),
        })}
      </p>
      {history.length ? (
        <div className="net-worth-history">
          <LineChart
            points={history.map(item => ({ id: item.id, label: date(item.date), value: item.netWorth }))}
            label={tr('Net worth history in {currency}, {count} captured snapshots', {
              currency,
              count: history.length,
            })}
            format={value => fmt(value, currency)}
            formatAxis={value => compact(value, currency)}
          />
          <div>
            <h3>{tr('Net worth history')}</h3>
            <p className="fine-print">{tr('Manual snapshots · {currency} only', { currency })}</p>
            <ol className="snapshots numeric" tabIndex={0} aria-label={tr('Net worth history')}>
              {[...history].reverse().map(item => (
                <li key={item.id}>
                  <div>
                    <b>{date(item.date)}</b>
                    <strong>{fmt(item.netWorth, currency)}</strong>
                  </div>
                  <small>
                    {tr('Assets {assets} · Liabilities {liabilities}', {
                      assets: fmt(item.totalAssets, currency),
                      liabilities: fmt(item.totalLiabilities, currency),
                    })}
                  </small>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <EmptyState
          title={tr('No historical snapshots yet')}
          text={tr(
            'Capture a snapshot after reviewing your asset and liability valuations. Past values are never reconstructed.',
          )}
        />
      )}
      <p className="fine-print">
        {tr(
          "Snapshots are point-in-time records of entered values. Capturing again on the same date replaces that date's snapshot.",
        )}
      </p>
    </Card>
  )
}

function MonthCard({ state, month, onShiftMonth, onNavigate }: OverviewProps) {
  const { tr, label, fmt, date, monthName } = use(I18nContext)
  const currency = state.preferences.currency
  const { income, expenses, net } = monthlyCashFlow(state, month, currency)
  const max = Math.max(income, expenses, 1)
  const recent = state.transactions.filter(item => item.date.startsWith(month)).slice(0, 5)
  return (
    <Card className="month">
      <CardHead title={tr('Monthly cash flow')} description={tr('Based only on records you enter.')}>
        <div className="month-picker">
          <IconButton label={tr('Previous month')} onClick={() => onShiftMonth(-1)}>
            <ChevronLeft size={20} className="flip-rtl" />
          </IconButton>
          <b aria-live="polite">{monthName(month)}</b>
          <IconButton label={tr('Next month')} onClick={() => onShiftMonth(1)}>
            <ChevronRight size={20} className="flip-rtl" />
          </IconButton>
        </div>
      </CardHead>
      <p className="subfigure numeric">
        {fmt(net, currency)} <span>{tr('Income less expenses')}</span>
      </p>
      <dl className="flow numeric">
        <div>
          <dt>{tr('Income')}</dt>
          <dd>{fmt(income, currency)}</dd>
          <Meter ratio={income / max} />
        </div>
        <div>
          <dt>{tr('Expenses')}</dt>
          <dd>{fmt(expenses, currency)}</dd>
          <Meter ratio={expenses / max} tone="neutral" />
        </div>
      </dl>
      <div className="activity-head">
        <h3>{tr('Recent activity')}</h3>
        <Button variant="ghost" onClick={() => onNavigate('finance')}>
          {tr('View transactions')} <ArrowRight size={16} className="flip-rtl" />
        </Button>
      </div>
      {recent.length ? (
        <ul className="activity">
          {recent.map(item => (
            <li key={item.id}>
              <div>
                <b>{item.description}</b>
                <small>
                  {label(item.category)} · {date(item.date)}
                </small>
              </div>
              <strong className="numeric" data-kind={item.kind}>
                {item.kind === 'expense' ? '−' : ''}
                {fmt(item.amountMinor, item.currency)}
              </strong>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={tr('No activity recorded')}
          text={tr('Add your first income or expense in Cash flow.')}
        />
      )}
    </Card>
  )
}

function GoalCard({ state }: OverviewProps) {
  const { tr, fmt, percent, date } = use(I18nContext)
  const { goal } = state
  const saved = buildWealthSnapshot(state, goal.currency).liquidGoalTotal
  const ratio = saved / Math.max(1, goal.targetMinor)
  const required = requiredMonthlySaving(saved, goal.targetMinor, goal.deadline)
  return (
    <Card className="goal">
      <CardHead
        title={tr('2027 savings objective')}
        description={tr('Liquid savings only · no speculative returns')}
      />
      <p className="subfigure numeric">
        {fmt(saved, goal.currency)} <span>/ {fmt(goal.targetMinor, goal.currency)}</span>
      </p>
      <Meter ratio={ratio} />
      <dl className="facts numeric">
        <div>
          <dt>{tr('Goal progress')}</dt>
          <dd>{percent(ratio)}</dd>
        </div>
        <div>
          <dt>{tr('Still to save')}</dt>
          <dd>{fmt(Math.max(0, goal.targetMinor - saved), goal.currency)}</dd>
        </div>
        <div>
          <dt>{tr('Monthly pace needed')}</dt>
          <dd>{fmt(required, goal.currency)}</dd>
        </div>
        <div>
          <dt>{tr('Deadline')}</dt>
          <dd>{date(goal.deadline)}</dd>
        </div>
      </dl>
      <p className="fine-print">{tr('Trading gains and unrealized market returns are excluded.')}</p>
    </Card>
  )
}

function AllocationCard({ state, onNavigate }: OverviewProps) {
  const { tr, label, fmt, percent } = use(I18nContext)
  const currency = state.preferences.currency
  const { assetAllocation, totalAssets } = buildWealthSnapshot(state, currency)
  const shares = assetAllocation.filter(item => item.value > 0)
  return (
    <Card className="allocation">
      <CardHead title={tr('Wealth allocation')} description={tr('Manually recorded asset values')}>
        <Button variant="ghost" onClick={() => onNavigate('wealth')}>
          {tr('Open wealth')} <ArrowRight size={16} className="flip-rtl" />
        </Button>
      </CardHead>
      {shares.length ? (
        <>
          <div className="allocation-bar" aria-hidden="true">
            {shares.map((item, index) => (
              <span
                key={item.assetClass}
                style={{ '--tone': index / shares.length, flexGrow: item.value } as CSSProperties}
              />
            ))}
          </div>
          <ul className="allocation-list numeric">
            {shares.map((item, index) => (
              <li key={item.assetClass}>
                <i style={{ '--tone': index / shares.length } as CSSProperties} aria-hidden="true" />
                <span data-acronym={item.assetClass === 'etf' || undefined}>{label(item.assetClass)}</span>
                <small>{percent(item.value / Math.max(1, totalAssets))}</small>
                <strong>{fmt(item.value, currency)}</strong>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title={tr('No assets tracked')} text={tr('Add cash, savings or investment holdings.')} />
      )}
    </Card>
  )
}

function Shortcuts({ state, onNavigate }: OverviewProps) {
  const { tr, fmt } = use(I18nContext)
  const currency = state.preferences.currency
  const trading = tradingMetrics(state.trades, currency)
  const links: { page: Page; title: string; text: string }[] = [
    {
      page: 'trading',
      title: tr('Trading performance'),
      text: tr('{count} trades · net {amount}', { count: trading.count, amount: fmt(trading.net, currency) }),
    },
    {
      page: 'settings',
      title: tr('Privacy by design'),
      text: tr('Your records remain in this browser profile.'),
    },
  ]
  return (
    <div className="shortcuts">
      {links.map(({ page, title, text }) => (
        <button key={page} type="button" onClick={() => onNavigate(page)}>
          {page === 'settings' && <ShieldCheck size={20} />}
          <span>
            <b>{title}</b>
            <small className="numeric">{text}</small>
          </span>
          <ArrowRight size={18} className="flip-rtl" />
        </button>
      ))}
    </div>
  )
}
