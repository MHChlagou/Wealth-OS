import { use, useId, useState, type FormEvent, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { guessCategory } from '../categorize'
import {
  ASSET_CLASSES,
  CATEGORIES,
  makeId,
  type AssetClass,
  type Currency,
  type MarketNote,
  type Trade,
  type Transaction,
  type WealthState,
} from '../domain'
import type { Text } from '../i18n'
import { I18nContext } from '../i18n-context'
import type { RecordKey, RecordOf, RecordType, RemoveRecord, SaveRecord } from '../records'
import { Button, Checkbox, Field } from '../ui/controls'
import { FieldGrid, minorFrom, MoneyField, SelectField, TextField } from '../ui/fields'
import { Dialog } from '../ui/overlay'

type FormProps<Saved> = {
  formId: string
  state: WealthState
  /** The currency of a new record. A saved one keeps its own. */
  currency: Currency
  today: string
  record?: Saved
  onSave: SaveRecord
}
type Forms = {
  [Type in RecordType]: {
    key: RecordKey
    add: Text
    edit: Text
    name: (record: RecordOf<Type>) => string
    Form: (props: FormProps<RecordOf<Type>>) => ReactNode
  }
}
const FORMS: Forms = {
  transaction: {
    key: 'transactions',
    add: 'Add transaction',
    edit: 'Edit transaction',
    name: record => record.description,
    Form: TransactionForm,
  },
  asset: {
    key: 'assets',
    add: 'Add asset',
    edit: 'Edit asset',
    name: record => record.name,
    Form: AssetForm,
  },
  liability: {
    key: 'liabilities',
    add: 'Add liability',
    edit: 'Edit liability',
    name: record => record.name,
    Form: LiabilityForm,
  },
  budget: {
    key: 'budgets',
    add: 'Set a monthly limit',
    edit: 'Edit monthly limit',
    name: record => record.category,
    Form: BudgetForm,
  },
  trade: {
    key: 'trades',
    add: 'Record closed trade',
    edit: 'Edit trade',
    name: record => record.symbol,
    Form: TradeForm,
  },
  note: {
    key: 'marketNotes',
    add: 'New market hypothesis',
    edit: 'Edit market hypothesis',
    name: record => record.symbol,
    Form: NoteForm,
  },
  recurring: {
    key: 'recurring',
    add: 'Add recurring payment',
    edit: 'Edit recurring payment',
    name: record => record.name,
    Form: RecurringForm,
  },
}

export type RecordRequest = { type: RecordType; record?: RecordOf<RecordType> }
export function RecordDialog({
  request,
  open,
  state,
  today,
  onSave,
  onRemove,
  onClose,
}: {
  request: RecordRequest
  open: boolean
  state: WealthState
  today: string
  onSave: SaveRecord
  onRemove: RemoveRecord
  onClose: () => void
}) {
  const { tr, label } = use(I18nContext)
  const formId = useId()
  const { type, record } = request
  // The request pairs a type with its own record, which the lookup by type cannot express.
  const { key, add, edit, name, Form } = FORMS[type] as unknown as Omit<Forms['asset'], 'name' | 'Form'> & {
    name: (record: RecordRequest['record']) => string
    Form: (props: FormProps<RecordRequest['record']>) => ReactNode
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={tr(record ? edit : add)}
      closeLabel={tr('Close')}
      footer={
        <>
          {record && (
            <Button
              variant="ghost"
              className="dialog-remove"
              onClick={() => {
                onRemove(key, record.id, label(name(record)))
                onClose()
              }}
            >
              <Trash2 size={18} /> {tr('Delete')}
            </Button>
          )}
          <Button onClick={onClose}>{tr('Cancel')}</Button>
          <Button variant="primary" type="submit" form={formId}>
            {tr('Save record')}
          </Button>
        </>
      }
    >
      <Form
        formId={formId}
        state={state}
        currency={(record && 'currency' in record && record.currency) || state.preferences.currency}
        today={today}
        record={record}
        onSave={onSave}
      />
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
  // Imports can bring categories that are not in the list. Opening such a record must not change it.
  const categories = CATEGORIES.includes(value) ? CATEGORIES : [value, ...CATEGORIES]
  return (
    <SelectField
      label={tr('Category')}
      value={value}
      options={categories.map(category => ({ value: category, label: label(category) }))}
      onChange={onChange}
    />
  )
}

const AUTOMATIC = 'automatic'
function TransactionForm({ formId, state, currency, today, record, onSave }: FormProps<Transaction>) {
  const { tr, amountText } = use(I18nContext)
  const [kind, setKind] = useState<Transaction['kind']>(record?.kind ?? 'expense')
  const [date, setDate] = useState(record?.date ?? today)
  const [amount, setAmount] = useState(record ? amountText(record.amountMinor, currency) : '')
  const [pickedCategory, setPickedCategory] = useState(record?.category)
  const [description, setDescription] = useState(record?.description ?? '')
  const [account, setAccount] = useState<string>(
    () => record?.account ?? state.transactions[0]?.account ?? tr('Main account'),
  )
  const [recurringId, setRecurringId] = useState(record?.recurringId ?? AUTOMATIC)
  const category = pickedCategory ?? guessCategory(description, kind, state.transactions)
  const bills = state.recurring.filter(item => item.currency === currency)
  const save = () => {
    const amountMinor = minorFrom(amount, currency)
    if (!description.trim() || !(amountMinor > 0)) return false
    const { recurringId: _, ...saved } = record ?? { id: makeId(), createdAt: new Date().toISOString() }
    return onSave('transactions', {
      ...saved,
      date,
      kind,
      amountMinor,
      currency,
      category,
      description: description.trim().slice(0, 120),
      account: account.slice(0, 60),
      ...(kind === 'expense' && recurringId !== AUTOMATIC ? { recurringId } : {}),
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField
        label={tr('Description')}
        value={description}
        onChange={setDescription}
        maxLength={120}
        autoComplete="off"
        required
      />
      <MoneyField label={tr('Amount')} currency={currency} value={amount} onChange={setAmount} required />
      <CategoryField value={category} onChange={setPickedCategory} />
      <TextField label={tr('Date')} type="date" value={date} onChange={setDate} required />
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
      <TextField label={tr('Account')} value={account} onChange={setAccount} maxLength={60} />
      {kind === 'expense' && bills.length > 0 && (
        <div className="field-wide">
          <SelectField
            label={tr('Pays a recurring payment')}
            hint={tr('A bill is already taken off your weekly amount, so its payment is not counted again.')}
            value={recurringId}
            options={[
              { value: AUTOMATIC, label: tr('Decide automatically') },
              { value: '', label: tr('No, count it as spending') },
              ...bills.map(item => ({ value: item.id, label: item.name })),
            ]}
            onChange={setRecurringId}
          />
        </div>
      )}
    </RecordForm>
  )
}

/** Cash has no quantity and no gain: it is worth what it is. */
const isCash = (assetClass: AssetClass) => assetClass === 'cash' || assetClass === 'savings'
function AssetForm({ formId, currency, today, record, onSave }: FormProps<RecordOf<'asset'>>) {
  const { tr, title, amountText } = use(I18nContext)
  const [name, setName] = useState(record?.name ?? '')
  const [symbol, setSymbol] = useState(record?.symbol ?? '')
  const [assetClass, setAssetClass] = useState<AssetClass>(record?.assetClass ?? 'savings')
  const [quantity, setQuantity] = useState(String(record?.quantity ?? 1))
  const [marketValue, setMarketValue] = useState(record ? amountText(record.marketValueMinor, currency) : '')
  const [costBasis, setCostBasis] = useState(record ? amountText(record.costBasisMinor, currency) : '')
  const [date, setDate] = useState(record?.valuationDate ?? today)
  const [countsTowardGoal, setCountsTowardGoal] = useState(record?.includeInLiquidGoal ?? false)
  const cash = isCash(assetClass)
  const save = () => {
    const units = cash ? 1 : Number(quantity)
    const value = minorFrom(marketValue, currency)
    const cost = cash ? value : costBasis.trim() ? minorFrom(costBasis, currency) : value
    if (!name.trim() || !(value >= 0) || !(cost >= 0) || !Number.isFinite(units) || units <= 0) return false
    return onSave('assets', {
      id: record?.id ?? makeId(),
      name: name.trim().slice(0, 80),
      symbol: cash ? '' : symbol.toUpperCase().slice(0, 20),
      assetClass,
      quantity: units,
      costBasisMinor: cost,
      marketValueMinor: value,
      currency,
      valuationDate: date,
      includeInLiquidGoal: countsTowardGoal,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Asset name')} value={name} onChange={setName} maxLength={80} required />
      <SelectField
        label={tr('Asset class')}
        value={assetClass}
        options={ASSET_CLASSES.map(value => ({ value, label: title(value) }))}
        onChange={setAssetClass}
      />
      <MoneyField
        label={tr('Current value')}
        currency={currency}
        value={marketValue}
        onChange={text => {
          setMarketValue(text)
          // A new value is today's value until another date is chosen.
          setDate(today)
        }}
        required
      />
      <TextField label={tr('Valuation date')} type="date" value={date} onChange={setDate} required />
      {!cash && (
        <>
          <MoneyField
            label={tr('Cost basis')}
            hint={tr('What you paid. Leave empty to use the current value.')}
            currency={currency}
            value={costBasis}
            onChange={setCostBasis}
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
          <TextField label={tr('Symbol')} value={symbol} onChange={setSymbol} maxLength={20} />
        </>
      )}
      <div className="field-wide">
        <Checkbox
          label={tr('Count this money toward my savings goal')}
          checked={countsTowardGoal}
          onChange={event => setCountsTowardGoal(event.target.checked)}
        />
      </div>
    </RecordForm>
  )
}

function LiabilityForm({ formId, currency, today, record, onSave }: FormProps<RecordOf<'liability'>>) {
  const { tr, amountText } = use(I18nContext)
  const [name, setName] = useState(record?.name ?? '')
  const [balance, setBalance] = useState(record ? amountText(record.balanceMinor, currency) : '')
  const [date, setDate] = useState(record?.updatedAt ?? today)
  const save = () => {
    const balanceMinor = minorFrom(balance, currency)
    if (!name.trim() || !(balanceMinor >= 0)) return false
    return onSave('liabilities', {
      id: record?.id ?? makeId(),
      name: name.trim().slice(0, 80),
      balanceMinor,
      currency,
      updatedAt: date,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Liability name')} value={name} onChange={setName} maxLength={80} required />
      <MoneyField
        label={tr('Outstanding balance')}
        currency={currency}
        value={balance}
        onChange={text => {
          setBalance(text)
          setDate(today)
        }}
        required
      />
      <TextField label={tr('Updated date')} type="date" value={date} onChange={setDate} required />
    </RecordForm>
  )
}

function BudgetForm({ formId, currency, today, record, onSave }: FormProps<RecordOf<'budget'>>) {
  const { tr, amountText } = use(I18nContext)
  const currentMonth = today.slice(0, 7)
  const [month, setMonth] = useState(record && record.month > currentMonth ? record.month : currentMonth)
  const [category, setCategory] = useState(record?.category ?? 'Groceries')
  const [limit, setLimit] = useState(record ? amountText(record.limitMinor, currency) : '')
  const save = () => {
    const limitMinor = minorFrom(limit, currency)
    if (!(limitMinor > 0)) return false
    // A change from a later month is a new row: past months keep the limit they had.
    const isSameRow = record && (record.month === month || record.category !== category)
    const id = isSameRow ? record.id : makeId()
    return onSave('budgets', { id, month, category, limitMinor, currency })
  }
  return (
    <RecordForm id={formId} save={save}>
      <CategoryField value={category} onChange={setCategory} />
      <MoneyField
        label={tr('Limit per month')}
        currency={currency}
        value={limit}
        onChange={setLimit}
        required
      />
      {/* Browsers without a month picker show a text field, so the format is checked too. */}
      <TextField
        label={tr('From')}
        hint={tr('It applies every month from then on, until you change it.')}
        type="month"
        pattern="\d{4}-(0[1-9]|1[0-2])"
        placeholder="2027-01"
        value={month}
        onChange={setMonth}
        required
      />
    </RecordForm>
  )
}

function TradeForm({ formId, currency, today, record, onSave }: FormProps<Trade>) {
  const { tr, amountText } = use(I18nContext)
  const [date, setDate] = useState(record?.date ?? today)
  const [symbol, setSymbol] = useState(record?.symbol ?? '')
  const [strategy, setStrategy] = useState(record?.strategy ?? '')
  const [side, setSide] = useState<Trade['side']>(record?.side ?? 'buy')
  const [profit, setProfit] = useState(record ? amountText(record.pnlMinor, currency) : '')
  const [fees, setFees] = useState(record ? amountText(record.feesMinor, currency) : '')
  const [environment, setEnvironment] = useState<Trade['environment']>(record?.environment ?? 'backtest')
  const save = () => {
    const pnlMinor = minorFrom(profit, currency)
    const feesMinor = fees.trim() ? minorFrom(fees, currency) : 0
    if (!symbol.trim() || Number.isNaN(pnlMinor) || !(feesMinor >= 0)) return false
    return onSave('trades', {
      id: record?.id ?? makeId(),
      date,
      symbol: symbol.trim().toUpperCase().slice(0, 30),
      strategy: strategy.trim() || 'Unspecified',
      side,
      pnlMinor,
      feesMinor,
      currency,
      environment,
    })
  }
  return (
    <RecordForm id={formId} save={save}>
      <TextField label={tr('Symbol')} value={symbol} onChange={setSymbol} required />
      <TextField label={tr('Date')} type="date" value={date} onChange={setDate} required />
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
      <TextField label={tr('Strategy')} value={strategy} onChange={setStrategy} />
    </RecordForm>
  )
}

function RecurringForm({ formId, currency, today, record, onSave }: FormProps<RecordOf<'recurring'>>) {
  const { tr, amountText } = use(I18nContext)
  const [name, setName] = useState(record?.name ?? '')
  const [amount, setAmount] = useState(record ? amountText(record.amountMinor, currency) : '')
  const [pickedCategory, setPickedCategory] = useState(record?.category)
  const [intervalMonths, setIntervalMonths] = useState(record?.intervalMonths ?? 1)
  const [nextDue, setNextDue] = useState(record?.nextDue ?? today)
  const category = pickedCategory ?? guessCategory(name, 'expense', [])
  const save = () => {
    const amountMinor = minorFrom(amount, currency)
    if (!name.trim() || !(amountMinor > 0)) return false
    return onSave('recurring', {
      id: record?.id ?? makeId(),
      name: name.trim().slice(0, 80),
      amountMinor,
      currency,
      category,
      intervalMonths,
      nextDue,
      active: record?.active ?? true,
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
        value={amount}
        onChange={setAmount}
        required
      />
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
      <TextField
        label={tr('A due date')}
        hint={tr('Later dates follow by themselves.')}
        type="date"
        value={nextDue}
        onChange={setNextDue}
        required
      />
      <CategoryField value={category} onChange={setPickedCategory} />
    </RecordForm>
  )
}

const HORIZONS = ['15m', '1H', '4H', '1D', '1W', '1M']
function NoteForm({ formId, today, record, onSave }: FormProps<MarketNote>) {
  const { tr } = use(I18nContext)
  const [symbol, setSymbol] = useState(record?.symbol ?? '')
  const [bias, setBias] = useState<MarketNote['bias']>(record?.bias ?? 'neutral')
  const [horizon, setHorizon] = useState(record?.horizon ?? '1D')
  const [thesis, setThesis] = useState(record?.thesis ?? '')
  const horizons = HORIZONS.includes(horizon) ? HORIZONS : [horizon, ...HORIZONS]
  const save = () => {
    if (!symbol.trim() || !thesis.trim()) return false
    return onSave('marketNotes', {
      id: record?.id ?? makeId(),
      symbol: symbol.trim().toUpperCase().slice(0, 20),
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
        options={horizons.map(value => ({ value, label: value }))}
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
