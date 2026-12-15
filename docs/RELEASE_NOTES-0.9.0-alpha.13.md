# Prism 0.9.0-alpha.13 — Retained Token History and Recovery

Fix history totals decreasing when their source logs disappear or are rewritten. Confirmed numeric events now persist in a separate **usage-v2.json** ledger. Migration preserves the original **usage-v1.json** and saves a checkpoint before rereading available logs for numeric deduplication identities.

- Keep collected history after source deletion, moves and truncation. Reconcile returned logs and copied fork events without duplicate counts; conflicting rewritten evidence retains the prior record with a visible notice.
- Automatically keep a rolling previous checkpoint, **14 daily checkpoints** in the collector's timezone, migration/recovery checkpoints and damaged originals. Valid backups recover a missing/corrupt ledger; unrecoverable evidence reports an error rather than silently replacing history with an empty success.
- Add tray **恢复历史用量…** for selected schema-v6 numeric caches. Require consistent timestamped source rows and day/model aggregates, validate fork boundaries, skip duplicates and hold ambiguous evidence. Save a recovery checkpoint before adding accepted rows.
- Homepage/detail notices distinguish retained-source and recovered counts for the selected date/model range. **usage-recovery-last.json** records numeric results and a content hash locally.
- Retain automatic official model prices, including the exact GPT-6.3 Astra entry, and preserve local price supplements, settings and wallpaper storage.

Recovery cannot fabricate missing starting baselines or reconstruct all historical invoices. Old aggregate-only or inconsistent caches are insufficient, and held rows are not forced into the total. The local ledger remains bounded to 200,000 events/20,000 sources/64 MiB. Keep private external backups; old application versions use the preserved v1 index and do not consume v2 imports.

Download **Prism-Standalone-0.9.0-alpha.13-win-x64.zip** and its SHA256 file. This remains an unsigned Windows x64 alpha. [History retention/recovery tutorial](https://github.com/dandelion-fen/prism-for-codex/wiki/Usage-History).

Validation: **198 unit tests**, selected-range history notice browser coverage, retained-source/recovery/backup regressions, standalone RPC lifecycle and native layout checks. Private recovery evidence is excluded from publication.
