# Prism for Codex

**A standalone Windows companion for Codex Desktop: themes, glass effects, pixel companions, Alcy wallpaper history, conversation tools, local usage statistics and multiple API quota cards.**

**Current version: 0.9.0-alpha.19 · Windows x64 preview**

**[Download alpha.19](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.19) · [Illustrated guide](docs/wiki/Illustrated-Guide.md) · [中文图文教程](docs/PROMOTION-AND-INSTALL.zh-CN.md) · [Wiki](https://github.com/dandelion-fen/prism-for-codex/wiki)**

Prism includes its own loader, tray application, Node runtime and native local token collector. **Install Codex, then extract the Prism portable folder and open Prism.exe. Its runtime is included.** Codex keeps its existing sign-in/API configuration.

*Owner-supplied screenshots use lightweight previews. Click an image to open its unchanged, full-resolution PNG.*

[![Prism workspace with wallpaper, all-records usage overview, toolbar and stacked companions](docs/images/windows-live-prism-overview-20261211-preview.webp)](docs/images/windows-live-prism-overview-20261211.png)

*Owner-supplied workspace capture, provided on 2026-12-11. The homepage selects all records and shows real partial local usage and known reference estimates, not a bill. Other screenshots use different selections or capture times. The incomplete-history warning remains visible; wallpaper artwork retains its original rights.*

## Install in five steps

1. Download **[Prism-Standalone-0.9.0-alpha.19-win-x64.zip](https://github.com/dandelion-fen/prism-for-codex/releases/download/v0.9.0-alpha.19/Prism-Standalone-0.9.0-alpha.19-win-x64.zip)**. The release includes a SHA256 checksum.
2. Extract **the entire ZIP** into a permanent folder. Keep **Prism.exe**, **app/** and **runtime/** together. Run the extracted EXE.
3. Exit any older Prism using **退出 Prism**. The window X only hides it in the tray. Keep existing settings and pictures.
4. Open **Prism.exe**. If Codex is closed, Prism attempts to launch and connect. If Codex already has a verified local connection, it can reuse it. If Codex is running without a usable connection, save work and fully exit Codex before clicking **连接 Codex**. Prism does not force-close an active chat.
5. Confirm **0.9.0-alpha.19** in the control window, **已连接 Codex**, and working palette/chart/shuffle controls inside Codex.

### Find the download and launch the EXE

[![GitHub download entry highlighted by the owner](docs/images/install-download-entry-20261211-preview.webp)](docs/images/install-download-entry-20261211.png)

*Owner-supplied download-page crop, provided on 2026-12-11. The screenshot still says alpha.10; use the alpha.19 Windows x64 ZIP linked above. Pick the runnable **win-x64.zip**, rather than **Source** or GitHub's automatic source archive.*

[![Extracted portable folder with a red arrow pointing to Prism.exe](docs/images/install-prism-exe-20261211-preview.webp)](docs/images/install-prism-exe-20261211.png)

*Double-click **Prism.exe** in the fully extracted folder. Keep **app/**, **runtime/** and the remaining supplied files beside it. Do not run inside the ZIP or copy only the EXE. [Full illustrated setup and first-use guide](docs/wiki/Illustrated-Guide.md).*

**Upgrading:** replace desktop, Start-menu and pinned shortcuts with links to the new EXE. An old shortcut can keep launching alpha.1/alpha.2 even after you downloaded the new ZIP. Check the version in the control window and usage dialog. No daily compilation or installation is required.

## Latest fixes and daily use

**New in alpha.19:** update checks cache successful startup results for 24 hours, enforce a five-minute manual interval and retain GitHub retry deadlines across restarts. The native button shows when another check is allowed. [Update/cooldown guide](docs/wiki/Updates.md).

**Added in alpha.18:** **更多 → 性能预设** offers Light/Balanced/Full and **恢复原设置**. The native **维护中心** provides a manual 30-second diagnostic sample/export and a backup browser with preview-and-confirm merging. Newer usage stays, duplicates/conflicts are held, and a checkpoint is saved before recovery. Upgrade retains the current visual settings. [Maintenance tutorial](docs/wiki/Maintenance.md).

**Alpha.17 fixes Chinese/multilingual API names appearing garbled in Codex cards and quota-ring tooltips.** Alpha.16 restores saved accounts and the current selection reliably after startup. Upgrade to alpha.19, fully exit the old Prism instance and reopen the current EXE; existing encrypted profiles are reused without renaming accounts or entering their keys again. [API setup and recovery](docs/wiki/API-Quotas.md).

Appearance effects use local rendering resources. For a lighter configuration, turn off **持续环境波场**, choose **轻柔 / 标准** instead of **灵动 (Ultra)**, and lower **玻璃模糊**. The toolbar's **暂停视觉效果** provides a quick comparison while statistics remain available. **[Performance and responsiveness](docs/wiki/Performance.md)** explains settings, pause/exit differences and how to investigate a slowdown without restarting Codex.

## What Prism includes

- **Quota ring and clearer account cards:** click **设为当前** to show the selected API's remaining quota in the toolbar. Green is >20%, orange is >0–20%, red is zero; cancel selection to hide the ring. Hover for amounts/freshness and click for details. Native cards use a dedicated primary action and **⋯** for secondary operations. [Quota guide](docs/wiki/API-Quotas.md).

- **Performance presets and maintenance:** choose a visual preset and restore your preceding parameters. Inspect connection/scan/query health, export a bounded manual diagnostic sample, and preview missing usage records before a confirmed merge. [Performance](docs/wiki/Performance.md) · [Diagnostics and backup guide](docs/wiki/Maintenance.md).

- **Multiple API quotas:** add named sub2api API keys in **Prism → API 额度**, then see separate limits, used/remaining amounts, Today/total usage and a persistent manual current-use marker. The Codex toolbar has **Prism API 额度**; keys stay in Windows-encrypted local storage. [Setup, screenshots and supported protocol](docs/wiki/API-Quotas.md).

- **Draggable, minimizable toolbar:** drag the left handle; use the right minus button to collapse and the remaining Prism icon to expand. Position and state persist. **更多 → 快捷栏** offers reset and minimize controls. Alpha.10 also removes the gray native-caption backing reported in issue #1. See [Toolbar](docs/wiki/Toolbar.md).

- **Update button:** the native window and tray check GitHub releases. You choose whether to download, verify and restart Prism/Codex; later in-app updates retain the installed path with rollback support. [Update tutorial](docs/wiki/Updates.md).

- **Pixel companions:** a purple little cat and orange Clawd above the composer; click to pet, drag each independently, stack either on the other’s head, and carry/unstack them. Seasonal decorations include winter snow. See the [companion guide](docs/wiki/Pixel-Companions.md).

- **Redesigned native dashboard:** dark title bar, separate connection/Today/collection cards, shortcuts, collapsible activity, drag/resize/maximize, and a new multiresolution Prism icon.
- **Historical costs stay visible:** known subtotals survive unpriced models. The detailed panel lists daily token totals and reference costs, with date/model filters and 30 recorded dates per page.
- **GPT-6.3 Astra and automatic price checks:** the bundled fallback adds `gpt-6.3-astra` at $8 input / $0.40 cached input / $40 output per million tokens, verified from the official announcement on **2026-12-14**. Startup/daily checks discover explicit official prices; use **同步参考价** to check immediately. [Synchronization and limits](docs/wiki/Price-Sync.md).
- **Version/source visibility:** the usage dialog shows the loaded build and price verification date. Import notifications no longer overwrite connection status.
- **Independent operation:** Prism manages its loader, runtime and native usage collector in one application.

[![Live alpha.11 usage dashboard with date/model filters and daily reference estimates](docs/images/windows-live-prism-usage-alpha11-20261211-preview.webp)](docs/images/windows-live-prism-usage-alpha11-20261211.png)

*Owner-supplied alpha.11 capture, provided on 2026-12-11, with **全部记录 / 全部模型** selected. The visible amounts are real partial local records and known reference estimates, not an invoice. Missing baselines, unpriced usage and pricing-date warnings remain visible.*

## Features

[![Prism toolbar with dedicated drag handle and minimize control](docs/images/windows-live-prism-toolbar-20261211-preview.webp)](docs/images/windows-live-prism-toolbar-20261211.png)

*Owner-supplied crop: left to right, drag handle, palette, usage chart, shuffle, history arrow, pause and minimize. The remaining Prism icon expands a minimized toolbar.*

| Feature | How to use it |
| --- | --- |
| Toolbar position and minimize | Drag the handle, collapse/expand, keyboard arrows and Home, or **更多 → 快捷栏** to reset |
| Four themes and automatic mode | Palette → **外观**; adjust materials, opacity, blur and accents |
| Native window button contrast | **外观 → 界面配色 → 窗口按钮随主题适配**; aligns Windows caption symbols with explicit light/dark palettes on the verified host; restores the previous Codex appearance mode on pause/disconnect |
| Glass, optics and task lighting | Appearance/More settings; pointer wakes, click ripples, composer rim and visible activity effects |
| Pixel cat and Clawd | **外观 → 像素小伙伴**; pet, drag independently, stack/carry/unstack; choose season, size, mode or disable |
| Local wallpapers | **背景 → 选择图片**; PNG/JPEG/WebP, fit, position, dimming and blur |
| [栗次元 / Alcy](https://t.alcy.cc/) random wallpaper | Click shuffle for a new static image |
| Offline wallpaper history | Hover over shuffle or click its arrow; choose a saved thumbnail to restore |
| Native local usage | Chart → **Prism 用量统计**; Today/7/30/90/all dates and model filters |
| Multiple API quotas | **Prism API 额度** → **管理 API**; add sub2api keys in the native window, refresh independently and mark the current API |
| Historical reference fees | **每日用量与参考费用**; newer dates first, **较早记录** for earlier pages |
| Conversation tools | **更多**; search, jump and Markdown export of messages already loaded in the page |
| Configuration and tray | Settings save locally; import/export, defaults, pause and exit |

Wallpaper history retains up to **30 distinct pictures / 64 MiB**, with the original local image backed up separately. Requesting a new Alcy wallpaper contacts its service; browsing/restoring saved history is offline. See [Wallpapers](docs/wiki/Wallpapers.md). The current UI is mainly Simplified Chinese; the English [control glossary](docs/wiki/Usage.md) maps the labels.

[![Background settings with selected wallpaper and the built-in appearance preview](docs/images/windows-live-prism-background-20261211-preview.webp)](docs/images/windows-live-prism-background-20261211.png)

*Owner-supplied background-tab capture, provided on 2026-12-11. Choose **背景 → 选择图片** for a local picture, or scroll inside the middle column for Alcy category and layout settings. The right-hand miniature is the panel's built-in appearance preview.*

[![Saved random wallpaper records with the current-picture marker](docs/images/windows-live-prism-history-20261211-preview.webp)](docs/images/windows-live-prism-history-20261211.png)

*Owner-supplied history crop, provided on 2026-12-11: click shuffle for a new image; use the adjacent arrow or hover to browse saved records, then click a thumbnail to restore. The 29-picture count and saved timestamps describe the captured state. Wallpaper artwork keeps its original rights.*

## Pixel companions

[![Pixel cat and Clawd side by side with winter decoration](docs/images/windows-live-prism-companions-20261211-preview.webp)](docs/images/windows-live-prism-companions-20261211.png)

[![Pixel cat stacked on Clawd in the actual composer](docs/images/windows-live-prism-companions-stacked-20261211-preview.webp)](docs/images/windows-live-prism-companions-stacked-20261211.png)

*Owner-supplied live crops showing separate and stacked positions, winter outfits and the snow ridge. Codex permission, project and model labels describe the captured workspace; they are not Prism installation requirements. Isolated gesture regression coverage is documented separately.*

Open **外观 → 像素小伙伴** to choose the companions, their size and position. Click to pet; drag either independently. Drop it on the other’s head to stack; drag the base to carry both, or drag the rider away to unstack. **伙伴叠放** also offers both orders. **季节装饰** defaults to the local Northern Hemisphere calendar (Dec–Feb winter); choose a season manually or turn it off. Winter adds snowfall, a composer-top snow ridge and warm outfits; spring has flowers/petals, summer sprouts/fireflies and autumn leaves. They react to typing without reading input text, rest after about 30 idle seconds, and respect reduced motion and background suspension. Disable **允许抚摸和拖动** for a decorative display, or **显示像素小伙伴** to hide them. [Full controls and limits](docs/wiki/Pixel-Companions.md).

## Usage and official reference costs

Prism scans token-count events and model metadata in **CODEX_HOME/sessions** and **archived_sessions**, defaulting to **~/.codex**. It scans on startup, refresh and every **30 seconds**. Large histories resume in bounded passes; repeated cumulative snapshots and forked copied history are deduplicated.

The embedded **2026-12-14** fallback includes the newly verified GPT-6.3 Astra entry; the six earlier entries retain their **2026-12-08** verification dates:

**gpt-6.3-astra, gpt-6.2-astra, gpt-6.2-sol, gpt-6-astra, gpt-6.1-sol, gpt-5.6-sol and gpt-5.5.**

Verified synchronized official prices take precedence, followed by the bundled **[OpenAI Standard / short-context prices](https://developers.openai.com/api/docs/pricing)**, then optional local rates. GPT-6.3 Astra is verified against its [official announcement](https://openai.com/index/introducing-gpt-6-3-astra/). The [price record](docs/OFFICIAL-REFERENCE-PRICES.md) includes units and source links. Other models can use optional local rates in **pricing.json**, opened through **数据目录**.

- A mixed selection shows **已知参考费用**; unpriced usage is explicitly excluded.
- Fully unknown prices show **--**; a known zero cost shows **$0.00**.
- **codex-auto-review** has no verified public standalone price in this snapshot. It remains listed as unpriced and does not hide other known costs.
- Historical token totals are estimated with the current reference snapshot. They do not reconstruct historical tariffs, actual speed tiers, long-context premiums, cache writes, tools or relay invoices.
- Prism checks official public pricing pages and recent model-announcement RSS at startup and when due every 24 hours. **同步参考价** forces a check. Only explicit exact-ID USD text-token rates are accepted; failed/ambiguous checks retain the last valid cache. Partial announcement discovery is labeled and cannot revalidate every earlier model. No API key, account setting or usage is sent. [Details](docs/wiki/Price-Sync.md).
- Counts appear after Codex persists usage events. Missing baselines, malformed rows, unfinished writes and inaccessible files remain disclosed; refreshing cannot reconstruct missing history.

**Alpha.13 retains confirmed token history after source deletion or rewriting, with automatic rolling/daily backups and validated numeric-cache recovery.** Right-click the Prism tray icon → **恢复历史用量…**. [Retention and recovery tutorial](docs/wiki/Usage-History.md).

The private numeric index is **%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v2.json**. It stores numeric usage, model names, offsets and hashed identifiers. Chat bodies, prompts, tool arguments, keys and raw paths are not retained in it or sent to the statistics UI. Confirmed events are retained when source logs disappear or are rewritten. The v2 ledger keeps rolling and 14 daily backups; the original v1 file is preserved. See [history retention and recovery](docs/wiki/Usage-History.md).

## Daily controls

| Label | Action |
| --- | --- |
| **连接 Codex / 重新连接** | Start or reconnect the independent loader |
| **暂停增强 / 恢复增强** | Remove/restore the Codex enhancement while keeping the collector |
| **刷新** | Scan local token events now |
| **数据目录** | Open the private numeric index and optional local prices |
| **同步参考价** | Check official model/price updates now; apply validated rates and recalculate recorded costs |
| Tray: **导入已有本地参考价** | Supplement other exact models using an existing local numeric price catalog |
| **活动记录** | Expand/collapse recent activity |
| **维护中心** | Diagnose, sample/export local process health and preview/merge numeric-history backups |
| **使用说明** | Open the bundled guide |
| **退出 Prism** | Stop Prism and remove its enhancement; keep Codex running |
| **检查更新 / 更新至 VERSION** | Check releases; confirm verified download, in-place update and restart of Prism/Codex |

Closing the window keeps Prism in the tray. Existing Codex settings and wallpaper storage are reused; do not clear Codex site data to update. **Alpha.4–alpha.7 require a one-time manual upgrade to the current portable version to obtain the updater.** Then use **检查更新** in the native footer/tray. Finish tasks and save drafts before confirming the automatic Prism/Codex restart; the visible activity guard cannot establish that every hidden task is idle. [Verification, backups and recovery](docs/wiki/Updates.md).

[![Prism alpha.11 connected control window with Today usage and automatic collection](docs/images/windows-live-prism-control-center-alpha11-20261211-preview.webp)](docs/images/windows-live-prism-control-center-alpha11-20261211.png)

*Owner-supplied alpha.11 native window, provided on 2026-12-11. It shows **已连接 Codex**, Today tokens, automatic collection and the incomplete-history warning. Its Today selection and capture time differ from the all-records images above. These are actual local values, not synthetic figures or a complete invoice.*

## Guides and validation

- [English illustrated installation and feature tour](docs/wiki/Illustrated-Guide.md) · [中文推广与安装图文教程](docs/PROMOTION-AND-INSTALL.zh-CN.md)
- [Standalone setup, upgrade and recovery](docs/wiki/Standalone.md)
- [Live screenshot gallery](docs/wiki/Screenshots.md)
- [Daily use](docs/wiki/Daily-Use.md), [controls](docs/wiki/Usage.md), [statistics and prices](docs/wiki/Usage-Statistics.md)
- [Performance and responsiveness](docs/wiki/Performance.md), [troubleshooting](docs/wiki/Troubleshooting.md), [FAQ](docs/wiki/FAQ.md), [privacy](docs/wiki/Privacy-and-Permissions.md)
- [Release notes](docs/RELEASE_NOTES-0.9.0-alpha.19.md), [changelog](CHANGELOG.md), [validation](docs/STANDALONE-VALIDATION.md)

**Validated:** shared/standalone unit tests, native-caption/companion/history/Today browser regressions, independent CDP injection/RPC/reload/cleanup, performance-preset restoration, backup-merge isolation and native layout checks at 100/125/150/200%. Maintenance sampling/export is checked with synthetic processes/data. Alpha.4 was previously verified in the actual reference Codex installation on **127.0.0.1:9346**; that earlier host check does not establish support for all current Codex versions. This remains an unsigned Windows x64 preview. See [current validation details](docs/STANDALONE-VALIDATION.md).

## Build from source

Use Windows x64, the verified official **Node 24.14.0** binary and the Windows .NET Framework C# compiler:

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run test:mascots
npm run test:dock
npm run test:usage-history-cost
npm run build:standalone
npm run test:update-windows
npm run test:standalone-browser
```

Output: **dist/Prism-Standalone-0.9.0-alpha.19-win-x64/**. The build verifies the bundled Node binary's upstream SHA256 and includes its license and corresponding source. Browser tests use an isolated Chrome profile. The development checkout's **.npmrc** requires **--include=dev** for development dependencies.

Do not rebuild over a running EXE. Set **PRISM_STANDALONE_OUT** to another output directory or stop that copy. **npm run package:release** builds a corresponding-source ZIP, not the portable executable; use the standalone build for the runnable folder.

## Permissions and licensing

The application runs local code as your Windows user and connects to the local Codex page through DevTools. Its bridge exposes numeric usage, sanitized API quota snapshots/actions and fixed wallpaper operations. It does not patch Codex installation files or change account/API settings. Raw log bytes are read locally for token metadata; message bodies are discarded. See [Privacy and Permissions](docs/wiki/Privacy-and-Permissions.md).

Prism is an unofficial application. The combined source is **[GPL-3.0-only](LICENSE)**. Preserve [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LOCAL_NOTICES.md](LOCAL_NOTICES.md) for original contributor attribution and component terms. Runtime components and wallpaper artwork keep their own licenses. [Image provenance](docs/images/README.md) records synthetic and owner-supplied Prism captures.

## Reference Projects and Acknowledgements

Thank you to the original authors and contributors whose work provides foundations, adapted components and design references for Prism for Codex.

| Project / resource | Author / contributors | Contribution to Prism for Codex |
| --- | --- | --- |
| **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)** | **RMvdesi** and credited upstream contributors | The main visual foundation: adapted palettes, glass materials, optical/wave and spring-motion code, plus the cat/Clawd pixel-art subset. Codex attachment, interactions and lifecycle use local adapters. |
| **[Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools)** | **WhiteBr1ck and contributors** | Adapted composer perimeter-beam shader and sidebar animation vocabulary; reference for the independently implemented usage overview. The complete upstream application and telemetry backend are not included. |
| **[Win-CodexBar](https://github.com/nesszer/Win-CodexBar)** | **nesszer**, Peter Steinberger and upstream contributors | sub2api endpoint/response reference for Prism's independent multi-API quota adapter. MIT notice retained in LICENSE-WIN-CODEXBAR; the upstream app and other providers are not bundled. |
| **[CC Switch](https://github.com/farion1231/cc-switch)** | **Jason Young** and contributors | Interaction reference for the fixed account-selection action and selected state. Prism implements its own controls; CC Switch routing code is not bundled. |
| [agy-claude-style](https://github.com/0DNANCY/agy-claude-style) | 0DNANCY | Underlying pixel/visual foundation credited through Obsidian Prism; its MIT notice is preserved in the upstream notices. |
| [Lucide](https://github.com/lucide-icons/lucide) | Lucide contributors, with the credited Feather foundation | Interface icons; the component notice is retained in LOCAL_NOTICES.md. |
| [Node.js](https://nodejs.org/) | Node.js contributors | Bundled runtime for the independent loader and local collector; its complete license accompanies the portable distribution. |
| [栗次元 / Alcy](https://t.alcy.cc/) | Alcy service and the respective artwork rights holders | Source of user-requested random wallpapers. This is a service credit; wallpaper artwork retains its original rights. |

The relationships above describe specific adaptations, dependencies or service use. Prism for Codex remains an independent, unofficial project; these credits do not imply endorsement. See [detailed acknowledgements and source mapping](docs/wiki/Acknowledgements.md), [PORTING.md](PORTING.md), [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LOCAL_NOTICES.md](LOCAL_NOTICES.md) and [LICENSE-AGY](LICENSE-AGY) for the recorded sources and preserved notices. Thank you also to users who contributed screenshots, issue reports and installation feedback.
