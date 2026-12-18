# Prism — Troubleshooting

## Check the running version

The native window and statistics dialog should show **0.9.0-alpha.18**. If an older version appears, click **退出 Prism**, update all desktop/Start-menu/pinned shortcuts and open the current EXE. X only hides the window in the tray.

## Startup and connection

| Symptom | Action |
| --- | --- |
| Missing runtime files | Extract the whole ZIP and keep **Prism.exe**, **app/** and **runtime/** together |
| Another Prism instance is running | Fully exit that instance, then open the current EXE |
| Codex installation not found | Install/open Codex for the same Windows user |
| Codex is open without a usable local connection | Save work, fully quit Codex and reconnect through Prism |
| Port ownership/address check fails | Resolve the specific conflict; Prism accepts only a verified loopback connection |
| Connected but no controls | Check the loaded Prism version and reconnect once; include the Codex version if reporting a failure |
| The window disappeared | Reopen Prism from its tray icon |

Prism does not force-close an active Codex chat. See [Installation](Installation.md) for startup steps.

## Slow computer or Codex interface

Start with [Performance and Responsiveness](Performance.md). Compare the toolbar's **暂停视觉效果** while repeating the same action; use the native **暂停增强**, then **退出 Prism**, for progressively broader isolation. Codex remains open. X only hides Prism in the tray.

**持续环境波场**, **灵动 (Ultra)** motion, glass/image blur and task lighting can add rendering work. Task Manager should be checked during the slowdown, including system memory/paging and disk activity. Prism's visual work also runs inside Codex, so low **Prism.exe** or bundled **node.exe** CPU alone does not clear the effects. A short stall coinciding with an update does not establish a regression.

## API name is correct in Prism but garbled inside Codex

Use **alpha.17 or later**. Earlier versions could encode the native-to-backend input pipe using the Windows system code page while the backend expected UTF-8. Alpha.17 writes explicit UTF-8 for account settings and other native commands. When the saved name is correct in the native window, exit the old Prism instance and reopen the updated EXE; the encrypted profiles are reused. You do not need to rename that account, re-enter its key or change Windows' global code page. [API account help](API-Quotas.md).

## Statistics and reference costs

Open **Prism 用量统计** and choose the intended date range and model. Refresh triggers a local scan; automatic scans also run every **30 seconds**.

- A streamed response can be ahead of the persisted usage events.
- Missing Today/model records show **--**, not an assumed zero.
- Historical missing cumulative baselines remain partial. Refresh cannot reconstruct missing events.
- The seven bundled official price entries, including GPT-6.3 Astra, work offline without an imported catalog. Check the sync status or click **同步参考价** for new exact-ID entries; see [automatic prices](Price-Sync.md).
- Mixed pricing shows **已知参考费用** and excludes separately listed unpriced IDs.
- The **每日用量与参考费用** table contains recorded dates newest first. Use **较早记录** to navigate earlier pages.

If the entire cost remains hidden, first verify the loaded version. See [Usage Statistics](Usage-Statistics.md) for official sources and calculation limits.

## Wallpapers

If a picture does not appear, check **显示背景图片**, pause state, opacity and dimming. Start with a local PNG/JPEG/WebP. A failed or cancelled random request preserves the current picture.

Hover over shuffle or click its arrow to view saved records. Selecting a thumbnail restores its locally stored picture. Cleared browser storage and entries evicted by the history limit cannot be reconstructed by refreshing the service.

## Gray window-control area or toolbar placement

Alpha.10 removes Prism’s high-z-index gray caption-backing rectangle reported in [issue #1](https://github.com/dandelion-fen/prism-for-codex/issues/1). Codex and Windows retain ownership of native minimize/maximize/close symbols, colors and actions. Verify the loaded version after updating; earlier running instances retain their old injected UI.

If the toolbar covers useful content, drag its left handle or minimize it with the right minus button. Click the remaining Prism icon to expand. **更多 → 快捷栏 → 恢复默认位置**, double-clicking the handle or Home while the handle/entry is focused resets placement. It stays available while visual styling is paused. See [Toolbar](Toolbar.md).

## Appearance and task effects

Check pause, reduced-motion settings and effect strength. Task lighting uses recognized visible native activity indicators; hidden/clipped indicators may supply no usable activity state. Scroll inside the settings column to reach controls below the visible area.

## Development builds

Use a separate source checkout and **npm ci --include=dev --ignore-scripts**. Build into a new output directory rather than replacing an EXE while it is running. A Windows file-lock error should be resolved by closing the process using that specific file, not by repeatedly starting concurrent installs.

## Report a problem

Include Windows, Codex and Prism versions, the connection state, reproduction steps and a short relevant error. For slowness, add its duration, whole-computer versus Codex-only scope, effect settings and pause/on comparisons; see [Performance](Performance.md). Remove chat bodies, API keys, account details, personal paths and private usage data from reports. Do not upload raw logs or the numeric index.

See [Privacy](Privacy-and-Permissions.md), [FAQ](FAQ.md) and [Development](Development.md).

## Historical token total decreased

Alpha.12 and earlier indexed current source logs, so removed/rewritten logs could reduce totals. Alpha.13 retains collected events and adds automatic backups. Upgrade before cleaning logs. A missing starting cumulative baseline cannot safely be guessed. Use tray **恢复历史用量…** only with an original supported numeric cache; inconsistent rows stay held. [Retention and recovery tutorial](Usage-History.md).
