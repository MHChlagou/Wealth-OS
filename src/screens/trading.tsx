import { use, useState } from 'react'
import { Plus, TriangleAlert } from 'lucide-react'
import { equityCurve, groupByStrategy } from '../analytics'
import {
  toMinor,
  TRADE_ENVIRONMENTS,
  tradingMetrics,
  type Currency,
  type Trade,
  type TradeEnvironment,
  type WealthState,
} from '../domain'
import { I18nContext } from '../i18n-context'
import type { RemoveRecord } from '../records'
import { calculatePositionSize } from '../risk'
import { Button, Tabs } from '../ui/controls'
import { DeleteButton } from '../ui/delete-button'
import { Badge, Callout, Card, CardHead, EmptyState, Figures } from '../ui/display'
import { FieldGrid, MoneyField, TextField } from '../ui/fields'
import { FileButton } from '../ui/file-button'
import { LineChart } from '../ui/line-chart'
import { DataTable, type Column } from '../ui/table'

type CurrencyTrades = { trades: Trade[]; currency: Currency }
type EnvironmentTrades = CurrencyTrades & { environment: TradeEnvironment }

export function Trading({
  state,
  onAdd,
  onImport,
  onRemove,
}: {
  state: WealthState
  onAdd: () => void
  onImport: (file: File) => void
  onRemove: RemoveRecord
}) {
  const { tr, title, fmt, percent, num } = use(I18nContext)
  const currency = state.preferences.currency
  const inCurrency = state.trades.filter(trade => trade.currency === currency)
  const [environment, setEnvironment] = useState<TradeEnvironment>(
    () => TRADE_ENVIRONMENTS.find(name => inCurrency.some(trade => trade.environment === name)) ?? 'live',
  )
  const metrics = tradingMetrics(inCurrency, currency, environment)
  const trades = inCurrency.filter(trade => trade.environment === environment)
  return (
    <div className="screen">
      <Callout
        title={tr('Research & validation environment')}
        text={tr('Analytics only. No broker connection or order execution.')}
        tag={tr('READ ONLY')}
      />
      <div>
        <Tabs
          label={tr('Results shown')}
          tabs={TRADE_ENVIRONMENTS.map(id => ({ id, label: title(id) }))}
          selected={environment}
          onSelect={setEnvironment}
        />
        <p className="fine-print tabs-note">
          {tr('Real, paper and backtest results are never added together.')}
        </p>
      </div>
      <Figures
        items={[
          { label: tr('Net P/L after fees'), value: fmt(metrics.net, currency) },
          { label: tr('Win rate'), value: percent(metrics.winRate, 1) },
          {
            label: tr('Profit factor'),
            value: metrics.profitFactor === null ? '∞' : num(metrics.profitFactor, 2),
          },
          { label: tr('Trades recorded'), value: String(metrics.count) },
        ]}
      />
      <div className="split">
        <EquityCard trades={trades} currency={currency} />
        <MetricsCard trades={trades} currency={currency} environment={environment} />
      </div>
      <PositionSizeCard currency={currency} />
      <StrategyCard trades={trades} currency={currency} />
      <JournalCard trades={state.trades} onAdd={onAdd} onImport={onImport} onRemove={onRemove} />
      <p className="alert">
        <TriangleAlert size={18} />
        <span>
          {tr(
            'Past performance does not predict future results. Backtests can be overfit. Do not use win rate or profit factor alone as proof of a durable edge.',
          )}
        </span>
      </p>
    </div>
  )
}

function EquityCard({ trades, currency }: CurrencyTrades) {
  const { tr, fmt, compact, date } = use(I18nContext)
  const curve = equityCurve(trades)
  return (
    <Card>
      <CardHead
        title={tr('Cumulative P/L')}
        description={tr('Imported trade results, not account balance')}
      />
      {curve.length ? (
        <LineChart
          points={curve.map((point, index) => ({
            id: String(index),
            label: date(point.date),
            value: point.equity,
          }))}
          label={tr('Cumulative profit and loss')}
          format={value => fmt(value, currency)}
          formatAxis={value => compact(value, currency)}
        />
      ) : (
        <EmptyState title={tr('No trade history')} text={tr('Import a CSV or add a closed trade.')} />
      )}
    </Card>
  )
}

