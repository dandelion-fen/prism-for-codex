# Maintenance Center — Diagnostics and Backup Previews

Available in **alpha.18**. Open **维护中心** beside the native dashboard's activity control, or choose **维护中心 · 诊断与备份…** in the Prism tray menu. Codex stays open. Nothing is sampled or restored automatically when this window is opened.

![Native maintenance center with synthetic diagnostic and backup values](../images/maintenance-alpha18-synthetic.png)

*Alpha.18 native preview captured on 2026-12-18 with synthetic data. This illustrates the implemented controls, not a live-account recovery or a performance benchmark.*

## Read the diagnostic status

**刷新诊断** shows the Prism version, connection/attached-page count, last native scan duration and result, aggregate API query success/error counts, and the number of Prism roots/styles in attached Codex pages. The installation location appears locally at the top to help identify an old shortcut; it is excluded from exported reports. The OS free-memory figure is labeled separately from Windows Available memory and private committed memory.

## Collect a short sample

1. Reproduce the slowdown, then click **采样 30 秒**.
2. Keep the workload comparable. Sampling stops after approximately 30 seconds; **取消采样** or closing the maintenance window stops it early.
3. Read the average CPU percentage, normalized across logical processors. Memory samples distinguish private committed memory from working set.
4. Click **导出诊断报告**, choose a local JSON file and review it before sharing.

The CPU/memory sample includes only the native Prism process and its own bundled backend. **It excludes Codex rendering/GPU overhead and other applications.** Low native/backend CPU does not rule out a visual-effects problem. The report's status/settings are a point-in-time inspection, not continuous monitoring. Use [Performance](Performance.md) for controlled pause/on comparisons.

Diagnostic exports contain version/platform, aggregate health, selected effect parameters and optional process samples. They omit installation/source paths, chat text, model IDs, usage amounts, account names/addresses and API keys. Backup metadata and restore tokens are not included. Export saves locally and does not upload a report or create an issue.

## Browse backups

**刷新备份列表** lists rolling previous, daily and migration/recovery checkpoints from Prism's fixed numeric-history backup directory. Validated entries show event count, deduplicated Token total and recorded date range. An invalid entry is labeled **校验失败**. Up to 100 recognized entries are shown. To avoid a large eager read, some entries can show **待预览校验** with unknown counts; selecting one for preview performs full validation.

The existing automatic policy retains 14 daily checkpoints plus the rolling previous and migration/recovery checkpoints. This browser does not delete checkpoints or include arbitrary files. The list is not a complete-PC backup. [History files and protection](Usage-History.md).

## Preview and merge numeric history

1. Select the intended backup and click **预览所选备份**. This step does not modify the ledger.
2. Review **新增** events/Token, **重复** events and **冲突待核查** events. The preview also holds the before/after numeric summary; only accepted missing evidence is mergeable.
3. If there are additions, click **确认合并恢复** and confirm the native dialog. A recovery checkpoint is saved before the write. Existing newer events remain; duplicates and conflicting evidence are not imported.
4. Refresh the usage dashboard with **全部记录 / 全部模型** to review retained history. Repeating the same merge adds no duplicates; returned source logs and restarts are reconciled.

Each preview is single-use, valid for ten minutes and bound to the selected file contents and current event evidence. A newly persisted event or changed candidate can require another preview. During an active scan/recovery, wait and retry. A foreign collector timezone, damaged data, unsupported schema, uncertain identities or collection limits can prevent additions; do not rename a file or edit counters to bypass validation.

Merge restores numeric Token history only. It does not roll back prices, Codex conversations, wallpaper history or encrypted API accounts. It cannot reconstruct never-recorded data. Legacy **恢复历史用量…** remains a separate tray action for the documented schema-v6 cache. Keep original backups private; never upload a raw ledger in an issue.

## Visual presets

Inside Codex, open the palette → **更多 → 性能预设** for **轻量 / 均衡 / 完整 / 恢复原设置**. These change rendering options without changing the collector schedule. Existing settings remain on upgrade. [Preset behavior and comparison steps](Performance.md).
