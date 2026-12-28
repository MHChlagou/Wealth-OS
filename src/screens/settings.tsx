import { use, useState } from 'react'
import {
  ArrowRight,
  CloudOff,
  Download,
  LockKeyhole,
  PlugZap,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react'
import { fromMinor, toMinor, validDate, type Currency, type WealthState } from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import type { Page } from '../navigation'
import { Button, Switch } from '../ui/controls'
import { Card, CardHead } from '../ui/display'
import { AmountField, CurrencyField, FieldGrid, SelectField, TextField } from '../ui/fields'
import { FileButton } from '../ui/file-button'
import { InstallCard } from '../ui/install-offer'

export type BackupActions = {
  onExport: () => void
  onImport: (file: File) => void
  onImportReserve: (file: File) => void
  onExportEncrypted: () => void
  onImportEncrypted: () => void
  /** Missing when no recovery copy exists. */
  onDownloadRecovery?: () => void
}
type SectionProps = { state: WealthState; onUpdate: (patch: Partial<WealthState>) => void }

export function SettingsScreen({
  state,
  onUpdate,
  onNavigate,
  backup,
  onReset,
}: SectionProps & { onNavigate: (page: Page) => void; backup: BackupActions; onReset: () => void }) {
  const { tr } = use(I18nContext)
  return (
    <div className="screen screen-narrow">
      <PlanCard state={state} onUpdate={onUpdate} onNavigate={onNavigate} />
      <GoalCard state={state} onUpdate={onUpdate} />
      <BackupCard {...backup} lastOn={state.backup.lastOn} />
      <InstallCard />
      <PreferencesCard state={state} onUpdate={onUpdate} onNavigate={onNavigate} />
      <ModulesCard state={state} onUpdate={onUpdate} onNavigate={onNavigate} />
      <PrivacyCard />
      <Card>
        <CardHead title={tr('Danger zone')} description={tr('This action cannot be undone')}>
          <Button variant="danger" onClick={onReset}>
            <Trash2 size={18} /> {tr('Delete all local data')}
          </Button>
        </CardHead>
      </Card>
    </div>
  )
}

function PlanCard({ state, onUpdate, onNavigate }: SectionProps & { onNavigate: (page: Page) => void }) {
  const { tr } = use(I18nContext)
  const { plan } = state
  const change = (patch: Partial<WealthState['plan']>) => onUpdate({ plan: { ...plan, ...patch } })
  const changeCurrency = (currency: Currency) =>
    change({
      currency,
      incomeMinor: toMinor(fromMinor(plan.incomeMinor, plan.currency), currency),
      savingMinor: toMinor(fromMinor(plan.savingMinor, plan.currency), currency),
    })
  if (!plan.startedOn || !plan.incomeMinor)
    return (
      <Card>
        <CardHead
          title={tr('Your weekly amount')}
          description={tr('Three questions are enough to know. Your existing records stay as they are.')}
        >
          <Button variant="primary" onClick={() => onNavigate('start')}>
            {tr('Answer the three questions')}
          </Button>
        </CardHead>
      </Card>
    )
  return (
    <Card>
      <CardHead
        title={tr('Your weekly amount')}
        description={tr(
          'Income, minus your recurring payments and what you put aside, spread over the days of the month.',
        )}
      >
        <Button variant="ghost" onClick={() => onNavigate('recurring')}>
          {tr('Recurring payments')} <ArrowRight size={16} className="flip-rtl" />
        </Button>
      </CardHead>
      <FieldGrid key={plan.currency}>
        <AmountField
          label={tr('Net income per month')}
          currency={plan.currency}
          minor={plan.incomeMinor}
          onChange={incomeMinor => incomeMinor > 0 && change({ incomeMinor })}
        />
        <AmountField
          label={tr('Put aside per month')}
          currency={plan.currency}
          minor={plan.savingMinor}
          onChange={savingMinor => change({ savingMinor })}
        />
        <CurrencyField
          label={tr('Currency of the weekly amount (amounts are not converted)')}
          hint={tr('Only spending and recurring payments in this currency count.')}
          value={plan.currency}
          locale={state.preferences.locale}
          onChange={changeCurrency}
        />
      </FieldGrid>
    </Card>
  )
}

function PreferencesCard({
  state,
  onUpdate,
  onNavigate,
}: SectionProps & { onNavigate: (page: Page) => void }) {
  const { tr } = use(I18nContext)
  const { preferences } = state
  const change = (patch: Partial<WealthState['preferences']>) =>
    onUpdate({ preferences: { ...preferences, ...patch } })
  return (
    <Card>
      <CardHead
        title={tr('Preferences')}
        description={tr('Name, currency, language and timezone are in My account.')}
      >
        <Button onClick={() => onNavigate('account')}>
          <UserRound size={18} /> {tr('My account')}
        </Button>
      </CardHead>
      <FieldGrid>
        <SelectField
          label={tr('Appearance')}
          value={preferences.theme}
          options={[
            { value: 'system', label: tr('System') },
            { value: 'light', label: tr('Light') },
            { value: 'dark', label: tr('Dark') },
          ]}
          onChange={theme => change({ theme })}
        />
      </FieldGrid>
      <Switch
        label={tr('Hide amounts on every screen')}
        checked={preferences.hideAmounts}
        onChange={event => change({ hideAmounts: event.target.checked })}
      />
    </Card>
  )
}

function ModulesCard({ state, onUpdate, onNavigate }: SectionProps & { onNavigate: (page: Page) => void }) {
  const { tr } = use(I18nContext)
  const { preferences } = state
  return (
    <Card>
      <CardHead
        title={tr('Trading lab')}
        description={tr('A space of its own. Its results never touch your budget or your wealth.')}
      >
        {preferences.tradingLab && (
          <Button onClick={() => onNavigate('trading')}>
            {tr('Open the lab')} <ArrowRight size={16} className="flip-rtl" />
          </Button>
        )}
      </CardHead>
      <Switch
        label={tr('Show the trading lab')}
        checked={preferences.tradingLab}
        onChange={event => onUpdate({ preferences: { ...preferences, tradingLab: event.target.checked } })}
      />
    </Card>
  )
}

function GoalCard({ state, onUpdate }: SectionProps) {
  const { tr } = use(I18nContext)
  const { goal } = state
  const change = (patch: Partial<WealthState['goal']>) => onUpdate({ goal: { ...goal, ...patch } })
  const changeCurrency = (currency: Currency) =>
    change({
      currency,
      targetMinor: toMinor(fromMinor(goal.targetMinor, goal.currency), currency),
      startingMinor: toMinor(fromMinor(goal.startingMinor, goal.currency), currency),
    })
  return (
    <Card>
      <CardHead
        title={tr('Savings goal')}
        description={tr('A target you choose, not a forecast. Leave the amount empty for no goal.')}
      />
      <FieldGrid key={goal.currency}>
        <TextField
          label={tr('What for (optional)')}
          placeholder={tr('A trip, a deposit, a reserve…')}
          maxLength={60}
          value={goal.name}
          onChange={name => change({ name })}
        />
        <AmountField
          label={tr('Target amount')}
          currency={goal.currency}
          minor={goal.targetMinor}
          onChange={targetMinor => change({ targetMinor })}
        />
        <AmountField
          label={tr('Already put aside elsewhere')}
          hint={tr('Do not repeat accounts that already count toward the goal.')}
          currency={goal.currency}
          minor={goal.startingMinor}
          onChange={startingMinor => change({ startingMinor })}
        />
        <DeadlineField value={goal.deadline} onChange={deadline => change({ deadline })} />
        <CurrencyField
          label={tr('Goal currency (amounts are not converted)')}
          value={goal.currency}
          locale={state.preferences.locale}
          onChange={changeCurrency}
        />
      </FieldGrid>
    </Card>
  )
}

/** Keeps an unfinished date on screen and only passes on a complete one. */
function DeadlineField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { tr } = use(I18nContext)
  const [draft, setDraft] = useState(value)
  return (
    <TextField
      label={tr('Deadline')}
      type="date"
      value={draft}
      error={validDate(draft) ? undefined : tr('Enter a valid date.')}
      onChange={text => {
        setDraft(text)
        if (validDate(text)) onChange(text)
      }}
      onBlur={() => setDraft(value)}
    />
  )
}

