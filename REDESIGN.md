# Redesign

> The second redesign (December 2026) made the weekly amount the center of the app. `PRODUCT.md` and `DESIGN.md` describe the current state. The notes below record the first redesign and are kept for its decisions on storage, themes and accessibility, which still hold.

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
- [x] Financial insights
- [x] Cash flow: month picker, search, no matches, CSV import errors
- [x] Budgets: under, over
- [x] Recurring payments: active, paused
- [x] Assets & liabilities
- [x] Trading lab: position calculator (incomplete, invalid, result), metrics, strategy table, journal, CSV import
- [x] Market journal
- [x] Settings & data: preferences, objective, backups, danger zone

Dialogs:

- [x] Transaction, asset, liability, budget, trade, note, recurring item
- [x] Encrypted backup export and import, with wrong password and working states
- [x] Browser `confirm()` for delete, replace on import and reset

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
- The base path comes from `BASE_PATH`. Without it, GitHub Actions builds still use `/Wealth-OS/`.
- Screenshots and check scripts are in `.redesign/`, which git ignores. They use synthetic data.

- `src/App.tsx` is split into one file per screen in `src/screens`, dialogs in `src/dialogs` and CSV reading in `src/csv-import.ts`.
- The browser `confirm()` boxes are replaced by a dialog that starts on Cancel.
- Every change is checked with `validateState` before it is stored. Before, clearing the goal deadline or an asset date, a huge amount, or a CSV date such as 2026-02-30 was saved and made the app open empty the next time. Those values are now refused with a message.
- An over-budget bar and label use the warning color. They were green.
- Tables show 50 rows at a time. Search still covers all rows.
- The month in the lists is written in full, and dates follow the language.
- There are no scroll reveals. On a tool used every day they explain nothing.
- `tabs` and `skeleton` are ready for use. No screen needs tabs, and the skeleton is only used by the startup placeholder.

## Motion review

- Page change shortened from 320ms to 200ms, and instant from the keyboard.
- The Overview entrance no longer delays net worth, which was also the largest paint.
- Transition names are set once, and scroll is held with an animation on the snapshot. Changing them on the root element restyled the whole page on every navigation.
- Number and date formatters are kept instead of created for every cell.
- Exits use an ease-in curve because the brief asks for it. They last 200ms at most.

## Dependencies

No package was added. CSS and View Transitions cover all motion so far. The two font files (17 KB each) are from Fontsource, under the SIL Open Font License in `src/assets/fonts/OFL.txt`.

## Bundle, gzip

- Before: 100.2 KB JavaScript, 4.8 KB CSS, no fonts loaded.
- After: 106.9 KB JavaScript, 7.3 KB CSS, 34 KB fonts.
