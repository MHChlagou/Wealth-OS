import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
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
} from 'lucide-react'
import {
  ASSET_CLASSES,
  CATEGORIES,
  CURRENCIES,
  fromMinor,
  makeId,
  minorStep,
  monthlyCashFlow,
  monthlyEquivalentMinor,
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
  type ThemePreference,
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
import { createI18n, type Locale, type Text } from './i18n'
import { buildFinancialInsights } from './insights'
import { calculatePositionSize } from './risk'
import { followTheme } from './theme'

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
const nav: { id: Page; label: Text; icon: typeof Wallet; group: Text }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'insights', label: 'Financial insights', icon: Sparkles, group: 'Workspace' },
  { id: 'finance', label: 'Cash flow', icon: ArrowDownLeft, group: 'Workspace' },
  { id: 'budgets', label: 'Budgets', icon: BarChart3, group: 'Workspace' },
  { id: 'recurring', label: 'Recurring payments', icon: CalendarDays, group: 'Workspace' },
  { id: 'wealth', label: 'Assets & liabilities', icon: BriefcaseBusiness, group: 'Wealth' },
  { id: 'trading', label: 'Trading lab', icon: Activity, group: 'Intelligence' },
  { id: 'markets', label: 'Market journal', icon: LineChart, group: 'Intelligence' },
  { id: 'settings', label: 'Settings & data', icon: Settings, group: 'System' },
]
const currentMonth = todayISO().slice(0, 7)
const shiftMonth = (s: string, d: number) => {
  const [y, m] = s.split('-').map(Number)
  const x = new Date(y, m - 1 + d, 1)
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')
}
const navGroups: Text[] = ['Workspace', 'Wealth', 'Intelligence', 'System']
const I18nContext = createContext(createI18n('en'))

