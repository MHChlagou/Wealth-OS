# Wealth OS — Product Requirements (Initial Draft)

**Status:** Discovery draft informed by the existing Reserve application  
**Audience:** Product and engineering  
**Primary user:** The account owner (single-user, private deployment initially)

## 1. Product goal

Provide one trusted workspace to understand personal cash flow, track savings progress, review assets, and evaluate financial activity without mixing personal money, business money and speculative trading capital.

## 2. Existing capability baseline

The existing [money-management-app / Reserve](https://github.com/MHChlagou/money-management-app) already provides a substantial local-first finance experience. Its README and source model indicate support for:

- monthly salary and extra income;
- recurring subscriptions, bills and credit payments;
- one-off expenses and categories;
- savings pots and savings-goal tracking;
- monthly insights and category budgets;
- accounts and ledger transaction types in the domain model;
- backup export/import and CSV export;
- local persistence and offline/PWA deployment.

Wealth OS should extend this foundation rather than duplicate it. The exact implemented behavior must be confirmed through code and tests before reusing or changing individual features.

## 3. Scope priorities

### P0 — Integration and wealth overview

- Document the Reserve data model and current capabilities.
- Define a versioned, validated export/import contract.
- Define how salary, extra income, expenses, savings pots, accounts and ledger movements map into Wealth OS.
- Define eligible liquid savings for the savings target.
- Show a consolidated overview without changing the existing Reserve deployment.
- Identify gaps between current Reserve features and the wider Wealth OS vision.

### P1 — Investment and net-worth tracking

- Record accounts and asset holdings.
- Track cost basis, quantity, currency and valuation timestamp.
- Separate realized and unrealized profit/loss.
- Track liabilities and calculate net worth.
- Show allocation by asset class and currency.
- Make market-data source and freshness visible.
- Keep investment market value separate from liquid goal savings.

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

## 4. Out of scope for the first MVP

- Automated live trading or broker order placement.
- Direct bank credential collection.
- Unreviewed financial advice or automatic investment execution.
- Multi-user SaaS, billing and public onboarding.
- Complex tax filing or accounting automation.
- Dependence on opaque or unverifiable OTC price feeds.
- Replacing or disrupting the existing Reserve GitHub Pages deployment.

## 5. Core domain distinctions

The product must distinguish at minimum:

- Income received vs. invoiced/expected revenue.
- Expense paid vs. planned expense.
- Cash balance vs. investment valuation.
- Realized vs. unrealized profit/loss.
- Personal vs. business funds.
- Emergency reserve vs. goal savings vs. experimental trading capital.
- Historical fact vs. estimate vs. forecast/scenario.

## 6. Key dashboard measures

- Net income received by month.
- Expenses by category.
- Net cash flow.
- Savings contribution and savings rate.
- Subscription run-rate and upcoming renewals.
- Eligible liquid savings for the target.
- Remaining amount and required monthly contribution.
- Asset allocation and net worth (separate from liquid goal savings).
- Realized trading P/L and trading risk metrics.

## 7. Initial acceptance criteria for P0

- A versioned export/import contract is documented.
- Imported data is validated and previewed before it changes the user's data.
- Duplicate transactions can be detected or safely reconciled.
- Monthly totals reconcile with the source data.
- The savings goal calculation uses only eligible liquid balances and verified contributions.
- Unrealized gains cannot silently increase the liquid savings goal.
- The existing Reserve app continues to build and deploy unchanged.
- Tests cover rounding, currencies, month boundaries, import validation and goal calculations.

## 8. Open product questions

- What exact accounts and balances count toward the savings target?
- Should Wealth OS first consume a user-exported Reserve backup, a dedicated CSV, or both?
- Is the first release single-device/local-only, or is encrypted synchronization required?
- Which transaction import formats are needed first (CSV, bank exports)?
- Should the first version support multiple currencies or start with EUR and add FX later?
- Which Reserve domain modules are safe to reuse without creating a breaking dependency?
- What backup and recovery experience is acceptable?
