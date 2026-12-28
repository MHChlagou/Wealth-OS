import { use } from 'react'
import type { WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import { Card, CardHead } from '../ui/display'
import { CurrencyField, FieldGrid, SelectField, TextField } from '../ui/fields'

/** The saved value is always listed, because browsers do not all know the same names. */
const timezoneOptions = (saved: string) =>
  [...new Set([saved, 'UTC', ...Intl.supportedValuesOf('timeZone')])]
    .sort()
    .map(value => ({ value, label: value.replaceAll('_', ' ') }))

export function Account({
  state,
  initial,
  onUpdate,
}: {
  state: WealthState
  initial: string
  onUpdate: (patch: Partial<WealthState>) => void
}) {
  const { tr } = use(I18nContext)
  const { preferences } = state
  const change = (patch: Partial<WealthState['preferences']>) =>
    onUpdate({ preferences: { ...preferences, ...patch } })
  return (
    <div className="screen screen-narrow">
      <Card>
        <div className="profile">
          <span className="profile-initial" aria-hidden="true">
            {initial}
          </span>
          <div>
            <h2>{preferences.displayName.trim() || tr('Your local profile')}</h2>
            <p>{tr('Personal workspace · stored on this device')}</p>
          </div>
        </div>
        <FieldGrid>
          <TextField
            label={tr('Display name')}
            maxLength={60}
            autoComplete="name"
            value={preferences.displayName}
            onChange={displayName => change({ displayName })}
          />
          <TextField
            label={tr('Email (optional)')}
            type="email"
            maxLength={120}
            autoComplete="email"
            value={preferences.email}
            onChange={email => change({ email })}
          />
          <TextField
            label={tr('Country / region')}
            maxLength={80}
            autoComplete="country-name"
            value={preferences.country}
            onChange={country => change({ country })}
          />
          <SelectField
            label={tr('Timezone')}
            hint={tr('Decides which day counts as today.')}
            value={preferences.timezone}
            options={timezoneOptions(preferences.timezone)}
            onChange={timezone => change({ timezone })}
          />
        </FieldGrid>
      </Card>
      <Card>
        <CardHead
          title={tr('Workspace identity')}
          description={tr('Preferences used across your financial workspace')}
        />
        <FieldGrid>
          <CurrencyField
            label={tr('Primary currency')}
            hint={
              state.plan.startedOn ? tr('The weekly amount has its own currency, in Settings.') : undefined
            }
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
        </FieldGrid>
      </Card>
      <p className="fine-print">
        {tr(
          'This is a local profile, not an authentication system. It does not create a password, remote identity or cloud account.',
        )}
      </p>
    </div>
  )
}
