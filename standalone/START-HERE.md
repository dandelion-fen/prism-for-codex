# Prism for Codex — Standalone Windows Preview

**New in alpha.19:** startup update checks reuse a successful result for 24 hours. Manual checks wait five minutes; server cooldown survives restart and the button shows the next retry time. See `source/docs/wiki/Updates.md`.

**New in alpha.18:** use Codex palette **更多 → 性能预设** for Light/Balanced/Full and restore-original. Native **维护中心** offers health, a manual 30-second sample/export and backup list → preview → confirmed merge. Upgrade keeps your existing visuals and data. Merge preserves newer records, holds conflicts and checkpoints before writing. Reports exclude paths, keys, chats and account/usage details; CPU sampling excludes Codex rendering/GPU. See **source/docs/wiki/Maintenance.md**.

**Fixed in alpha.17:** Chinese/multilingual API names now reach Codex unchanged. Native commands use explicit UTF-8 input instead of the Windows default code page. Existing encrypted names and keys remain intact; restart Prism to recover the correct display without re-entering them.

**Fixed in alpha.16:** a startup input race could leave API quotas empty after restart while the encrypted account file still contained your saved profiles. The native window now waits for the backend readiness event before sending them. Existing keys and current selection are retained.

**New in alpha.15:** redesigned API cards and a conditional toolbar ring. Click **设为当前** to select an API; **使用中** confirms selection. The ring displays remaining quota (green >20%, orange >0–20%, red zero, gray unknown). **取消当前选择** hides it. Native **⋯** contains refresh/edit/delete. Existing encrypted keys remain available. See **source/docs/wiki/API-Quotas.md**.

**New in alpha.14:** **API 额度 → 添加 API** saves named sub2api endpoint/key profiles in Windows DPAPI-encrypted storage. Each API gets a separate quota/usage card. Inside Codex, **Prism API 额度** offers per-profile refresh and a persistent manual current-use marker; **管理 API** opens the native editor. This requires a compatible `/v1/usage` service and does not change Codex routing. See **source/docs/wiki/API-Quotas.md**.

**New in alpha.12:** GPT-6.3 Astra reference prices ($8 input / $0.40 cached input / $40 output per million tokens) and automatic official-source discovery. Prism checks at startup and when due every 24 hours; **同步参考价** forces a check. Validated prices take effect without restarting Codex. The developer price page may reject automated access; explicit pricing in official RSS-discovered model announcements supplies a partial fallback. Connection/parsing failures preserve existing prices. See **source/docs/wiki/Price-Sync.md**.

**New in alpha.11:** native Windows minimize/maximize/close symbols now follow explicit Prism dark/light themes on the verified Codex build. **外观 → 界面配色 → 窗口按钮随主题适配** enables this by default. It temporarily synchronizes Codex’s appearance setting across windows and restores the previous mode on pause, automatic theme, switch-off or normal disconnection. Unknown builds keep their original native behavior. See **source/docs/wiki/Toolbar.md** for recovery and compatibility.

**Introduced in alpha.10:** drag the toolbar by its left handle, minimize it using the right minus button, and click the remaining Prism icon to expand it. The minimized entry is draggable too. Positions and minimized state save locally. Use **更多 → 快捷栏 → 恢复默认位置**, double-click the handle, or press Home on the handle/entry to reset. The old gray caption-backing rectangle was removed; Codex retains its native window controls. See **source/docs/wiki/Toolbar.md**.

Version **0.9.0-alpha.19**, Windows x64. This local build adds verified official Standard reference prices without requiring an imported catalog. It retains the alpha.3 daily historical costs, redesigned alpha.2 window/icon and independent loader/collector from alpha.1.

**Introduced in alpha.8:** **检查更新** appears in the native footer and tray. Startup checks public GitHub release metadata once. You explicitly confirm download, verification and restart of both Prism and Codex. Updates retain the current executable path and old-folder backup, with startup acknowledgement and attempted rollback. Save drafts and finish tasks first. See **source/docs/wiki/Updates.md**. Alpha.4–alpha.7 need this one-time manual installation before the new button exists.

