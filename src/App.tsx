import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Download,
  FileUp,
  LayoutDashboard,
  LineChart,
  LockKeyhole,
  Plus,
  Settings,
  ShieldCheck,
  Target,
  Trash2,
  Wallet,
  X,
  Menu,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  UserRound,
  BrainCircuit,
  Send,
} from 'lucide-react'
import {
  ASSET_CLASSES,
  CATEGORIES,
  CURRENCIES,
  formatMoney,
  fromMinor,
  makeId,
  monthlyCashFlow,
  requiredMonthlySaving,
  todayISO,
  toMinor,
  tradingMetrics,
  type Asset,
  type AssetClass,
  type Budget,
  type Currency,
  type Liability,
  type MarketNote,
  type Trade,
  type Transaction,
  type RecurringPayment,
  type WealthState,
} from './domain'
import { buildWealthSnapshot, captureWealthHistory, upsertWealthHistory } from './wealth'
import {
  exportBackup,
  exportEncryptedBackup,
  decryptBackup,
  exportRecoverySnapshot,
  hasRecoverySnapshot,
  importBackup,
  importReserveBackup,
  parseCsv,
  loadState,
  saveState,
} from './storage'
import { equityCurve, groupByStrategy } from './analytics'
import { buildFinancialInsights } from './insights'
import { calculatePositionSize } from './risk'

type Page =
  | 'overview'
  | 'insights'
  | 'finance'
  | 'recurring'
  | 'budgets'
  | 'wealth'
  | 'trading'
  | 'markets'
  | 'settings'
  | 'account'
const nav: { id: Page; label: string; icon: typeof Wallet; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'insights', label: 'Financial insights', icon: Sparkles, group: 'Workspace' },
  { id: 'finance', label: 'Cash flow', icon: ArrowDownLeft, group: 'Workspace' },
  { id: 'budgets', label: 'Budgets', icon: BarChart3, group: 'Workspace' },
  { id: 'recurring', label: 'Recurring payments', icon: CalendarDays, group: 'Workspace' },
  { id: 'wealth', label: 'Assets & liabilities', icon: BriefcaseBusiness, group: 'Wealth' },
  { id: 'trading', label: 'Trading lab', icon: Activity, group: 'Intelligence' },
  { id: 'markets', label: 'Market journal', icon: LineChart, group: 'Intelligence' },
  { id: 'account', label: 'My account', icon: UserRound, group: 'System' },
  { id: 'settings', label: 'Settings & data', icon: Settings, group: 'System' },
]
const currentMonth = todayISO().slice(0, 7)
const shiftMonth = (s: string, d: number) => {
  const [y, m] = s.split('-').map(Number)
  const x = new Date(y, m - 1 + d, 1)
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')
}
const money = (n: number, s: WealthState) => formatMoney(n, s.preferences.currency, s.preferences.locale)

