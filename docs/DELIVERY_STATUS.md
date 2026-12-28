# Delivery Status

**Last updated:** 28 December 2026  
**Implementation branch:** `redesign/weekly-money`

## Delivered in the current branch

- Responsive React/TypeScript/Vite application shell and installable offline shell.
- Weekly amount with three first questions, an example that is never saved, and a month strip.
- Weekly check: statement, sorting, amounts, changes, one step.
- Bank statement import (French and English layouts) with preview, duplicate detection and learned categories.
- One-line entry, editable records and undo.
- Limits that carry over and due dates that move on by themselves.
- Four-entry menu; trading lab as an optional module with live, paper and backtest results apart.
- Hidden amounts, share picture without amounts, storage protection request and copy reminder.
- Income/expense/transfer transaction ledger.
- Monthly category budgets.
- Recurring payments and subscription planner.
- Assets and liabilities with currency-scoped totals.
- Liquid savings objective and required contribution pace.
- Trading journal and imported closed-trade analytics.
- Market hypothesis journal.
- JSON backup export/import and local recovery snapshot preservation.
- Reserve backup adapter for ledger, recurring templates, monthly records, account balances and savings pots.
- Transaction and trading CSV import with validation and duplicate detection.
- Currency-scoped wealth snapshot engine with net worth, asset allocation, unrealized asset P/L and valuation freshness calculations.
- Overview warnings for stale and future-dated asset valuations.
- Manual, currency-scoped net worth history snapshots with same-day upsert, backup compatibility and a responsive trend chart (up to 12 captures).
- Password-encrypted backup export and import.
- All active ISO 4217 currencies with their own decimals.
- English and French interface.
- Light, dark and system appearance.
- Unit tests and GitHub Actions typecheck/test/build workflow.

## Latest verified checks

CI validation covers formatting, dependency audit, lint, unit tests and the production build. Tests render every screen, empty and filled, in both languages.

## Intentionally not delivered

- Direct bank/open-banking feeds.
- Broker or MT5 live connections.
- Live market data, news and economic calendar.
- FX conversion and multi-currency consolidated net worth.
- Cloud synchronization, remote accounts or multi-user SaaS.
- AI provider integration.
- Automated trading or order placement.

These are not safe to fake. They need external provider choices, API access, legal/licensing review, credentials and a backend threat model.

## Remaining engineering hardening

- Review npm audit advisories and upgrade affected dependency ranges.
- Add browser-level end-to-end tests for backup recovery and imports.
- Reconcile account and savings-pot identities across multiple Reserve exports in the standalone IndexedDB import preview before treating it as the primary import path.
- Add export/restore and deletion controls for the standalone IndexedDB import history.
- Reconcile account balances with imported transactions; balances are confirmed by hand in the weekly check.
- Review accessibility with keyboard and screen-reader testing.
