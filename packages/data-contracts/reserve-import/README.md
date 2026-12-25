# Reserve import contract

A dependency-free Node.js module for validating a current Reserve v4 JSON backup and generating a no-write import preview for Wealth OS.

## Usage

```js
import { buildImportPreview } from "@wealth-os/reserve-import";

const preview = buildImportPreview(fileText, {
  transactions: [], // existing Wealth OS transactions for duplicate detection
});
```

This package does not persist data. The calling application must show the preview and obtain explicit confirmation before applying it.

See [the full contract](../../../../docs/RESERVE_IMPORT_CONTRACT.md).
