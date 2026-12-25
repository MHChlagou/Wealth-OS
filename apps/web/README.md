# Wealth OS web shell

A dependency-free, static browser app for the first Reserve import workflow.

## Run locally

From the repository root, serve the repository over HTTP (IndexedDB and Web Crypto require a secure context):

```bash
python -m http.server 4173
```

Open `http://localhost:4173/apps/web/`.

## Data handling

- JSON parsing and validation run in the browser.
- A SHA-256 fingerprint prevents importing the exact same file twice.
- Preview requires explicit user confirmation.
- Confirmed import batches are written atomically to IndexedDB.
- No backend, network upload, bank credentials or broker credentials are used.
- Clearing this browser's site data removes local imports. This first version does not yet include export/restore of Wealth OS data.

This is an initial import workflow, not the complete Wealth OS application.
