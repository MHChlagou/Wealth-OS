# Wealth OS

**Personal Finance · Wealth Tracking · Trading Analytics · Market Journal**

Wealth OS is a private, local-first personal wealth workspace. It brings cash flow, budgets, recurring commitments, assets, liabilities, savings goals, trading performance and market hypotheses into one interface.

## Implemented modules

- **Overview & Financial Insights:** monthly income/expenses, net worth, liquid-goal progress, savings pace, six-month cash-flow history, category analysis, deterministic observations and a local assistant that answers set questions from recorded data.
- **Cash flow:** income, expense and transfer ledger; month navigation, search, manual entry and transaction CSV import.
- **Budgets:** monthly category limits with actual-versus-budget tracking.
- **Recurring payments:** subscriptions, bills and commitments with billing intervals, next due date, pause/resume and monthly-equivalent cost.
- **Assets & liabilities:** manual holdings, quantity, cost basis, market value, unrealized P/L and debt balances. Currency totals are kept separate.
- **Trading lab:** closed-trade journal, CSV import, strategy grouping, win rate, expectancy, average win/loss, profit factor, cumulative P/L and observed drawdown.
- **Market journal:** manual hypotheses with instrument, directional bias, horizon and evidence notes.
- **My account:** local profile with display name, email and country, plus currency, English or French interface and timezone. No online account is created.
- **Settings & data:** light, dark or system appearance, savings objective, JSON backup export/import and Reserve backup migration.

The application starts with an empty dataset. No sample transactions, balances, quotes, market data or trading results are fabricated.

## Run locally

Requirements: Node.js 22 LTS (or Node.js 20.19+).

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Quality checks

```bash
npm run lint
npm test
npm run build
(cd packages/data-contracts/reserve-import && npm test)
```

The last command tests the Reserve import package, which `npm test` does not cover.

GitHub Actions runs TypeScript checks, unit tests, dependency advisory reporting and a production build.

## CSV import formats

### Transactions

Required headers: `date,kind,amount,description`

Optional: `category,account,currency`

- Date: YYYY-MM-DD
- Kind: income, expense or transfer
- Amount: positive decimal in row currency
- Currency: any active ISO 4217 code, such as EUR, USD, CHF or TND
- Exact duplicate rows are skipped.

### Closed trades

Required headers: `date,symbol,side,pnl`

Optional: `strategy,fees,currency,environment`

- Side: buy or sell
- P/L and fees: decimal amounts in row currency
- Environment: backtest, paper or live
- Exact duplicate trades are skipped.

CSV import is a journal/import workflow, not a live broker integration. Confirm the semantics of the source export before importing.

## Reserve migration

Settings supports importing a Reserve JSON backup from [money-management-app / Reserve](https://github.com/MHChlagou/money-management-app). The adapter maps ledger income/expenses, monthly summaries when no ledger exists, recurring templates, account balances, liabilities and savings pots. The importer validates the supported backup envelope/version and asks before replacing the current Wealth OS dataset.

Reserve's source code and GitHub Pages deployment are not modified.

## Data and privacy model

- Records are stored in this browser's localStorage under `wealth-os:v1`.
- There is no backend, telemetry, bank connection, broker API or cloud sync.
- The service worker loads new versions from the network and keeps the latest one for offline use after the first successful load.
- Browser storage is not encrypted by Wealth OS. Device/profile security remains important. Password-encrypted backups use AES-256-GCM with PBKDF2; the password is never stored and cannot be recovered.
- JSON backups contain sensitive personal financial information. Store them securely, preferably encrypted.
- Browser storage can be cleared or lost. Export backups regularly. If startup detects a corrupt local snapshot, it preserves a recovery copy that can be downloaded from Settings.
- Asset valuations are manual. No live market price or FX rate is fetched.
- Amounts use integer minor units: most currencies have two decimals, JPY and similar have none, TND and similar have three.
- Different currencies are not silently converted or combined.
- Recurring payments are planning records and do not automatically post expenses.
- Liquid-goal eligibility is explicit; trading profits and unrealized gains are excluded by default.

## Security boundaries

- Never commit bank credentials, broker passwords, API keys, access tokens or real financial exports.
- No secrets are embedded in frontend code.
- Live trading and order placement are explicitly out of scope.
- Trading analytics are historical and depend on imported data quality. Past performance is not predictive.
- No automated investment recommendations or guaranteed signals are produced.

## Not connected yet

Direct bank aggregation, broker/MT5 APIs, live market feeds, news providers, economic calendars, FX conversion, cloud synchronization and AI model services are not connected. They are not simulated. These integrations require provider selection, licensing/privacy review, credential handling and (where secrets are involved) a secure server-side architecture.

## Documentation

- [2027 Financial Independence Plan](docs/ROADMAP_2027_FINANCIAL_INDEPENDENCE.md)
- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Existing App Assessment](docs/EXISTING_APP_ASSESSMENT.md)
- [Data Model](docs/DATA_MODEL.md)
- [Integration Status](docs/INTEGRATION_STATUS.md)
- [Security & Privacy](docs/SECURITY_AND_PRIVACY.md)
- [Delivery Status](docs/DELIVERY_STATUS.md)
- [Reserve → Wealth OS Import Contract](docs/RESERVE_IMPORT_CONTRACT.md)
- [Validated Reserve Import Preview App](apps/web/README.md) — run with `python -m http.server 4173`, then open `/apps/web/`.