function MetricsCard({ trades, currency, environment }: EnvironmentTrades) {
  const { tr, fmt } = use(I18nContext)
  const metrics = tradingMetrics(trades, currency, environment)
  const drawdown = equityCurve(trades).reduce((deepest, point) => Math.max(deepest, point.drawdown), 0)
  const facts = [
    [tr('Gross profit'), fmt(metrics.grossProfit, currency)],
    [tr('Gross loss'), fmt(metrics.grossLoss, currency)],
    [tr('Expectancy / trade'), fmt(metrics.expectancy, currency)],
    [tr('Average win'), fmt(metrics.averageWin, currency)],
    [tr('Average loss'), fmt(metrics.averageLoss, currency)],
    [tr('Max observed drawdown'), fmt(drawdown, currency)],
    [tr('Wins / losses'), metrics.wins + ' / ' + metrics.losses],
  ]
  return (
    <Card>
      <CardHead
        title={tr('Performance metrics')}
        description={tr('Based on closed trades and recorded fees')}
      />
      <dl className="facts facts-ruled numeric">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function PositionSizeCard({ currency }: { currency: Currency }) {
  const { tr, fmt, num } = use(I18nContext)
  const [equity, setEquity] = useState('')
  const [riskPercent, setRiskPercent] = useState('1')
  const [stopDistance, setStopDistance] = useState('')
  const [valuePerUnit, setValuePerUnit] = useState('')
  const inputs = [equity, riskPercent, stopDistance, valuePerUnit]
  const isComplete =
    inputs.every(text => text.trim() !== '' && Number.isFinite(Number(text)) && Number(text) > 0) &&
    Number(riskPercent) <= 100
  const result = isComplete
    ? calculatePositionSize(Number(equity), Number(riskPercent), Number(stopDistance), Number(valuePerUnit))
    : null
  return (
    <Card>
      <CardHead
        title={tr('Position sizing calculator')}
        description={tr('Manual risk estimate · no order execution')}
      />
      <div className="stack">
        <FieldGrid>
          <MoneyField label={tr('Account equity')} currency={currency} value={equity} onChange={setEquity} />
          <TextField
            label={tr('Risk per trade (%)')}
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            value={riskPercent}
            onChange={setRiskPercent}
          />
          <TextField
            label={tr('Stop distance (price units)')}
            type="number"
            min="0.00000001"
            step="any"
            value={stopDistance}
            onChange={setStopDistance}
            placeholder={tr('e.g. 0.0020')}
          />
          <TextField
            label={tr('Value per 1 price unit / 1 position unit') + ' (' + currency + ')'}
            type="number"
            min="0.00000001"
            step="any"
            value={valuePerUnit}
            onChange={setValuePerUnit}
            placeholder={tr('Enter contract-specific value')}
          />
        </FieldGrid>
        <div className="result numeric" role="status">
          {result ? (
            <dl className="figures">
              <div>
                <dt>{tr('Estimated position size')}</dt>
                <dd>{tr('{size} units', { size: num(result.positionSize, 4) })}</dd>
              </div>
              <div>
                <dt>{tr('Planned loss at stop')}</dt>
                <dd>{fmt(toMinor(result.riskAmount, currency), currency)}</dd>
              </div>
              <div>
                <dt>{tr('Loss per position unit')}</dt>
                <dd>{fmt(toMinor(result.lossPerUnit, currency), currency)}</dd>
              </div>
            </dl>
          ) : (
            <p>
              {tr(
                'Enter positive values for all fields. The calculator does not fetch contract specifications or pip values.',
              )}
            </p>
          )}
        </div>
        <p className="fine-print">
          {tr(
            'Estimates exclude spread, commissions, slippage, gaps and execution differences. Actual losses can exceed the planned amount. Verify contract specifications with your broker.',
          )}
        </p>
      </div>
    </Card>
  )
}

function StrategyCard({ trades, currency }: CurrencyTrades) {
  const { tr, label, fmt, percent } = use(I18nContext)
  const strategies = groupByStrategy(trades)
  const columns: Column<(typeof strategies)[number]>[] = [
    { id: 'strategy', header: tr('Strategy'), role: 'title', cell: item => label(item.strategy) },
    { id: 'count', header: tr('Trades'), numeric: true, cell: item => item.count },
    { id: 'rate', header: tr('Win rate'), numeric: true, cell: item => percent(item.winRate, 1) },
    { id: 'net', header: tr('Net P/L'), role: 'figure', cell: item => fmt(item.net, currency) },
  ]
  return (
    <Card>
      <CardHead title={tr('Strategy breakdown')} description={tr('Grouped by strategy')} />
      {strategies.length ? (
        <DataTable
          label={tr('Strategy breakdown')}
          columns={columns}
          rows={strategies}
          rowKey={item => item.strategy}
        />
      ) : (
        <EmptyState title={tr('No trade history')} text={tr('Import a CSV or add a closed trade.')} />
      )}
    </Card>
  )
}

function JournalCard({
  trades,
  onAdd,
  onImport,
  onRemove,
}: {
  trades: Trade[]
  onAdd: () => void
  onImport: (file: File) => void
  onRemove: RemoveRecord
}) {
  const { tr, label, title, fmt, date } = use(I18nContext)
  const columns: Column<Trade>[] = [
    { id: 'symbol', header: tr('Symbol'), role: 'title', cell: item => item.symbol },
    { id: 'date', plain: true, header: tr('Date'), cell: item => date(item.date) },
    { id: 'strategy', plain: true, header: tr('Strategy'), cell: item => label(item.strategy) },
    {
      id: 'side',
      plain: true,
      header: tr('Side'),
      cell: item => title(item.side),
    },
    {
      id: 'environment',
      plain: true,
      header: tr('Environment'),
      cell: item => (
        <Badge tone={item.environment === 'live' ? 'positive' : 'neutral'}>{title(item.environment)}</Badge>
      ),
    },
    {
      id: 'net',
      header: tr('Net P/L'),
      role: 'figure',
      cell: item => fmt(item.pnlMinor - item.feesMinor, item.currency),
    },
    {
      id: 'delete',
      header: tr('Delete'),
      role: 'action',
      cell: item => (
        <DeleteButton
          name={item.symbol + ', ' + date(item.date)}
          onClick={() => onRemove('trades', item.id)}
        />
      ),
    },
  ]
  return (
    <Card>
      <CardHead
        title={tr('Trade journal')}
        description={tr('Backtest, paper and live results are labelled separately.')}
      >
        <div className="actions">
          <FileButton accept=".csv,text/csv" onFile={onImport}>
            {tr('Import CSV')}
          </FileButton>
          <Button variant="primary" onClick={onAdd}>
            <Plus size={18} /> {tr('Add trade')}
          </Button>
        </div>
      </CardHead>
      {trades.length ? (
        <DataTable
          label={tr('Trade journal')}
          columns={columns}
          rows={[...trades].sort((a, b) => b.date.localeCompare(a.date))}
          rowKey={item => item.id}
        />
      ) : (
        <EmptyState title={tr('No trade history')} text={tr('Import a CSV or add a closed trade.')} />
      )}
    </Card>
  )
}