export default function App() {
  const [state, setState] = useState<WealthState>(() => loadState()),
    [recoveryAvailable] = useState(() => hasRecoverySnapshot()),
    [page, setPage] = useState<Page>('overview'),
    [month, setMonth] = useState(currentMonth),
    [mobile, setMobile] = useState(false),
    [notice, setNotice] = useState(''),
    [search, setSearch] = useState('')
  const [encryptedMode, setEncryptedMode] = useState<'export' | 'import' | null>(null)
  const [modal, setModal] = useState<
    'transaction' | 'asset' | 'liability' | 'budget' | 'trade' | 'note' | 'recurring' | null
  >(null)
  const backupRef = useRef<HTMLInputElement>(null),
    reserveRef = useRef<HTMLInputElement>(null),
    csvRef = useRef<HTMLInputElement>(null),
    txCsvRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    try {
      saveState(state)
    } catch {
      setNotice('Storage unavailable or full. Export a backup immediately.')
    }
  }, [state])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(id)
  }, [notice])
  const currency = state.preferences.currency,
    summary = useMemo(() => monthlyCashFlow(state, month, currency), [state, month, currency]),
    trading = tradingMetrics(state.trades, currency)
  const wealth = buildWealthSnapshot(state, currency),
    assets = wealth.totalAssets,
    debts = wealth.totalLiabilities
  const goalWealth = buildWealthSnapshot(state, state.goal.currency),
    eligible = goalWealth.liquidGoalTotal
  const required = requiredMonthlySaving(eligible, state.goal.targetMinor, state.goal.deadline)
  const historyPoints = state.wealthHistory
    .filter(item => item.currency === currency)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)
  const historyMin = Math.min(...historyPoints.map(item => item.netWorth), 0)
  const historyMax = Math.max(...historyPoints.map(item => item.netWorth), 0)
  const historyRange = Math.max(1, historyMax - historyMin)
  const chartPoints = historyPoints.map((item, index) => ({
    ...item,
    x: historyPoints.length === 1 ? 340 : 28 + (index * 624) / (historyPoints.length - 1),
    y: 138 - ((item.netWorth - historyMin) / historyRange) * 112,
  }))
  const historyPath = chartPoints
    .map((point, index) => (index ? 'L' : 'M') + point.x + ',' + point.y)
    .join(' ')
  const update = (patch: Partial<WealthState>) => setState(s => ({ ...s, ...patch }))
  const activeTitle = nav.find(n => n.id === page)?.label ?? 'Overview'
  const save = (
    key: 'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring',
    value: Transaction | Asset | Liability | Budget | Trade | MarketNote | RecurringPayment,
  ) => {
    setState(s => ({ ...s, [key]: [value, ...(s[key] as (typeof value)[])] }) as WealthState)
    setModal(null)
    setNotice('Record saved.')
  }
  async function doBackup(file?: File) {
    if (!file) return
    try {
      const next = await importBackup(file)
      if (confirm('Replace all current Wealth OS records with this backup? Export first if needed.')) {
        setState(next)
        setNotice('Backup imported.')
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Import failed.')
    } finally {
      if (backupRef.current) backupRef.current.value = ''
    }
  }
  async function doReserve(file?: File) {
    if (!file) return
    try {
      const next = await importReserveBackup(file, currency)
      if (
        confirm(
          'Import Reserve data and replace the current Wealth OS dataset? Export your current data first.',
        )
      ) {
        setState(next)
        setNotice('Reserve backup imported. Review the imported records and totals.')
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Reserve import failed.')
    } finally {
      if (reserveRef.current) reserveRef.current.value = ''
    }
  }
  async function doTransactionCsv(file?: File) {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('CSV exceeds 10 MB')
      const rows = parseCsv(await file.text()),
        head = (rows.shift() ?? []).map(x => x.toLowerCase().trim())
      const ix = (k: string) => head.indexOf(k)
      for (const k of ['date', 'kind', 'amount', 'description'])
        if (ix(k) < 0)
          throw new Error(
            'Required headers: date,kind,amount,description. Optional: category,account,currency.',
          )
      const imported: Transaction[] = rows.map((r, i) => {
        const v = (k: string, d = '') => r[ix(k)] ?? d
        const date = v('date'),
          kind = v('kind').toLowerCase() as Transaction['kind'],
          amount = Number(v('amount')),
          c = v('currency', currency) as Currency
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          Number.isNaN(new Date(date + 'T00:00:00Z').getTime()) ||
          !Number.isFinite(amount) ||
          amount <= 0
        )
          throw new Error('Invalid date or amount on CSV row ' + (i + 2))
        if (
          !['income', 'expense', 'transfer'].includes(kind) ||
          !CURRENCIES.includes(c) ||
          !v('description').trim()
        )
          throw new Error('Invalid kind, currency or description on CSV row ' + (i + 2))
        return {
          id: makeId(),
          date,
          kind,
          amountMinor: toMinor(amount, c),
          currency: c,
          category: v('category', 'Other').slice(0, 60),
          description: v('description').slice(0, 120),
          account: v('account', 'Imported account').slice(0, 60),
          createdAt: new Date().toISOString(),
        }
      })
      const keys = new Set(
        state.transactions.map(t =>
          [t.date, t.kind, t.amountMinor, t.currency, t.description, t.account].join('|'),
        ),
      )
      const unique = imported.filter(t => {
        const k = [t.date, t.kind, t.amountMinor, t.currency, t.description, t.account].join('|')
        if (keys.has(k)) return false
        keys.add(k)
        return true
      })
      if (!unique.length) throw new Error('No new transactions to import (all rows were duplicates).')
      if (confirm('Import ' + unique.length + ' new transactions? Duplicate rows were skipped.')) {
        update({ transactions: [...unique, ...state.transactions] })
        setNotice(unique.length + ' transactions imported.')
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Transaction CSV import failed.')
    } finally {
      if (txCsvRef.current) txCsvRef.current.value = ''
    }
  }
  async function doCsv(file?: File) {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('CSV exceeds 10 MB')
      const rows = parseCsv(await file.text()),
        head = (rows.shift() ?? []).map(x => x.toLowerCase().trim())
      const ix = (k: string) => head.indexOf(k)
      for (const k of ['date', 'symbol', 'side', 'pnl'])
        if (ix(k) < 0)
          throw new Error(
            'Required CSV headers: date,symbol,side,pnl. Optional: strategy,fees,currency,environment.',
          )
      const imported: Trade[] = rows.map((r, i) => {
        const v = (k: string, d = '') => r[ix(k)] ?? d
        const pnl = Number(v('pnl')),
          fee = Number(v('fees', '0')),
          c = v('currency', currency) as Currency,
          env = v('environment', 'backtest') as Trade['environment'],
          side = v('side').toLowerCase() as Trade['side']
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(v('date')) ||
          !Number.isFinite(pnl) ||
          !Number.isFinite(fee) ||
          fee < 0
        )
          throw new Error('Invalid date or amount on CSV row ' + (i + 2))
        if (
          !['buy', 'sell'].includes(side) ||
          !CURRENCIES.includes(c) ||
          !['backtest', 'paper', 'live'].includes(env)
        )
          throw new Error('Invalid side, currency or environment on CSV row ' + (i + 2))
        return {
          id: makeId(),
          date: v('date'),
          symbol: v('symbol').slice(0, 30),
          strategy: v('strategy', 'Imported').slice(0, 80),
          side,
          pnlMinor: toMinor(pnl, c),
          feesMinor: toMinor(fee, c),
          currency: c,
          environment: env,
        }
      })
      if (!imported.length) throw new Error('No trade rows found.')
      const keys = new Set(
        state.trades.map(t =>
          [t.date, t.symbol, t.side, t.pnlMinor, t.feesMinor, t.currency, t.environment, t.strategy].join(
            '|',
          ),
        ),
      )
      const unique = imported.filter(t => {
        const k = [
          t.date,
          t.symbol,
          t.side,
          t.pnlMinor,
          t.feesMinor,
          t.currency,
          t.environment,
          t.strategy,
        ].join('|')
        if (keys.has(k)) return false
        keys.add(k)
        return true
      })
      if (!unique.length) throw new Error('No new trades to import (all rows were duplicates).')
      if (confirm('Import ' + unique.length + ' new trades? Duplicate rows were skipped.')) {
        update({ trades: [...unique, ...state.trades] })
        setNotice(unique.length + ' trades imported.')
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'CSV import failed.')
    } finally {
      if (csvRef.current) csvRef.current.value = ''
    }
  }
  const remove = (
    key: 'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring',
    id: string,
  ) => {
    if (confirm('Delete this record?'))
      update({ [key]: state[key].filter((x: { id: string }) => x.id !== id) } as Partial<WealthState>)
  }
  return (
    <div className="shell">
      <aside className={'sidebar ' + (mobile ? 'open' : '')}>
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={20} />
          </div>
          <div>
            <b>
              WEALTH<span>OS</span>
            </b>
            <small>PERSONAL INTELLIGENCE</small>
          </div>
          <button className="icon mobile-close" onClick={() => setMobile(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="private-tag">
          <i /> Private workspace <LockKeyhole size={13} />
        </div>
        {['Workspace', 'Wealth', 'Intelligence', 'System'].map(g => (
          <div className="nav-group" key={g}>
            <label>{g}</label>
            {nav
              .filter(n => n.group === g)
              .map(n => {
                const I = n.icon
                return (
                  <button
                    key={n.id}
                    className={'nav-item ' + (page === n.id ? 'active' : '')}
                    onClick={() => {
                      setPage(n.id)
                      setMobile(false)
                    }}
                  >
                    <I size={17} />
                    {n.label}
                    {n.id === 'trading' && <small>LAB</small>}
                  </button>
                )
              })}
          </div>
        ))}
        <div className="side-bottom">
          <div>
            <ShieldCheck size={17} />
            <span>
              <b>Local-first storage</b>
              <small>No bank or broker connection</small>
            </span>
          </div>
          <small>WEALTH OS · 0.1.0</small>
        </div>
      </aside>
      {mobile && <button className="scrim" onClick={() => setMobile(false)} />}
      <main>
        <header className="topbar">
          <div>
            <button className="icon mobile-menu" onClick={() => setMobile(true)}>
              <Menu size={19} />
            </button>
            <span>
              WEALTH OS <i>/</i> {activeTitle.toUpperCase()}
            </span>
          </div>
          <div className="top-right">
            <small>
              <i /> LOCAL DATA
            </small>
            <span>
              <CalendarDays size={14} />
              {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
            <button className="avatar" onClick={() => setPage('account')}>
              {state.preferences.displayName.trim().slice(0, 1).toUpperCase() || 'W'}
            </button>
          </div>
        </header>
        <div className="page">
          <div className="page-title">
            <div>
              <small>PERSONAL WEALTH INTELLIGENCE</small>
              <h1>{activeTitle}</h1>
              <p>
                {page === 'overview'
                  ? 'A clear view of your money, assets and financial activity.'
                  : page === 'trading'
                    ? 'Measure system performance. Keep research separate from real capital.'
                    : page === 'markets'
                      ? 'Record hypotheses and evidence, not signals.'
                      : 'Manage your financial data with transparent records.'}
              </p>
            </div>
            <button className="btn ghost" onClick={() => exportBackup(state)}>
              <Download size={15} /> Export backup
            </button>
          </div>
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button onClick={() => setNotice('')}>
                <X size={15} />
              </button>
            </div>
          )}
          {page === 'overview' && (
            <>
              <div className="toolbar">
                <div className="period">
                  <button onClick={() => setMonth(m => shiftMonth(m, -1))}>‹</button>
                  <b>{month}</b>
                  <button onClick={() => setMonth(m => shiftMonth(m, 1))}>›</button>
                </div>
                <small>Based only on records you enter.</small>
              </div>
              <div className="stats">
                <Stat
                  label="Monthly income"
                  value={money(summary.income, state)}
                  icon={ArrowDownLeft}
                  tone="green"
                />
                <Stat
                  label="Monthly expenses"
                  value={money(summary.expenses, state)}
                  icon={ArrowUpRight}
                  tone="orange"
                />
                <Stat
                  label="Net worth"
                  value={money(wealth.netWorth, state)}
                  icon={BriefcaseBusiness}
                  tone="violet"
                />
                <Stat
                  label="Goal progress"
                  value={Math.round((eligible / Math.max(1, state.goal.targetMinor)) * 100) + '%'}
                  icon={Target}
                  tone="blue"
                />
              </div>
              {(wealth.staleAssetIds.length > 0 || wealth.futureValuationAssetIds.length > 0) && (
                <div className="hint warning" role="status">
                  <b>Asset valuations need attention.</b>{' '}
                  {wealth.staleAssetIds.length > 0 &&
                    wealth.staleAssetIds.length + ' valuation(s) are older than 30 days. '}
                  {wealth.futureValuationAssetIds.length > 0 &&
                    wealth.futureValuationAssetIds.length + ' valuation date(s) are in the future. '}
                  <button className="link-btn" onClick={() => setPage('wealth')}>
                    Review assets →
                  </button>
                </div>
              )}
              <section className="panel history-panel">
                <div className="head">
                  <div>
                    <h2>Net worth history</h2>
                    <small>Manual snapshots · {currency} only</small>
                  </div>
                  <button
                    className="btn ghost"
                    onClick={() => {
                      const snapshot = captureWealthHistory(state, currency, todayISO())
                      update({ wealthHistory: upsertWealthHistory(state.wealthHistory, snapshot) })
                      setNotice('Net worth snapshot saved for ' + snapshot.date + '.')
                    }}
                  >
                    <Plus size={14} /> Capture today
                  </button>
                </div>
                {chartPoints.length > 0 && (
                  <div className="history-chart-wrap">
                    <svg
                      className="history-chart"
                      viewBox="0 0 680 170"
                      role="img"
                      aria-label={
                        'Net worth history in ' + currency + ', ' + chartPoints.length + ' captured snapshots'
                      }
                    >
                      <line x1="28" y1="138" x2="652" y2="138" stroke="#30445f" strokeWidth="1" />
                      <line x1="28" y1="82" x2="652" y2="82" stroke="#26364d" strokeDasharray="4 5" />
                      <line x1="28" y1="26" x2="652" y2="26" stroke="#26364d" strokeDasharray="4 5" />
                      {chartPoints.length > 1 && (
                        <path
                          d={historyPath}
                          fill="none"
                          stroke="#85b2ff"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      {chartPoints.map(point => (
                        <circle
                          key={point.id}
                          cx={point.x}
                          cy={point.y}
                          r="4.5"
                          fill="#85b2ff"
                          stroke="#111c2c"
                          strokeWidth="2"
                        >
                          <title>
                            {point.date}: {formatMoney(point.netWorth, currency, state.preferences.locale)}
                          </title>
                        </circle>
                      ))}
                    </svg>
                    <div className="history-chart-labels">
                      <small>{chartPoints[0].date}</small>
                      <small>
                        {chartPoints.length > 1 ? chartPoints[chartPoints.length - 1].date : 'One snapshot'}
                      </small>
                    </div>
                  </div>
                )}
                {state.wealthHistory.filter(item => item.currency === currency).length ? (
                  [...state.wealthHistory]
                    .filter(item => item.currency === currency)
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 8)
                    .map(item => (
                      <div className="list-row" key={item.id}>
                        <div>
                          <b>{item.date}</b>
                          <small>
                            Assets {formatMoney(item.totalAssets, currency, state.preferences.locale)} ·
                            Liabilities{' '}
                            {formatMoney(item.totalLiabilities, currency, state.preferences.locale)}
                          </small>
                        </div>
                        <strong>{formatMoney(item.netWorth, currency, state.preferences.locale)}</strong>
                      </div>
                    ))
                ) : (
                  <Empty
                    title="No historical snapshots yet"
                    text="Capture a snapshot after reviewing your asset and liability valuations. Past values are never reconstructed."
                  />
                )}
                <p className="safe-note">
                  Snapshots are point-in-time records of entered values. Capturing again on the same date
                  replaces that date's snapshot.
                </p>
              </section>
              <div className="two-col">
                <section className="panel">
                  <Head title="2027 savings objective" sub="Liquid savings only · no speculative returns" />
                  <div className="goal-number">
                    {formatMoney(eligible, state.goal.currency, state.preferences.locale)}{' '}
                    <span>
                      / {formatMoney(state.goal.targetMinor, state.goal.currency, state.preferences.locale)}
                    </span>
                  </div>
                  <Progress value={eligible / state.goal.targetMinor} label="Progress to target" />
                  <div className="goal-meta">
                    <div>
                      <small>Still to save</small>
                      <b>
                        {formatMoney(
                          Math.max(0, state.goal.targetMinor - eligible),
                          state.goal.currency,
                          state.preferences.locale,
                        )}
                      </b>
                    </div>
                    <div>
                      <small>Monthly pace needed</small>
                      <b>{formatMoney(required, state.goal.currency, state.preferences.locale)}</b>
                    </div>
                    <div>
                      <small>Deadline</small>
                      <b>{state.goal.deadline}</b>
                    </div>
                  </div>
                  <p className="safe-note">
                    <ShieldCheck size={14} /> Trading gains and unrealized market returns are excluded.
                  </p>
                </section>
                <section className="panel">
                  <Head title="Monthly cash flow" sub="Income less expenses" />
                  <div className="cash-number">{money(summary.net, state)}</div>
                  <Bar
                    label="Income"
                    value={summary.income}
                    max={Math.max(summary.income, summary.expenses, 1)}
                    tone="green"
                  />
                  <Bar
                    label="Expenses"
                    value={summary.expenses}
                    max={Math.max(summary.income, summary.expenses, 1)}
                    tone="orange"
                  />
                  <button className="link-btn" onClick={() => setPage('finance')}>
                    View transactions →
                  </button>
                </section>
              </div>
              <div className="two-col">
                <section className="panel">
                  <Head title="Recent activity" sub={'Transactions in ' + month} />
                  {state.transactions.filter(t => t.date.startsWith(month)).slice(0, 5).length ? (
                    state.transactions
                      .filter(t => t.date.startsWith(month))
                      .slice(0, 5)
                      .map(t => (
                        <div className="list-row" key={t.id}>
                          <div>
                            <b>{t.description}</b>
                            <small>
                              {t.category} · {t.date}
                            </small>
                          </div>
                          <strong
                            className={
                              t.kind === 'income' ? 'green-text' : t.kind === 'expense' ? 'orange-text' : ''
                            }
                          >
                            {t.kind === 'expense' ? '−' : ''}
                            {formatMoney(t.amountMinor, t.currency)}
                          </strong>
                        </div>
                      ))
                  ) : (
                    <Empty
                      title="No activity recorded"
                      text="Add your first income or expense in Cash flow."
                    />
                  )}
                </section>
                <section className="panel">
                  <Head title="Wealth allocation" sub="Manually recorded asset values" />
                  {state.assets.length ? (
                    ASSET_CLASSES.map(c => {
                      const n = state.assets
                        .filter(a => a.assetClass === c && a.currency === currency)
                        .reduce((x, a) => x + a.marketValueMinor, 0)
                      return n > 0 ? (
                        <Bar key={c} label={c} value={n} max={Math.max(assets, 1)} tone="blue" />
                      ) : null
                    })
                  ) : (
                    <Empty title="No assets tracked" text="Add cash, savings or investment holdings." />
                  )}
                  <button className="link-btn" onClick={() => setPage('wealth')}>
                    Open wealth →
                  </button>
                </section>
              </div>
              <div className="two-col">
                <Mini
                  title="Trading performance"
                  text={trading.count + ' trades · net ' + money(trading.net, state)}
                  onClick={() => setPage('trading')}
                />
                <Mini
                  title="Privacy by design"
                  text="Your records remain in this browser profile."
                  onClick={() => setPage('settings')}
                />
              </div>
            </>
          )}
          {page === 'insights' && <InsightsPage state={state} />}
          {page === 'account' && <AccountPage state={state} onUpdate={update} />}
          {page === 'finance' && (
            <>
              <div className="toolbar">
                <div className="period">
                  <button onClick={() => setMonth(m => shiftMonth(m, -1))}>‹</button>
                  <b>{month}</b>
                  <button onClick={() => setMonth(m => shiftMonth(m, 1))}>›</button>
                </div>
                <div className="actions">
                  <button className="btn ghost" onClick={() => txCsvRef.current?.click()}>
                    <FileUp size={14} /> Import CSV
                  </button>
                  <button className="btn primary" onClick={() => setModal('transaction')}>
                    <Plus size={15} /> Add transaction
                  </button>
                </div>
              </div>
              <div className="stats three">
                <Stat label="Income" value={money(summary.income, state)} icon={ArrowDownLeft} tone="green" />
                <Stat
                  label="Expenses"
                  value={money(summary.expenses, state)}
                  icon={ArrowUpRight}
                  tone="orange"
                />
                <Stat label="Net cash flow" value={money(summary.net, state)} icon={Wallet} tone="blue" />
              </div>
              <section className="panel">
                <div className="table-head">
                  <div>
                    <h2>Transactions</h2>
                    <small>{state.transactions.filter(t => t.date.startsWith(month)).length} records</small>
                  </div>
                  <input
                    className="search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search description, category…"
                  />
                </div>
                <Table
                  headers={['Date', 'Description', 'Category', 'Account', 'Type', 'Amount', '']}
                  rows={state.transactions
                    .filter(
                      t =>
                        t.date.startsWith(month) &&
                        (t.description + t.category + t.account).toLowerCase().includes(search.toLowerCase()),
                    )
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(t => [
                      t.date,
                      t.description,
                      t.category,
                      t.account,
                      t.kind,
                      formatMoney(t.amountMinor, t.currency),
                      <button className="icon danger" onClick={() => remove('transactions', t.id)}>
                        <Trash2 size={14} />
                      </button>,
                    ])}
                />
              </section>
              <p className="hint">
                <ShieldCheck size={15} /> Transfers are excluded from income and expense totals to avoid
                double counting.
              </p>
            </>
          )}
          {page === 'recurring' && (
            <RecurringPage
              state={state}
              onAdd={() => setModal('recurring')}
              onDelete={id => remove('recurring', id)}
              onToggle={id =>
                update({
                  recurring: state.recurring.map(x => (x.id === id ? { ...x, active: !x.active } : x)),
                })
              }
            />
          )}
          {page === 'budgets' && (
            <>
              <div className="section-title">
                <div>
                  <h2>Monthly spending limits</h2>
                  <small>Compare actual expenses with category budgets.</small>
                </div>
                <button className="btn primary" onClick={() => setModal('budget')}>
                  <Plus size={15} /> Create budget
                </button>
              </div>
              <div className="budget-grid">
                {state.budgets.length ? (
                  state.budgets.map(b => {
                    const spent = state.transactions
                        .filter(
                          t =>
                            t.kind === 'expense' &&
                            t.currency === b.currency &&
                            t.category === b.category &&
                            t.date.startsWith(b.month),
                        )
                        .reduce((n, t) => n + t.amountMinor, 0),
                      ratio = spent / Math.max(1, b.limitMinor)
                    return (
                      <section className="panel" key={b.id}>
                        <div className="budget-title">
                          <div>
                            <small>{b.month}</small>
                            <h3>{b.category}</h3>
                          </div>
                          <button className="icon danger" onClick={() => remove('budgets', b.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <h2>
                          {formatMoney(spent, b.currency)}{' '}
                          <small>of {formatMoney(b.limitMinor, b.currency)}</small>
                        </h2>
                        <Progress value={ratio} label={Math.round(ratio * 100) + '% used'} />
                        <small className={spent > b.limitMinor ? 'orange-text' : 'green-text'}>
                          {formatMoney(b.limitMinor - spent, b.currency)}{' '}
                          {spent > b.limitMinor ? 'over' : 'remaining'}
                        </small>
                      </section>
                    )
                  })
                ) : (
                  <section className="panel">
                    <Empty
                      title="No budgets yet"
                      text="Create a monthly category limit to monitor spending."
                    />
                    <button className="btn primary" onClick={() => setModal('budget')}>
                      Create first budget
                    </button>
                  </section>
                )}
              </div>
            </>
          )}
          {page === 'wealth' && (
            <>
              <div className="stats three">
                <Stat label="Assets" value={money(assets, state)} icon={TrendingUp} tone="green" />
                <Stat label="Liabilities" value={money(debts, state)} icon={TrendingDown} tone="orange" />
                <Stat
                  label="Net worth"
                  value={money(assets - debts, state)}
                  icon={BriefcaseBusiness}
                  tone="violet"
                />
              </div>
              <section className="panel">
                <Head title="Assets" sub="Manual valuations · no live price feed" />
                <button className="btn primary" onClick={() => setModal('asset')}>
                  <Plus size={15} /> Add asset
                </button>
                <Table
                  headers={[
                    'Asset',
                    'Class',
                    'Quantity',
                    'Cost basis',
                    'Market value',
                    'Unrealized P/L',
                    'Valuation',
                    'Goal eligible',
                    '',
                  ]}
                  rows={state.assets.map(a => [
                    a.name + ' ' + a.symbol,
                    a.assetClass,
                    String(a.quantity),
                    formatMoney(a.costBasisMinor, a.currency),
                    formatMoney(a.marketValueMinor, a.currency),
                    formatMoney(a.marketValueMinor - a.costBasisMinor, a.currency),
                    a.valuationDate,
                    a.includeInLiquidGoal ? 'Yes' : 'No',
                    <button className="icon danger" onClick={() => remove('assets', a.id)}>
                      <Trash2 size={14} />
                    </button>,
                  ])}
                />
              </section>
              <section className="panel">
                <Head title="Liabilities" sub="Outstanding balances, not monthly payments" />
                <button className="btn ghost" onClick={() => setModal('liability')}>
                  <Plus size={15} /> Add liability
                </button>
                <Table
                  headers={['Liability', 'Balance', 'Updated', '']}
                  rows={state.liabilities.map(l => [
                    l.name,
                    formatMoney(l.balanceMinor, l.currency),
                    l.updatedAt,
                    <button className="icon danger" onClick={() => remove('liabilities', l.id)}>
                      <Trash2 size={14} />
                    </button>,
                  ])}
                />
              </section>
              <p className="hint">
                Currencies are not converted or combined. Asset values are manual and may be stale.
              </p>
            </>
          )}
          {page === 'trading' && (
            <>
              <div className="lab">
                <Activity size={20} />
                <div>
                  <b>Research & validation environment</b>
                  <small>Analytics only. No broker connection or order execution.</small>
                </div>
                <span>READ ONLY</span>
              </div>
              <div className="stats">
                <Stat label="Trades recorded" value={String(trading.count)} icon={Activity} tone="blue" />
                <Stat
                  label="Win rate"
                  value={(trading.winRate * 100).toFixed(1) + '%'}
                  icon={Target}
                  tone="green"
                />
                <Stat
                  label="Net P/L after fees"
                  value={money(trading.net, state)}
                  icon={Wallet}
                  tone="violet"
                />
                <Stat
                  label="Profit factor"
                  value={trading.profitFactor === null ? '∞*' : trading.profitFactor.toFixed(2)}
                  icon={BarChart3}
                  tone="orange"
                />
              </div>
              <RiskCalculator currency={currency} />
              <div className="two-col">
                <section className="panel">
                  <Head title="Cumulative P/L" sub="Imported trade results, not account balance" />
                  <Equity trades={state.trades.filter(t => t.currency === currency)} />
                </section>
                <section className="panel">
                  <Head title="Performance metrics" sub="Based on closed trades and recorded fees" />
                  <Metric label="Gross profit" value={money(trading.grossProfit, state)} />
                  <Metric label="Gross loss" value={money(trading.grossLoss, state)} />
                  <Metric label="Expectancy / trade" value={money(trading.expectancy, state)} />
                  <Metric label="Average win" value={money(trading.averageWin, state)} />
                  <Metric label="Average loss" value={money(trading.averageLoss, state)} />
                  <Metric
                    label="Max observed drawdown"
                    value={money(
                      Math.max(
                        0,
                        ...equityCurve(state.trades.filter(t => t.currency === currency)).map(
                          p => p.drawdown,
                        ),
                      ),
                      state,
                    )}
                  />
                  <Metric label="Wins / losses" value={trading.wins + ' / ' + trading.losses} />
                </section>
              </div>
              <section className="panel">
                <Head title="Strategy breakdown" sub="Grouped by strategy" />
                <Table
                  headers={['Strategy', 'Trades', 'Win rate', 'Net P/L']}
                  rows={groupByStrategy(state.trades.filter(t => t.currency === currency)).map(s => [
                    s.strategy,
                    String(s.count),
                    (s.winRate * 100).toFixed(1) + '%',
                    formatMoney(s.net, currency),
                  ])}
                />
              </section>
              <section className="panel">
                <div className="section-title">
                  <div>
                    <h2>Trade journal</h2>
                    <small>Backtest, paper and live results are labelled separately.</small>
                  </div>
                  <div className="actions">
                    <button className="btn ghost" onClick={() => csvRef.current?.click()}>
                      <FileUp size={14} /> Import CSV
                    </button>
                    <button className="btn primary" onClick={() => setModal('trade')}>
                      <Plus size={14} /> Add trade
                    </button>
                  </div>
                </div>
                <Table
                  headers={['Date', 'Symbol', 'Strategy', 'Side', 'Environment', 'Net P/L', '']}
                  rows={state.trades
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(t => [
                      t.date,
                      t.symbol,
                      t.strategy,
                      t.side,
                      t.environment,
                      formatMoney(t.pnlMinor - t.feesMinor, t.currency),
                      <button className="icon danger" onClick={() => remove('trades', t.id)}>
                        <Trash2 size={14} />
                      </button>,
                    ])}
                />
              </section>
              <p className="hint warning">
                Past performance does not predict future results. Backtests can be overfit. Do not use win
                rate or profit factor alone as proof of a durable edge.
              </p>
            </>
          )}
          {page === 'markets' && (
            <>
              <section className="panel">
                <div className="section-title">
                  <div>
                    <h2>Market hypotheses</h2>
                    <small>No live prices, news feed, calendar or signals are connected.</small>
                  </div>
                  <button className="btn primary" onClick={() => setModal('note')}>
                    <Plus size={15} /> New note
                  </button>
                </div>
                <div className="note-grid">
                  {state.marketNotes.map(n => (
                    <article className="note" key={n.id}>
                      <div>
                        <b>{n.symbol}</b>
                        <span className={'bias ' + n.bias}>{n.bias}</span>
                      </div>
                      <p>{n.thesis}</p>
                      <small>
                        {n.horizon} · {n.updatedAt}
                      </small>
                      <button className="icon danger" onClick={() => remove('marketNotes', n.id)}>
                        <Trash2 size={14} />
                      </button>
                    </article>
                  ))}
                </div>
                {!state.marketNotes.length && (
                  <Empty
                    title="Your market journal is empty"
                    text="Record a hypothesis, evidence, source and invalidation condition."
                  />
                )}
              </section>
              <p className="hint">
                Record provider, timestamp and timezone in each note. This journal does not imply live market
                data.
              </p>
            </>
          )}
          {page === 'settings' && (
            <>
              <section className="panel">
                <Head title="Preferences" sub="Local workspace settings" />
                <div className="hint">
                  <UserRound size={15} /> Your personal profile is managed in{' '}
                  <button className="link-btn inline-link" onClick={() => setPage('account')}>
                    My account →
                  </button>
                </div>
                <div className="form-grid">
                  <Field label="Display name">
                    <input
                      maxLength={60}
                      value={state.preferences.displayName}
                      onChange={e =>
                        update({ preferences: { ...state.preferences, displayName: e.target.value } })
                      }
                    />
                  </Field>
                  <Field label="Primary currency">
                    <select
                      value={currency}
                      onChange={e => {
                        const c = e.target.value as Currency
                        update({ preferences: { ...state.preferences, currency: c } })
                      }}
                    >
                      {CURRENCIES.map(c => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Language">
                    <select
                      value={state.preferences.locale}
                      onChange={e =>
                        update({
                          preferences: { ...state.preferences, locale: e.target.value as 'en' | 'fr' },
                        })
                      }
                    >
                      <option value="en">English</option>
                      <option value="fr">Français (partial UI)</option>
                    </select>
                  </Field>
                </div>
              </section>
              <section className="panel">
                <Head title="Savings objective" sub="Planning target, not a forecast" />
                <div className="form-grid">
                  <Field label="Target amount">
                    <input
                      type="number"
                      min="0"
                      step=".01"
                      value={fromMinor(state.goal.targetMinor, state.goal.currency)}
                      onChange={e =>
                        update({
                          goal: {
                            ...state.goal,
                            targetMinor: Math.max(
                              0,
                              toMinor(Number(e.target.value) || 0, state.goal.currency),
                            ),
                          },
                        })
                      }
                    />
                  </Field>
                  <Field label="Starting liquid savings">
                    <input
                      type="number"
                      min="0"
                      step=".01"
                      value={fromMinor(state.goal.startingMinor, state.goal.currency)}
                      onChange={e =>
                        update({
                          goal: {
                            ...state.goal,
                            startingMinor: Math.max(
                              0,
                              toMinor(Number(e.target.value) || 0, state.goal.currency),
                            ),
                          },
                        })
                      }
                    />
                  </Field>
                  <Field label="Deadline">
                    <input
                      type="date"
                      value={state.goal.deadline}
                      onChange={e => update({ goal: { ...state.goal, deadline: e.target.value } })}
                    />
                  </Field>
                </div>
              </section>
              <section className="panel">
                <Head title="Backup & portability" sub="Stored in this browser profile" />
                <div className="actions">
                  <button className="btn primary" onClick={() => exportBackup(state)}>
                    <Download size={15} /> Export JSON backup
                  </button>
                  <button className="btn ghost" onClick={() => backupRef.current?.click()}>
                    <FileUp size={15} /> Import Wealth OS backup
                  </button>
                  <button className="btn ghost" onClick={() => reserveRef.current?.click()}>
                    <FileUp size={15} /> Import Reserve backup
                  </button>
                  <button className="btn ghost" onClick={() => setEncryptedMode('export')}>
                    <LockKeyhole size={15} /> Export encrypted backup
                  </button>
                  <button className="btn ghost" onClick={() => setEncryptedMode('import')}>
                    <LockKeyhole size={15} /> Import encrypted backup
                  </button>
                  {recoveryAvailable && (
                    <button className="btn ghost" onClick={() => exportRecoverySnapshot()}>
                      <Download size={15} /> Download preserved recovery data
                    </button>
                  )}
                </div>
                <small className="muted">
                  Backups contain sensitive data. Store them encrypted. Import replaces the current dataset
                  after confirmation.
                </small>
              </section>
              <section className="panel">
                <Head title="Privacy & security" sub="Local-first by design" />
                <div className="security-grid">
                  <p>
                    <ShieldCheck /> <b>No bank credentials</b>
                    <small>No online banking passwords are requested.</small>
                  </p>
                  <p>
                    <LockKeyhole /> <b>No broker connection</b>
                    <small>No broker APIs or live orders.</small>
                  </p>
                  <p>
                    <Download /> <b>Back up regularly</b>
                    <small>Browser storage can be cleared.</small>
                  </p>
                  <p>
                    <Activity /> <b>No remote sync</b>
                    <small>Records stay in this browser.</small>
                  </p>
                </div>
              </section>
              <section className="panel danger-panel">
                <Head title="Danger zone" sub="This action cannot be undone" />
                <button
                  className="btn danger-btn"
                  onClick={() => {
                    if (confirm('Permanently delete all local Wealth OS data? Export a backup first.')) {
                      localStorage.removeItem('wealth-os:v1')
                      location.reload()
                    }
                  }}
                >
                  <Trash2 size={15} /> Delete all local data
                </button>
              </section>
            </>
          )}
        </div>
        <footer>
          WEALTH OS · LOCAL-FIRST FINANCIAL WORKSPACE{' '}
          <span>Educational analytics · Not investment advice</span>
        </footer>
      </main>
      <input
        ref={reserveRef}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={e => void doReserve(e.target.files?.[0])}
      />
      <input
        ref={txCsvRef}
        hidden
        type="file"
        accept=".csv,text/csv"
        onChange={e => void doTransactionCsv(e.target.files?.[0])}
      />
      <input
        ref={backupRef}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={e => void doBackup(e.target.files?.[0])}
      />
      <input
        ref={csvRef}
        hidden
        type="file"
        accept=".csv,text/csv"
        onChange={e => void doCsv(e.target.files?.[0])}
      />
      {modal && <RecordModal type={modal} currency={currency} close={() => setModal(null)} save={save} />}
      {encryptedMode && (
        <EncryptedBackupModal
          mode={encryptedMode}
          onClose={() => setEncryptedMode(null)}
          onExport={async password => {
            await exportEncryptedBackup(state, password)
            setNotice('Encrypted backup downloaded. Keep the password safe; it cannot be recovered.')
            setEncryptedMode(null)
          }}
          onImport={async (file, password) => {
            const next = await decryptBackup(file, password)
            if (
              confirm(
                'Replace the current Wealth OS dataset with this encrypted backup? Export your current data first.',
              )
            ) {
              setState(next)
              setNotice('Encrypted backup imported.')
              setEncryptedMode(null)
            }
          }}
        />
      )}
    </div>
  )
}
function RiskCalculator({ currency }: { currency: Currency }) {
  const [balance, setBalance] = useState('')
  const [riskPercent, setRiskPercent] = useState('1')
  const [stopDistance, setStopDistance] = useState('')
  const [valuePerUnit, setValuePerUnit] = useState('')
  const values = [Number(balance), Number(riskPercent), Number(stopDistance), Number(valuePerUnit)]
  const valid =
    [balance, riskPercent, stopDistance, valuePerUnit].every(x => x.trim() !== '') &&
    values.every(x => Number.isFinite(x) && x > 0) &&
    Number(riskPercent) <= 100
  const result = valid ? calculatePositionSize(values[0], values[1], values[2], values[3]) : null
  return (
    <section className="panel">
      <Head title="Position sizing calculator" sub="Manual risk estimate · no order execution" />
      <div className="form-grid">
        <Field label={'Account equity (' + currency + ')'}>
          <input
            type="number"
            min="0.01"
            step="any"
            value={balance}
            onChange={e => setBalance(e.target.value)}
            placeholder="Account equity"
          />
        </Field>
        <Field label="Risk per trade (%)">
          <input
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            value={riskPercent}
            onChange={e => setRiskPercent(e.target.value)}
          />
        </Field>
        <Field label="Stop distance (price units)">
          <input
            type="number"
            min="0.00000001"
            step="any"
            value={stopDistance}
            onChange={e => setStopDistance(e.target.value)}
            placeholder="e.g. 0.0020"
          />
        </Field>
        <Field label={'Value per 1 price unit / 1 position unit (' + currency + ')'}>
          <input
            type="number"
            min="0.00000001"
            step="any"
            value={valuePerUnit}
            onChange={e => setValuePerUnit(e.target.value)}
            placeholder="Enter contract-specific value"
          />
        </Field>
      </div>
      {result ? (
        <div className="risk-results">
          <div>
            <small>Planned loss at stop</small>
            <b>{formatMoney(toMinor(result.riskAmount, currency), currency)}</b>
          </div>
          <div>
            <small>Loss per position unit</small>
            <b>{formatMoney(toMinor(result.lossPerUnit, currency), currency)}</b>
          </div>
          <div>
            <small>Estimated position size</small>
            <b>{result.positionSize.toFixed(4)} units</b>
          </div>
        </div>
      ) : (
        <p className="muted small">
          Enter positive values for all fields. The calculator does not fetch contract specifications or pip
          values.
        </p>
      )}
      <p className="hint warning">
        Estimates exclude spread, commissions, slippage, gaps and execution differences. Actual losses can
        exceed the planned amount. Verify contract specifications with your broker.
      </p>
    </section>
  )
}

function AccountPage({
  state,
  onUpdate,
}: {
  state: WealthState
  onUpdate: (patch: Partial<WealthState>) => void
}) {
  const profile = state.preferences
  const change = (patch: Partial<typeof profile>) => onUpdate({ preferences: { ...profile, ...patch } })
  return (
    <div className="page-content">
      <section className="panel">
        <div className="account-hero">
          <div className="account-avatar">{profile.displayName.trim().slice(0, 1).toUpperCase() || 'W'}</div>
          <div>
            <h2>{profile.displayName.trim() || 'Your local profile'}</h2>
            <small>Personal workspace · stored on this device</small>
          </div>
        </div>
        <Head
          title="Personal profile"
          sub="These details identify your local Wealth OS workspace. No online account is created."
        />
        <div className="form-grid">
          <Field label="Display name">
            <input
              maxLength={60}
              value={profile.displayName}
              onChange={e => change({ displayName: e.target.value })}
              placeholder="Your name"
            />
          </Field>
          <Field label="Email (optional)">
            <input
              type="email"
              maxLength={120}
              value={profile.email ?? ''}
              onChange={e => change({ email: e.target.value })}
              placeholder="you@example.com"
            />
          </Field>
          <Field label="Country / region">
            <input
              maxLength={80}
              value={profile.country ?? ''}
              onChange={e => change({ country: e.target.value })}
              placeholder="e.g. France"
            />
          </Field>
          <Field label="Timezone">
            <input
              maxLength={80}
              value={profile.timezone ?? 'UTC'}
              onChange={e => change({ timezone: e.target.value })}
              placeholder="Europe/Paris"
            />
          </Field>
        </div>
      </section>
      <section className="panel">
        <Head title="Workspace identity" sub="Preferences used across your financial workspace" />
        <div className="form-grid">
          <Field label="Primary currency">
            <select value={profile.currency} onChange={e => change({ currency: e.target.value as Currency })}>
              {CURRENCIES.map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Interface language">
            <select value={profile.locale} onChange={e => change({ locale: e.target.value as 'en' | 'fr' })}>
              <option value="en">English</option>
              <option value="fr">Français (partial UI)</option>
            </select>
          </Field>
        </div>
      </section>
      <p className="hint">
        <LockKeyhole size={15} /> This is a local profile, not an authentication system. It does not create a
        password, remote identity or cloud account.
      </p>
    </div>
  )
}
function FinancialAssistant({ state }: { state: WealthState }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const report = buildFinancialInsights(state, state.preferences.currency)
  const currency = state.preferences.currency
  const ask = () => {
    const q = question.trim().toLowerCase()
    if (!q) return
    const cash = monthlyCashFlow(state, todayISO().slice(0, 7), currency)
    const snapshot = buildWealthSnapshot(state, currency)
    const recurring = state.recurring
      .filter(x => x.active && x.currency === currency)
      .reduce((n, x) => n + Math.round((x.amountMinor * 12) / x.intervalMonths), 0)
    if (/net worth|patrimoine|wealth|actif|liabilit/.test(q)) {
      setAnswer(
        'Your recorded net worth in ' +
          currency +
          ' is ' +
          formatMoney(snapshot.netWorth, currency, state.preferences.locale) +
          ' (' +
          formatMoney(snapshot.totalAssets, currency, state.preferences.locale) +
          ' in assets and ' +
          formatMoney(snapshot.totalLiabilities, currency, state.preferences.locale) +
          ' in liabilities). This excludes other currencies and uses your manual valuations.',
      )
    } else if (/saving|épargne|savings|goal|objectif/.test(q)) {
      const remaining = Math.max(0, state.goal.targetMinor - snapshot.liquidGoalTotal)
      setAnswer(
        'Your eligible liquid savings recorded for the goal are ' +
          formatMoney(snapshot.liquidGoalTotal, state.goal.currency, state.preferences.locale) +
          '. The remaining gap is ' +
          formatMoney(remaining, state.goal.currency, state.preferences.locale) +
          ' by ' +
          state.goal.deadline +
          '. Unrealized gains and trading P/L are not counted as eligible liquid savings.',
      )
    } else if (/recurr|subscription|abonnement|bill|facture/.test(q)) {
      setAnswer(
        'Your active recurring commitments have a monthly-equivalent run-rate of ' +
          formatMoney(recurring, currency, state.preferences.locale) +
          '. These are planning records and are not automatically posted as expenses.',
      )
    } else if (/expense|spend|dépense|charge|income|revenu|cash.?flow/.test(q)) {
      setAnswer(
        'For the current month (' +
          todayISO().slice(0, 7) +
          '), recorded income is ' +
          formatMoney(cash.income, currency, state.preferences.locale) +
          ', expenses are ' +
          formatMoney(cash.expenses, currency, state.preferences.locale) +
          ', and net cash flow is ' +
          formatMoney(cash.net, currency, state.preferences.locale) +
          '. ' +
          (report.observations[0] ?? 'Add more records to support a deeper analysis.'),
      )
    } else {
      setAnswer(
        'I can currently explain recorded cash flow, spending, recurring commitments, net worth and your savings objective. Try asking about one of these topics. The language model connection is not configured yet.',
      )
    }
    setQuestion('')
  }
  return (
    <section className="panel assistant-panel">
      <div className="head">
        <div>
          <h2>
            <BrainCircuit size={17} /> Financial intelligence
          </h2>
          <small>Private, local analysis · grounded in your recorded data</small>
        </div>
        <span className="status-pill">LOCAL ENGINE</span>
      </div>
      <div className="assistant-intro">
        <b>Your financial copilot foundation is ready.</b>
        <p>
          The current assistant answers a small set of financial questions using deterministic calculations. A
          language-model provider can be connected later; no API key or financial data is sent anywhere now.
        </p>
      </div>
      <div className="assistant-prompts">
        <button onClick={() => setQuestion('Explain my net worth')}>Explain my net worth</button>
        <button onClick={() => setQuestion('How am I doing on my savings goal?')}>Savings goal</button>
        <button onClick={() => setQuestion('Analyse my monthly expenses')}>Monthly cash flow</button>
        <button onClick={() => setQuestion('Summarise my recurring payments')}>Recurring costs</button>
      </div>
      <div className="assistant-input">
        <input
          aria-label="Ask a financial question"
          value={question}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') ask()
          }}
          placeholder="Ask about your finances…"
        />
        <button className="btn primary" onClick={ask}>
          <Send size={14} /> Ask
        </button>
      </div>
      {answer && (
        <div className="assistant-answer">
          <b>Local analysis</b>
          <p>{answer}</p>
        </div>
      )}
      <small className="muted">
        Not investment advice. No predictions, trading signals, external market data or AI-generated
        recommendations.
      </small>
    </section>
  )
}

function InsightsPage({ state }: { state: WealthState }) {
  const report = buildFinancialInsights(state, state.preferences.currency)
  return (
    <div className="page-content">
      <FinancialAssistant state={state} />
      <div className="lab">
        <Sparkles size={20} />
        <div>
          <b>Deterministic financial insights</b>
          <small>Rule-based summaries from your records. No AI provider or external data is connected.</small>
        </div>
        <span>DATA ONLY</span>
      </div>
      <div className="stats three">
        <Stat
          label="Average monthly expenses"
          value={formatMoney(
            report.averageMonthlyExpenses,
            state.preferences.currency,
            state.preferences.locale,
          )}
          icon={TrendingDown}
          tone="orange"
        />
        <Stat
          label="Recurring monthly run-rate"
          value={formatMoney(report.recurringMonthly, state.preferences.currency, state.preferences.locale)}
          icon={CalendarDays}
          tone="violet"
        />
        <Stat
          label="Average savings rate"
          value={(report.averageSavingsRate * 100).toFixed(1) + '%'}
          icon={Target}
          tone="green"
        />
      </div>
      <div className="two-col">
        <section className="panel">
          <Head title="Six-month cash flow" sub="Recorded income and expenses only" />
          {report.history.length ? (
            report.history.map(x => (
              <div className="history-row" key={x.month}>
                <div>
                  <b>{x.month}</b>
                  <small>
                    {formatMoney(x.net, state.preferences.currency, state.preferences.locale)} net
                  </small>
                </div>
                <div className="history-bars">
                  <i>
                    <span
                      className="income"
                      style={{ width: Math.max(0, (x.income / report.maxCashFlow) * 100) + '%' }}
                    />
                  </i>
                  <i>
                    <span
                      className="expense"
                      style={{ width: Math.max(0, (x.expenses / report.maxCashFlow) * 100) + '%' }}
                    />
                  </i>
                </div>
              </div>
            ))
          ) : (
            <Empty title="No financial history" text="Add transactions to generate cash-flow insights." />
          )}
        </section>
        <section className="panel">
          <Head title="Top spending categories" sub="Current month · recorded expenses" />
          {report.categories.length ? (
            report.categories.map(x => (
              <div className="bar-row" key={x.category}>
                <small>{x.category}</small>
                <i>
                  <span
                    className="orange"
                    style={{ width: Math.max(0, (x.amount / report.maxCategory) * 100) + '%' }}
                  />
                </i>
                <b>{formatMoney(x.amount, state.preferences.currency, state.preferences.locale)}</b>
              </div>
            ))
          ) : (
            <Empty
              title="No category data"
              text="Expense categories will appear when you record transactions."
            />
          )}
        </section>
      </div>
      <section className="panel">
        <Head title="Observations & actions" sub="Transparent rules, not predictions" />
        {report.observations.length ? (
          report.observations.map((x, i) => (
            <div className="insight-row" key={i}>
              <Sparkles size={16} />
              <span>{x}</span>
            </div>
          ))
        ) : (
          <Empty
            title="Nothing to flag"
            text="There is not enough recorded data to generate observations yet."
          />
        )}
      </section>
      <p className="hint">
        Insights are descriptive, not financial advice. Missing transactions, manual valuations and unrecorded
        accounts can materially change the picture.
      </p>
    </div>
  )
}
function RecurringPage({
  state,
  onAdd,
  onDelete,
  onToggle,
}: {
  state: WealthState
  onAdd: () => void
  onDelete: (id: string) => void
  onToggle: (id: string) => void
}) {
  const active = state.recurring.filter(x => x.active && x.currency === state.preferences.currency)
  const monthly = active.reduce((n, x) => n + Math.round((x.amountMinor * 12) / x.intervalMonths), 0)
  const frequency = (n: number) =>
    n === 1
      ? 'Monthly'
      : n === 2
        ? 'Every 2 months'
        : n === 3
          ? 'Quarterly'
          : n === 6
            ? 'Every 6 months'
            : 'Yearly'
  return (
    <div className="page-content">
      <div className="stats three">
        <Stat label="Active payments" value={String(active.length)} icon={CalendarDays} tone="blue" />
        <Stat
          label="Monthly equivalent"
          value={formatMoney(monthly, state.preferences.currency, state.preferences.locale)}
          icon={Wallet}
          tone="violet"
        />
        <Stat
          label="Annual run-rate"
          value={formatMoney(monthly * 12, state.preferences.currency, state.preferences.locale)}
          icon={BarChart3}
          tone="orange"
        />
      </div>
      <section className="panel">
        <div className="section-title">
          <div>
            <h2>Recurring bills & subscriptions</h2>
            <small>Planned commitments, separate from posted transactions.</small>
          </div>
          <button className="btn primary" onClick={onAdd}>
            <Plus size={15} /> Add recurring item
          </button>
        </div>
        <Table
          headers={[
            'Name',
            'Category',
            'Frequency',
            'Amount',
            'Monthly equivalent',
            'Next due',
            'Status',
            '',
          ]}
          rows={state.recurring
            .slice()
            .sort((a, b) => a.nextDue.localeCompare(b.nextDue))
            .map(x => [
              x.name,
              x.category,
              frequency(x.intervalMonths),
              formatMoney(x.amountMinor, x.currency),
              formatMoney(Math.round((x.amountMinor * 12) / x.intervalMonths), x.currency),
              x.nextDue,
              x.active ? 'Active' : 'Paused',
              <>
                <button className="text-btn" onClick={() => onToggle(x.id)}>
                  {x.active ? 'Pause' : 'Resume'}
                </button>
                <button className="icon danger" onClick={() => onDelete(x.id)}>
                  <Trash2 size={14} />
                </button>
              </>,
            ])}
        />
      </section>
      <p className="hint">
        Recurring items are planning records only. They do not automatically create expenses or change cash
        balances. Update next due dates after each payment.
      </p>
    </div>
  )
}
function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  icon: typeof Wallet
  tone: string
}) {
  return (
    <div className="stat">
      <div>
        <small>{label}</small>
        <b>{value}</b>
      </div>
      <i className={tone}>
        <Icon size={18} />
      </i>
    </div>
  )
}
function Head({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="head">
      <div>
        <h2>{title}</h2>
        <small>{sub}</small>
      </div>
    </div>
  )
}
function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty">
      <b>{title}</b>
      <p>{text}</p>
    </div>
  )
}
function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div className="progress">
      <div>
        <small>{label}</small>
        <b>{Math.round(Math.max(0, Math.min(1, value)) * 100)}%</b>
      </div>
      <i>
        <span style={{ width: Math.max(0, Math.min(1, value)) * 100 + '%' }} />
      </i>
    </div>
  )
}
function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  return (
    <div className="bar-row">
      <small>{label}</small>
      <i>
        <span className={tone} style={{ width: Math.min(100, (value / max) * 100) + '%' }} />
      </i>
      <b>{(value / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
    </div>
  )
}
function Mini({ title, text, onClick }: { title: string; text: string; onClick: () => void }) {
  return (
    <button className="mini" onClick={onClick}>
      <ShieldCheck size={17} />
      <span>
        <b>{title}</b>
        <small>{text}</small>
      </span>
      <i>→</i>
    </button>
  )
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  )
}
function Equity({ trades }: { trades: Trade[] }) {
  const data = equityCurve(trades)
  if (!data.length) return <Empty title="No trade history" text="Import a CSV or add a closed trade." />
  const min = Math.min(0, ...data.map(x => x.equity)),
    max = Math.max(1, ...data.map(x => x.equity))
  const pts = data
    .map(
      (p, i) =>
        (data.length === 1 ? 320 : (i / (data.length - 1)) * 620 + 10) +
        ',' +
        (160 - ((p.equity - min) / Math.max(1, max - min)) * 140),
    )
    .join(' ')
  return (
    <svg
      className="equity"
      viewBox="0 0 640 180"
      preserveAspectRatio="none"
      role="img"
      aria-label="Cumulative profit and loss"
    >
      <polyline points={pts} fill="none" stroke="#7daeff" strokeWidth="3" />
    </svg>
  )
}
function Table({ headers, rows }: { headers: string[]; rows: (string | ReactNode)[][] }) {
  return rows.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {headers.map(h => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty title="Nothing here yet" text="Add your first record to get started." />
  )
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label>
      {label}
      {children}
    </label>
  )
}
function RecordModal({
  type,
  currency,
  close,
  save,
}: {
  type: 'transaction' | 'asset' | 'liability' | 'budget' | 'trade' | 'note' | 'recurring'
  currency: Currency
  close: () => void
  save: (
    key: 'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring',
    value: Transaction | Asset | Liability | Budget | Trade | MarketNote | RecurringPayment,
  ) => void
}) {
  const [date, setDate] = useState(todayISO()),
    [name, setName] = useState(''),
    [symbol, setSymbol] = useState(''),
    [category, setCategory] = useState(CATEGORIES[0]),
    [amount, setAmount] = useState(''),
    [second, setSecond] = useState(''),
    [kind, setKind] = useState('expense'),
    [account, setAccount] = useState('Main account'),
    [assetClass, setAssetClass] = useState<AssetClass>('savings'),
    [eligible, setEligible] = useState(false),
    [strategy, setStrategy] = useState(''),
    [environment, setEnvironment] = useState<Trade['environment']>('backtest'),
    [side, setSide] = useState<Trade['side']>('buy'),
    [bias, setBias] = useState<MarketNote['bias']>('neutral'),
    [horizon, setHorizon] = useState('1D'),
    [thesis, setThesis] = useState(''),
    [intervalMonths, setIntervalMonths] = useState(1),
    [quantity, setQuantity] = useState('1')
  const titles = {
    transaction: 'Add transaction',
    asset: 'Add asset',
    liability: 'Add liability',
    budget: 'Create monthly budget',
    trade: 'Record closed trade',
    note: 'New market hypothesis',
    recurring: 'Add recurring payment',
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const n = Number(amount),
      fee = Number(second || 0)
    if (type === 'transaction') {
      if (!name.trim() || n <= 0) return
      save('transactions', {
        id: makeId(),
        date,
        kind: kind as Transaction['kind'],
        amountMinor: toMinor(n, currency),
        currency,
        category,
        description: name.trim().slice(0, 120),
        account: account.slice(0, 60),
        createdAt: new Date().toISOString(),
      })
    }
    if (type === 'asset') {
      const q = Number(quantity)
      if (!name.trim() || n < 0 || fee < 0 || !Number.isFinite(q) || q <= 0) return
      save('assets', {
        id: makeId(),
        name: name.slice(0, 80),
        symbol: symbol.toUpperCase().slice(0, 20),
        assetClass,
        quantity: q,
        costBasisMinor: toMinor(fee, currency),
        marketValueMinor: toMinor(n, currency),
        currency,
        valuationDate: date,
        includeInLiquidGoal: eligible,
      })
    }
    if (type === 'liability') {
      if (!name.trim() || n < 0) return
      save('liabilities', {
        id: makeId(),
        name: name.slice(0, 80),
        balanceMinor: toMinor(n, currency),
        currency,
        updatedAt: date,
      })
    }
    if (type === 'budget') {
      if (n <= 0) return
      save('budgets', {
        id: makeId(),
        month: date.slice(0, 7),
        category,
        limitMinor: toMinor(n, currency),
        currency,
      })
    }
    if (type === 'trade') {
      if (!symbol.trim() || !Number.isFinite(n)) return
      save('trades', {
        id: makeId(),
        date,
        symbol: symbol.toUpperCase().slice(0, 30),
        strategy: strategy || 'Unspecified',
        side,
        pnlMinor: toMinor(n, currency),
        feesMinor: toMinor(fee, currency),
        currency,
        environment,
      })
    }
    if (type === 'note') {
      if (!symbol.trim() || !thesis.trim()) return
      save('marketNotes', {
        id: makeId(),
        symbol: symbol.toUpperCase().slice(0, 20),
        thesis: thesis.slice(0, 1200),
        bias,
        horizon,
        updatedAt: date,
      })
    }
    if (type === 'recurring') {
      if (!name.trim() || n <= 0) return
      save('recurring', {
        id: makeId(),
        name: name.trim().slice(0, 80),
        amountMinor: toMinor(n, currency),
        currency,
        category,
        intervalMonths,
        nextDue: date,
        active: true,
      })
    }
  }
  return (
    <div
      className="modal-back"
      onMouseDown={e => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <h2>{titles[type]}</h2>
          <button type="button" className="icon" onClick={close}>
            <X size={17} />
          </button>
        </div>
        <div className="modal-body">
          {type === 'transaction' && (
            <>
              <Field label="Type">
                <select value={kind} onChange={e => setKind(e.target.value)}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                  <option value="transfer">Transfer</option>
                </select>
              </Field>
              <Field label="Date">
                <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </Field>
              <Field label={'Amount (' + currency + ')'}>
                <input
                  type="number"
                  min=".01"
                  step=".01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label="Category">
                <select value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Description">
                <input value={name} onChange={e => setName(e.target.value)} maxLength={120} required />
              </Field>
              <Field label="Account">
                <input value={account} onChange={e => setAccount(e.target.value)} />
              </Field>
            </>
          )}
          {type === 'asset' && (
            <>
              <Field label="Asset name">
                <input value={name} onChange={e => setName(e.target.value)} required />
              </Field>
              <Field label="Symbol">
                <input value={symbol} onChange={e => setSymbol(e.target.value)} />
              </Field>
              <Field label="Asset class">
                <select value={assetClass} onChange={e => setAssetClass(e.target.value as AssetClass)}>
                  {ASSET_CLASSES.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity">
                <input
                  type="number"
                  min="0.00000001"
                  step="any"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                />
              </Field>
              <Field label={'Current value (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step=".01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={'Cost basis (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step=".01"
                  value={second}
                  onChange={e => setSecond(e.target.value)}
                  required
                />
              </Field>
              <Field label="Valuation date">
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </Field>
              <label className="check">
                <input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />{' '}
                Include as liquid goal savings (cash / eligible savings only)
              </label>
            </>
          )}
          {type === 'liability' && (
            <>
              <Field label="Liability name">
                <input value={name} onChange={e => setName(e.target.value)} required />
              </Field>
              <Field label={'Outstanding balance (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step=".01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label="Updated date">
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </Field>
            </>
          )}
          {type === 'budget' && (
            <>
              <Field label="Month">
                <input
                  type="month"
                  value={date.slice(0, 7)}
                  onChange={e => setDate(e.target.value + '-01')}
                />
              </Field>
              <Field label="Category">
                <select value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label={'Limit (' + currency + ')'}>
                <input
                  type="number"
                  min=".01"
                  step=".01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
            </>
          )}
          {type === 'trade' && (
            <>
              <Field label="Date">
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </Field>
              <Field label="Symbol">
                <input value={symbol} onChange={e => setSymbol(e.target.value)} required />
              </Field>
              <Field label="Strategy">
                <input value={strategy} onChange={e => setStrategy(e.target.value)} />
              </Field>
              <Field label="Side">
                <select value={side} onChange={e => setSide(e.target.value as Trade['side'])}>
                  <option value="buy">Buy</option>
                  <option value="sell">Sell</option>
                </select>
              </Field>
              <Field label={'Gross P/L (' + currency + ')'}>
                <input
                  type="number"
                  step=".01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={'Fees (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step=".01"
                  value={second}
                  onChange={e => setSecond(e.target.value)}
                />
              </Field>
              <Field label="Environment">
                <select
                  value={environment}
                  onChange={e => setEnvironment(e.target.value as Trade['environment'])}
                >
                  <option value="backtest">Backtest</option>
                  <option value="paper">Paper</option>
                  <option value="live">Live</option>
                </select>
              </Field>
            </>
          )}
          {type === 'recurring' && (
            <>
              <Field label="Payment or subscription name">
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  maxLength={80}
                  placeholder="Rent, internet, cloud hosting…"
                />
              </Field>
              <Field label={'Amount per occurrence (' + currency + ')'}>
                <input
                  type="number"
                  min=".01"
                  step=".01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label="Category">
                <select value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Billing frequency">
                <select value={intervalMonths} onChange={e => setIntervalMonths(Number(e.target.value))}>
                  <option value={1}>Monthly</option>
                  <option value={2}>Every 2 months</option>
                  <option value={3}>Quarterly</option>
                  <option value={6}>Every 6 months</option>
                  <option value={12}>Yearly</option>
                </select>
              </Field>
              <Field label="Next due date">
                <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </Field>
            </>
          )}
          {type === 'note' && (
            <>
              <Field label="Instrument">
                <input value={symbol} onChange={e => setSymbol(e.target.value)} required />
              </Field>
              <Field label="Bias">
                <select value={bias} onChange={e => setBias(e.target.value as MarketNote['bias'])}>
                  <option value="neutral">Neutral</option>
                  <option value="bullish">Bullish</option>
                  <option value="bearish">Bearish</option>
                </select>
              </Field>
              <Field label="Time horizon">
                <select value={horizon} onChange={e => setHorizon(e.target.value)}>
                  {['15m', '1H', '4H', '1D', '1W', '1M'].map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="Thesis, evidence and source">
                <textarea
                  rows={5}
                  maxLength={1200}
                  value={thesis}
                  onChange={e => setThesis(e.target.value)}
                  required
                  placeholder="What supports it? What invalidates it? Record source and timestamp."
                />
              </Field>
            </>
          )}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save record
          </button>
        </div>
      </form>
    </div>
  )
}

function EncryptedBackupModal({
  mode,
  onClose,
  onExport,
  onImport,
}: {
  mode: 'export' | 'import'
  onClose: () => void
  onExport: (password: string) => Promise<void>
  onImport: (file: File, password: string) => Promise<void>
}) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 12) {
      setError('Use at least 12 characters for the backup password.')
      return
    }
    if (mode === 'export' && password !== confirmation) {
      setError('The password confirmation does not match.')
      return
    }
    if (mode === 'import' && !file) {
      setError('Choose an encrypted backup file.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'export') await onExport(password)
      else if (file) await onImport(file, password)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Encrypted backup operation failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="modal-back"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onClose()
      }}
    >
      <form className="modal" onSubmit={event => void submit(event)}>
        <div className="modal-head">
          <h2>{mode === 'export' ? 'Create encrypted backup' : 'Restore encrypted backup'}</h2>
          <button type="button" className="icon" onClick={onClose} disabled={busy}>
            <X size={17} />
          </button>
        </div>
        <div className="modal-body">
          {mode === 'import' && (
            <Field label="Encrypted backup file">
              <input
                type="file"
                accept=".json,.wos.json,application/json"
                onChange={event => setFile(event.target.files?.[0] ?? null)}
                required
              />
            </Field>
          )}
          <Field label="Backup password">
            <input
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
            />
          </Field>
          {mode === 'export' && (
            <Field label="Confirm password">
              <input
                type="password"
                autoComplete="new-password"
                minLength={12}
                value={confirmation}
                onChange={event => setConfirmation(event.target.value)}
                required
              />
            </Field>
          )}
          <p className="muted small">
            AES-256-GCM encryption with PBKDF2 key derivation. The password is never stored. If you lose it,
            this backup cannot be decrypted.
          </p>
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? 'Working…' : mode === 'export' ? 'Encrypt & export' : 'Decrypt & restore'}
          </button>
        </div>
      </form>
    </div>
  )
}
