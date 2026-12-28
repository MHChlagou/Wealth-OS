# Wealth OS Data Model

## Storage envelope

- Schema version: 1.
- Browser storage key: `wealth-os:v1`.
- Backup format: JSON snapshot with schema version and export timestamp.
- Import limit: 10 MB per backup or CSV file.
- No remote storage or telemetry in this release.

## Entities

- **Transaction:** dated positive amount, kind (income/expense/transfer), currency, category, description and account label. Transfers do not enter income/expense totals.
- **Budget:** monthly category limit in one currency.
- **RecurringPayment:** planned payment amount, interval in months, next due date and active/paused state. It is not a posted transaction.
- **Asset:** manually valued holding with quantity, cost basis, currency, valuation date and explicit liquid-goal eligibility.
- **Liability:** outstanding balance in one currency.
- **Trade:** closed-trade gross P/L, fees, strategy, symbol and environment.
- **MarketNote:** hypothesis, bias, horizon and date; source/timestamp belong in the thesis.
- **Goal:** target, starting liquid savings, currency and deadline.

## Money representation

Amounts are integer minor units. Decimals follow ISO 4217 through a fixed table in `src/domain.ts`: two for most currencies, none for JPY and similar, three for TND and similar. No FX conversion is applied. Values from different currencies must never be added without an explicit rate and conversion timestamp.

## Wealth snapshot engine

`src/wealth.ts` builds a currency-scoped wealth snapshot with total assets, liabilities, net worth, asset-class allocation, unrealized asset P/L, and valuation freshness warnings. It does not convert currencies or add trading journal P/L to balances. Only assets explicitly marked `includeInLiquidGoal` contribute to the savings-goal total, alongside the configured starting amount.

## Historical net worth snapshots

- `wealthHistory` stores manually captured point-in-time snapshots, one per currency and calendar date.
- Each record stores total assets, total liabilities, net worth and the liquid-goal total as integer minor units, plus capture timestamp and source.
- Capturing again on the same date and currency replaces that date's record; other dates and currencies remain separate.
- Snapshots use the values recorded at capture time. The app does not infer or fabricate earlier balances from today's data, transactions or market prices.
- History is included in local persistence and JSON backups. Older schema-v1 backups without `wealthHistory` load with an empty history.

## Reconciliation rules

- Net worth = recorded assets minus recorded liabilities, within the selected currency.
- Monthly cash flow = income minus expenses; transfers are excluded.
- Savings goal = configured starting liquid savings plus assets explicitly marked eligible. Investments and trading P/L are excluded unless the user deliberately marks an eligible liquid asset.
- Recurring payments are planning data; they do not automatically post transactions.
- Trading net P/L = gross P/L minus recorded fees.
- Historical trade P/L is not an account balance or cash withdrawal.

## Reserve import mapping

- Reserve ledger income/expense rows become Wealth OS transactions; transfers and adjustments are not converted into cash-flow rows.
- If Reserve has ledger rows, they are preferred over monthly summaries to avoid duplicate salary/expense entries.
- If no ledger exists, month salary, default salary fallback, extra income and one-off expenses are imported.
- Recurring templates are imported as planned recurring payments.
- Reserve account opening balances plus ledger movements become manual asset/liability snapshots.
- If Reserve has no accounts, savings pot contribution balances are imported as savings assets.
- Import replaces the active Wealth OS dataset only after explicit confirmation. Export first.
- This adapter is intentionally conservative: it does not invent market prices, FX rates or missing transactions.
