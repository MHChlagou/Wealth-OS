import { use, useId, useState, type FormEvent } from 'react'
import { I18nContext } from '../i18n-context'
import { Button, Field } from '../ui/controls'
import { TextField } from '../ui/fields'
import { Dialog } from '../ui/overlay'

const MIN_PASSWORD_LENGTH = 12

export function EncryptedBackupDialog({
  mode,
  open,
  onClose,
  onExport,
  onImport,
}: {
  mode: 'export' | 'import'
  open: boolean
  onClose: () => void
  onExport: (password: string) => Promise<void>
  onImport: (file: File, password: string) => Promise<void>
}) {
  const { tr, errorText } = use(I18nContext)
  const formId = useId()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => {
    if (!busy) onClose()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (password.length < MIN_PASSWORD_LENGTH) {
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
    <Dialog
      open={open}
      onClose={close}
      title={mode === 'export' ? tr('Create encrypted backup') : tr('Restore encrypted backup')}
      closeLabel={tr('Close')}
      footer={
        <>
          <Button onClick={close} disabled={busy}>
            {tr('Cancel')}
          </Button>
          <Button variant="primary" type="submit" form={formId} loading={busy}>
            {busy ? tr('Working…') : mode === 'export' ? tr('Encrypt & export') : tr('Decrypt & restore')}
          </Button>
        </>
      }
    >
      <form id={formId} className="stack" onSubmit={event => void submit(event)}>
        {mode === 'import' && (
          <Field label={tr('Encrypted backup file')}>
            {control => (
              <input
                {...control}
                className="input"
                type="file"
                accept=".json,.wos.json,application/json"
                onChange={event => setFile(event.target.files?.[0] ?? null)}
                required
              />
            )}
          </Field>
        )}
        <TextField
          label={tr('Backup password')}
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          value={password}
          onChange={setPassword}
          required
        />
        {mode === 'export' && (
          <TextField
            label={tr('Confirm password')}
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            value={confirmation}
            onChange={setConfirmation}
            required
          />
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <p className="fine-print">
          {tr(
            'AES-256-GCM encryption with PBKDF2 key derivation. The password is never stored. If you lose it, this backup cannot be decrypted.',
          )}
        </p>
      </form>
    </Dialog>
  )
}
