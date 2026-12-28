import { use, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { parseAmount } from '../amounts'
import { CURRENCIES, toMinor, type Currency } from '../domain'
import { I18nContext } from '../i18n-context'
import { Field } from './controls'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  label: string
  hint?: string
  error?: string
  value: string | number
  onChange: (value: string) => void
}
/** One labelled input. The value arrives as text, whatever the input type. */
export function TextField({ label, hint, error, onChange, ...input }: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {control => (
        <input {...input} {...control} className="input" onChange={event => onChange(event.target.value)} />
      )}
    </Field>
  )
}

/**
 * An amount in major units. It is a text field, because number fields refuse a decimal comma in some
 * browsers. Read it with `minorFrom`.
 */
export function MoneyField({
  label,
  currency,
  signed = false,
  ...rest
}: Omit<TextFieldProps, 'type'> & { currency: Currency; signed?: boolean }) {
  return (
    <TextField
      autoComplete="off"
      {...rest}
      label={label + ' (' + currency + ')'}
      // The decimal keypad of a phone has no minus sign.
      inputMode={signed ? 'text' : 'decimal'}
    />
  )
}
/** Minor units of a typed amount. NaN when the text is not an amount. */
export function minorFrom(text: string, currency: Currency) {
  const amount = parseAmount(text, currency)
  return Number.isNaN(amount) ? Number.NaN : toMinor(amount, currency)
}

/** An amount that is saved while typing. Unfinished text stays on screen and is not passed on. */
export function AmountField({
  minor,
  currency,
  onChange,
  ...rest
}: Omit<TextFieldProps, 'type' | 'value' | 'onChange' | 'error'> & {
  minor: number
  currency: Currency
  onChange: (minor: number) => void
}) {
  const { tr, amountText } = use(I18nContext)
  const [draft, setDraft] = useState(() => (minor ? amountText(minor, currency) : ''))
  const read = (text: string) => (text.trim() ? minorFrom(text, currency) : 0)
  return (
    <MoneyField
      {...rest}
      currency={currency}
      value={draft}
      error={read(draft) >= 0 ? undefined : tr('Enter an amount, such as 12.50.')}
      onChange={text => {
        setDraft(text)
        if (read(text) >= 0) onChange(read(text))
      }}
    />
  )
}

export function SelectField<Value extends string | number>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string
  hint?: string
  value: Value
  options: { value: Value; label: string }[]
  onChange: (value: Value) => void
}) {
  return (
    <Field label={label} hint={hint}>
      {control => (
        <select
          {...control}
          className="input select"
          value={value}
          onChange={event => {
            const picked = options.find(option => String(option.value) === event.target.value)
            if (picked) onChange(picked.value)
          }}
        >
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}

export function CurrencyField({
  label,
  hint,
  value,
  locale,
  onChange,
}: {
  label: string
  hint?: string
  value: Currency
  locale: string
  onChange: (currency: Currency) => void
}) {
  const names = new Intl.DisplayNames(locale, { type: 'currency' })
  const options = CURRENCIES.map(code => ({ value: code, label: code + ' · ' + names.of(code) }))
  return <SelectField label={label} hint={hint} value={value} options={options} onChange={onChange} />
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="field-grid-container">
      <div className="field-grid">{children}</div>
    </div>
  )
}
