# Wealth OS — Architecture Notes (Initial)

**Status:** Initial principles; not a final technology decision.

## 1. Starting point

The existing money-management-app was described as a static, client-side application deployed on GitHub Pages with offline-capable behavior. Inspect that repository and its implementation before selecting a migration strategy or duplicating existing functionality.

## 2. Architectural boundaries

Keep these domains separate:

- Personal finance: transactions, budgets, recurring items, savings goals.
- Wealth tracking: accounts, holdings, liabilities and valuations.
- Market intelligence: read-only external data, news and economic calendar.
- Trading analytics: imported trade history, backtests, forward tests and risk metrics.
- Execution adapters: explicitly isolated from the above and disabled by default.

## 3. Proposed logical layout

```text
wealth-os/
├── apps/
│   ├── web/                 # Personal finance and wealth dashboard
│   └── api/                 # Optional backend for sync/integrations
├── packages/
│   ├── finance-core/        # Money, budget, cash-flow and portfolio domain
│   ├── market-data/         # Provider adapters and normalization
│   ├── trading-analytics/   # Performance and risk calculations
│   └── shared-types/        # Shared schemas and types
├── docs/
└── README.md
```

This is a conceptual layout only. Do not scaffold it until the existing application has been inspected and the user has approved the implementation direction.

## 4. Data and calculation principles

- Store monetary values using decimal-safe representations (for example integer minor units where appropriate, or a decimal library).
- Never use binary floating-point arithmetic for authoritative financial totals.
- Every transaction must have an amount, currency, effective date and type.
- Store timestamps in a consistent format and render them in the user's selected timezone.
- Preserve source/provider and retrieval timestamp for external data.
- Distinguish missing data from zero.
- Keep historical transactions immutable where auditability matters; use explicit correction/reversal records when appropriate.
- Separate cash balances from market valuations and unrealized P/L.

## 5. Persistence and privacy

- Prefer local-first storage for the initial personal-finance experience if it meets backup and recovery requirements.
- Define export and restore formats before adding complex integrations.
- Treat browser storage, exports and backups as sensitive.
- Consider encryption at rest and an explicit recovery strategy before cloud synchronization.
- Do not collect bank passwords or broker passwords.
- Do not commit credentials, tokens or personal financial exports to Git.

## 6. External integrations

- Use provider adapters rather than coupling domain logic to one broker or market-data vendor.
- Validate and normalize all imported records.
- Display source, timestamp, currency and data freshness.
- Make import preview and duplicate detection part of the workflow.
- Start with read-only imports and analytics.
- Never place broker secrets in a static frontend or GitHub Pages bundle.

## 7. Trading safety boundary

Live order execution is not part of the initial MVP. If introduced later, it must be an isolated service with:

- Explicit opt-in and environment selection (demo/live).
- Per-trade, daily and aggregate exposure limits.
- A kill switch and fail-closed behavior.
- Idempotency and duplicate-order protection.
- Complete audit logs.
- Credential isolation and least privilege.
- Tests for disconnects, stale data, rejected orders and partial fills.

## 8. Quality attributes

- Deterministic calculations with unit tests.
- Responsive and accessible interface.
- Offline behavior clearly indicated.
- Portable data export and documented restore.
- Minimal external dependencies in the core finance workflow.
- Observability for imports and integrations without leaking sensitive data.

## 9. Architecture decisions still open

- Reuse strategy for the existing money-management-app.
- Frontend framework and state management.
- Local persistence technology.
- Whether/when an API backend is necessary.
- Encrypted synchronization and backup model.
- Market-data providers and licensing.
- Authentication model if remote access is introduced.
