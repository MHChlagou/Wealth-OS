import { use, useId, useState, type FormEvent, type ReactNode } from 'react'
import {
  ASSET_CLASSES,
  CATEGORIES,
  makeId,
  toMinor,
  type AssetClass,
  type Currency,
  type MarketNote,
  type Trade,
  type Transaction,
} from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import type { SaveRecord } from '../records'
import { Button, Checkbox, Field } from '../ui/controls'
import { FieldGrid, MoneyField, SelectField, TextField } from '../ui/fields'
import { Dialog } from '../ui/overlay'

export type RecordType = 'transaction' | 'asset' | 'liability' | 'budget' | 'trade' | 'note' | 'recurring'
type FormProps = { formId: string; currency: Currency; today: string; onSave: SaveRecord }

const FORMS: Record<RecordType, { title: Text; Form: (props: FormProps) => ReactNode }> = {
  transaction: { title: 'Add transaction', Form: TransactionForm },
  asset: { title: 'Add asset', Form: AssetForm },
  liability: { title: 'Add liability', Form: LiabilityForm },
  budget: { title: 'Create monthly budget', Form: BudgetForm },
  trade: { title: 'Record closed trade', Form: TradeForm },
  note: { title: 'New market hypothesis', Form: NoteForm },
  recurring: { title: 'Add recurring payment', Form: RecurringForm },
}

export function RecordDialog({
  type,
  open,
  currency,
  today,
  onSave,
  onClose,
}: {
  type: RecordType
  open: boolean
  currency: Currency
  today: string
  onSave: SaveRecord
  onClose: () => void
}) {
  const { tr } = use(I18nContext)
  const formId = useId()
  const { title, Form } = FORMS[type]
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={tr(title)}
      closeLabel={tr('Close')}
      footer={
        <>
          <Button onClick={onClose}>{tr('Cancel')}</Button>
          <Button variant="primary" type="submit" form={formId}>
            {tr('Save record')}
          </Button>
        </>
      }
    >
      <Form formId={formId} currency={currency} today={today} onSave={onSave} />
    </Dialog>
  )
}

/** Runs `save` when the browser checks pass. It returns false when a value is still not usable. */
function RecordForm({ id, save, children }: { id: string; save: () => boolean; children: ReactNode }) {
  const { tr } = use(I18nContext)
  const [invalid, setInvalid] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setInvalid(!save())
  }
  return (
    <form id={id} onSubmit={submit}>
      <FieldGrid>{children}</FieldGrid>
      {invalid && (
        <p className="field-error form-error" role="alert">
          {tr('Check the required fields, amounts and dates.')}
        </p>
      )}
    </form>
  )
}

function CategoryField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { tr, label } = use(I18nContext)
  return (
    <SelectField
      label={tr('Category')}
      value={value}
      options={CATEGORIES.map(category => ({ value: category, label: label(category) }))}
      onChange={onChange}
    />
  )
}

