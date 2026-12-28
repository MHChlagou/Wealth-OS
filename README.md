# Wealth OS

**Know what is left to spend this week, without giving anyone access to your bank.**

Wealth OS is a private, local-first money app. Three questions give a weekly amount. A bank statement keeps it right. A five-minute check each week keeps it alive. Everything stays in the browser.

## What it does

- **Today:** the amount left this week, a bar for each day of the month, one-line entry ("Coffee 3.20"), upcoming payments and the weekly check.
- **First questions:** income, what goes out by itself, what to put aside. Or an example with invented figures, which is shown and never saved.
- **Spending:** transactions with search, statement import with a preview, monthly limits that carry over, recurring payments whose due dates move on by themselves, and an analysis of the last months.
- **Weekly check:** bring in the statement, sort new shops, confirm account amounts, see what changed, pick one step.
- **Wealth:** accounts, debts, net worth over time, one savings goal, and a picture to share that shows no amount.
- **Settings:** weekly plan, goal, plain and encrypted backups, Reserve import, appearance, hidden amounts.
- **Trading lab (off by default):** closed-trade journal and market notes. Live, paper and backtest results are never added together, and none of them touches the budget or net worth.

Every record can be edited or deleted, and each change can be undone. The app opens in the language of the device, English or French.

## How the weekly amount works

What is free each month is the income, minus active recurring payments (yearly ones spread over twelve months), minus what is put aside. From Monday, what is still free is spread over the days left in the month, and the week takes its share. Spending less one week raises the next ones, spending more lowers them. A week across two months takes days from both.

A transaction that pays a recurring payment is recognised by its name, or by its exact amount near the due date, and is not counted twice. The choice can be changed on the transaction. Days before the first use count as spent at an even pace, so that starting late in a month does not free a whole month. The code is in `src/weekly.ts` and its tests in `tests/weekly.test.ts`.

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

### Bank statements

The file as the bank exports it. The separator (`;`, `,`, tab), the encoding (UTF-8 or Windows-1252), dates such as `31/01/2027`, amounts such as `1 234,56`, one amount column or separate debit and credit columns, and lines above the column names are all recognised. Needed columns: a date, a label and an amount, in French or English.

Nothing is saved before the preview is confirmed. Rows already recorded are left out, equal amounts noted a few days apart under another name are pointed out, and rows that cannot be read are listed.

### Transactions in the app's own format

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
- The app can be installed: Chrome and Edge offer it from Today and Settings, and iPhone and iPad through Share, then Add to Home Screen. The installed iOS app keeps its own data, separate from Safari.
- The service worker loads new versions from the network and keeps the latest one for offline use after the first successful load.
- Browser storage is not encrypted by Wealth OS. Device/profile security remains important. Password-encrypted backups use AES-256-GCM with PBKDF2; the password is never stored and cannot be recovered.
- JSON backups contain sensitive personal financial information. Store them securely, preferably encrypted.
- Browser storage can be cleared or lost. The app asks the browser to keep the data and reminds about a copy after a month without one. If startup detects a corrupt local snapshot, it preserves a recovery copy that can be downloaded from Settings.
- Asset valuations are manual. No live market price or FX rate is fetched.
- Amounts use integer minor units: most currencies have two decimals, JPY and similar have none, TND and similar have three.
- Different currencies are not silently converted or combined.
- Recurring payments never create expenses. They are set aside before the weekly amount.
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