function BackupCard({
  onExport,
  onImport,
  onImportReserve,
  onExportEncrypted,
  onImportEncrypted,
  onDownloadRecovery,
  lastOn,
}: BackupActions & { lastOn: string }) {
  const { tr, date } = use(I18nContext)
  return (
    <Card>
      <CardHead
        title={tr('Backup & portability')}
        description={
          lastOn
            ? tr('Last copy on {date}.', { date: date(lastOn) })
            : tr('No copy yet. Your browser is the only place that holds your data.')
        }
      />
      <div className="stack">
        <div className="actions">
          <Button variant="primary" onClick={onExport}>
            <Download size={18} /> {tr('Export JSON backup')}
          </Button>
          <Button onClick={onExportEncrypted}>
            <LockKeyhole size={18} /> {tr('Export encrypted backup')}
          </Button>
          {onDownloadRecovery && (
            <Button onClick={onDownloadRecovery}>
              <Download size={18} /> {tr('Download preserved recovery data')}
            </Button>
          )}
        </div>
        <div className="actions">
          <FileButton accept=".json,application/json" onFile={onImport}>
            {tr('Import Wealth OS backup')}
          </FileButton>
          <Button onClick={onImportEncrypted}>
            <LockKeyhole size={18} /> {tr('Import encrypted backup')}
          </Button>
          <FileButton accept=".json,application/json" onFile={onImportReserve}>
            {tr('Import Reserve backup')}
          </FileButton>
        </div>
        <p className="fine-print">
          {tr(
            'Backups contain sensitive data. Store them encrypted. Import replaces the current dataset after confirmation.',
          )}
        </p>
      </div>
    </Card>
  )
}

const PROMISES: { icon: typeof Download; title: Text; text: Text }[] = [
  { icon: ShieldCheck, title: 'No bank credentials', text: 'No online banking passwords are requested.' },
  { icon: PlugZap, title: 'No broker connection', text: 'No broker APIs or live orders.' },
  { icon: Download, title: 'Back up regularly', text: 'Browser storage can be cleared.' },
  { icon: CloudOff, title: 'No remote sync', text: 'Records stay in this browser.' },
]
function PrivacyCard() {
  const { tr } = use(I18nContext)
  return (
    <Card>
      <CardHead title={tr('Privacy & security')} description={tr('Local-first by design')} />
      <ul className="promises">
        {PROMISES.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Icon size={20} />
            <p>
              <b>{tr(title)}</b>
              {tr(text)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  )
}
