# Reserve → Wealth OS Import Contract

**Contract:** 1.0.0  
**Status:** Initial implementation  
**Source:** Reserve 3.x, current persisted state schema v4  
**Import mode:** User-controlled file import; preview only; no automatic persistence

## 1. Source format

Reserve exports a JSON backup envelope:

- `format`: `reserve-backup`
- `backupVersion`: `1`
- `exportedAt`: ISO timestamp
- `appVersion`: Reserve application version
- `data`: Reserve AppState

The current Reserve state is version `4`. Its source model includes currency, default salary, savings target percentage, categories, recurring items, monthly records, savings pots, accounts and ledger transactions.

Legacy raw AppState JSON is accepted only when its state version is 4. For older v1–v3 backups, open the backup in Reserve and export a fresh backup after Reserve has migrated it. Wealth OS does not independently reproduce Reserve's migration rules.

## 2. Canonical mapping

| Reserve source | Wealth OS import representation         | Rule                                                                                    |
| -------------- | --------------------------------------- | --------------------------------------------------------------------------------------- |
| `accounts`     | `accounts`                              | Preserve account type, opening balance, currency and archived status.                   |
| `ledger`       | `transactions`                          | Preserve signed amount, date, type, description, category and transfer identity.        |
| `pots`         | `savingsPots`                           | Preserve target and contributions as goal allocations.                                  |
| `recurring`    | `recurringCommitments`                  | Preserve recurring amount, cadence, category and active state.                          |
| `months`       | `monthlySnapshots`                      | Preserve salary, extra income, overrides and one-off expenses as monthly planning data. |
| `categories`   | Source metadata for category references | Category IDs are retained on mapped records.                                            |

All mapped monetary amounts become integer minor units and retain their ISO currency code. Currency conversion is deliberately not performed.

## 3. No-double-counting rules

1. Monthly salary, extra income and one-off expenses remain monthly planning snapshots. They are **not** synthesized into ledger transactions.
2. Account balances are derived from opening balances plus signed ledger movements. A copied current balance is not imported.
3. Savings-pot contributions represent allocations/goals. They are not additional cash assets and must not be added to account balances.
4. Unrealized investment gains and trading P/L are outside this Reserve import.
5. A duplicate transaction match uses account, date, signed minor-unit amount, type and normalized description. Matching is multiset-based so repeated identical purchases are not all discarded.

## 4. Validation and safety

- Accept only the current Reserve state version 4 and supported backup envelope version 1.
- Reject invalid JSON, imports larger than 10 MiB, unknown currency codes, malformed month keys, unsafe object keys, invalid dates, invalid amounts, duplicate IDs, unknown account references and unbalanced transfer pairs.
- Do not mutate the source object.
- Do not persist or merge imported data during preview.
- Prefix imported IDs with `reserve:` to avoid collisions with Wealth OS-native records.
- Never commit real financial exports, account identifiers, or secrets to the repository.

## 5. Preview output

The importer returns a deterministic preview containing source metadata, currency, counts, mapped accounts, new ledger transactions, detected duplicates, savings pots, monthly snapshots, recurring commitments and warnings. A later UI must require explicit user confirmation before persistence.

## 6. Known limitations

- This first contract does not convert currencies.
- It does not import bank-statement CSV files.
- It does not infer a current cash balance from monthly snapshots.
- It does not merge two different currencies into one net-worth total.
- It does not implement the import confirmation/persistence UI.
- Historical v1–v3 backups must be re-exported by the current Reserve application.

## 7. Local test

From this package directory:

```bash
npm test
```

The tests use synthetic fixtures only.
