import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { readTradeCsv, readTransactionCsv } from './csv-import'
import { EncryptedBackupDialog } from './dialogs/encrypted-backup'
import { RecordDialog, type RecordType } from './dialogs/record'
import { STORAGE_KEY, todayISO, validateState, type WealthState } from './domain'
import { createI18n, type Text } from './i18n'
import { I18nContext } from './i18n-context'
import type { Page } from './navigation'
import type { RemoveRecord, SaveRecord } from './records'
import { Account } from './screens/account'
import { Budgets } from './screens/budgets'
import { CashFlow } from './screens/cash-flow'
import { Insights } from './screens/insights'
import { Markets } from './screens/markets'
import { Overview } from './screens/overview'
import { Recurring } from './screens/recurring'
import { SettingsScreen, type BackupActions } from './screens/settings'
import { Trading } from './screens/trading'
import { Wealth } from './screens/wealth'
import { Shell } from './shell'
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
import { followTheme, resolveTheme, usePrefersLight } from './theme'
import { withViewTransition } from './transitions'
import { ChartReveal } from './ui/chart-reveal'
import { useConfirm } from './ui/confirm'
import { Toast } from './ui/overlay'
import { captureWealthHistory, upsertWealthHistory } from './wealth'

const NOTICE_MS = 4500
const shiftMonth = (month: string, offset: number) => {
  const [year, index] = month.split('-').map(Number)
  const shifted = new Date(year, index - 1 + offset, 1)
  return shifted.getFullYear() + '-' + String(shifted.getMonth() + 1).padStart(2, '0')
}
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
  const [state, setState] = useState<WealthState>(() => loadState())
  const [hasRecovery] = useState(() => hasRecoverySnapshot())
  const [page, setPage] = useState<Page>('overview')
  const [month, setMonth] = useState(() => todayISO(state.preferences.timezone).slice(0, 7))
  const [notice, setNotice] = useState('')
  const recordDialog = useOpened<RecordType>('transaction')
  const encryptedDialog = useOpened<'export' | 'import'>('export')
  const { confirm, confirmDialog } = useConfirm()
  const { locale, currency, displayName, timezone } = state.preferences
  const today = todayISO(timezone)
  const i18n = useMemo(() => createI18n(locale), [locale])
  const { tr, errorText } = i18n
  const initial = displayName.trim().slice(0, 1).toUpperCase() || 'W'
  const theme = resolveTheme(state.preferences.theme, usePrefersLight())

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  useEffect(() => followTheme(state.preferences.theme), [state.preferences.theme])
  useEffect(() => {
    try {
      saveState(state)
    } catch {
      setNotice(tr('Storage unavailable or full. Export a backup immediately.'))
    }
  }, [state])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  /** Refuses data that would fail validation at the next start, because the app would then open empty. */
  const commit = (next: WealthState) => {
    try {
      setState(validateState(next))
      return true
    } catch {
      setNotice(tr('That value cannot be saved. Check the amounts and dates.'))
      return false
    }
  }
  const update = (patch: Partial<WealthState>) => commit({ ...state, ...patch })

  const navigate = (next: Page) => {
    if (next === page) return
    withViewTransition('page', () => {
      setPage(next)
      window.scrollTo(0, 0)
    })
  }
  const toggleTheme = () =>
    withViewTransition('theme', () =>
      update({ preferences: { ...state.preferences, theme: theme === 'dark' ? 'light' : 'dark' } }),
    )
  const captureNetWorth = () => {
    const snapshot = captureWealthHistory(state, currency, today)
    if (update({ wealthHistory: upsertWealthHistory(state.wealthHistory, snapshot) }))
      setNotice(tr('Net worth snapshot saved for {date}.', { date: i18n.date(snapshot.date) }))
  }

  const saveRecord: SaveRecord = (key, record) => {
    if (!update({ [key]: [record, ...state[key]] })) return false
    recordDialog.hide()
    setNotice(tr('Record saved.'))
    return true
  }
  const removeRecord: RemoveRecord = async (key, id) => {
    const accepted = await confirm({
      title: tr('Delete this record?'),
      text: tr('This action cannot be undone') + '.',
      action: tr('Delete'),
      danger: true,
    })
    if (accepted) update({ [key]: state[key].filter(record => record.id !== id) })
  }
  const toggleRecurring = (id: string) =>
    update({
      recurring: state.recurring.map(item => (item.id === id ? { ...item, active: !item.active } : item)),
    })

  /** Shows why an import failed. Used for every import outside the encrypted dialog. */
  const report = async (task: () => Promise<void>, fallback: Text) => {
    try {
      await task()
    } catch (error) {
      setNotice(errorText(error, fallback))
    }
  }
  const confirmReplace = (text: string) =>
    confirm({ title: tr('Replace data?'), text, action: tr('Replace all data'), danger: true })
  const confirmImport = (text: string) =>
    confirm({ title: tr('Import records?'), text, action: tr('Import') })

  const importTransactions = (file: File) =>
    report(async () => {
      const added = await readTransactionCsv(file, { existing: state.transactions, currency, tr })
      const count = added.length
      if (
        !(await confirmImport(tr('Import {count} new transactions? Duplicate rows were skipped.', { count })))
      )
        return
      if (update({ transactions: [...added, ...state.transactions] }))
        setNotice(tr('{count} transactions imported.', { count }))
    }, 'Transaction CSV import failed.')
  const importTrades = (file: File) =>
    report(async () => {
      const added = await readTradeCsv(file, { existing: state.trades, currency, tr })
      const count = added.length
      if (!(await confirmImport(tr('Import {count} new trades? Duplicate rows were skipped.', { count }))))
        return
      if (update({ trades: [...added, ...state.trades] }))
        setNotice(tr('{count} trades imported.', { count }))
    }, 'CSV import failed.')

  const backup: BackupActions = {
    onExport: () => exportBackup(state),
    onImport: file =>
      report(async () => {
        const next = await importBackup(file)
        if (
          await confirmReplace(
            tr('Replace all current Wealth OS records with this backup? Export first if needed.'),
          )
        ) {
          setState(next)
          setNotice(tr('Backup imported.'))
        }
      }, 'Import failed.'),
    onImportReserve: file =>
      report(async () => {
        const next = await importReserveBackup(file, currency)
        if (
          await confirmReplace(
            tr(
              'Import Reserve data and replace the current Wealth OS dataset? Export your current data first.',
            ),
          )
        ) {
          setState(next)
          setNotice(tr('Reserve backup imported. Review the imported records and totals.'))
        }
      }, 'Reserve import failed.'),
    onExportEncrypted: () => encryptedDialog.show('export'),
    onImportEncrypted: () => encryptedDialog.show('import'),
    onDownloadRecovery: hasRecovery ? () => exportRecoverySnapshot() : undefined,
  }
  const exportEncrypted = async (password: string) => {
    await exportEncryptedBackup(state, password)
    setNotice(tr('Encrypted backup downloaded. Keep the password safe; it cannot be recovered.'))
    encryptedDialog.hide()
  }
  const importEncrypted = async (file: File, password: string) => {
    const next = await decryptBackup(file, password)
    const accepted = await confirmReplace(
      tr('Replace the current Wealth OS dataset with this encrypted backup? Export your current data first.'),
    )
    if (!accepted) return
    setState(next)
    setNotice(tr('Encrypted backup imported.'))
    encryptedDialog.hide()
  }
  const reset = async () => {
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

  const moveMonth = (offset: number) => setMonth(current => shiftMonth(current, offset))
  const screens: Record<Page, () => ReactNode> = {
    overview: () => (
      <Overview
        state={state}
        month={month}
        onShiftMonth={moveMonth}
        onCapture={captureNetWorth}
        onNavigate={navigate}
      />
    ),
    insights: () => <Insights state={state} />,
    finance: () => (
      <CashFlow
        state={state}
        month={month}
        onShiftMonth={moveMonth}
        onAdd={() => recordDialog.show('transaction')}
        onImport={file => void importTransactions(file)}
        onRemove={removeRecord}
      />
    ),
    recurring: () => (
      <Recurring
        state={state}
        onAdd={() => recordDialog.show('recurring')}
        onToggle={toggleRecurring}
        onRemove={removeRecord}
      />
    ),
    budgets: () => (
      <Budgets state={state} onAdd={() => recordDialog.show('budget')} onRemove={removeRecord} />
    ),
    wealth: () => (
      <Wealth
        state={state}
        onAddAsset={() => recordDialog.show('asset')}
        onAddLiability={() => recordDialog.show('liability')}
        onRemove={removeRecord}
      />
    ),
    trading: () => (
      <Trading
        state={state}
        onAdd={() => recordDialog.show('trade')}
        onImport={file => void importTrades(file)}
        onRemove={removeRecord}
      />
    ),
    markets: () => <Markets state={state} onAdd={() => recordDialog.show('note')} onRemove={removeRecord} />,
    account: () => <Account state={state} initial={initial} onUpdate={update} />,
    settings: () => (
      <SettingsScreen
        state={state}
        onUpdate={update}
        onOpenAccount={() => navigate('account')}
        backup={backup}
        onReset={() => void reset()}
      />
    ),
  }
  return (
    <I18nContext value={i18n}>
      <Shell
        page={page}
        theme={theme}
        initial={initial}
        today={today}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        onExport={backup.onExport}
      >
        <ChartReveal key={page} screen={page}>
          {screens[page]()}
        </ChartReveal>
      </Shell>
      <Toast message={notice} closeLabel={tr('Close')} onClose={() => setNotice('')} />
      <RecordDialog
        key={'record-' + recordDialog.key}
        type={recordDialog.kind}
        open={recordDialog.open}
        currency={currency}
        today={today}
        onSave={saveRecord}
        onClose={recordDialog.hide}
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