**Introduced in alpha.9:** independent companion dragging, two-way head stacking, carry/dismount and persistent layouts. Season decorations follow local calendar months or a manual override: winter snowfall, a snow ridge and warm outfits; spring flowers/petals, summer sprouts/fireflies and autumn leaves. Open **外观 → 像素小伙伴 → 季节装饰** to change or disable them. The purple pixel cat and orange Clawd remain above the composer. Open **外观 → 像素小伙伴** to disable them, choose one/both or adjust size. Click to pet; drag each independently, drop onto the other companion’s head to stack, and drag the rider away to unstack. They rest when idle and respect reduced motion. See **source/docs/wiki/Pixel-Companions.md**.

## Redesigned control window

The home window shows connection, Today tokens, input/output totals, local collection state and last update in separate cards. **连接 Codex / 重新连接**, **暂停增强 / 恢复增强**, and **刷新** are the primary controls. **数据目录**, **同步参考价** and **使用说明** are shortcut cards. **活动记录** expands recent unique events; unchanged periodic scans no longer flood the activity list. Price-import notifications do not replace the connection state. The custom title bar supports dragging, resizing, maximize/restore, minimize, and close-to-tray; **退出 Prism** exits completely.

The EXE, tray and shortcut share a code-drawn Prism icon with 16–256 px variants. Native layout/render checks cover 100%, 125%, 150% and 200% logical scales. Stop an older Prism instance before launching this version; the single-instance mutex intentionally prevents overlapping collectors/loaders.

## Start / 启动

1. Extract the entire folder to a permanent writable location. Keep `Prism.exe`, `app/`, and `runtime/` together.
2. If another Prism instance is running, click **退出 Prism** in its window or tray before opening this version.
3. Open **Prism.exe**. Prism uses its bundled runtime and manages the local collector.
4. If Codex is closed, Prism starts it with a loopback-only debugging connection. If Codex is already running with no connection, save your work and exit Codex completely, then click **连接 Codex**. Prism never kills an active chat.
5. Use the existing palette, chart, shuffle/history, and pause buttons inside Codex. The control window can close to the tray. Exit Prism from its window/tray to stop enhancement without closing Codex.

Prism uses port 9346 for a new local connection. An existing verified local connection can be reused.

## Features

The existing themes, glass effects, optical field, task lighting, local wallpapers, Alcy random downloads/history, loaded-message tools and configuration import/export run in the actual Codex window. Existing renderer settings and IndexedDB wallpapers normally remain available because the same Codex origin and storage keys are used; preview/browser contexts are separate. Do not clear Codex site data to migrate.

**Native usage** scans `%CODEX_HOME%/sessions` and `archived_sessions`, or `~/.codex` when CODEX_HOME is unset. It processes token-count events and model metadata, not account/quota APIs. It scans on start, on refresh, and every **30 seconds** while Prism is running. The newest modified logs are prioritized; the first large history scan can span several passes. Counts update when Codex actually writes usage events, not during every streamed token.

Prism keeps a private incremental index under `%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v2.json`. The index stores hashed source/session identifiers, offsets, model names and numeric usage; no chat text, prompts, tool arguments, keys or raw paths. Only day/model totals reach the renderer. Fork copies and repeated cumulative totals are deduplicated. Confirmed history survives source deletion and rewriting. The separate usage-backups folder retains a rolling previous ledger, 14 daily checkpoints and migration/recovery checkpoints. The original v1 file is preserved. Logs with missing baselines, malformed token rows, incomplete writes or unsupported layouts are disclosed as incomplete.

## Reference prices / 参考费用

Open the chart icon **Prism 用量统计** inside Codex (or **打开详细用量统计** on the new-chat overview). Set **日期范围** to **最近 7 天 / 最近 30 天 / 最近 90 天 / 全部记录**. **每日用量与参考费用** lists recorded dates newest first, with totals and per-day reference costs. More than 30 recorded dates are paginated; **较早记录** opens earlier dates. The model filter applies to both the range total and daily rows. The compact homepage overview also supports **7 天 / 30 天 / 全部**.

