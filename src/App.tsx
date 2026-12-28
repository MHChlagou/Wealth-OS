import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { addMonths } from './calendar'
import { guessCategory, parseQuickEntry } from './categorize'
import { readTradeCsv } from './csv-import'
import { EncryptedBackupDialog } from './dialogs/encrypted-backup'
import { RecordDialog, type RecordRequest } from './dialogs/record'
import { StatementDialog } from './dialogs/statement'
import { makeId, STORAGE_KEY, todayISO, validateState, type Transaction, type WealthState } from './domain'
import { createI18n, type Text } from './i18n'
import { I18nContext } from './i18n-context'
import type { Page } from './navigation'
import { hasRecords, keepStorage, needsBackup } from './persistence'
import { applyPlan, type PlanAnswers } from './plan'
import type { OpenRecord, RemoveRecord, SaveRecord } from './records'
import { sampleState } from './sample'
import { withBudget } from './schedule'
import { Account } from './screens/account'
import { Budgets } from './screens/budgets'
import { CashFlow } from './screens/cash-flow'
import { Insights } from './screens/insights'
import { Markets } from './screens/markets'
import { Recurring } from './screens/recurring'
import { Review } from './screens/review'
import { SettingsScreen, type BackupActions } from './screens/settings'
import { Start } from './screens/start'
import { Today } from './screens/today'
import { Trading } from './screens/trading'
import { Wealth } from './screens/wealth'
import { drawShareCard, sharePicture } from './share-card'
import { Shell } from './shell'
import { readStatement, type Statement } from './statement-import'
import {
  decryptBackup,
  exportBackup,
  exportEncryptedBackup,
  exportRecoverySnapshot,
  hasRecoverySnapshot,
  importBackup,
  importReserveBackup,
  loadState,
  saveState,
} from './storage'
import { followTheme } from './theme'
import { withViewTransition } from './transitions'
import { ChartReveal } from './ui/chart-reveal'
import { useConfirm } from './ui/confirm'
import { Toast, type Notice } from './ui/overlay'
import { hasPlan } from './weekly'
import { buildWealthSnapshot, captureWealthHistory, upsertWealthHistory } from './wealth'

const NOTICE_MS = 4500
/** Long enough to read the message and change one's mind. */
const UNDO_MS = 9000
/** The content stays while the dialog closes. A new key gives every opening an empty form. */
type Opened<Kind> = { kind: Kind; key: number; open: boolean }
function useOpened<Kind>(initial: Kind) {
  const [dialog, setDialog] = useState<Opened<Kind>>({ kind: initial, key: 0, open: false })
  return {
    ...dialog,
    show: (kind: Kind) => setDialog(({ key }) => ({ kind, key: key + 1, open: true })),
    hide: () => setDialog(current => ({ ...current, open: false })),
  }
}

