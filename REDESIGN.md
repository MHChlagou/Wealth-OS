# Redesign

## Assumptions

- App: a local-first personal finance app for tracking cash flow, budgets, net worth and trading results.
- Audience: one private user, on a phone and a laptop, in English or French.
- Brand constraints: none. The name stays. The old mark was a placeholder, so it is replaced.

## Stack

React 19, TypeScript, Vite 7, plain CSS. `npm run build` writes to `dist/`. There is no router: a `page` state selects one of nine screens and the URL never changes, so there are no deep links to break and no `404.html` is needed.

## Checklist

Screens, each with its populated and empty state:

- [x] App shell: sidebar, top bar, bottom bar, menu drawer, theme toggle, toast, startup placeholder
- [x] Overview: valuation alert, net worth and history, monthly cash flow, savings objective, allocation
- [ ] Financial insights
- [ ] Cash flow: month picker, search, no matches, CSV import errors
- [ ] Budgets: under, over
- [ ] Recurring payments: active, paused
- [ ] Assets & liabilities
- [ ] Trading lab: position calculator (incomplete, invalid, result), metrics, strategy table, journal, CSV import
- [ ] Market journal
- [ ] Settings & data: preferences, objective, backups, danger zone

Dialogs:

- [ ] Transaction, asset, liability, budget, trade, note, recurring item
- [ ] Encrypted backup export and import, with wrong password and working states
- [ ] Browser `confirm()` for delete, replace on import and reset

There is no network loading. The only waits are startup and backup encryption.

## Behavior that must survive

- State is saved to `wealth-os:v1` on every change, with the recovery copy in `wealth-os:v1:recovery`.
- All form validation, currency decimals and date limits.
- CSV import, duplicate detection, backup import and export, plain and encrypted.
- Confirmation before anything is deleted or replaced.
- English and French, and the light, dark and system themes without a flash at startup.
- Offline use through the service worker.
- There were no keyboard shortcuts or deep links.

## Decisions

- Overview is the reference screen: it has the widest mix of figures, a chart, lists, an alert and empty states.
- Net worth leads. The old row of four equal cards repeated numbers shown lower on the page. All its values are still on the screen.
- Expenses are neutral, not orange or red.
- The theme button in the top bar switches between light and dark. "System" stays the default and is still in Settings.
- The month picker and dates use the full month name in the user's language.
- The chart axis always includes zero, so a small change does not look large.
- The bottom bar replaces the hamburger button below 896px.
- The app mark, icon and manifest colors change to match.
- Screens that are not rebuilt yet use their old rules, mapped to the new tokens, in `src/styles/legacy.css`. That file is deleted at the end of the roll-out.
- The base path comes from `BASE_PATH`. Without it, GitHub Actions builds still use `/Wealth-OS/`.
- Screenshots and check scripts are in `.redesign/`, which git ignores. They use synthetic data.

## Dependencies

No package was added. CSS and View Transitions cover all motion so far. The two font files (17 KB each) are from Fontsource, under the SIL Open Font License in `src/assets/fonts/OFL.txt`.

## Bundle, gzip

- Before: 100.2 KB JavaScript, 4.8 KB CSS, no fonts loaded.
- After Phase 2: 104.3 KB JavaScript, 8.1 KB CSS, 34 KB fonts. The CSS still includes the old rules.
