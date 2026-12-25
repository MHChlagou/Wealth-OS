# Wealth OS

**Personal Finance, Investment & Trading Intelligence Platform**

Wealth OS is a private personal financial operating system for tracking cash flow, controlling spending, monitoring assets, reviewing market context, and evaluating trading-system performance.

## North-star objective

Work toward **€50,000 in liquid savings by 31 December 2027**, while building sustainable financial habits and additional income sources.

This is a planning target, not a forecast. The plan must not depend on speculative trading profits.

## Product principles

- **Capital preservation first:** emergency savings and goal savings stay separate from experimental trading capital.
- **Evidence over assumptions:** distinguish verified transactions, market data, estimates and scenarios.
- **Realized vs. unrealized:** never present unrealized gains as available cash.
- **Privacy by default:** personal financial data is sensitive; minimize collection and protect it.
- **Offline-friendly core:** preserve the existing money-management-app's static, client-side and offline-capable direction where practical.
- **Safe automation:** live trading is out of scope for the initial personal-finance MVP. Any future execution integration requires explicit controls, limits, audit logs and a kill switch.

## Planned modules

1. **Personal Finance** — income, expenses, budgets, subscriptions, savings and monthly close.
2. **Investment Tracker** — cash, savings, equities, ETFs, crypto and other declared assets.
3. **Market Intelligence** — sourced market context, economic events, data freshness and scenario analysis.
4. **Trading Analytics** — MT5 imports, strategy performance, backtest/forward-test comparisons and risk metrics.
5. **AI Financial Assistant** — explanations and summaries grounded in user data, with assumptions and uncertainty made explicit.

## Documentation

- [2027 Financial Independence Plan](docs/ROADMAP_2027_FINANCIAL_INDEPENDENCE.md)
- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Existing App Assessment](docs/EXISTING_APP_ASSESSMENT.md)
- [Reserve → Wealth OS Import Contract](docs/RESERVE_IMPORT_CONTRACT.md)
- [Local Reserve Import App](apps/web/README.md) — run with `python -m http.server 4173`, then open `/apps/web/`.

## Initial delivery sequence

1. Define and test the Reserve → Wealth OS data contract.
2. Build the import preview and explicit confirmation flow.
3. Establish the Wealth OS personal-finance and net-worth domain.
4. Add investment tracking and portfolio valuation.
5. Add read-only market intelligence and trading analytics.
6. Consider AI assistance only after the underlying data model and calculations are reliable.

## Security

- Never commit broker credentials, API keys, access tokens, bank credentials or personal account identifiers.
- Do not put secrets in frontend code or GitHub Pages builds.
- Keep live order execution separate from personal-finance features.
- Use synthetic data in demos, tests and screenshots.
- Treat financial exports and backups as sensitive.

## Status

**Phase:** Foundation and first integration implementation.  
**In progress:** [Reserve import contract PR](https://github.com/MHChlagou/Wealth-OS/pull/3).  
**Validated:** GitHub Actions contract test workflow passed for the implementation branch.  
**Not yet implemented:** import UI/persistence, investment tracking, market intelligence, trading analytics and AI assistant.
