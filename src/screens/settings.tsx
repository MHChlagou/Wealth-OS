import { use, useState } from 'react'
import { CloudOff, Download, LockKeyhole, PlugZap, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { fromMinor, toMinor, validDate, type Currency, type WealthState } from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import { Button } from '../ui/controls'
import { Card, CardHead } from '../ui/display'
import { CurrencyField, FieldGrid, MoneyField, SelectField, TextField } from '../ui/fields'
import { FileButton } from '../ui/file-button'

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
  onOpenAccount,
  backup,
  onReset,
}: SectionProps & { onOpenAccount: () => void; backup: BackupActions; onReset: () => void }) {
  const { tr } = use(I18nContext)
  return (
    <div className="screen screen-narrow">
      <PreferencesCard state={state} onUpdate={onUpdate} onOpenAccount={onOpenAccount} />
      <GoalCard state={state} onUpdate={onUpdate} />
      <BackupCard {...backup} />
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

function PreferencesCard({ state, onUpdate, onOpenAccount }: SectionProps & { onOpenAccount: () => void }) {
  const { tr } = use(I18nContext)
  const { preferences } = state
  const change = (patch: Partial<WealthState['preferences']>) =>
    onUpdate({ preferences: { ...preferences, ...patch } })
  return (
    <Card>
      <CardHead title={tr('Preferences')} description={tr('Local workspace settings')}>
        <Button onClick={onOpenAccount}>
          <UserRound size={18} /> {tr('My account')}
        </Button>
      </CardHead>
      <FieldGrid>
        <TextField
          label={tr('Display name')}
          maxLength={60}
          autoComplete="off"
          value={preferences.displayName}
          onChange={displayName => change({ displayName })}
        />
        <CurrencyField
          label={tr('Primary currency')}
          value={preferences.currency}
          locale={preferences.locale}
          onChange={currency => change({ currency })}
        />
        <SelectField
          label={tr('Language')}
          value={preferences.locale}
          options={[
            { value: 'en', label: 'English' },
            { value: 'fr', label: 'Français' },
          ]}
          onChange={locale => change({ locale })}
        />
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
    </Card>
  )
}

function GoalCard({ state, onUpdate }: SectionProps) {
  const { tr } = use(I18nContext)
  const { goal } = state
  const change = (patch: Partial<WealthState['goal']>) => onUpdate({ goal: { ...goal, ...patch } })
  const amount = (text: string) => Math.max(0, toMinor(Number(text) || 0, goal.currency))
  const changeCurrency = (currency: Currency) =>
    change({
      currency,
      targetMinor: toMinor(fromMinor(goal.targetMinor, goal.currency), currency),
      startingMinor: toMinor(fromMinor(goal.startingMinor, goal.currency), currency),
    })
  return (
    <Card>
      <CardHead title={tr('Savings objective')} description={tr('Planning target, not a forecast')} />
      <FieldGrid>
        <CurrencyField
          label={tr('Goal currency (amounts are not converted)')}
          value={goal.currency}
          locale={state.preferences.locale}
          onChange={changeCurrency}
        />
        <DeadlineField value={goal.deadline} onChange={deadline => change({ deadline })} />
        <MoneyField
          label={tr('Target amount')}
          currency={goal.currency}
          value={fromMinor(goal.targetMinor, goal.currency)}
          onChange={text => change({ targetMinor: amount(text) })}
        />
        <MoneyField
          label={tr('Starting liquid savings')}
          currency={goal.currency}
          value={fromMinor(goal.startingMinor, goal.currency)}
          onChange={text => change({ startingMinor: amount(text) })}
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
}: BackupActions) {
  const { tr } = use(I18nContext)
  return (
    <Card>
      <CardHead title={tr('Backup & portability')} description={tr('Stored in this browser profile')} />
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
