# Wealth OS — Architecture Notes (Initial)

**Status:** Initial architecture direction, informed by inspection of the existing personal-finance application.  
**Decision status:** Reuse strategy recommended; no source-code migration has been performed.

## 1. Existing application assessment

The account already owns a working personal-finance PWA:

- Repository: [MHChlagou/money-management-app](https://github.com/MHChlagou/money-management-app)
- Product name in its README: **Reserve**
- Current version declared in package metadata: **3.0.1**
- Stack: React 19, TypeScript, Vite 8, Tailwind CSS 4 and vite-plugin-pwa.
- Deployment: GitHub Actions workflow for GitHub Pages.
- Local-first behavior: README states that user data stays on the device.
- Persistence code uses localStorage and mirrors snapshots to IndexedDB, with recovery handling.
- Existing domain includes monthly salary and extra income, recurring expenses, one-off expenses, categories, savings pots, accounts and ledger transactions.
- Existing capabilities include backup export/import, CSV export, monthly insights, budgets and multilingual UI.

Relevant source locations inspected:

- `src/lib/types.ts` — AppState, categories, recurring items, month records, savings pots, accounts and ledger types.
- `src/lib/calc.ts` — monthly calculations, recurring line resolution, savings-pot totals and category summaries.
- `src/lib/store.ts` — client-side state, persistence and recovery.
- `src/lib/backup.ts` and `src/lib/statementImport.ts` — backup/import-related functionality.
- `src/lib/ledger.ts` — ledger domain logic.
- `.github/workflows/deploy.yml` — deployment workflow.
- `README.md` — product behavior, install and deployment instructions.

This is a repository-level review, not a full security audit or runtime test.

## 2. Recommended product boundary

Do not rebuild the existing personal-finance tracker from scratch.

Treat the current Reserve application as the proven **Personal Finance foundation**. Wealth OS should become the broader product and integration layer around it, adding capabilities that are not already covered:

- consolidated wealth and net-worth view;
- investment holdings and performance;
- market intelligence with source/freshness metadata;
- read-only trading analytics and strategy validation;
- later, an AI assistant grounded in the user's own data.

The existing Reserve repository should remain independently deployable and its GitHub Pages workflow must not be disrupted.

## 3. Integration options

Evaluate these options before changing source code:

1. **Shared domain package:** extract stable finance types/calculations into a package only if the existing app can consume it without breaking its static build.
2. **Versioned export/import contract:** initially exchange data through documented, user-controlled JSON/CSV exports. This is the lowest-risk integration path.
3. **Local-first unified app:** later, bring the Reserve finance experience into Wealth OS while preserving offline behavior and backup compatibility.
4. **Backend synchronization:** defer until there is a clear requirement for multi-device sync or external integrations; design encryption, authentication and recovery first.

Recommended first step: document the existing data model and build an import/export contract. Do not introduce a backend just to connect two frontends.

## 4. Logical product boundaries

Keep these domains separate:

- Personal finance: transactions, budgets, recurring items, savings goals.
- Wealth tracking: accounts, holdings, liabilities and valuations.
- Market intelligence: read-only external data, news and economic calendar.
- Trading analytics: imported trade history, backtests, forward tests and risk metrics.
- Execution adapters: explicitly isolated from the above and disabled by default.

## 5. Proposed logical layout

```text
wealth-os/
├── apps/
│   ├── web/                 # Wealth and investment workspace
│   └── api/                 # Optional backend; only if justified
├── packages/
│   ├── finance-core/        # Shared money and portfolio domain (future)
│   ├── data-contracts/      # Import/export schemas and validation
│   ├── market-data/         # Provider adapters and normalization
│   ├── trading-analytics/   # Performance and risk calculations
│   └── shared-types/        # Shared schemas and types
├── docs/
└── README.md
```

This is a conceptual layout only. Do not scaffold it until the data contract and reuse strategy are agreed.

## 6. Data and calculation principles

- Store monetary values using decimal-safe representations (for example integer minor units where appropriate, or a decimal library).
- Never use binary floating-point arithmetic for authoritative financial totals.
- Every transaction must have an amount, currency, effective date and type.
- Store timestamps consistently and render them in the user's selected timezone.
- Preserve source/provider and retrieval timestamp for external data.
- Distinguish missing data from zero.
- Keep historical transactions immutable where auditability matters; use explicit correction/reversal records when appropriate.
- Separate cash balances from market valuations and unrealized P/L.
- Define import/export schema versions and migration rules.

## 7. Persistence and privacy

- Preserve Reserve's local-first and offline-capable behavior for the existing finance workflow.
- Define export and restore formats before adding complex integrations.
- Treat browser storage, exports and backups as sensitive.
- Consider encryption at rest and an explicit recovery strategy before cloud synchronization.
- Do not collect bank passwords or broker passwords.
- Do not commit credentials, tokens or personal financial exports to Git.

## 8. External integrations

- Use provider adapters rather than coupling domain logic to one broker or market-data vendor.
- Validate and normalize all imported records.
- Display source, timestamp, currency and data freshness.
- Make import preview and duplicate detection part of the workflow.
- Start with read-only imports and analytics.
- Never place broker secrets in a static frontend or GitHub Pages bundle.

## 9. Trading safety boundary

Live order execution is not part of the initial MVP. If introduced later, it must be an isolated service with:

- Explicit opt-in and environment selection (demo/live).
- Per-trade, daily and aggregate exposure limits.
- A kill switch and fail-closed behavior.
- Idempotency and duplicate-order protection.
- Complete audit logs.
- Credential isolation and least privilege.
- Tests for disconnects, stale data, rejected orders and partial fills.

## 10. Quality attributes

- Deterministic calculations with unit tests.
- Responsive and accessible interface.
- Offline behavior clearly indicated.
- Portable data export and documented restore.
- Minimal external dependencies in the core finance workflow.
- Observability for imports and integrations without leaking sensitive data.

## 11. Architecture decisions still open

- Whether Wealth OS initially links to Reserve or gradually absorbs its finance UI.
- Versioned export/import contract and supported schema.
- Whether a shared finance package is worth extracting.
- Frontend framework and state management for the Wealth OS shell.
- Local persistence technology for any new Wealth OS data.
- Whether/when an API backend is necessary.
- Encrypted synchronization and backup model.
- Market-data providers and licensing.
- Authentication model if remote access is introduced.