Token statistics work without a price table. If some rows lack a price, the card displays **已知参考费用** and explicitly excludes unpriced usage; individual partial day/model sums are marked **已知部分**. A fully unpriced selection displays `--`, whereas a known zero cost displays `$0.00`. Missing prices no longer hide other known costs in the same historical range. The current local catalog is applied to collected historical tokens; historical price changes and actual invoices are not reconstructed.

Prism embeds a **2026-12-14** fallback adding `gpt-6.3-astra` at $8 / $0.40 / $40 per million input / cached-input / output tokens, verified against the official announcement. The older **2026-12-08** snapshot covers `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6-astra`, `gpt-6.1-sol`, `gpt-5.6-sol` and `gpt-5.5`. These exact IDs use the official **Standard / short-context** input, cached-input and output rates before any existing local rates. The detailed usage page shows the verification date and a link to [OpenAI pricing](https://developers.openai.com/api/docs/pricing). Model-page sources for GPT-5.5 and GPT-5.6 Sol are recorded in `standalone/official-prices.js`.

The bundled snapshot works offline without an API key. Validated background official prices take precedence when available. Historical usage is recalculated from existing collected tokens. This estimate does not infer actual speed tiers, long-context requests, cache writes, tools, regional processing or historical tariff changes from daily token aggregates. `codex-auto-review` has no verified public standalone price in this snapshot; it remains unpriced and does not hide known costs.

Other exact model IDs may use existing local reference rates. On the first run with an empty Prism price table, Prism tries to migrate an existing local reference catalog once. You can also select **导入已有本地参考价** in the Prism tray, or run `Import-Existing-Prices.ps1`. This optional operation copies model IDs and numeric rates into Prism's own `pricing.json`.  Existing price files are preserved by the built-in official-price resolver.

For new installations, open **数据目录** and edit `pricing.json`:

```json
{"version":1,"models":{"YOUR-MODEL":{"input":2,"cache_read":0.2,"output":10}}}
```

Values are **example USD rates per million tokens**, not a price claim. Enter rates for other exact model IDs; synchronized official entries take precedence over the bundled fallback and local supplements. Cached input is included in input; reasoning is included in output. Local reference estimates are not provider invoices and can differ with historical, relay, tier or long-context pricing. Automatic official-source checks run while Prism is open; see **source/docs/wiki/Price-Sync.md** for discovery rules, partial/offline states and recovery.

When upgrading, exit the running Prism via **退出 Prism** before opening the new EXE. The window X only hides it in the tray. Check the version in the control window and usage dialog. Older Start-menu/pinned shortcuts may still launch an older folder even if a desktop shortcut was updated; point them at the new EXE.

## Connection and permissions

Prism's own Windows connector checks the installed Codex executable and the debug listener's owning process before connecting. It refuses an unverified or non-loopback listener. It does not patch Codex application files, read API-key settings, or bypass account login or application permissions. The loopback DevTools connection can control the local Codex page; use a trusted build and keep the listener local. This is an unofficial application and is not supported or endorsed by OpenAI.

The renderer bridge exposes only usage totals and the existing Alcy wallpaper operations. Chat messages and local pictures are not uploaded. Requesting a new Alcy wallpaper contacts `https://t.alcy.cc/`; browsing/restoring cached history does not. Remote page navigation and subframes are not granted the bridge.

## Build from complete source

Corresponding source is included in `source/`. On Windows x64, with the verified official Node 24.14.0 binary, run `npm ci --include=dev --ignore-scripts`, `node --test standalone/*.test.js`, and `node scripts/build-standalone.cjs`. The repository's existing tests still apply. Complete Node license text and upstream notices are included. The launcher source uses Windows .NET Framework; the bundled runtime's checksums are recorded in `BUILD-INFO.json`.

The combined Prism code remains GPL-3.0-only with the existing upstream credits. Node and other third-party components retain their own licenses. The reference Windows Codex build was checked first through its existing connection and later through a new Codex process on Prism's port 9346, with Prism's renderer, loader and collector active. This establishes that setup, not every host version or startup condition; isolated browser checks alone do not prove compatibility.
