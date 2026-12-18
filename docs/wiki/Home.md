# Prism for Codex — Start Here

**Current: Prism Standalone 0.9.0-alpha.18 · Windows x64 preview**

**[Download alpha.18](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.18) · [Install and connect](Standalone.md) · [Daily use](Daily-Use.md)**

Prism combines themes, glass, wallpapers/history, conversation tools, local usage statistics and optional API quota monitoring in one independent application. **The runtime is bundled: extract the folder and open Prism.exe.** Install and sign in to Codex normally, then extract the full Prism portable ZIP and open **Prism.exe**.

[![Prism workspace with all-records usage overview and stacked companions](../images/windows-live-prism-overview-20261211-preview.webp)](../images/windows-live-prism-overview-20261211.png)

*Owner-supplied workspace capture, provided on 2026-12-11. All records are selected; values are real partial local usage and known reference estimates, not a bill. Other screenshots use different times or selections. Wallpaper rights remain with their owners. See the [live screenshot gallery](Screenshots.md) for current and historical captures.*

## New user route

New in alpha.18: [performance presets](Performance.md) with restoration, and a native [Maintenance Center](Maintenance.md) for manual diagnostics/export and confirmed numeric-history backup merges.

Alpha.17 fixes Chinese/multilingual API names and alpha.16 restores saved accounts after startup; existing encrypted profiles are reused. [Performance and responsiveness](Performance.md) covers lighter settings and pause comparisons.

[API cards and remaining ring](API-Quotas.md) — select an API with **设为当前** to show its remaining-quota circle in the toolbar; cancel selection to hide it. Green >20%, orange >0–20%, red zero. Existing keys remain in Windows-encrypted local storage.

1. [Illustrated Guide](Illustrated-Guide.md): download, launch and learn the controls with ten owner-supplied screenshots.
2. [Standalone](Standalone.md): connection details and version checks.
3. [Daily Use](Daily-Use.md): tray behavior, pause, update and old shortcuts.
4. [Usage](Usage.md): appearance, wallpaper and conversation controls; [Performance](Performance.md) for effect settings and slowdown diagnosis.
5. [Usage Statistics](Usage-Statistics.md): native collection, historical daily costs and official reference prices.
6. [Wallpapers](Wallpapers.md): Alcy downloads and offline history restoration.
7. [Troubleshooting](Troubleshooting.md), [FAQ](FAQ.md) and [Privacy](Privacy-and-Permissions.md).

Chinese readers: [中文推广与安装图文教程](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/PROMOTION-AND-INSTALL.zh-CN.md).

## Included in the current version

- Draggable toolbar with a minimized Prism entry, persistent position/state, keyboard movement and reset. The extra gray native-caption backing was removed. See [Toolbar](Toolbar.md).

- **检查更新** in the native window and tray: startup check, explicit install/restart confirmation and an in-place update with old-folder backup. See [Updates](Updates.md).

- Purple pixel cat and orange Clawd: click to pet, drag individually, stack/carry/unstack, select seasonal decorations and choose either/both under **外观 → 像素小伙伴**. See [Pixel Companions](Pixel-Companions.md).

- Redesigned dark control window, separate connection/usage cards and an original Prism icon.
- Independent loader, bundled runtime and native collection on start/refresh/every 30 seconds.
- Historical daily cost table; known subtotals remain visible when another model is unpriced.
- Seven bundled official reference entries, including GPT-6.3 Astra verified on **2026-12-14**; automatic discovery, exact-ID validation and cached fallback. [Automatic price synchronization](Price-Sync.md).
- Four themes, optical/task effects, local wallpaper, Alcy shuffle/history and loaded-message tools.

[![Actual alpha.11 statistics panel with historical daily reference costs](../images/windows-live-prism-usage-alpha11-20261211-preview.webp)](../images/windows-live-prism-usage-alpha11-20261211.png)

*Owner-supplied alpha.11 screenshot, provided on 2026-12-11. It shows real partial local usage and known reference estimates; the missing-baseline and unpriced-model warnings remain visible. These figures are not a bill.*

## Automatic official prices

Alpha.13 retains confirmed history and adds backups/recovery ([tutorial](Usage-History.md)). Alpha.12 adds GPT-6.3 Astra and background official-source discovery. Use **同步参考价** for an immediate check, or leave Prism running for daily checks. Validated prices revalue recorded history; failed/ambiguous checks preserve the previous data. [Sources, status and limits](Price-Sync.md).

## Verify your installation

The control window and detailed usage dialog must show **0.9.0-alpha.18**. Prism should report **已连接 Codex**, and the Codex palette/chart/shuffle controls should respond. A downloaded new ZIP does not replace a running old instance. Exit Prism completely and update desktop, Start-menu and pinned shortcuts to the new EXE.

The current validation includes unit and companion/browser regressions, preset restoration, backup merges and native layouts at 100/125/150/200%. The alpha.4 live-host verification remains an earlier reference; new maintenance tests use isolated synthetic data. These are functional checks, not performance benchmarks. See [validation](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/STANDALONE-VALIDATION.md).

The build is an unsigned Windows x64 alpha. Other host versions and platforms need separate validation.

## License

Prism is GPL-3.0-only. See the repository notices for contributor credits and component licenses. [Image provenance](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/images/README.md) records synthetic and owner-supplied captures. Wallpaper rights remain separate.

## Reference Projects and Acknowledgements

| Project | Credit |
| --- | --- |
| **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) — RMvdesi** | Main theme, material, optical/motion and cat/Clawd pixel-art foundations, adapted for Codex. |
| **[Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools) — WhiteBr1ck and contributors** | Adapted composer-beam/sidebar animation work and reference for the independently implemented usage overview. |

Thank you also to the credited upstream contributors, Lucide, Node.js, the Alcy wallpaper service and users providing screenshots and feedback. These are specific adaptations and references, rather than complete upstream integrations or endorsements. [Detailed acknowledgements, component credits and source records](Acknowledgements.md).
