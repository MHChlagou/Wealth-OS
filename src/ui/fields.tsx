import type { InputHTMLAttributes, ReactNode } from 'react'
import { CURRENCIES, minorStep, type Currency } from '../domain'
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

/** An amount in major units, with the decimals of its currency. */
export function MoneyField({
  label,
  currency,
  positive = false,
  signed = false,
  ...rest
}: Omit<TextFieldProps, 'type' | 'min' | 'step'> & {
  currency: Currency
  positive?: boolean
  signed?: boolean
}) {
  const step = minorStep(currency)
  return (
    <TextField
      {...rest}
      label={label + ' (' + currency + ')'}
      type="number"
      inputMode={signed ? undefined : 'decimal'}
      step={step}
      min={signed ? undefined : positive ? step : '0'}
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
  value,
  locale,
  onChange,
}: {
  label: string
  value: Currency
  locale: string
  onChange: (currency: Currency) => void
}) {
  const names = new Intl.DisplayNames(locale, { type: 'currency' })
  const options = CURRENCIES.map(code => ({ value: code, label: code + ' · ' + names.of(code) }))
  return <SelectField label={label} value={value} options={options} onChange={onChange} />
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="field-grid-container">
      <div className="field-grid">{children}</div>
    </div>
  )
}
