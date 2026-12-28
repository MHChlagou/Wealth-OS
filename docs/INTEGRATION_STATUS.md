# Integration Status

## Implemented

- Versioned Wealth OS JSON backup export/import.
- Validation of imported Wealth OS records, IDs, dates, currencies and integer monetary fields.
- 10 MB input limit for JSON and CSV.
- CSV import for closed trade history.
- CSV import for income, expense and transfer transactions with duplicate-row skipping.
- Reserve backup import for ledger rows, monthly summaries, recurring templates, account balances, liabilities and savings pots.
- Currency-aware minor units for all active ISO 4217 currencies (including 0-decimal JPY and 3-decimal TND).

## Not connected

- No direct bank aggregation or open-banking provider.
- No broker API, MT5 connection or order execution.
- No live market-data feed, news provider or economic calendar.
- No FX conversion provider.
- No cloud sync, user authentication or multi-device account.
- No AI provider or model credentials.

These are deliberately not simulated. Provider integrations require a vendor selection, licensing/privacy review, credential handling and a server-side design where secrets are involved.

## Transaction CSV

Required headers: `date,kind,amount,description`
Optional: `category,account,currency`

- Date: YYYY-MM-DD
- Kind: income, expense or transfer
- Amount: positive decimal in the row currency
- Currency: any active ISO 4217 code, such as EUR, USD, CHF or TND
- Duplicate rows (same date, kind, amount, currency, description and account) are skipped.

## Trading CSV

Required headers: `date,symbol,side,pnl`
Optional: `strategy,fees,currency,environment`
