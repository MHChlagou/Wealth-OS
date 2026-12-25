# Existing App Assessment — Reserve / money-management-app

**Review date:** 25 December 2026  
**Repository:** [MHChlagou/money-management-app](https://github.com/MHChlagou/money-management-app)  
**Branch reviewed:** main  
**Purpose:** Determine how Wealth OS should build on the existing personal-finance product.

## 1. Executive conclusion

The existing repository is not a blank starter. It is an established personal-finance PWA named **Reserve**, currently declaring version **3.0.1**. It already covers a large part of the personal budget and savings workflow.

**Recommendation:** preserve Reserve as the existing Personal Finance foundation. Build Wealth OS as the broader wealth, investment, market-intelligence and trading-analytics workspace. Integrate incrementally through a documented, versioned data contract. Do not rewrite or move Reserve source code as the first step.

## 2. Repository and stack observed

- Repository: `MHChlagou/money-management-app`
- Default branch: `main`
- Product name in README: Reserve
- Package version: 3.0.1
- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- vite-plugin-pwa
- Recharts
- Motion
- GitHub Actions workflows for CI and deployment
- GitHub Pages deployment documented in README

## 3. Existing user-facing features described in README

- Monthly financial view with salary, extra income, recurring costs and one-off expenses.
- Savings pots with targets, contributions and history.
- Calendar view for payment dates.
- Recurring subscriptions, credits and bills, including billing intervals and pause/resume.
- Insights, category budgets, spending charts and yearly overview.
- English and French language support.
- Settings for currency, savings goal, default salary, theme and categories.
- Backup export/import and CSV export.
- PWA installation on desktop and mobile, with offline use.
- README states that data stays on the user's device.

## 4. Domain and persistence observations

The inspected source files show:

- `src/lib/types.ts` defines AppState version 4, categories, recurring items, month records, one-off expenses, savings pots, accounts and ledger transactions.
- `src/lib/calc.ts` calculates monthly income, recurring costs, one-off expenses, savings-pot contributions, remaining money and category totals.
- `src/lib/store.ts` uses a local external store, localStorage persistence, IndexedDB snapshot mirroring and recovery handling.
- `src/lib/backup.ts` contains backup-related logic.
- `src/lib/statementImport.ts` contains statement-import logic.
- `src/lib/ledger.ts` contains ledger-related operations.
- `src/lib/insights.ts` contains spending insight logic.
- `tests/` contains automated tests.
- `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` exist.

This assessment is based on repository metadata, README and selected source files. It is not a complete line-by-line code audit, security audit or execution of the CI pipeline.

## 5. What Wealth OS should add

Prioritize capabilities not already clearly covered by Reserve:

1. Consolidated wealth/net-worth view across cash, savings, liabilities and investments.
2. Investment holdings and performance with source and valuation timestamps.
3. Market intelligence: economic calendar, macro context, market data freshness and sourced news.
4. Trading analytics: MT5 imports, strategy-level performance and backtest/forward-test/live comparisons.
5. AI assistant that explains the user's verified financial data and clearly labels estimates/scenarios.

## 6. Integration strategy

### First iteration — no source changes to Reserve

- Define a versioned JSON import/export contract.
- Map Reserve's existing concepts into Wealth OS.
- Validate imported backups before use.
- Provide import preview and duplicate detection.
- Preserve the existing Reserve GitHub Pages deployment and offline behavior.

### Later iterations

- Consider extracting shared finance calculations/types only if this can be done without breaking Reserve.
- Consider local-first unified navigation after the data contract is stable.
- Introduce a backend only if a concrete requirement (for example encrypted multi-device synchronization) justifies its cost and security complexity.

## 7. Constraints to preserve

- Do not break the existing GitHub Pages Actions deployment.
- Do not remove or bypass local-first/offline behavior.
- Do not silently change the existing backup format.
- Do not expose personal finance data to third parties without explicit consent.
- Do not put bank or broker credentials in frontend code.
- Keep trading execution out of the initial Wealth OS MVP.

## 8. Suggested next engineering task

**Design and test the Reserve-to-Wealth-OS data contract.**

Deliverables:

- A versioned schema.
- Field mapping for income, expenses, recurring items, savings pots, accounts and ledger transactions.
- Validation and migration rules.
- Synthetic fixtures based on the schema (never real personal financial exports).
- Unit tests for import validation, duplicates, currency handling and savings-goal eligibility.
