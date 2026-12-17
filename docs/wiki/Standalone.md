# Install Prism Standalone 0.9.0-alpha.17

**Windows x64 preview. Codex is the only external application required.** Prism includes its own runtime, loader, tray app and native statistics collector. Open the extracted EXE; the runtime is included.

## 1. Download and extract

Follow the [illustrated installation and feature tour](Illustrated-Guide.md) for all ten new screenshots.

Open the [alpha.17 release](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.17) and download:

- **Prism-Standalone-0.9.0-alpha.17-win-x64.zip** — runnable folder, runtime, English/Chinese guides, legal notices and corresponding source.
- **Prism-Standalone-0.9.0-alpha.17-win-x64.zip.sha256** — checksum for that ZIP.

Choose the runnable **win-x64.zip**, rather than **Source** or GitHub's automatic **Source code** archive.

[![Download entry highlighted on the project page](../images/install-download-entry-20261211-preview.webp)](../images/install-download-entry-20261211.png)

*Owner-supplied download-entry screenshot, provided on 2026-12-11. It retains alpha.10 text; the current ZIP above is alpha.11.*

Extract the entire ZIP into a permanent folder. Keep **Prism.exe**, **app/** and **runtime/** together. Run it from the extracted folder.

## 2. Stop an old loader

Exit older Prism through **退出 Prism**. The window X only hides it in the tray. Keep existing settings and original pictures. Do not clear Codex browser storage.

## 3. Start and connect

Open the extracted **Prism.exe**.

[![Extracted Prism folder and the executable to open](../images/install-prism-exe-20261211-preview.webp)](../images/install-prism-exe-20261211.png)

*The owner's red arrow marks the launch EXE. Keep all supplied files together, including **app/** and **runtime/**.*

| Current state | Action | Expected result |
| --- | --- | --- |
| Codex is fully closed | Open Prism.exe | Prism attempts to launch Codex with its own local connection |
| Codex has a verified local connection | Click **连接 Codex / 重新连接** | The Prism controls appear |
| Codex is running without a local connection | Save work, quit Codex fully, then click **连接 Codex** | Codex starts with a usable connection |
| An older Prism instance is running | Exit it completely first | A single independent loader can take over |
| Port ownership/address check fails | Resolve the specific conflict | Prism refuses an unverified connection |

New launches use **127.0.0.1:9346**. An existing **9335** connection is reused only after checking listener ownership. Routine connection does not force-close your active chat. The separate [update action](Updates.md) restarts Prism/Codex only after native confirmation.

Confirm **0.9.0-alpha.17**, **已连接 Codex**, and working palette/chart/shuffle buttons in Codex.

![Current control center](../images/standalone-control-center.png)

*Native render with synthetic example counts; no private account data.*

## 4. Learn the window

| Label | Meaning |
| --- | --- |
| **连接 Codex / 重新连接** | Start/reconnect the independent loader |
| **暂停增强 / 恢复增强** | Remove/restore the Codex enhancement; collector remains |
| **刷新** | Scan local usage events now |
| **数据目录** | Open Prism's numeric index and optional local prices |
| **同步参考价** | Check official sources now and apply validated prices |
| Tray: **导入已有本地参考价** | Supplement other exact models from a local catalog |
| **使用说明** | Open the bundled guide |
| **活动记录 / 收起记录** | Expand/collapse unique activity events |
| **退出 Prism** | Stop Prism and remove its enhancement, leaving Codex running |

The title bar supports drag, resize, maximize and minimize. X hides the app to its tray; double-click the tray icon to reopen. Price notifications do not replace the connection status.

[![Prism alpha.11 connected window with Today tokens and automatic collection](../images/windows-live-prism-control-center-alpha11-20261211-preview.webp)](../images/windows-live-prism-control-center-alpha11-20261211.png)

*Owner-supplied alpha.11 native window, provided on 2026-12-11. It shows connected status, real Today counts, automatic collection and the incomplete-history warning. The synthetic full-window image above demonstrates the same layout with fixture values.*

## Native usage and reference prices

Prism scans token-count/model metadata under **CODEX_HOME/sessions** and **archived_sessions**, or **~/.codex**. Scans run at startup, on refresh and every **30 seconds**. Large histories resume in bounded passes, with recent logs first. Repeated cumulative records and copied fork history are deduplicated.

Open **Prism 用量统计** in Codex. Choose Today/7/30/90/all dates and a model. **每日用量与参考费用** shows recorded dates newest first; **较早记录** opens earlier pages after 30 dates. The homepage overview also has Today/7/30/all filters.

The fallback adds **gpt-6.3-astra** ($8 / $0.40 / $40 per million input/cached-input/output tokens), verified **2026-12-14** from the official announcement. The older **2026-12-08** entries cover **gpt-6.2-astra, gpt-6.2-sol, gpt-6-astra, gpt-6.1-sol, gpt-5.6-sol and gpt-5.5**. Validated synchronized official entries take precedence over the bundled fallback and local supplements. The fallback works offline without an API key. The detailed panel displays its build version, source link and price date.

![Daily costs and pricing source](../images/standalone-history-costs.png)

*Synthetic regression capture. Actual amounts depend on the locally collected usage.*

Mixed pricing shows **已知参考费用**, excluding unpriced usage. Partial day/model rows show **已知部分**; wholly unknown costs show **--**; known zero costs show **$0.00**. **codex-auto-review** has no verified standalone public price in this snapshot and stays separately unpriced.

Other exact models can use optional rates in **pricing.json**, or tray **导入已有本地参考价**. Existing local price files are preserved. Rates are USD per million tokens, with cached input included in input and reasoning included in output.

Historical usage uses the current reference snapshot. This does not reconstruct historical rates, actual speed tiers, long-context premiums, cache-write quantities, tools, regional processing or relay invoices. Startup/daily background checks and **同步参考价** discover supported official updates; network or parser failures retain prior prices. See [automatic synchronization](Price-Sync.md). See [official price provenance](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/OFFICIAL-REFERENCE-PRICES.md).

## Data and completeness

The private directory **%LOCALAPPDATA%/Prism for Codex/Standalone/** contains:

- **usage-v2.json**: retained numeric usage, event timestamps, model names, offsets and hashed identifiers. The original v1 index is preserved.
- **usage-backups/**: rolling/14 daily and migration/recovery checkpoints. Tray **恢复历史用量…** restores validated numeric source rows; see [history recovery](Usage-History.md).
- **pricing.json**: optional local model rates.

Chat bodies, prompts, tool arguments, keys and raw paths are not retained in that index or sent to statistics. Only day/model totals reach the renderer. Counts appear after Codex writes usage events. Missing baselines, invalid rows, unfinished writes or inaccessible files remain disclosed. Confirmed history survives source-log deletion or rewriting; source availability is disclosed. See [history retention and recovery](Usage-History.md).

Appearance/settings and pictures use the existing Codex browser storage. Preview profiles are separate. New Alcy pictures require network requests; history restoration is offline.

## Update, remove or roll back

1. Exit Prism using **退出 Prism**.
2. Extract the new full folder and open its EXE.
3. Update **every** desktop, Start-menu and pinned shortcut to that EXE.
4. Check the control window **and usage dialog** report the new version.

Downloading/extracting a new version cannot replace an already-running Prism instance. For the initial alpha.11 installation, exit the older instance and update every shortcut to the new EXE. Later **检查更新** installations retain that path and manage exit/restart automatically after your confirmation; see [Updates](Updates.md).

To remove Prism, exit it and remove only the extracted program folder. Data/settings are separate.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Missing runtime files | Extract the whole ZIP and keep the three components together |
| Still seeing an old version | Exit to release the single-instance lock; fix Start-menu/pinned shortcuts |
| No Codex installation | Open/install Codex for the same Windows user |
| No usable connection | Save work and fully quit Codex before reconnecting |
| Connected but no controls | Confirm the loaded version and another loader is not active |
| Today is absent | Refresh and choose all models; Codex must have persisted usage events |
| Historical cost shows **--** | Verify the current Prism version; known official costs should remain visible while unpriced IDs are listed |
| History is incomplete | Let pending scans continue; missing cumulative baselines cannot be guessed |
| Old pictures are missing | Confirm the same Codex origin/profile; do not clear browser data |

## Validation boundary

Reference: Windows x64, Codex **26.1201.5006.0**. The alpha.4 reference build was loaded on the actual **9346** connection and displayed an estimate and historical daily costs. **138 unit tests**, isolated RPC/injection/reload/cleanup, historical-cost/Today/home/detail regressions and native 100/125/150/200% layouts passed. See [validation](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/STANDALONE-VALIDATION.md). This remains an unsigned alpha, not validation of every host/platform.