export default function App() {
  const [state, setState] = useState<WealthState>(() => loadState()),
    [recoveryAvailable] = useState(() => hasRecoverySnapshot()),
    [page, setPage] = useState<Page>('overview'),
    [month, setMonth] = useState(currentMonth),
    [mobile, setMobile] = useState(false),
    [notice, setNotice] = useState(''),
    [search, setSearch] = useState('')
  const locale = state.preferences.locale,
    i18n = useMemo(() => createI18n(locale), [locale]),
    { tr, label, fmt, percent, num, errorText } = i18n
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  useEffect(() => followTheme(state.preferences.theme), [state.preferences.theme])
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
      setNotice(tr('Storage unavailable or full. Export a backup immediately.'))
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
  const money = (minor: number) => fmt(minor, currency)
  const update = (patch: Partial<WealthState>) => setState(s => ({ ...s, ...patch }))
  const activeTitle = tr(nav.find(n => n.id === page)?.label ?? 'Overview')
  const save = (
    key: 'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring',
    value: Transaction | Asset | Liability | Budget | Trade | MarketNote | RecurringPayment,
  ) => {
    setState(s => ({ ...s, [key]: [value, ...(s[key] as (typeof value)[])] }) as WealthState)
    setModal(null)
    setNotice(tr('Record saved.'))
  }
  async function doBackup(file?: File) {
    if (!file) return
    try {
      const next = await importBackup(file)
      if (confirm(tr('Replace all current Wealth OS records with this backup? Export first if needed.'))) {
        setState(next)
        setNotice(tr('Backup imported.'))
      }
    } catch (e) {
      setNotice(errorText(e, 'Import failed.'))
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
          tr(
            'Import Reserve data and replace the current Wealth OS dataset? Export your current data first.',
          ),
        )
      ) {
        setState(next)
        setNotice(tr('Reserve backup imported. Review the imported records and totals.'))
      }
    } catch (e) {
      setNotice(errorText(e, 'Reserve import failed.'))
    } finally {
      if (reserveRef.current) reserveRef.current.value = ''
    }
  }
  async function doTransactionCsv(file?: File) {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error(tr('CSV exceeds 10 MB'))
      const rows = parseCsv(await file.text()),
        head = (rows.shift() ?? []).map(x => x.toLowerCase().trim())
      const ix = (k: string) => head.indexOf(k)
      for (const k of ['date', 'kind', 'amount', 'description'])
        if (ix(k) < 0)
          throw new Error(
            tr('Required headers: date,kind,amount,description. Optional: category,account,currency.'),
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
          throw new Error(tr('Invalid date or amount on CSV row {row}', { row: i + 2 }))
        if (
          !['income', 'expense', 'transfer'].includes(kind) ||
          !CURRENCIES.includes(c) ||
          !v('description').trim()
        )
          throw new Error(tr('Invalid kind, currency or description on CSV row {row}', { row: i + 2 }))
        if (toMinor(amount, c) <= 0)
          throw new Error(
            tr('Amount is below the smallest {currency} unit on CSV row {row}', { currency: c, row: i + 2 }),
          )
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
      if (!unique.length) throw new Error(tr('No new transactions to import (all rows were duplicates).'))
      if (
        confirm(tr('Import {count} new transactions? Duplicate rows were skipped.', { count: unique.length }))
      ) {
        update({ transactions: [...unique, ...state.transactions] })
        setNotice(tr('{count} transactions imported.', { count: unique.length }))
      }
    } catch (e) {
      setNotice(errorText(e, 'Transaction CSV import failed.'))
    } finally {
      if (txCsvRef.current) txCsvRef.current.value = ''
    }
  }
  async function doCsv(file?: File) {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error(tr('CSV exceeds 10 MB'))
      const rows = parseCsv(await file.text()),
        head = (rows.shift() ?? []).map(x => x.toLowerCase().trim())
      const ix = (k: string) => head.indexOf(k)
      for (const k of ['date', 'symbol', 'side', 'pnl'])
        if (ix(k) < 0)
          throw new Error(
            tr('Required CSV headers: date,symbol,side,pnl. Optional: strategy,fees,currency,environment.'),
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
          throw new Error(tr('Invalid date or amount on CSV row {row}', { row: i + 2 }))
        if (
          !['buy', 'sell'].includes(side) ||
          !CURRENCIES.includes(c) ||
          !['backtest', 'paper', 'live'].includes(env)
        )
          throw new Error(tr('Invalid side, currency or environment on CSV row {row}', { row: i + 2 }))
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
      if (!imported.length) throw new Error(tr('No trade rows found.'))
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
      if (!unique.length) throw new Error(tr('No new trades to import (all rows were duplicates).'))
      if (confirm(tr('Import {count} new trades? Duplicate rows were skipped.', { count: unique.length }))) {
        update({ trades: [...unique, ...state.trades] })
        setNotice(tr('{count} trades imported.', { count: unique.length }))
      }
    } catch (e) {
      setNotice(errorText(e, 'CSV import failed.'))
    } finally {
      if (csvRef.current) csvRef.current.value = ''
    }
  }
  const remove = (
    key: 'transactions' | 'assets' | 'liabilities' | 'budgets' | 'trades' | 'marketNotes' | 'recurring',
    id: string,
  ) => {
    if (confirm(tr('Delete this record?')))
      update({ [key]: state[key].filter((x: { id: string }) => x.id !== id) } as Partial<WealthState>)
  }
  const shell = (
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
            <small>{tr('PERSONAL INTELLIGENCE')}</small>
          </div>
          <button className="icon mobile-close" onClick={() => setMobile(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="private-tag">
          <i /> {tr('Private workspace')} <LockKeyhole size={13} />
        </div>
        {navGroups.map(g => (
          <div className="nav-group" key={g}>
            <label>{tr(g)}</label>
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
                    {tr(n.label)}
                    {n.id === 'trading' && <small>{tr('LAB')}</small>}
                  </button>
                )
              })}
          </div>
        ))}
        <div className="side-bottom">
          <div>
            <ShieldCheck size={17} />
            <span>
              <b>{tr('Local-first storage')}</b>
              <small>{tr('No bank or broker connection')}</small>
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
              <i /> {tr('LOCAL DATA')}
            </small>
            <span>
              <CalendarDays size={14} />
              {new Date().toLocaleDateString(i18n.intlLocale, {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
            <button className="avatar" onClick={() => setPage('settings')}>
              {state.preferences.displayName.trim().slice(0, 1).toUpperCase() || 'W'}
            </button>
          </div>
        </header>
        <div className="page">
          <div className="page-title">
            <div>
              <small>{tr('PERSONAL WEALTH INTELLIGENCE')}</small>
              <h1>{activeTitle}</h1>
              <p>
                {page === 'overview'
                  ? tr('A clear view of your money, assets and financial activity.')
                  : page === 'trading'
                    ? tr('Measure system performance. Keep research separate from real capital.')
                    : page === 'markets'
                      ? tr('Record hypotheses and evidence, not signals.')
                      : tr('Manage your financial data with transparent records.')}
              </p>
            </div>
            <button className="btn ghost" onClick={() => exportBackup(state)}>
              <Download size={15} /> {tr('Export backup')}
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
                <small>{tr('Based only on records you enter.')}</small>
              </div>
              <div className="stats">
                <Stat
                  label={tr('Monthly income')}
                  value={money(summary.income)}
                  icon={ArrowDownLeft}
                  tone="green"
                />
                <Stat
                  label={tr('Monthly expenses')}
                  value={money(summary.expenses)}
                  icon={ArrowUpRight}
                  tone="orange"
                />
                <Stat
                  label={tr('Net worth')}
                  value={money(wealth.netWorth)}
                  icon={BriefcaseBusiness}
                  tone="violet"
                />
                <Stat
                  label={tr('Goal progress')}
                  value={percent(eligible / Math.max(1, state.goal.targetMinor))}
                  icon={Target}
                  tone="blue"
                />
              </div>
              {(wealth.staleAssetIds.length > 0 || wealth.futureValuationAssetIds.length > 0) && (
                <div className="hint warning" role="status">
                  <b>{tr('Asset valuations need attention.')}</b>{' '}
                  {wealth.staleAssetIds.length > 0 &&
                    tr('{count} valuation(s) are older than 30 days.', {
                      count: wealth.staleAssetIds.length,
                    }) + ' '}
                  {wealth.futureValuationAssetIds.length > 0 &&
                    tr('{count} valuation date(s) are in the future.', {
                      count: wealth.futureValuationAssetIds.length,
                    }) + ' '}
                  <button className="link-btn" onClick={() => setPage('wealth')}>
                    {tr('Review assets →')}
                  </button>
                </div>
              )}
              <section className="panel history-panel">
                <div className="head">
                  <div>
                    <h2>{tr('Net worth history')}</h2>
                    <small>{tr('Manual snapshots · {currency} only', { currency })}</small>
                  </div>
                  <button
                    className="btn ghost"
                    onClick={() => {
                      const snapshot = captureWealthHistory(state, currency, todayISO())
                      update({ wealthHistory: upsertWealthHistory(state.wealthHistory, snapshot) })
                      setNotice(tr('Net worth snapshot saved for {date}.', { date: snapshot.date }))
                    }}
                  >
                    <Plus size={14} /> {tr('Capture today')}
                  </button>
                </div>
                {chartPoints.length > 0 && (
                  <div className="history-chart-wrap">
                    <svg
                      className="history-chart"
                      viewBox="0 0 680 170"
                      role="img"
                      aria-label={tr('Net worth history in {currency}, {count} captured snapshots', {
                        currency,
                        count: chartPoints.length,
                      })}
                    >
                      <line x1="28" y1="138" x2="652" y2="138" stroke="var(--line-strong)" strokeWidth="1" />
                      <line x1="28" y1="82" x2="652" y2="82" stroke="var(--line)" strokeDasharray="4 5" />
                      <line x1="28" y1="26" x2="652" y2="26" stroke="var(--line)" strokeDasharray="4 5" />
                      {chartPoints.length > 1 && (
                        <path
                          d={historyPath}
                          fill="none"
                          stroke="var(--blue)"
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
                          fill="var(--blue)"
                          stroke="var(--panel)"
                          strokeWidth="2"
                        >
                          <title>
                            {point.date}: {fmt(point.netWorth, currency)}
                          </title>
                        </circle>
                      ))}
                    </svg>
                    <div className="history-chart-labels">
                      <small>{chartPoints[0].date}</small>
                      <small>
                        {chartPoints.length > 1
                          ? chartPoints[chartPoints.length - 1].date
                          : tr('One snapshot')}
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
                            {tr('Assets {assets} · Liabilities {liabilities}', {
                              assets: fmt(item.totalAssets, currency),
                              liabilities: fmt(item.totalLiabilities, currency),
                            })}
                          </small>
                        </div>
                        <strong>{fmt(item.netWorth, currency)}</strong>
                      </div>
                    ))
                ) : (
                  <Empty
                    title={tr('No historical snapshots yet')}
                    text={tr(
                      'Capture a snapshot after reviewing your asset and liability valuations. Past values are never reconstructed.',
                    )}
                  />
                )}
                <p className="safe-note">
                  {tr(
                    "Snapshots are point-in-time records of entered values. Capturing again on the same date replaces that date's snapshot.",
                  )}
                </p>
              </section>
              <div className="two-col">
                <section className="panel">
                  <Head
                    title={tr('2027 savings objective')}
                    sub={tr('Liquid savings only · no speculative returns')}
                  />
                  <div className="goal-number">
                    {fmt(eligible, state.goal.currency)}{' '}
                    <span>/ {fmt(state.goal.targetMinor, state.goal.currency)}</span>
                  </div>
                  <Progress value={eligible / state.goal.targetMinor} label={tr('Progress to target')} />
                  <div className="goal-meta">
                    <div>
                      <small>{tr('Still to save')}</small>
                      <b>{fmt(Math.max(0, state.goal.targetMinor - eligible), state.goal.currency)}</b>
                    </div>
                    <div>
                      <small>{tr('Monthly pace needed')}</small>
                      <b>{fmt(required, state.goal.currency)}</b>
                    </div>
                    <div>
                      <small>{tr('Deadline')}</small>
                      <b>{state.goal.deadline}</b>
                    </div>
                  </div>
                  <p className="safe-note">
                    <ShieldCheck size={14} />{' '}
                    {tr('Trading gains and unrealized market returns are excluded.')}
                  </p>
                </section>
                <section className="panel">
                  <Head title={tr('Monthly cash flow')} sub={tr('Income less expenses')} />
                  <div className="cash-number">{money(summary.net)}</div>
                  <Bar
                    label={tr('Income')}
                    value={summary.income}
                    display={money(summary.income)}
                    max={Math.max(summary.income, summary.expenses, 1)}
                    tone="green"
                  />
                  <Bar
                    label={tr('Expenses')}
                    value={summary.expenses}
                    display={money(summary.expenses)}
                    max={Math.max(summary.income, summary.expenses, 1)}
                    tone="orange"
                  />
                  <button className="link-btn" onClick={() => setPage('finance')}>
                    {tr('View transactions →')}
                  </button>
                </section>
              </div>
              <div className="two-col">
                <section className="panel">
                  <Head title={tr('Recent activity')} sub={tr('Transactions in {month}', { month })} />
                  {state.transactions.filter(t => t.date.startsWith(month)).slice(0, 5).length ? (
                    state.transactions
                      .filter(t => t.date.startsWith(month))
                      .slice(0, 5)
                      .map(t => (
                        <div className="list-row" key={t.id}>
                          <div>
                            <b>{t.description}</b>
                            <small>
                              {label(t.category)} · {t.date}
                            </small>
                          </div>
                          <strong
                            className={
                              t.kind === 'income' ? 'green-text' : t.kind === 'expense' ? 'orange-text' : ''
                            }
                          >
                            {t.kind === 'expense' ? '−' : ''}
                            {fmt(t.amountMinor, t.currency)}
                          </strong>
                        </div>
                      ))
                  ) : (
                    <Empty
                      title={tr('No activity recorded')}
                      text={tr('Add your first income or expense in Cash flow.')}
                    />
                  )}
                </section>
                <section className="panel">
                  <Head title={tr('Wealth allocation')} sub={tr('Manually recorded asset values')} />
                  {state.assets.length ? (
                    ASSET_CLASSES.map(c => {
                      const n = state.assets
                        .filter(a => a.assetClass === c && a.currency === currency)
                        .reduce((x, a) => x + a.marketValueMinor, 0)
                      return n > 0 ? (
                        <Bar
                          key={c}
                          label={label(c)}
                          value={n}
                          display={money(n)}
                          max={Math.max(assets, 1)}
                          tone="blue"
                        />
                      ) : null
                    })
                  ) : (
                    <Empty
                      title={tr('No assets tracked')}
                      text={tr('Add cash, savings or investment holdings.')}
                    />
                  )}
                  <button className="link-btn" onClick={() => setPage('wealth')}>
                    {tr('Open wealth →')}
                  </button>
                </section>
              </div>
              <div className="two-col">
                <Mini
                  title={tr('Trading performance')}
                  text={tr('{count} trades · net {amount}', {
                    count: trading.count,
                    amount: money(trading.net),
                  })}
                  onClick={() => setPage('trading')}
                />
                <Mini
                  title={tr('Privacy by design')}
                  text={tr('Your records remain in this browser profile.')}
                  onClick={() => setPage('settings')}
                />
              </div>
            </>
          )}
          {page === 'insights' && <InsightsPage state={state} />}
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
                    <FileUp size={14} /> {tr('Import CSV')}
                  </button>
                  <button className="btn primary" onClick={() => setModal('transaction')}>
                    <Plus size={15} /> {tr('Add transaction')}
                  </button>
                </div>
              </div>
              <div className="stats three">
                <Stat label={tr('Income')} value={money(summary.income)} icon={ArrowDownLeft} tone="green" />
                <Stat
                  label={tr('Expenses')}
                  value={money(summary.expenses)}
                  icon={ArrowUpRight}
                  tone="orange"
                />
                <Stat label={tr('Net cash flow')} value={money(summary.net)} icon={Wallet} tone="blue" />
              </div>
              <section className="panel">
                <div className="table-head">
                  <div>
                    <h2>{tr('Transactions')}</h2>
                    <small>
                      {tr('{count} records', {
                        count: state.transactions.filter(t => t.date.startsWith(month)).length,
                      })}
                    </small>
                  </div>
                  <input
                    className="search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={tr('Search description, category…')}
                  />
                </div>
                <Table
                  headers={[
                    tr('Date'),
                    tr('Description'),
                    tr('Category'),
                    tr('Account'),
                    tr('Type'),
                    tr('Amount'),
                    '',
                  ]}
                  rows={state.transactions
                    .filter(
                      t =>
                        t.date.startsWith(month) &&
                        (t.description + t.category + label(t.category) + t.account)
                          .toLowerCase()
                          .includes(search.toLowerCase()),
                    )
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(t => [
                      t.date,
                      t.description,
                      label(t.category),
                      label(t.account),
                      label(t.kind),
                      fmt(t.amountMinor, t.currency),
                      <button className="icon danger" onClick={() => remove('transactions', t.id)}>
                        <Trash2 size={14} />
                      </button>,
                    ])}
                />
              </section>
              <p className="hint">
                <ShieldCheck size={15} />{' '}
                {tr('Transfers are excluded from income and expense totals to avoid double counting.')}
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
                  <h2>{tr('Monthly spending limits')}</h2>
                  <small>{tr('Compare actual expenses with category budgets.')}</small>
                </div>
                <button className="btn primary" onClick={() => setModal('budget')}>
                  <Plus size={15} /> {tr('Create budget')}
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
                            <h3>{label(b.category)}</h3>
                          </div>
                          <button className="icon danger" onClick={() => remove('budgets', b.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <h2>
                          {fmt(spent, b.currency)}{' '}
                          <small>{tr('of {amount}', { amount: fmt(b.limitMinor, b.currency) })}</small>
                        </h2>
                        <Progress value={ratio} label={tr('{percent} used', { percent: percent(ratio) })} />
                        <small className={spent > b.limitMinor ? 'orange-text' : 'green-text'}>
                          {tr(spent > b.limitMinor ? '{amount} over' : '{amount} remaining', {
                            amount: fmt(Math.abs(b.limitMinor - spent), b.currency),
                          })}
                        </small>
                      </section>
                    )
                  })
                ) : (
                  <section className="panel">
                    <Empty
                      title={tr('No budgets yet')}
                      text={tr('Create a monthly category limit to monitor spending.')}
                    />
                    <button className="btn primary" onClick={() => setModal('budget')}>
                      {tr('Create first budget')}
                    </button>
                  </section>
                )}
              </div>
            </>
          )}
          {page === 'wealth' && (
            <>
              <div className="stats three">
                <Stat label={tr('Assets')} value={money(assets)} icon={TrendingUp} tone="green" />
                <Stat label={tr('Liabilities')} value={money(debts)} icon={TrendingDown} tone="orange" />
                <Stat
                  label={tr('Net worth')}
                  value={money(assets - debts)}
                  icon={BriefcaseBusiness}
                  tone="violet"
                />
              </div>
              <section className="panel">
                <Head title={tr('Assets')} sub={tr('Manual valuations · no live price feed')} />
                <button className="btn primary" onClick={() => setModal('asset')}>
                  <Plus size={15} /> {tr('Add asset')}
                </button>
                <Table
                  headers={[
                    tr('Asset'),
                    tr('Class'),
                    tr('Quantity'),
                    tr('Cost basis'),
                    tr('Market value'),
                    tr('Unrealized P/L'),
                    tr('Valuation'),
                    tr('Goal eligible'),
                    '',
                  ]}
                  rows={state.assets.map(a => [
                    a.name + ' ' + a.symbol,
                    label(a.assetClass),
                    num(a.quantity, 0, 20),
                    fmt(a.costBasisMinor, a.currency),
                    fmt(a.marketValueMinor, a.currency),
                    fmt(a.marketValueMinor - a.costBasisMinor, a.currency),
                    a.valuationDate,
                    a.includeInLiquidGoal ? tr('Yes') : tr('No'),
                    <button className="icon danger" onClick={() => remove('assets', a.id)}>
                      <Trash2 size={14} />
                    </button>,
                  ])}
                />
              </section>
              <section className="panel">
                <Head title={tr('Liabilities')} sub={tr('Outstanding balances, not monthly payments')} />
                <button className="btn ghost" onClick={() => setModal('liability')}>
                  <Plus size={15} /> {tr('Add liability')}
                </button>
                <Table
                  headers={[tr('Liability'), tr('Balance'), tr('Updated'), '']}
                  rows={state.liabilities.map(l => [
                    l.name,
                    fmt(l.balanceMinor, l.currency),
                    l.updatedAt,
                    <button className="icon danger" onClick={() => remove('liabilities', l.id)}>
                      <Trash2 size={14} />
                    </button>,
                  ])}
                />
              </section>
              <p className="hint">
                {tr('Currencies are not converted or combined. Asset values are manual and may be stale.')}
              </p>
            </>
          )}
          {page === 'trading' && (
            <>
              <div className="lab">
                <Activity size={20} />
                <div>
                  <b>{tr('Research & validation environment')}</b>
                  <small>{tr('Analytics only. No broker connection or order execution.')}</small>
                </div>
                <span>{tr('READ ONLY')}</span>
              </div>
              <div className="stats">
                <Stat
                  label={tr('Trades recorded')}
                  value={String(trading.count)}
                  icon={Activity}
                  tone="blue"
                />
                <Stat label={tr('Win rate')} value={percent(trading.winRate, 1)} icon={Target} tone="green" />
                <Stat
                  label={tr('Net P/L after fees')}
                  value={money(trading.net)}
                  icon={Wallet}
                  tone="violet"
                />
                <Stat
                  label={tr('Profit factor')}
                  value={trading.profitFactor === null ? '∞*' : num(trading.profitFactor, 2)}
                  icon={BarChart3}
                  tone="orange"
                />
              </div>
              <RiskCalculator currency={currency} />
              <div className="two-col">
                <section className="panel">
                  <Head
                    title={tr('Cumulative P/L')}
                    sub={tr('Imported trade results, not account balance')}
                  />
                  <Equity trades={state.trades.filter(t => t.currency === currency)} />
                </section>
                <section className="panel">
                  <Head
                    title={tr('Performance metrics')}
                    sub={tr('Based on closed trades and recorded fees')}
                  />
                  <Metric label={tr('Gross profit')} value={money(trading.grossProfit)} />
                  <Metric label={tr('Gross loss')} value={money(trading.grossLoss)} />
                  <Metric label={tr('Expectancy / trade')} value={money(trading.expectancy)} />
                  <Metric label={tr('Average win')} value={money(trading.averageWin)} />
                  <Metric label={tr('Average loss')} value={money(trading.averageLoss)} />
                  <Metric
                    label={tr('Max observed drawdown')}
                    value={money(
                      Math.max(
                        0,
                        ...equityCurve(state.trades.filter(t => t.currency === currency)).map(
                          p => p.drawdown,
                        ),
                      ),
                    )}
                  />
                  <Metric label={tr('Wins / losses')} value={trading.wins + ' / ' + trading.losses} />
                </section>
              </div>
              <section className="panel">
                <Head title={tr('Strategy breakdown')} sub={tr('Grouped by strategy')} />
                <Table
                  headers={[tr('Strategy'), tr('Trades'), tr('Win rate'), tr('Net P/L')]}
                  rows={groupByStrategy(state.trades.filter(t => t.currency === currency)).map(s => [
                    label(s.strategy),
                    String(s.count),
                    percent(s.winRate, 1),
                    fmt(s.net, currency),
                  ])}
                />
              </section>
              <section className="panel">
                <div className="section-title">
                  <div>
                    <h2>{tr('Trade journal')}</h2>
                    <small>{tr('Backtest, paper and live results are labelled separately.')}</small>
                  </div>
                  <div className="actions">
                    <button className="btn ghost" onClick={() => csvRef.current?.click()}>
                      <FileUp size={14} /> {tr('Import CSV')}
                    </button>
                    <button className="btn primary" onClick={() => setModal('trade')}>
                      <Plus size={14} /> {tr('Add trade')}
                    </button>
                  </div>
                </div>
                <Table
                  headers={[
                    tr('Date'),
                    tr('Symbol'),
                    tr('Strategy'),
                    tr('Side'),
                    tr('Environment'),
                    tr('Net P/L'),
                    '',
                  ]}
                  rows={state.trades
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map(t => [
                      t.date,
                      t.symbol,
                      label(t.strategy),
                      label(t.side),
                      label(t.environment),
                      fmt(t.pnlMinor - t.feesMinor, t.currency),
                      <button className="icon danger" onClick={() => remove('trades', t.id)}>
                        <Trash2 size={14} />
                      </button>,
                    ])}
                />
              </section>
              <p className="hint warning">
                {tr(
                  'Past performance does not predict future results. Backtests can be overfit. Do not use win rate or profit factor alone as proof of a durable edge.',
                )}
              </p>
            </>
          )}
          {page === 'markets' && (
            <>
              <section className="panel">
                <div className="section-title">
                  <div>
                    <h2>{tr('Market hypotheses')}</h2>
                    <small>{tr('No live prices, news feed, calendar or signals are connected.')}</small>
                  </div>
                  <button className="btn primary" onClick={() => setModal('note')}>
                    <Plus size={15} /> {tr('New note')}
                  </button>
                </div>
                <div className="note-grid">
                  {state.marketNotes.map(n => (
                    <article className="note" key={n.id}>
                      <div>
                        <b>{n.symbol}</b>
                        <span className={'bias ' + n.bias}>{label(n.bias)}</span>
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
                    title={tr('Your market journal is empty')}
                    text={tr('Record a hypothesis, evidence, source and invalidation condition.')}
                  />
                )}
              </section>
              <p className="hint">
                {tr(
                  'Record provider, timestamp and timezone in each note. This journal does not imply live market data.',
                )}
              </p>
            </>
          )}
          {page === 'settings' && (
            <>
              <section className="panel">
                <Head title={tr('Preferences')} sub={tr('Local workspace settings')} />
                <div className="form-grid">
                  <Field label={tr('Display name')}>
                    <input
                      maxLength={60}
                      value={state.preferences.displayName}
                      onChange={e =>
                        update({ preferences: { ...state.preferences, displayName: e.target.value } })
                      }
                    />
                  </Field>
                  <Field label={tr('Primary currency')}>
                    <CurrencySelect
                      value={currency}
                      locale={state.preferences.locale}
                      onChange={c => update({ preferences: { ...state.preferences, currency: c } })}
                    />
                  </Field>
                  <Field label={tr('Language')}>
                    <select
                      value={state.preferences.locale}
                      onChange={e =>
                        update({
                          preferences: { ...state.preferences, locale: e.target.value as Locale },
                        })
                      }
                    >
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                    </select>
                  </Field>
                  <Field label={tr('Appearance')}>
                    <select
                      value={state.preferences.theme}
                      onChange={e =>
                        update({
                          preferences: { ...state.preferences, theme: e.target.value as ThemePreference },
                        })
                      }
                    >
                      <option value="system">{tr('System')}</option>
                      <option value="light">{tr('Light')}</option>
                      <option value="dark">{tr('Dark')}</option>
                    </select>
                  </Field>
                </div>
              </section>
              <section className="panel">
                <Head title={tr('Savings objective')} sub={tr('Planning target, not a forecast')} />
                <div className="form-grid">
                  <Field label={tr('Goal currency (amounts are not converted)')}>
                    <CurrencySelect
                      value={state.goal.currency}
                      locale={state.preferences.locale}
                      onChange={c =>
                        update({
                          goal: {
                            ...state.goal,
                            currency: c,
                            targetMinor: toMinor(fromMinor(state.goal.targetMinor, state.goal.currency), c),
                            startingMinor: toMinor(
                              fromMinor(state.goal.startingMinor, state.goal.currency),
                              c,
                            ),
                          },
                        })
                      }
                    />
                  </Field>
                  <Field label={tr('Target amount')}>
                    <input
                      type="number"
                      min="0"
                      step={minorStep(state.goal.currency)}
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
                  <Field label={tr('Starting liquid savings')}>
                    <input
                      type="number"
                      min="0"
                      step={minorStep(state.goal.currency)}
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
                  <Field label={tr('Deadline')}>
                    <input
                      type="date"
                      value={state.goal.deadline}
                      onChange={e => update({ goal: { ...state.goal, deadline: e.target.value } })}
                    />
                  </Field>
                </div>
              </section>
              <section className="panel">
                <Head title={tr('Backup & portability')} sub={tr('Stored in this browser profile')} />
                <div className="actions">
                  <button className="btn primary" onClick={() => exportBackup(state)}>
                    <Download size={15} /> {tr('Export JSON backup')}
                  </button>
                  <button className="btn ghost" onClick={() => backupRef.current?.click()}>
                    <FileUp size={15} /> {tr('Import Wealth OS backup')}
                  </button>
                  <button className="btn ghost" onClick={() => reserveRef.current?.click()}>
                    <FileUp size={15} /> {tr('Import Reserve backup')}
                  </button>
                  <button className="btn ghost" onClick={() => setEncryptedMode('export')}>
                    <LockKeyhole size={15} /> {tr('Export encrypted backup')}
                  </button>
                  <button className="btn ghost" onClick={() => setEncryptedMode('import')}>
                    <LockKeyhole size={15} /> {tr('Import encrypted backup')}
                  </button>
                  {recoveryAvailable && (
                    <button className="btn ghost" onClick={() => exportRecoverySnapshot()}>
                      <Download size={15} /> {tr('Download preserved recovery data')}
                    </button>
                  )}
                </div>
                <small className="muted">
                  {tr(
                    'Backups contain sensitive data. Store them encrypted. Import replaces the current dataset after confirmation.',
                  )}
                </small>
              </section>
              <section className="panel">
                <Head title={tr('Privacy & security')} sub={tr('Local-first by design')} />
                <div className="security-grid">
                  <p>
                    <ShieldCheck /> <b>{tr('No bank credentials')}</b>
                    <small>{tr('No online banking passwords are requested.')}</small>
                  </p>
                  <p>
                    <LockKeyhole /> <b>{tr('No broker connection')}</b>
                    <small>{tr('No broker APIs or live orders.')}</small>
                  </p>
                  <p>
                    <Download /> <b>{tr('Back up regularly')}</b>
                    <small>{tr('Browser storage can be cleared.')}</small>
                  </p>
                  <p>
                    <Activity /> <b>{tr('No remote sync')}</b>
                    <small>{tr('Records stay in this browser.')}</small>
                  </p>
                </div>
              </section>
              <section className="panel danger-panel">
                <Head title={tr('Danger zone')} sub={tr('This action cannot be undone')} />
                <button
                  className="btn danger-btn"
                  onClick={() => {
                    if (confirm(tr('Permanently delete all local Wealth OS data? Export a backup first.'))) {
                      localStorage.removeItem('wealth-os:v1')
                      location.reload()
                    }
                  }}
                >
                  <Trash2 size={15} /> {tr('Delete all local data')}
                </button>
              </section>
            </>
          )}
        </div>
        <footer>
          {tr('WEALTH OS · LOCAL-FIRST FINANCIAL WORKSPACE')}{' '}
          <span>{tr('Educational analytics · Not investment advice')}</span>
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
            setNotice(tr('Encrypted backup downloaded. Keep the password safe; it cannot be recovered.'))
            setEncryptedMode(null)
          }}
          onImport={async (file, password) => {
            const next = await decryptBackup(file, password)
            if (
              confirm(
                tr(
                  'Replace the current Wealth OS dataset with this encrypted backup? Export your current data first.',
                ),
              )
            ) {
              setState(next)
              setNotice(tr('Encrypted backup imported.'))
              setEncryptedMode(null)
            }
          }}
        />
      )}
    </div>
  )
  return <I18nContext value={i18n}>{shell}</I18nContext>
}
function RiskCalculator({ currency }: { currency: Currency }) {
  const { tr, fmt, num } = use(I18nContext)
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
      <Head title={tr('Position sizing calculator')} sub={tr('Manual risk estimate · no order execution')} />
      <div className="form-grid">
        <Field label={tr('Account equity') + ' (' + currency + ')'}>
          <input
            type="number"
            min="0.01"
            step="any"
            value={balance}
            onChange={e => setBalance(e.target.value)}
            placeholder={tr('Account equity')}
          />
        </Field>
        <Field label={tr('Risk per trade (%)')}>
          <input
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            value={riskPercent}
            onChange={e => setRiskPercent(e.target.value)}
          />
        </Field>
        <Field label={tr('Stop distance (price units)')}>
          <input
            type="number"
            min="0.00000001"
            step="any"
            value={stopDistance}
            onChange={e => setStopDistance(e.target.value)}
            placeholder={tr('e.g. 0.0020')}
          />
        </Field>
        <Field label={tr('Value per 1 price unit / 1 position unit') + ' (' + currency + ')'}>
          <input
            type="number"
            min="0.00000001"
            step="any"
            value={valuePerUnit}
            onChange={e => setValuePerUnit(e.target.value)}
            placeholder={tr('Enter contract-specific value')}
          />
        </Field>
      </div>
      {result ? (
        <div className="risk-results">
          <div>
            <small>{tr('Planned loss at stop')}</small>
            <b>{fmt(toMinor(result.riskAmount, currency), currency)}</b>
          </div>
          <div>
            <small>{tr('Loss per position unit')}</small>
            <b>{fmt(toMinor(result.lossPerUnit, currency), currency)}</b>
          </div>
          <div>
            <small>{tr('Estimated position size')}</small>
            <b>{tr('{size} units', { size: num(result.positionSize, 4) })}</b>
          </div>
        </div>
      ) : (
        <p className="muted small">
          {tr(
            'Enter positive values for all fields. The calculator does not fetch contract specifications or pip values.',
          )}
        </p>
      )}
      <p className="hint warning">
        {tr(
          'Estimates exclude spread, commissions, slippage, gaps and execution differences. Actual losses can exceed the planned amount. Verify contract specifications with your broker.',
        )}
      </p>
    </section>
  )
}
function InsightsPage({ state }: { state: WealthState }) {
  const { tr, label, fmt, percent } = use(I18nContext)
  const report = buildFinancialInsights(state, state.preferences.currency)
  return (
    <div className="page-content">
      <div className="lab">
        <Sparkles size={20} />
        <div>
          <b>{tr('Deterministic financial insights')}</b>
          <small>
            {tr('Rule-based summaries from your records. No AI provider or external data is connected.')}
          </small>
        </div>
        <span>{tr('DATA ONLY')}</span>
      </div>
      <div className="stats three">
        <Stat
          label={tr('Average monthly expenses')}
          value={fmt(report.averageMonthlyExpenses, state.preferences.currency)}
          icon={TrendingDown}
          tone="orange"
        />
        <Stat
          label={tr('Recurring monthly run-rate')}
          value={fmt(report.recurringMonthly, state.preferences.currency)}
          icon={CalendarDays}
          tone="violet"
        />
        <Stat
          label={tr('Average savings rate')}
          value={percent(report.averageSavingsRate, 1)}
          icon={Target}
          tone="green"
        />
      </div>
      <div className="two-col">
        <section className="panel">
          <Head title={tr('Six-month cash flow')} sub={tr('Recorded income and expenses only')} />
          {report.history.length ? (
            report.history.map(x => (
              <div className="history-row" key={x.month}>
                <div>
                  <b>{x.month}</b>
                  <small>{tr('{amount} net', { amount: fmt(x.net, state.preferences.currency) })}</small>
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
            <Empty
              title={tr('No financial history')}
              text={tr('Add transactions to generate cash-flow insights.')}
            />
          )}
        </section>
        <section className="panel">
          <Head title={tr('Top spending categories')} sub={tr('Current month · recorded expenses')} />
          {report.categories.length ? (
            report.categories.map(x => (
              <div className="bar-row" key={x.category}>
                <small>{label(x.category)}</small>
                <i>
                  <span
                    className="orange"
                    style={{ width: Math.max(0, (x.amount / report.maxCategory) * 100) + '%' }}
                  />
                </i>
                <b>{fmt(x.amount, state.preferences.currency)}</b>
              </div>
            ))
          ) : (
            <Empty
              title={tr('No category data')}
              text={tr('Expense categories will appear when you record transactions.')}
            />
          )}
        </section>
      </div>
      <section className="panel">
        <Head title={tr('Observations & actions')} sub={tr('Transparent rules, not predictions')} />
        {report.observations.length ? (
          report.observations.map((x, i) => (
            <div className="insight-row" key={i}>
              <Sparkles size={16} />
              <span>{x}</span>
            </div>
          ))
        ) : (
          <Empty
            title={tr('Nothing to flag')}
            text={tr('There is not enough recorded data to generate observations yet.')}
          />
        )}
      </section>
      <p className="hint">
        {tr(
          'Insights are descriptive, not financial advice. Missing transactions, manual valuations and unrecorded accounts can materially change the picture.',
        )}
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
  const { tr, label, fmt } = use(I18nContext)
  const active = state.recurring.filter(x => x.active && x.currency === state.preferences.currency)
  const monthly = active.reduce((n, x) => n + monthlyEquivalentMinor(x), 0)
  const annual = active.reduce((n, x) => n + Math.round((x.amountMinor * 12) / x.intervalMonths), 0)
  const frequency = (n: number) =>
    n === 1
      ? tr('Monthly')
      : n === 2
        ? tr('Every 2 months')
        : n === 3
          ? tr('Quarterly')
          : n === 6
            ? tr('Every 6 months')
            : tr('Yearly')
  return (
    <div className="page-content">
      <div className="stats three">
        <Stat label={tr('Active payments')} value={String(active.length)} icon={CalendarDays} tone="blue" />
        <Stat
          label={tr('Monthly equivalent')}
          value={fmt(monthly, state.preferences.currency)}
          icon={Wallet}
          tone="violet"
        />
        <Stat
          label={tr('Annual run-rate')}
          value={fmt(annual, state.preferences.currency)}
          icon={BarChart3}
          tone="orange"
        />
      </div>
      <section className="panel">
        <div className="section-title">
          <div>
            <h2>{tr('Recurring bills & subscriptions')}</h2>
            <small>{tr('Planned commitments, separate from posted transactions.')}</small>
          </div>
          <button className="btn primary" onClick={onAdd}>
            <Plus size={15} /> {tr('Add recurring item')}
          </button>
        </div>
        <Table
          headers={[
            tr('Name'),
            tr('Category'),
            tr('Frequency'),
            tr('Amount'),
            tr('Monthly equivalent'),
            tr('Next due'),
            tr('Status'),
            '',
          ]}
          rows={state.recurring
            .slice()
            .sort((a, b) => a.nextDue.localeCompare(b.nextDue))
            .map(x => [
              x.name,
              label(x.category),
              frequency(x.intervalMonths),
              fmt(x.amountMinor, x.currency),
              fmt(monthlyEquivalentMinor(x), x.currency),
              x.nextDue,
              x.active ? tr('Active') : tr('Paused'),
              <>
                <button className="text-btn" onClick={() => onToggle(x.id)}>
                  {x.active ? tr('Pause') : tr('Resume')}
                </button>
                <button className="icon danger" onClick={() => onDelete(x.id)}>
                  <Trash2 size={14} />
                </button>
              </>,
            ])}
        />
      </section>
      <p className="hint">
        {tr(
          'Recurring items are planning records only. They do not automatically create expenses or change cash balances. Update next due dates after each payment.',
        )}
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
  const { percent } = use(I18nContext)
  return (
    <div className="progress">
      <div>
        <small>{label}</small>
        <b>{percent(Math.max(0, Math.min(1, value)))}</b>
      </div>
      <i>
        <span style={{ width: Math.max(0, Math.min(1, value)) * 100 + '%' }} />
      </i>
    </div>
  )
}
function CurrencySelect({
  value,
  locale,
  onChange,
}: {
  value: Currency
  locale: string
  onChange: (currency: Currency) => void
}) {
  const names = new Intl.DisplayNames(locale, { type: 'currency' })
  return (
    <select value={value} onChange={e => onChange(e.target.value as Currency)}>
      {CURRENCIES.map(c => (
        <option key={c} value={c}>
          {c} · {names.of(c)}
        </option>
      ))}
    </select>
  )
}
function Bar({
  label,
  value,
  display,
  max,
  tone,
}: {
  label: string
  value: number
  display: string
  max: number
  tone: string
}) {
  return (
    <div className="bar-row">
      <small>{label}</small>
      <i>
        <span className={tone} style={{ width: Math.min(100, (value / max) * 100) + '%' }} />
      </i>
      <b>{display}</b>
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
  const { tr } = use(I18nContext)
  const data = equityCurve(trades)
  if (!data.length)
    return <Empty title={tr('No trade history')} text={tr('Import a CSV or add a closed trade.')} />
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
      aria-label={tr('Cumulative profit and loss')}
    >
      <polyline points={pts} fill="none" stroke="var(--blue)" strokeWidth="3" />
    </svg>
  )
}
function Table({ headers, rows }: { headers: string[]; rows: (string | ReactNode)[][] }) {
  const { tr } = use(I18nContext)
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
    <Empty title={tr('Nothing here yet')} text={tr('Add your first record to get started.')} />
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
  const { tr, label } = use(I18nContext)
  const [date, setDate] = useState(todayISO()),
    [name, setName] = useState(''),
    [symbol, setSymbol] = useState(''),
    [category, setCategory] = useState(CATEGORIES[0]),
    [amount, setAmount] = useState(''),
    [second, setSecond] = useState(''),
    [kind, setKind] = useState('expense'),
    [account, setAccount] = useState<string>(() => tr('Main account')),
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
    transaction: tr('Add transaction'),
    asset: tr('Add asset'),
    liability: tr('Add liability'),
    budget: tr('Create monthly budget'),
    trade: tr('Record closed trade'),
    note: tr('New market hypothesis'),
    recurring: tr('Add recurring payment'),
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
              <Field label={tr('Type')}>
                <select value={kind} onChange={e => setKind(e.target.value)}>
                  <option value="expense">{tr('Expense')}</option>
                  <option value="income">{tr('Income')}</option>
                  <option value="transfer">{tr('Transfer')}</option>
                </select>
              </Field>
              <Field label={tr('Date')}>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </Field>
              <Field label={tr('Amount') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min={minorStep(currency)}
                  step={minorStep(currency)}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={tr('Category')}>
                <select value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {label(c)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr('Description')}>
                <input value={name} onChange={e => setName(e.target.value)} maxLength={120} required />
              </Field>
              <Field label={tr('Account')}>
                <input value={account} onChange={e => setAccount(e.target.value)} />
              </Field>
            </>
          )}
          {type === 'asset' && (
            <>
              <Field label={tr('Asset name')}>
                <input value={name} onChange={e => setName(e.target.value)} required />
              </Field>
              <Field label={tr('Symbol')}>
                <input value={symbol} onChange={e => setSymbol(e.target.value)} />
              </Field>
              <Field label={tr('Asset class')}>
                <select value={assetClass} onChange={e => setAssetClass(e.target.value as AssetClass)}>
                  {ASSET_CLASSES.map(c => (
                    <option key={c} value={c}>
                      {label(c)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr('Quantity')}>
                <input
                  type="number"
                  min="0.00000001"
                  step="any"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                />
              </Field>
              <Field label={tr('Current value') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step={minorStep(currency)}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={tr('Cost basis') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step={minorStep(currency)}
                  value={second}
                  onChange={e => setSecond(e.target.value)}
                  required
                />
              </Field>
              <Field label={tr('Valuation date')}>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </Field>
              <label className="check">
                <input type="checkbox" checked={eligible} onChange={e => setEligible(e.target.checked)} />{' '}
                {tr('Include as liquid goal savings (cash / eligible savings only)')}
              </label>
            </>
          )}
          {type === 'liability' && (
            <>
              <Field label={tr('Liability name')}>
                <input value={name} onChange={e => setName(e.target.value)} required />
              </Field>
              <Field label={tr('Outstanding balance') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step={minorStep(currency)}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={tr('Updated date')}>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </Field>
            </>
          )}
          {type === 'budget' && (
            <>
              <Field label={tr('Month')}>
                <input
                  type="month"
                  value={date.slice(0, 7)}
                  onChange={e => setDate(e.target.value + '-01')}
                />
              </Field>
              <Field label={tr('Category')}>
                <select value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {label(c)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr('Limit') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min={minorStep(currency)}
                  step={minorStep(currency)}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
            </>
          )}
          {type === 'trade' && (
            <>
              <Field label={tr('Date')}>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </Field>
              <Field label={tr('Symbol')}>
                <input value={symbol} onChange={e => setSymbol(e.target.value)} required />
              </Field>
              <Field label={tr('Strategy')}>
                <input value={strategy} onChange={e => setStrategy(e.target.value)} />
              </Field>
              <Field label={tr('Side')}>
                <select value={side} onChange={e => setSide(e.target.value as Trade['side'])}>
                  <option value="buy">{tr('Buy')}</option>
                  <option value="sell">{tr('Sell')}</option>
                </select>
              </Field>
              <Field label={tr('Gross P/L') + ' (' + currency + ')'}>
                <input
                  type="number"
                  step={minorStep(currency)}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={tr('Fees') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min="0"
                  step={minorStep(currency)}
                  value={second}
                  onChange={e => setSecond(e.target.value)}
                />
              </Field>
              <Field label={tr('Environment')}>
                <select
                  value={environment}
                  onChange={e => setEnvironment(e.target.value as Trade['environment'])}
                >
                  <option value="backtest">{tr('Backtest')}</option>
                  <option value="paper">{tr('Paper')}</option>
                  <option value="live">{tr('Live')}</option>
                </select>
              </Field>
            </>
          )}
          {type === 'recurring' && (
            <>
              <Field label={tr('Payment or subscription name')}>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  maxLength={80}
                  placeholder={tr('Rent, internet, cloud hosting…')}
                />
              </Field>
              <Field label={tr('Amount per occurrence') + ' (' + currency + ')'}>
                <input
                  type="number"
                  min={minorStep(currency)}
                  step={minorStep(currency)}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </Field>
              <Field label={tr('Category')}>
                <select value={category} onChange={e => setCategory(e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {label(c)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr('Billing frequency')}>
                <select value={intervalMonths} onChange={e => setIntervalMonths(Number(e.target.value))}>
                  <option value={1}>{tr('Monthly')}</option>
                  <option value={2}>{tr('Every 2 months')}</option>
                  <option value={3}>{tr('Quarterly')}</option>
                  <option value={6}>{tr('Every 6 months')}</option>
                  <option value={12}>{tr('Yearly')}</option>
                </select>
              </Field>
              <Field label={tr('Next due date')}>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </Field>
            </>
          )}
          {type === 'note' && (
            <>
              <Field label={tr('Instrument')}>
                <input value={symbol} onChange={e => setSymbol(e.target.value)} required />
              </Field>
              <Field label={tr('Bias')}>
                <select value={bias} onChange={e => setBias(e.target.value as MarketNote['bias'])}>
                  <option value="neutral">{tr('Neutral')}</option>
                  <option value="bullish">{tr('Bullish')}</option>
                  <option value="bearish">{tr('Bearish')}</option>
                </select>
              </Field>
              <Field label={tr('Time horizon')}>
                <select value={horizon} onChange={e => setHorizon(e.target.value)}>
                  {['15m', '1H', '4H', '1D', '1W', '1M'].map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label={tr('Thesis, evidence and source')}>
                <textarea
                  rows={5}
                  maxLength={1200}
                  value={thesis}
                  onChange={e => setThesis(e.target.value)}
                  required
                  placeholder={tr('What supports it? What invalidates it? Record source and timestamp.')}
                />
              </Field>
            </>
          )}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={close}>
            {tr('Cancel')}
          </button>
          <button type="submit" className="btn primary">
            {tr('Save record')}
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
  const { tr, errorText } = use(I18nContext)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 12) {
      setError(tr('Use at least 12 characters for the backup password.'))
      return
    }
    if (mode === 'export' && password !== confirmation) {
      setError(tr('The password confirmation does not match.'))
      return
    }
    if (mode === 'import' && !file) {
      setError(tr('Choose an encrypted backup file.'))
      return
    }
    setBusy(true)
    try {
      if (mode === 'export') await onExport(password)
      else if (file) await onImport(file, password)
    } catch (reason) {
      setError(errorText(reason, 'Encrypted backup operation failed.'))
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
          <h2>{mode === 'export' ? tr('Create encrypted backup') : tr('Restore encrypted backup')}</h2>
          <button type="button" className="icon" onClick={onClose} disabled={busy}>
            <X size={17} />
          </button>
        </div>
        <div className="modal-body">
          {mode === 'import' && (
            <Field label={tr('Encrypted backup file')}>
              <input
                type="file"
                accept=".json,.wos.json,application/json"
                onChange={event => setFile(event.target.files?.[0] ?? null)}
                required
              />
            </Field>
          )}
          <Field label={tr('Backup password')}>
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
            <Field label={tr('Confirm password')}>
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
            {tr(
              'AES-256-GCM encryption with PBKDF2 key derivation. The password is never stored. If you lose it, this backup cannot be decrypted.',
            )}
          </p>
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>
            {tr('Cancel')}
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? tr('Working…') : mode === 'export' ? tr('Encrypt & export') : tr('Decrypt & restore')}
          </button>
        </div>
      </form>
    </div>
  )
}