function TransactionForm({ formId, currency, today, onSave }: FormProps) {
  const { tr } = use(I18nContext)
  const [kind, setKind] = useState<Transaction['kind']>('expense')
  const [date, setDate] = useState(today)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [description, setDescription] = useState('')
  const [account, setAccount] = useState<string>(() => tr('Main account'))
  const save = () => {
    if (!description.trim() || Number(amount) <= 0) return false
    return onSave('transactions', {
      id: makeId(),
      date,
      kind,
      amountMinor: toMinor(Number(amount), currency),
      currency,
      category,
      description: description.trim().slice(0, 120),
      account: account.slice(0, 60),
      createdAt: new Date().toISOString(),
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <SelectField
        label={tr('Type')}
        value={kind}
        options={[
          { value: 'expense', label: tr('Expense') },
          { value: 'income', label: tr('Income') },
          { value: 'transfer', label: tr('Transfer') },
        ]}
        onChange={setKind}
      />
      <TextField label={tr('Date')} type="date" value={date} onChange={setDate} required />
      <MoneyField
        label={tr('Amount')}
        currency={currency}
        positive
        value={amount}
        onChange={setAmount}
        required
      />
      <CategoryField value={category} onChange={setCategory} />
      <TextField
        label={tr('Description')}
        value={description}
        onChange={setDescription}
        maxLength={120}
        required
      />
      <TextField label={tr('Account')} value={account} onChange={setAccount} />
    </RecordForm>
  )
}

function AssetForm({ formId, currency, today, onSave }: FormProps) {
  const { tr, title } = use(I18nContext)
  const [name, setName] = useState('')
  const [symbol, setSymbol] = useState('')
  const [assetClass, setAssetClass] = useState<AssetClass>('savings')
  const [quantity, setQuantity] = useState('1')
  const [marketValue, setMarketValue] = useState('')
  const [costBasis, setCostBasis] = useState('')
  const [date, setDate] = useState(today)
  const [countsTowardGoal, setCountsTowardGoal] = useState(false)
  const save = () => {
    const units = Number(quantity)
    const amounts = [Number(marketValue), Number(costBasis)]
    if (!name.trim() || amounts.some(value => value < 0) || !Number.isFinite(units) || units <= 0)
      return false
    return onSave('assets', {
      id: makeId(),
      name: name.slice(0, 80),
      symbol: symbol.toUpperCase().slice(0, 20),
      assetClass,
      quantity: units,
      costBasisMinor: toMinor(amounts[1], currency),
      marketValueMinor: toMinor(amounts[0], currency),
      currency,
      valuationDate: date,
      includeInLiquidGoal: countsTowardGoal,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Asset name')} value={name} onChange={setName} required />
      <TextField label={tr('Symbol')} value={symbol} onChange={setSymbol} />
      <SelectField
        label={tr('Asset class')}
        value={assetClass}
        options={ASSET_CLASSES.map(value => ({ value, label: title(value) }))}
        onChange={setAssetClass}
      />
      <TextField
        label={tr('Quantity')}
        type="number"
        min="0.00000001"
        step="any"
        value={quantity}
        onChange={setQuantity}
        required
      />
      <MoneyField
        label={tr('Current value')}
        currency={currency}
        value={marketValue}
        onChange={setMarketValue}
        required
      />
      <MoneyField
        label={tr('Cost basis')}
        currency={currency}
        value={costBasis}
        onChange={setCostBasis}
        required
      />
      <TextField label={tr('Valuation date')} type="date" value={date} onChange={setDate} required />
      <Checkbox
        label={tr('Include as liquid goal savings (cash / eligible savings only)')}
        checked={countsTowardGoal}
        onChange={event => setCountsTowardGoal(event.target.checked)}
      />
    </RecordForm>
  )
}

function LiabilityForm({ formId, currency, today, onSave }: FormProps) {
  const { tr } = use(I18nContext)
  const [name, setName] = useState('')
  const [balance, setBalance] = useState('')
  const [date, setDate] = useState(today)
  const save = () => {
    if (!name.trim() || Number(balance) < 0) return false
    return onSave('liabilities', {
      id: makeId(),
      name: name.slice(0, 80),
      balanceMinor: toMinor(Number(balance), currency),
      currency,
      updatedAt: date,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Liability name')} value={name} onChange={setName} required />
      <MoneyField
        label={tr('Outstanding balance')}
        currency={currency}
        value={balance}
        onChange={setBalance}
        required
      />
      <TextField label={tr('Updated date')} type="date" value={date} onChange={setDate} required />
    </RecordForm>
  )
}

function BudgetForm({ formId, currency, today, onSave }: FormProps) {
  const { tr } = use(I18nContext)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [category, setCategory] = useState(CATEGORIES[0])
  const [limit, setLimit] = useState('')
  const save = () => {
    if (Number(limit) <= 0) return false
    return onSave('budgets', {
      id: makeId(),
      month,
      category,
      limitMinor: toMinor(Number(limit), currency),
      currency,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      {/* Browsers without a month picker show a text field, so the format is checked too. */}
      <TextField
        label={tr('Month')}
        type="month"
        pattern="\d{4}-(0[1-9]|1[0-2])"
        placeholder="2027-01"
        value={month}
        onChange={setMonth}
        required
      />
      <CategoryField value={category} onChange={setCategory} />
      <MoneyField
        label={tr('Limit')}
        currency={currency}
        positive
        value={limit}
        onChange={setLimit}
        required
      />
    </RecordForm>
  )
}

function TradeForm({ formId, currency, today, onSave }: FormProps) {
  const { tr } = use(I18nContext)
  const [date, setDate] = useState(today)
  const [symbol, setSymbol] = useState('')
  const [strategy, setStrategy] = useState('')
  const [side, setSide] = useState<Trade['side']>('buy')
  const [profit, setProfit] = useState('')
  const [fees, setFees] = useState('')
  const [environment, setEnvironment] = useState<Trade['environment']>('backtest')
  const save = () => {
    if (!symbol.trim() || !Number.isFinite(Number(profit))) return false
    return onSave('trades', {
      id: makeId(),
      date,
      symbol: symbol.toUpperCase().slice(0, 30),
      strategy: strategy || 'Unspecified',
      side,
      pnlMinor: toMinor(Number(profit), currency),
      feesMinor: toMinor(Number(fees || 0), currency),
      currency,
      environment,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Date')} type="date" value={date} onChange={setDate} required />
      <TextField label={tr('Symbol')} value={symbol} onChange={setSymbol} required />
      <TextField label={tr('Strategy')} value={strategy} onChange={setStrategy} />
      <SelectField
        label={tr('Side')}
        value={side}
        options={[
          { value: 'buy', label: tr('Buy') },
          { value: 'sell', label: tr('Sell') },
        ]}
        onChange={setSide}
      />
      <MoneyField
        label={tr('Gross P/L')}
        currency={currency}
        signed
        value={profit}
        onChange={setProfit}
        required
      />
      <MoneyField label={tr('Fees')} currency={currency} value={fees} onChange={setFees} />
      <SelectField
        label={tr('Environment')}
        value={environment}
        options={[
          { value: 'backtest', label: tr('Backtest') },
          { value: 'paper', label: tr('Paper') },
          { value: 'live', label: tr('Live') },
        ]}
        onChange={setEnvironment}
      />
    </RecordForm>
  )
}

function RecurringForm({ formId, currency, today, onSave }: FormProps) {
  const { tr } = use(I18nContext)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [intervalMonths, setIntervalMonths] = useState(1)
  const [nextDue, setNextDue] = useState(today)
  const save = () => {
    if (!name.trim() || Number(amount) <= 0) return false
    return onSave('recurring', {
      id: makeId(),
      name: name.trim().slice(0, 80),
      amountMinor: toMinor(Number(amount), currency),
      currency,
      category,
      intervalMonths,
      nextDue,
      active: true,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField
        label={tr('Payment or subscription name')}
        placeholder={tr('Rent, internet, cloud hosting…')}
        value={name}
        onChange={setName}
        maxLength={80}
        required
      />
      <MoneyField
        label={tr('Amount per occurrence')}
        currency={currency}
        positive
        value={amount}
        onChange={setAmount}
        required
      />
      <CategoryField value={category} onChange={setCategory} />
      <SelectField
        label={tr('Billing frequency')}
        value={intervalMonths}
        options={[
          { value: 1, label: tr('Monthly') },
          { value: 2, label: tr('Every 2 months') },
          { value: 3, label: tr('Quarterly') },
          { value: 6, label: tr('Every 6 months') },
          { value: 12, label: tr('Yearly') },
        ]}
        onChange={setIntervalMonths}
      />
      <TextField label={tr('Next due date')} type="date" value={nextDue} onChange={setNextDue} required />
    </RecordForm>
  )
}

const HORIZONS = ['15m', '1H', '4H', '1D', '1W', '1M']
function NoteForm({ formId, today, onSave }: FormProps) {
  const { tr } = use(I18nContext)
  const [symbol, setSymbol] = useState('')
  const [bias, setBias] = useState<MarketNote['bias']>('neutral')
  const [horizon, setHorizon] = useState('1D')
  const [thesis, setThesis] = useState('')
  const save = () => {
    if (!symbol.trim() || !thesis.trim()) return false
    return onSave('marketNotes', {
      id: makeId(),
      symbol: symbol.toUpperCase().slice(0, 20),
      thesis: thesis.slice(0, 1200),
      bias,
      horizon,
      updatedAt: today,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Instrument')} value={symbol} onChange={setSymbol} required />
      <SelectField
        label={tr('Bias')}
        value={bias}
        options={[
          { value: 'neutral', label: tr('Neutral') },
          { value: 'bullish', label: tr('Bullish') },
          { value: 'bearish', label: tr('Bearish') },
        ]}
        onChange={setBias}
      />
      <SelectField
        label={tr('Time horizon')}
        value={horizon}
        options={HORIZONS.map(value => ({ value, label: value }))}
        onChange={setHorizon}
      />
      <div className="field-wide">
        <Field label={tr('Thesis, evidence and source')}>
          {control => (
            <textarea
              {...control}
              className="input"
              rows={5}
              maxLength={1200}
              value={thesis}
              onChange={event => setThesis(event.target.value)}
              placeholder={tr('What supports it? What invalidates it? Record source and timestamp.')}
              required
            />
          )}
        </Field>
      </div>
    </RecordForm>
  )
}
