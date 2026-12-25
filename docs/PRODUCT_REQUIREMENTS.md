# Wealth OS — Product Requirements (Initial Draft)

**Status:** Discovery draft  
**Audience:** Product and engineering  
**Primary user:** The account owner (single-user, private deployment initially)

## 1. Product goal

Provide one trusted workspace to understand personal cash flow, track savings progress, review assets, and evaluate financial activity without mixing personal money, business money and speculative trading capital.

## 2. Scope priorities

### P0 — Personal Finance MVP

- Record income and expenses manually.
- Support transaction date, amount, currency, description, category and optional notes.
- Support income sources such as salary, freelance/business income, interest, dividends and realized trading withdrawals.
- Support expense categories and user-defined categories.
- Record recurring income, bills and subscriptions.
- Show monthly income, expenses, net cash flow and savings.
- Compare budgeted and actual amounts.
- Track a configurable savings goal, initially €50,000 by 2027-12-31.
- Show the required average monthly contribution based on current eligible savings and remaining time.
- Distinguish liquid goal savings from investments and unrealized gains.
- Export user data in a portable format.
- Work locally/offline for core personal-finance workflows where feasible.

### P1 — Wealth and investment tracking

- Record accounts and asset holdings.
- Track cost basis, quantity, currency and valuation timestamp.
- Separate realized and unrealized profit/loss.
- Track liabilities and calculate net worth.
- Show allocation by asset class and currency.
- Make market-data source and freshness visible.

### P1 — Trading analytics (read-only first)

- Import MT5 account and trade history through a safe, documented process.
- Store strategy and instrument metadata.
- Calculate trade count, win rate, average win/loss, expectancy, profit factor and drawdown.
- Compare backtest, out-of-sample, demo forward-test and live results.
- Display execution costs and data assumptions.
- Keep Pocket Option/OTC datasets explicitly labelled and isolated if they are ever imported.

### P2 — Market intelligence

- Display sourced market data and economic events.
- Show timestamps, provider and freshness.
- Support market context, volatility and correlation views.
- Cluster and summarize news with source attribution.
- Present scenarios as scenarios, not certainties.

### P2 — AI financial assistant

- Answer questions using authorized user data.
- Explain monthly spending and changes.
- Explain savings-goal progress.
- Summarize portfolio and trading analytics.
- Cite data provenance and disclose missing data and assumptions.
- Never silently invent transactions, prices, returns or user details.
- Do not frame output as guaranteed investment advice or guaranteed trading signals.

## 3. Out of scope for the first MVP

- Automated live trading or broker order placement.
- Direct bank credential collection.
- Unreviewed financial advice or automatic investment execution.
- Multi-user SaaS, billing and public onboarding.
- Complex tax filing or accounting automation.
- Dependence on opaque or unverifiable OTC price feeds.

## 4. Core domain distinctions

The product must distinguish at minimum:

- Income received vs. invoiced/expected revenue.
- Expense paid vs. planned expense.
- Cash balance vs. investment valuation.
- Realized vs. unrealized profit/loss.
- Personal vs. business funds.
- Emergency reserve vs. goal savings vs. experimental trading capital.
- Historical fact vs. estimate vs. forecast/scenario.

## 5. Key dashboard measures

- Net income received by month.
- Expenses by category.
- Net cash flow.
- Savings contribution and savings rate.
- Subscription run-rate and upcoming renewals.
- Eligible liquid savings for the target.
- Remaining amount and required monthly contribution.
- Asset allocation and net worth (separate from liquid goal savings).
- Realized trading P/L and trading risk metrics.

## 6. Non-functional requirements

- Privacy-first and private by default.
- Secure local storage and safe backup/export.
- No secrets in browser bundles or source control.
- Deterministic, tested financial calculations using decimal-safe arithmetic.
- Explicit currency and timezone handling.
- Accessible and responsive UI.
- Offline behavior clearly communicated.
- Data import must be validated and previewed before committing.
- Destructive operations require confirmation and preferably undo/backup.
- All external data must carry source and retrieval timestamp.

## 7. Initial acceptance criteria for P0

- A user can add, edit and delete a transaction.
- A user can define categories and recurring entries.
- Monthly totals reconcile with the underlying transactions.
- The dashboard clearly distinguishes income, expenses and net cash flow.
- The savings goal calculation uses only eligible liquid balances and verified contributions.
- Unrealized gains cannot silently increase the liquid savings goal.
- Data can be exported and restored in a documented format.
- Core finance screens remain usable without a network connection if offline support is enabled.
- Tests cover rounding, currencies, month boundaries, recurring transactions and goal calculations.

## 8. Open product questions

- What exact accounts and balances count toward the €50,000 target?
- Is the first release single-device/local-only, or is encrypted synchronization required?
- Which transaction import formats are needed first (CSV, bank exports)?
- Should the first version support multiple currencies or start with EUR and add FX later?
- Which existing money-management-app components can be reused without disrupting GitHub Pages deployment?
- What backup and recovery experience is acceptable?
