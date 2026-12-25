# Security and Privacy Baseline

## Current model

Wealth OS is a browser-only, local-first application. It has no server, accounts, bank connection, broker API, telemetry or cloud synchronization in this release.

## Data handling

- Records are stored in browser localStorage. Anyone with access to the unlocked browser profile may access them.
- Browser storage is not encrypted by this application. Device encryption and OS account security remain important.
- Standard JSON backups are plaintext. Password-encrypted backups use AES-256-GCM with PBKDF2 (310,000 iterations); the password is never stored and cannot be recovered.
- Browser localStorage remains plaintext in this release; encrypted backup files do not encrypt the live browser database.
- Never store passwords, API tokens, bank credentials or broker credentials.
- Never commit real financial exports, backups or personal account identifiers.
- Store backups in an encrypted, access-controlled location.

## Input and calculation safety

- Backup imports are capped at 10 MB and require the current schema version.
- CSV imports validate required headers, dates, numeric values, supported currencies and environment values.
- Amounts use integer minor units for authoritative totals.
- Different currencies are not silently converted or combined.
- Asset valuations are manual and carry a valuation date.
- Liquid-goal eligibility is explicit; unrealized trading gains are not included automatically.
- Transfers are excluded from income and expense totals.
- Trading analytics subtract recorded fees and depend on source data quality.

## Future backend requirements

Before cloud sync or API integration: threat model, MFA-capable authentication, authorization, tenant isolation, TLS, encryption at rest, managed secrets, rotation, audit logs, rate limiting, strict CORS, backup/deletion controls, dependency scanning and incident response.

## Trading execution boundary

No order execution is implemented. A future adapter must be isolated, default-disabled, demo-first, risk-limited, auditable, idempotent and equipped with a kill switch. Broker credentials must never ship in a browser bundle.
