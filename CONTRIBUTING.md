# Contributing

## Development setup

- Use Node.js 22 (see `.nvmrc`).
- Install dependencies with `npm ci`.
- Start the app with `npm run dev`.

## Before opening a pull request

Run:

```bash
npm run format
npm run format:check
npm run lint
npm test
npm run build
npm audit --audit-level=moderate
```

## Engineering rules

- Keep personal financial data out of source control, tests and screenshots.
- Use synthetic fixtures only.
- Preserve integer minor-unit money handling and currency separation.
- Do not silently add FX conversions, live quotes or forecasts without provenance.
- Keep Reserve import backward compatibility and do not modify the Reserve repository from Wealth OS changes.
- Keep broker execution disabled and secrets out of frontend code.
- Add tests for financial calculations and import validation.