export default function App() {
  const [saved, setSaved] = useState<WealthState>(() => loadState())
  /** Invented data shown instead of the saved data. It is never written to storage. */
  const [example, setExample] = useState<WealthState | null>(null)
  const state = example ?? saved
  const [hasRecovery] = useState(() => hasRecoverySnapshot())
  const [page, setPage] = useState<Page>(() =>
    !hasRecords(saved) && !saved.plan.startedOn ? 'start' : 'overview',
  )
  const [month, setMonth] = useState(() => todayISO(state.preferences.timezone).slice(0, 7))
  const [notice, setNotice] = useState<Notice | null>(null)
  const recordDialog = useOpened<RecordRequest>({ type: 'transaction' })
  const statementDialog = useOpened<Statement>({ rows: [], unread: [] })
  const encryptedDialog = useOpened<'export' | 'import'>('export')
  const { confirm, confirmDialog } = useConfirm()
  const { locale, currency, displayName, timezone, hideAmounts, tradingLab } = state.preferences
  const today = todayISO(timezone)
  const i18n = useMemo(() => createI18n(locale, hideAmounts), [locale, hideAmounts])
  const { tr, errorText } = i18n
  const initial = displayName.trim().slice(0, 1).toUpperCase() || 'W'

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  useEffect(() => followTheme(state.preferences.theme), [state.preferences.theme])
  useEffect(() => {
    try {
      saveState(saved)
    } catch {
      setNotice({ text: tr('Storage unavailable or full. Export a backup immediately.') })
    }
  }, [saved])
  useEffect(() => {
    if (needsBackup(saved, today))
      setNotice({ text: tr('No copy of your data for a month. Save one in Settings.') })
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), notice.undo ? UNDO_MS : NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    // The back button of a phone returns to the page before, not out of the app.
    const onPop = (event: PopStateEvent) => {
      const previous = (event.state as { page?: Page } | null)?.page
      if (previous === 'start') endExample()
      setPage(previous ?? 'overview')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /** The questions are always about the user's own data. An undo from the example would bring it back. */
  const endExample = () => {
    setExample(null)
    setNotice(null)
  }
  const setState = (next: WealthState) => (example ? setExample(next) : setSaved(next))
  /** Refuses data that would fail validation at the next start, because the app would then open empty. */
  const commit = (next: WealthState) => {
    try {
      setState(validateState(next))
      // An undo only knows the data as it was before its own change.
      setNotice(null)
      return true
    } catch {
      setNotice({ text: tr('That value cannot be saved. Check the amounts and dates.') })
      return false
    }
  }
  const update = (patch: Partial<WealthState>) => commit({ ...state, ...patch })
  /** Saves a change that a press on Undo takes back. */
  const change = (patch: Partial<WealthState>, text: string) => {
    if (!update(patch)) return false
    setNotice({ text, undo: () => setState(state) })
    return true
  }

  const navigate = (next: Page) => {
    if (next === page) return
    if (next === 'start' && example) endExample()
    history.pushState({ page: next }, '')
    withViewTransition('page', () => {
      setPage(next)
      window.scrollTo(0, 0)
    })
  }
  const withSnapshot = (next: WealthState) =>
    next.assets.length || next.liabilities.length
      ? upsertWealthHistory(next.wealthHistory, captureWealthHistory(next, next.preferences.currency, today))
      : next.wealthHistory
  const captureNetWorth = () =>
    change({ wealthHistory: withSnapshot(state) }, tr('Amount kept for {date}.', { date: i18n.date(today) }))

  const openRecord: OpenRecord = (type, record) => recordDialog.show({ type, record })
  const saveRecord: SaveRecord = (key, record) => {
    const rows = state[key] as { id: string }[]
    const isEdit = rows.some(item => item.id === record.id)
    const next =
      key === 'budgets'
        ? withBudget(state.budgets, record as WealthState['budgets'][number])
        : isEdit
          ? rows.map(item => (item.id === record.id ? record : item))
          : [record, ...rows]
    if (!change({ [key]: next }, tr(isEdit ? 'Change saved.' : 'Record saved.'))) return false
    recordDialog.hide()
    return true
  }
  const removeRecord: RemoveRecord = (key, id, name) => {
    const removed = state.budgets.find(item => item.id === id)
    const next =
      key === 'budgets' && removed
        ? // Deleting only the latest row would bring an older limit back.
          state.budgets.filter(
            item => item.category !== removed.category || item.currency !== removed.currency,
          )
        : (state[key] as { id: string }[]).filter(item => item.id !== id)
    change({ [key]: next }, tr('{name} deleted.', { name }))
  }
  const toggleRecurring = (id: string) =>
    update({
      recurring: state.recurring.map(item => (item.id === id ? { ...item, active: !item.active } : item)),
    })
  const quickAdd = (text: string) => {
    // The entry sits under the weekly amount, so it uses the same currency unless another one is typed.
    const entry = parseQuickEntry(text, hasPlan(state) ? state.plan.currency : currency)
    if (!entry) return false
    const category = guessCategory(entry.description, 'expense', state.transactions)
    const added: Transaction = {
      id: makeId(),
      date: today,
      kind: 'expense',
      ...entry,
      category,
      account: state.transactions[0]?.account ?? tr('Main account'),
      createdAt: new Date().toISOString(),
    }
    return change(
      { transactions: [added, ...state.transactions] },
      tr('{name}, {amount}, noted in {category}.', {
        name: entry.description,
        amount: i18n.fmt(entry.amountMinor, entry.currency),
        category: i18n.label(category),
      }),
    )
  }

  /** Shows why an import failed. Used for every import outside the encrypted dialog. */
  const report = async (task: () => Promise<void>, fallback: Text) => {
    try {
      await task()
    } catch (error) {
      setNotice({ text: errorText(error, fallback) })
    }
  }
  const confirmReplace = (text: string) =>
    confirm({ title: tr('Replace data?'), text, action: tr('Replace all data'), danger: true })

  const readStatementFile = (file: File) =>
    report(async () => {
      const statement = await readStatement(file, { existing: state.transactions, currency, tr })
      if (!statement.unread.length && statement.rows.every(row => row.status === 'duplicate'))
        setNotice({ text: tr('No new transactions to import (all rows were duplicates).') })
      else statementDialog.show(statement)
    }, 'Transaction CSV import failed.')
  const addStatement = (added: Transaction[]) => {
    if (
      change(
        { transactions: [...added, ...state.transactions] },
        tr('{count} {count:transaction|transactions} imported.', { count: added.length }),
      )
    )
      statementDialog.hide()
  }
  const importTrades = (file: File) =>
    report(async () => {
      const added = await readTradeCsv(file, { existing: state.trades, currency, tr })
      change(
        { trades: [...added, ...state.trades] },
        tr('{count} {count:trade|trades} imported.', { count: added.length }),
      )
    }, 'CSV import failed.')

  /** Replaces everything, and shows the result. Backups always go to the saved data, never to the example. */
  const restore = (next: WealthState, text: string) => {
    setExample(null)
    setSaved(validateState(next))
    setPage('overview')
    setNotice({ text })
  }
  const markBackup = () => setSaved(current => ({ ...current, backup: { lastOn: today } }))
  const backup: BackupActions = {
    onExport: () => {
      exportBackup(saved)
      markBackup()
      if (example) setNotice({ text: tr('This copy holds your own data, not the example.') })
    },
    onImport: file =>
      report(async () => {
        const next = await importBackup(file)
        if (
          !hasRecords(saved) ||
          (await confirmReplace(
            tr('Replace all current Wealth OS records with this backup? Export first if needed.'),
          ))
        )
          restore(next, tr('Backup imported.'))
      }, 'Import failed.'),
    onImportReserve: file =>
      report(async () => {
        const next = await importReserveBackup(file, currency)
        if (
          !hasRecords(saved) ||
          (await confirmReplace(
            tr(
              'Import Reserve data and replace the current Wealth OS dataset? Export your current data first.',
            ),
          ))
        )
          restore(next, tr('Reserve backup imported. Review the imported records and totals.'))
      }, 'Reserve import failed.'),
    onExportEncrypted: () => encryptedDialog.show('export'),
    onImportEncrypted: () => encryptedDialog.show('import'),
    onDownloadRecovery: hasRecovery ? () => exportRecoverySnapshot() : undefined,
  }
  const exportEncrypted = async (password: string) => {
    await exportEncryptedBackup(saved, password)
    markBackup()
    setNotice({ text: tr('Encrypted backup downloaded. Keep the password safe; it cannot be recovered.') })
    encryptedDialog.hide()
  }
  const importEncrypted = async (file: File, password: string) => {
    const next = await decryptBackup(file, password)
    const accepted =
      !hasRecords(saved) ||
      (await confirmReplace(
        tr(
          'Replace the current Wealth OS dataset with this encrypted backup? Export your current data first.',
        ),
      ))
    if (!accepted) return
    restore(next, tr('Encrypted backup imported.'))
    encryptedDialog.hide()
  }
  const reset = async () => {
    if (example) return leaveExample()
    const accepted = await confirm({
      title: tr('Delete everything?'),
      text: tr('Permanently delete all local Wealth OS data? Export a backup first.'),
      action: tr('Delete everything'),
      danger: true,
    })
    if (!accepted) return
    localStorage.removeItem(STORAGE_KEY)
    location.reload()
  }

  const showExample = () => {
    setNotice(null)
    setExample(sampleState(saved, today))
    setMonth(today.slice(0, 7))
    navigate('overview')
  }
  const leaveExample = () => navigate('start')
  const finishStart = (answers: PlanAnswers) => {
    if (!commit(applyPlan(state, answers, today))) return
    void keepStorage(navigator.storage)
    navigate('overview')
  }
  const leaveStart = () => {
    // Remembers that the questions were seen, so the next start opens on the home page.
    if (!state.plan.startedOn && !hasRecords(state)) update({ plan: { ...state.plan, startedOn: today } })
    navigate('overview')
  }
  const confirmValues = (values: Map<string, number>) =>
    update({
      assets: state.assets.map(item => {
        const value = values.get(item.id) ?? item.marketValueMinor
        const isCash = item.assetClass === 'cash' || item.assetClass === 'savings'
        return {
          ...item,
          marketValueMinor: value,
          costBasisMinor: isCash && values.has(item.id) ? value : item.costBasisMinor,
          valuationDate: today,
        }
      }),
      liabilities: state.liabilities.map(item => ({
        ...item,
        balanceMinor: values.get(item.id) ?? item.balanceMinor,
        updatedAt: today,
      })),
    })
  const finishReview = (action: string) => {
    if (!example) void keepStorage(navigator.storage)
    update({ wealthHistory: withSnapshot(state), review: { lastDoneOn: today, action } })
  }
  const shareGoal = () =>
    report(async () => {
      const { goal } = state
      const ratio = buildWealthSnapshot(state, goal.currency).liquidGoalTotal / Math.max(1, goal.targetMinor)
      const picture = await drawShareCard({
        heading: tr('My goal'),
        name: goal.name || tr('Savings goal'),
        progress: i18n.percent(Math.min(1, Math.max(0, ratio))),
        footer: tr('Followed with Wealth OS, without giving access to my bank'),
        ratio,
      })
      if ((await sharePicture(picture, 'wealth-os.png')) === 'saved')
        setNotice({ text: tr('Picture saved. It shows no amount.') })
    }, 'This browser cannot create the picture')

  const moveMonth = (offset: number) => setMonth(current => addMonths(current, offset))
  const importStatement = (file: File) => void readStatementFile(file)
  const screens: Record<Page, () => ReactNode> = {
    start: () => (
      <Start
        key={locale}
        state={state}
        today={today}
        isNew={!hasRecords(state)}
        onFinish={finishStart}
        onLocale={next => update({ preferences: { ...state.preferences, locale: next } })}
        onExample={showExample}
        onImport={file => void backup.onImport(file)}
        onLeave={leaveStart}
      />
    ),
    overview: () => (
      <Today
        state={state}
        today={today}
        isExample={example !== null}
        onNavigate={navigate}
        onOpen={openRecord}
        onQuickAdd={quickAdd}
      />
    ),
    review: () => (
      <Review
        state={state}
        today={today}
        onImport={importStatement}
        onCategorize={(ids, category) =>
          change(
            {
              transactions: state.transactions.map(item =>
                ids.includes(item.id) ? { ...item, category } : item,
              ),
            },
            tr('Sorted in {category}.', { category: i18n.label(category) }),
          )
        }
        onConfirmValues={confirmValues}
        onFinish={finishReview}
        onExport={backup.onExport}
        onLeave={() => navigate('overview')}
      />
    ),
    insights: () => <Insights state={state} />,
    finance: () => (
      <CashFlow
        state={state}
        month={month}
        onShiftMonth={moveMonth}
        onOpen={openRecord}
        onImport={importStatement}
      />
    ),
    recurring: () => <Recurring state={state} today={today} onOpen={openRecord} onToggle={toggleRecurring} />,
    budgets: () => <Budgets state={state} month={month} onShiftMonth={moveMonth} onOpen={openRecord} />,
    wealth: () => (
      <Wealth
        state={state}
        today={today}
        onOpen={openRecord}
        onCapture={captureNetWorth}
        onShare={() => void shareGoal()}
        onNavigate={navigate}
      />
    ),
    trading: () => <Trading state={state} onOpen={openRecord} onImport={file => void importTrades(file)} />,
    markets: () => <Markets state={state} onOpen={openRecord} />,
    account: () => <Account state={state} initial={initial} onUpdate={update} />,
    settings: () => (
      <SettingsScreen
        state={state}
        onUpdate={update}
        onNavigate={navigate}
        backup={backup}
        onReset={() => void reset()}
      />
    ),
  }
  const content = (
    <ChartReveal key={page} screen={page}>
      {screens[page]()}
    </ChartReveal>
  )
  return (
    <I18nContext value={i18n}>
      {page === 'start' ? (
        <main id="content" className="start-page">
          {content}
        </main>
      ) : (
        <Shell
          page={page}
          initial={initial}
          today={today}
          hideAmounts={hideAmounts}
          hasLab={tradingLab}
          isExample={example !== null}
          onNavigate={navigate}
          onAdd={() => openRecord('transaction')}
          onToggleAmounts={() => update({ preferences: { ...state.preferences, hideAmounts: !hideAmounts } })}
          onLeaveExample={leaveExample}
        >
          {content}
        </Shell>
      )}
      <Toast
        notice={notice}
        undoLabel={tr('Undo')}
        closeLabel={tr('Close')}
        onClose={() => setNotice(null)}
      />
      <RecordDialog
        key={'record-' + recordDialog.key}
        request={recordDialog.kind}
        open={recordDialog.open}
        state={state}
        today={today}
        onSave={saveRecord}
        onRemove={removeRecord}
        onClose={recordDialog.hide}
      />
      <StatementDialog
        key={'statement-' + statementDialog.key}
        statement={statementDialog.kind}
        account={state.transactions[0]?.account ?? tr('Main account')}
        open={statementDialog.open}
        onImport={addStatement}
        onClose={statementDialog.hide}
      />
      <EncryptedBackupDialog
        key={'encrypted-' + encryptedDialog.key}
        mode={encryptedDialog.kind}
        open={encryptedDialog.open}
        onClose={encryptedDialog.hide}
        onExport={exportEncrypted}
        onImport={importEncrypted}
      />
      {confirmDialog}
    </I18nContext>
  )
}
