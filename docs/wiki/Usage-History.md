# Retain and Recover Usage History

**Available in Prism 0.9.0-alpha.13.** Confirmed token events now remain in a private local ledger when Codex removes, moves, truncates or rewrites source logs. Date/model filters still control the displayed total; cached input is included in input once.

## Automatic protection

- On the first alpha.13 scan, Prism validates the existing **usage-v1.json**, saves a migration checkpoint and creates **usage-v2.json**. The original v1 file is preserved. Available logs are reread to establish exact numeric event identities.
- Source deletion marks the source as missing while retaining its confirmed events. A moved or returned log can supply the same events without adding them again. Copied fork history is deduplicated.
- A rewrite that disagrees with a previously confirmed event retains the earlier count and discloses a conflict. An ambiguous starting cumulative total is not added as new usage.
- Before replacing the ledger, Prism writes a rolling previous checkpoint and one daily checkpoint in the collector's timezone. It retains **14 daily checkpoints**, plus migration/recovery checkpoints and preserved invalid originals. Writes are staged and flushed before rename.
- If the current ledger is missing or invalid at startup, Prism tries the newest valid checkpoint. A damaged current file is preserved. If no valid recovery evidence exists, Prism reports an error rather than writing an empty replacement over the existing data.

This protects already collected events; it does not reconstruct events that were never recorded or already lost before migration. The ledger currently accepts up to 200,000 events, 20,000 tracked sources and 64 MiB per file. Reaching collection/validation limits is disclosed. Keep an additional private copy before extensive local cleanup.

## What the usage panel shows

Both homepage and detailed usage show **历史用量已持久保留**. When applicable, the notice includes selected-range tokens whose source is missing/rewritten and tokens restored from old numeric details. Filters apply to these counts too. Backup recovery and unresolved count conflicts have separate messages. A retained historic event is not a new request or a zero-usage day.

## Recover old numeric details

For Prism's own rolling/daily/recovery checkpoints, use **维护中心 → 刷新备份列表 → 预览所选备份 → 确认合并恢复** from alpha.18. This merges accepted missing events while preserving newer records, with a pre-write checkpoint and changed/expired-preview rejection. It does not overwrite the current ledger with an old file. [Full maintenance tutorial](Maintenance.md). The legacy-cache import below is a separate workflow.

1. Keep the original cache and all backup copies. Start alpha.13 and let **刷新用量** finish its initial scan.
2. Right-click the Prism system-tray icon and choose **恢复历史用量…**.
3. Select a local **schema-v6 numeric usage cache JSON** containing both per-source day/model aggregates and timestamped numeric source rows. An exported picture or a headline total is insufficient.
4. Prism checks the rows against every per-source day/model aggregate, validates dates/counters/session identity/fork boundary, and compares exact timestamp/model/numeric identities with recorded history.
5. Before adding accepted rows, Prism saves a recovery checkpoint. Its activity record reports added events/tokens, duplicates and held items. **usage-recovery-last.json** stores the last numeric result and source-content hash without the original source path or raw session IDs.
6. Open detailed usage and select **全部记录 / 全部模型**. The notice identifies recovered historical tokens. Reimporting the same accepted evidence adds no duplicate tokens. Source return is reconciled with recovered rows.

Inconsistent sources, same-time conflicting counters, inherited rows at/before the fork boundary and existing v1 records without enough deduplication evidence are held. No software providing the old cache must be installed or running. Prism does not search for or auto-import arbitrary external caches. Recovery is an explicit local file selection and never uploads data.

## Files and rollback

All files are under **%LOCALAPPDATA%/Prism for Codex/Standalone/**:

| File/folder | Purpose |
| --- | --- |
| **usage-v2.json** | Current retained numeric events, event timestamps, model IDs, hashed source/session identifiers and scan offsets |
| **usage-v1.json** | Preserved original pre-migration index |
| **usage-backups/** | Rolling previous, 14 daily snapshots, migration/recovery checkpoints and preserved invalid files |
| **usage-recovery-last.json** | Latest numeric import result and source-content hash |
| **pricing.json** / **official-prices-v1.json** | Separate price data; history recovery does not replace these files |

Exit Prism fully before manual file restoration. Copy the entire data directory to a private location first. To restore a chosen valid v2 checkpoint, preserve the current ledger under another name and copy that checkpoint as **usage-v2.json**; then reopen Prism. Prefer automatic startup recovery for accidental corruption. Older Prism releases continue to use their separate v1 index and do not read new v2 imports.

The ledger and its backups contain private usage metadata. They are excluded from source/releases and should not be posted in issues. Message text, prompts, tool arguments, keys and raw paths are not retained. [Usage statistics](Usage-Statistics.md) · [Privacy](Privacy-and-Permissions.md) · [Troubleshooting](Troubleshooting.md).
