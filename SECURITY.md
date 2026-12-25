# Security Policy

## Supported release

Security reports should target the latest version on the default branch and the current development branch.

## Reporting a vulnerability

Please do not publish exploitable details in a public issue. Use GitHub's private vulnerability reporting for this repository if enabled, or contact the repository owner privately.

Include:

- affected file or component and version/commit;
- impact and realistic attack prerequisites;
- reproducible steps or a minimal proof of concept;
- suggested mitigation, if known.

Do not include real bank exports, personal financial data, passwords, API keys or broker credentials.

## Security boundaries

Wealth OS is currently a local-first browser application. It has no backend, authentication, bank feed, broker connection or cloud sync. Browser localStorage is not encrypted by the app. JSON backups are plaintext unless separately encrypted. Device/profile security and backup handling remain the user's responsibility.

Live trading and order placement are not implemented.
