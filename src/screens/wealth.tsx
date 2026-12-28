import { use } from 'react'
import { Plus } from 'lucide-react'
import type { Asset, Liability, WealthState } from '../domain'
import { I18nContext } from '../i18n-context'
import type { RemoveRecord } from '../records'
import { buildWealthSnapshot } from '../wealth'
import { Button } from '../ui/controls'
import { DeleteButton } from '../ui/delete-button'
import { Card, CardHead, EmptyState, Figures } from '../ui/display'
import { DataTable, type Column } from '../ui/table'

export function Wealth({
  state,
  onAddAsset,
  onAddLiability,
  onRemove,
}: {
  state: WealthState
  onAddAsset: () => void
  onAddLiability: () => void
  onRemove: RemoveRecord
}) {
  const { tr, fmt } = use(I18nContext)
  const currency = state.preferences.currency
  const { totalAssets, totalLiabilities } = buildWealthSnapshot(state, currency)
  return (
    <div className="screen">
      <Figures
        items={[
          { label: tr('Net worth'), value: fmt(totalAssets - totalLiabilities, currency) },
          { label: tr('Assets'), value: fmt(totalAssets, currency) },
          { label: tr('Liabilities'), value: fmt(totalLiabilities, currency) },
        ]}
      />
      <AssetsCard assets={state.assets} onAdd={onAddAsset} onRemove={onRemove} />
      <LiabilitiesCard liabilities={state.liabilities} onAdd={onAddLiability} onRemove={onRemove} />
      <p className="fine-print">
        {tr('Currencies are not converted or combined. Asset values are manual and may be stale.')}
      </p>
    </div>
  )
}

function AssetsCard({
  assets,
  onAdd,
  onRemove,
}: {
  assets: Asset[]
  onAdd: () => void
  onRemove: RemoveRecord
}) {
  const { tr, title, fmt, num, date } = use(I18nContext)
  const columns: Column<Asset>[] = [
    {
      id: 'name',
      header: tr('Asset'),
      role: 'title',
      cell: item => (
        <>
          {item.name} {item.symbol && <small>{item.symbol}</small>}
        </>
      ),
    },
    {
      id: 'class',
      header: tr('Class'),
      cell: item => title(item.assetClass),
    },
    { id: 'quantity', header: tr('Quantity'), numeric: true, cell: item => num(item.quantity, 0, 20) },
    {
      id: 'cost',
      header: tr('Cost basis'),
      numeric: true,
      cell: item => fmt(item.costBasisMinor, item.currency),
    },
    {
      id: 'unrealized',
      header: tr('Unrealized P/L'),
      numeric: true,
      cell: item => fmt(item.marketValueMinor - item.costBasisMinor, item.currency),
    },
    { id: 'valuation', header: tr('Valuation'), cell: item => date(item.valuationDate) },
    {
      id: 'goal',
      header: tr('Goal eligible'),
      cell: item => (item.includeInLiquidGoal ? tr('Yes') : tr('No')),
    },
    {
      id: 'value',
      header: tr('Market value'),
      role: 'figure',
      cell: item => fmt(item.marketValueMinor, item.currency),
    },
    {
      id: 'delete',
      header: tr('Delete'),
      role: 'action',
      cell: item => <DeleteButton name={item.name} onClick={() => onRemove('assets', item.id)} />,
    },
  ]
  return (
    <Card>
      <CardHead title={tr('Assets')} description={tr('Manual valuations · no live price feed')}>
        <Button variant="primary" onClick={onAdd}>
          <Plus size={18} /> {tr('Add asset')}
        </Button>
      </CardHead>
      {assets.length ? (
        <DataTable wide label={tr('Assets')} columns={columns} rows={assets} rowKey={item => item.id} />
      ) : (
        <EmptyState title={tr('No assets tracked')} text={tr('Add cash, savings or investment holdings.')} />
      )}
    </Card>
  )
}

function LiabilitiesCard({
  liabilities,
  onAdd,
  onRemove,
}: {
  liabilities: Liability[]
  onAdd: () => void
  onRemove: RemoveRecord
}) {
  const { tr, fmt, date } = use(I18nContext)
  const columns: Column<Liability>[] = [
    { id: 'name', header: tr('Liability'), role: 'title', cell: item => item.name },
    { id: 'updated', header: tr('Updated'), cell: item => date(item.updatedAt) },
    {
      id: 'balance',
      header: tr('Balance'),
      role: 'figure',
      cell: item => fmt(item.balanceMinor, item.currency),
    },
    {
      id: 'delete',
      header: tr('Delete'),
      role: 'action',
      cell: item => <DeleteButton name={item.name} onClick={() => onRemove('liabilities', item.id)} />,
    },
  ]
  return (
    <Card>
      <CardHead title={tr('Liabilities')} description={tr('Outstanding balances, not monthly payments')}>
        <Button onClick={onAdd}>
          <Plus size={18} /> {tr('Add liability')}
        </Button>
      </CardHead>
      {liabilities.length ? (
        <DataTable label={tr('Liabilities')} columns={columns} rows={liabilities} rowKey={item => item.id} />
      ) : (
        <EmptyState title={tr('Nothing here yet')} text={tr('Add your first record to get started.')} />
      )}
    </Card>
  )
}
