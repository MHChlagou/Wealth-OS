import { use, useState } from 'react'
import { Camera, Plus, Share2, TriangleAlert } from 'lucide-react'
import { currentDay, requiredMonthlySaving, type Asset, type Liability, type WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { Page } from '../navigation'
import { monthReached } from '../plan'
import type { OpenRecord } from '../records'
import { buildWealthSnapshot } from '../wealth'
import { Button } from '../ui/controls'
import { Card, CardHead, EmptyState, Meter } from '../ui/display'
import { Donut } from '../ui/donut'
import { LineChart } from '../ui/line-chart'
import { DataTable, type Column } from '../ui/table'

type WealthProps = {
  state: WealthState
  /** YYYY-MM-DD */
  today: string
  onOpen: OpenRecord
  onCapture: () => void
  onShare: () => void
  onNavigate: (page: Page) => void
}

export function Wealth(props: WealthProps) {
  const { tr } = use(I18nContext)
  const { state, onOpen } = props
  return (
    <div className="screen">
      <NetWorthCard {...props} />
      <ValuationAlert {...props} />
      <AssetsCard assets={state.assets} onOpen={onOpen} />
      <LiabilitiesCard liabilities={state.liabilities} onOpen={onOpen} />
      <div className="split">
        <GoalCard {...props} />
        <AllocationCard {...props} />
      </div>
      <p className="fine-print">
        {tr('Currencies are not converted or combined. Asset values are manual and may be stale.')}
      </p>
    </div>
  )
}

function ValuationAlert({ state }: WealthProps) {
  const { tr } = use(I18nContext)
  const { staleAssetIds, futureValuationAssetIds } = buildWealthSnapshot(state, state.preferences.currency)
  if (!staleAssetIds.length && !futureValuationAssetIds.length) return null
  return (
    <p className="alert" role="status">
      <TriangleAlert size={18} />
      <span>
        {staleAssetIds.length > 0 &&
          tr('{count} {count:valuation is|valuations are} older than 30 days.', {
            count: staleAssetIds.length,
          }) + ' '}
        {futureValuationAssetIds.length > 0 &&
          tr('{count} {count:valuation date is|valuation dates are} in the future.', {
            count: futureValuationAssetIds.length,
          })}
      </span>
    </p>
  )
}

function NetWorthCard({ state, today, onCapture }: WealthProps) {
  const { tr, fmt, whole, compact, date } = use(I18nContext)
  const currency = state.preferences.currency
  const wealth = buildWealthSnapshot(state, currency)
  const history = state.wealthHistory
    .filter(item => item.currency === currency && item.date < today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-11)
  const last = history[history.length - 1]
  const change = last && wealth.netWorth - last.netWorth
  const hasRecords = state.assets.length > 0 || state.liabilities.length > 0
  // The current amount closes the line, so the chart and the figure always agree.
  const points = [
    ...history.map(item => ({ id: item.id, label: date(item.date), value: item.netWorth })),
    { id: 'today', label: tr('Today'), value: wealth.netWorth },
  ]
  return (
    <Card className="net-worth">
      <CardHead title={tr('What you own, minus your debts')}>
        {hasRecords && (
          <Button onClick={onCapture}>
            <Camera size={18} /> {tr('Keep this amount')}
          </Button>
        )}
      </CardHead>
      <p className="figure numeric">{whole(wealth.netWorth, currency)}</p>
      <p className="net-worth-parts numeric">
        {last &&
          tr(change >= 0 ? 'Up {amount} since {date}.' : 'Down {amount} since {date}.', {
            amount: fmt(Math.abs(change), currency),
            date: date(last.date),
          }) + ' '}
        {tr('Assets {assets} · Liabilities {liabilities}', {
          assets: fmt(wealth.totalAssets, currency),
          liabilities: fmt(wealth.totalLiabilities, currency),
        })}
      </p>
      {history.length > 0 ? (
        <>
          <LineChart
            points={points}
            label={tr('Net worth history in {currency}, {count} {count:amount|amounts} kept', {
              currency,
              count: history.length,
            })}
            format={value => fmt(value, currency)}
            formatAxis={value => compact(value, currency)}
          />
          <details className="snapshots-list">
            <summary>{tr('Past amounts')}</summary>
            <ol className="snapshots numeric">
              {[...history].reverse().map(item => (
                <li key={item.id}>
                  <span>{date(item.date)}</span>
                  <strong>{fmt(item.netWorth, currency)}</strong>
                </li>
              ))}
            </ol>
          </details>
        </>
      ) : (
        hasRecords && (
          <p className="fine-print">
            {tr('Each weekly check keeps the amount of the day. The curve starts with the second one.')}
          </p>
        )
      )}
    </Card>
  )
}

function GoalCard({ state, today, onShare, onNavigate }: WealthProps) {
  const { tr, fmt, percent, date, monthName } = use(I18nContext)
  const { goal, plan } = state
  if (!goal.targetMinor)
    return (
      <Card className="goal">
        <EmptyState
          title={tr('What are you saving for?')}
          text={tr('Name a goal and its amount. What you do not spend goes toward it.')}
          action={<Button onClick={() => onNavigate('settings')}>{tr('Set a goal')}</Button>}
        />
      </Card>
    )
  const saved = buildWealthSnapshot(state, goal.currency).liquidGoalTotal
  const ratio = saved / goal.targetMinor
  const missing = Math.max(0, goal.targetMinor - saved)
  const required = requiredMonthlySaving(
    saved,
    goal.targetMinor,
    goal.deadline,
    currentDay(state.preferences.timezone),
  )
  const reached =
    plan.savingMinor > 0 && plan.currency === goal.currency
      ? monthReached(missing, plan.savingMinor, today.slice(0, 7))
      : null
  return (
    <section className="field-panel goal">
      <h2>{goal.name || tr('Savings goal')}</h2>
      <p className="goal-share numeric">{percent(Math.min(1, Math.max(0, ratio)))}</p>
      <Meter ratio={ratio} tone="field" />
      <p className="numeric">
        {tr('{saved} of {target}.', {
          saved: fmt(saved, goal.currency),
          target: fmt(goal.targetMinor, goal.currency),
        })}{' '}
        {missing === 0
          ? tr('Goal reached.')
          : reached
            ? tr('At {amount} per month, you get there in {month}.', {
                amount: fmt(plan.savingMinor, goal.currency),
                month: monthName(reached),
              })
            : tr('{amount} per month gets you there by {date}.', {
                amount: fmt(required, goal.currency),
                date: date(goal.deadline),
              })}
      </p>
      <p>{tr('Only the accounts you marked for this goal count. Trading results never do.')}</p>
      <Button className="button-field-outline" onClick={onShare}>
        <Share2 size={18} /> {tr('Share without amounts')}
      </Button>
    </section>
  )
}

function AllocationCard({ state }: WealthProps) {
  const { tr, title, fmt, percent } = use(I18nContext)
  const currency = state.preferences.currency
  const { assetAllocation, totalAssets } = buildWealthSnapshot(state, currency)
  const shares = assetAllocation.filter(item => item.value > 0)
  if (!shares.length) return null
  return (
    <Card className="allocation">
      <CardHead title={tr('Where it is')} />
      <Donut
        totalLabel={tr('Assets')}
        total={fmt(totalAssets, currency)}
        items={shares.map(item => ({
          id: item.assetClass,
          label: title(item.assetClass),
          value: item.value,
          amount: fmt(item.value, currency),
          share: percent(item.value / Math.max(1, totalAssets)),
        }))}
      />
    </Card>
  )
}

function AssetsCard({ assets, onOpen }: { assets: Asset[]; onOpen: OpenRecord }) {
  const { tr, title, fmt, num, date } = use(I18nContext)
  const [detailed, setDetailed] = useState(false)
  const columns: Column<Asset>[] = [
    {
      id: 'name',
      header: tr('Account or asset'),
      role: 'title',
      cell: item => (
        <>
          {item.name} {item.symbol && <small>{item.symbol}</small>}
        </>
      ),
    },
    { id: 'class', plain: true, header: tr('Class'), cell: item => title(item.assetClass) },
    { id: 'valuation', plain: true, header: tr('Valuation'), cell: item => date(item.valuationDate) },
    ...(detailed
      ? ([
          { id: 'quantity', header: tr('Quantity'), numeric: true, cell: item => num(item.quantity, 0, 20) },
          {
            id: 'cost',
            header: tr('Cost basis'),
            numeric: true,
            cell: item => fmt(item.costBasisMinor, item.currency),
          },
          {
            id: 'unrealized',
            header: tr('Unrealized P/L'),
            numeric: true,
            cell: item => fmt(item.marketValueMinor - item.costBasisMinor, item.currency),
          },
          {
            id: 'goal',
            header: tr('Goal eligible'),
            cell: item => (item.includeInLiquidGoal ? tr('Yes') : tr('No')),
          },
        ] satisfies Column<Asset>[])
      : []),
    {
      id: 'value',
      header: tr('Current value'),
      role: 'figure',
      cell: item => fmt(item.marketValueMinor, item.currency),
    },
  ]
  return (
    <Card>
      <CardHead title={tr('Your accounts')}>
        <div className="actions">
          {assets.length > 0 && (
            <Button variant="ghost" aria-pressed={detailed} onClick={() => setDetailed(!detailed)}>
              {tr(detailed ? 'Fewer details' : 'More details')}
            </Button>
          )}
          {assets.length > 0 && (
            <Button onClick={() => onOpen('asset')}>
              <Plus size={18} /> {tr('Add asset')}
            </Button>
          )}
        </div>
      </CardHead>
      {assets.length ? (
        <DataTable
          wide={detailed}
          label={tr('Your accounts')}
          columns={columns}
          rows={assets}
          rowKey={item => item.id}
          edit={{ name: item => item.name, onOpen: item => onOpen('asset', item) }}
        />
      ) : (
        <EmptyState
          title={tr('No accounts yet')}
          text={tr('Add what you own, starting with your current account and your savings.')}
          action={
            <Button variant="primary" onClick={() => onOpen('asset')}>
              <Plus size={18} /> {tr('Add asset')}
            </Button>
          }
        />
      )}
    </Card>
  )
}

function LiabilitiesCard({ liabilities, onOpen }: { liabilities: Liability[]; onOpen: OpenRecord }) {
  const { tr, fmt, date } = use(I18nContext)
  const columns: Column<Liability>[] = [
    { id: 'name', header: tr('Liability'), role: 'title', cell: item => item.name },
    { id: 'updated', plain: true, header: tr('Updated'), cell: item => date(item.updatedAt) },
    {
      id: 'balance',
      header: tr('Balance'),
      role: 'figure',
      cell: item => fmt(item.balanceMinor, item.currency),
    },
  ]
  return (
    <Card>
      <CardHead title={tr('Your debts')} description={tr('What is left to repay, not the monthly payments')}>
        <Button onClick={() => onOpen('liability')}>
          <Plus size={18} /> {tr('Add liability')}
        </Button>
      </CardHead>
      {liabilities.length > 0 && (
        <DataTable
          label={tr('Your debts')}
          columns={columns}
          rows={liabilities}
          rowKey={item => item.id}
          edit={{ name: item => item.name, onOpen: item => onOpen('liability', item) }}
        />
      )}
    </Card>
  )
}
