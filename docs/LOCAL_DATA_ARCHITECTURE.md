# Local data architecture

CHESSMIND AI is designed to run without a CHESSMIND-operated backend.

## Primary database

The browser's IndexedDB database is named `chessmind-local`, version 1. The `records` object store uses the application key as its primary key and stores:

- `key`: stable, namespaced storage key
- `value`: structured-clone-compatible application value
- `updatedAt`: ISO timestamp for diagnostics and future migration tooling

The current store is intentionally a key-value store. It keeps existing application service contracts stable while moving the underlying persistence away from synchronous Web Storage and extension storage quotas. Future schema changes must increment the IndexedDB database version and use an idempotent `onupgradeneeded` migration.

## Migration and compatibility

The first database access copies the known legacy keys from `chrome.storage.local` in extension contexts or `localStorage` in the web runtime. Migration is non-destructive:

1. Read the existing IndexedDB records.
2. Read the allowlisted legacy keys.
3. Insert only keys that are not already present in IndexedDB.
4. Write the migration version marker in the same IndexedDB transaction as the copied records.
5. Write a secondary marker to the legacy store after the transaction completes.

Legacy records are deliberately retained. A failed migration rejects the operation rather than silently claiming that data was moved. The storage adapter retains extension-storage and localStorage fallbacks for contexts without IndexedDB.

## Persistence and recovery

At startup, the app requests persistent browser storage where supported and reports whether the browser granted it. The browser may deny the request. Persistent storage reduces automatic eviction risk but is not a replacement for backups. Users should export a profile backup before major updates or moving devices.

Profile backups are versioned JSON, limited to allowlisted application keys, validated on import, and capped at 10 MiB. Restore requires explicit confirmation and writes all selected values in one IndexedDB transaction. No remote application server is involved.

## Optional browser-native sync

Sync is off by default. The user must explicitly enable it in Profile Backup on each browser profile/device that should participate. When enabled, only `chessmind.preferences.v1` is written to `chrome.storage.sync`: analysis depth, variation count and explanation language.

Chrome's documented sync quotas are approximately 100 KiB total and 8 KiB per item. The sync record is size-checked before writing. Saved games, PGNs, engine analysis, review history and training progress remain local. Sync is supplied by the browser account; CHESSMIND does not create accounts, host data, or hold sync credentials.

Preference conflict handling is last-write-wins using the ISO `updatedAt` timestamp. Updates received through the browser storage change event are applied to the local IndexedDB copy and current UI. If browser sync is unavailable, the UI disables the opt-in and profile backup/restore remains the device-transfer path.

## Offline boundaries

Local board interaction, IndexedDB persistence, Stockfish analysis, coaching, tactical analysis, game review and training do not require network access. Syzygy tablebase probing is an optional external lookup and requires internet connectivity.

## Verification

- Unit tests validate opt-in behavior, local-vs-sync separation, and timestamp conflict resolution.
- Browser regression tests seed legacy localStorage data, verify migration into IndexedDB, exercise board interaction, and verify backup export/restore in Chromium and Firefox web runtimes.
- Extension regression tests exercise the Chromium Manifest V3 popup and side panel.
