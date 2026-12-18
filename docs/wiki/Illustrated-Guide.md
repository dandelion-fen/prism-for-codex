# Install Prism and Learn the Controls — Illustrated Guide

> **Current: alpha.19.** Multiple API quota cards and the conditional remaining-quota ring are available; saved-account startup and Unicode names are fixed. [API setup](API-Quotas.md) · [Performance settings and slowdown diagnosis](Performance.md). Retained usage history, backups/recovery and automatic official prices remain available. Existing alpha.11 screenshots stay unchanged; download the [alpha.19 release](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.19).

**Prism 0.9.0-alpha.19 · Windows x64 preview · updated 2026-12-18.** Install Codex Desktop normally first; Prism includes its own runtime, loader and local usage collector. No separate Node installation or build command is required for the portable application.

This walkthrough uses ten owner-supplied screenshots. Web pages show lightweight previews; click any image for the unchanged PNG. The download-page picture still says alpha.10, while the statistics panel and native window identify alpha.11. Other unversioned crops show the supplied interface without asserting a build number. Usage, costs and saved-image counts describe the captured local state.

[![Prism workspace with wallpaper, all-records overview and stacked companions](../images/windows-live-prism-overview-20261211-preview.webp)](../images/windows-live-prism-overview-20261211.png)

*The owner-supplied workspace overview selects all records. Its real partial totals and reference estimates differ from Today or screenshots taken at another time. The incomplete-history warning remains visible.*

Chinese readers: [中文推广与安装图文教程](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/PROMOTION-AND-INSTALL.zh-CN.md).

## 1. Download the runnable Windows ZIP

Open the [alpha.19 release](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.19), expand **Assets**, and select:

```text
Prism-Standalone-0.9.0-alpha.19-win-x64.zip
```

The matching `.sha256` file is available for verification. The **Source** ZIP and GitHub's automatic **Source code** downloads are source archives, rather than the runnable portable package.

[![Project-page download entry highlighted by the owner](../images/install-download-entry-20261211-preview.webp)](../images/install-download-entry-20261211.png)

*The red box identifies the download entry. This supplied page crop retains alpha.10 text; download the alpha.19 Windows x64 package linked above.*

## 2. Extract the entire folder and open Prism.exe

Choose a permanent folder, such as **G:\codex\prism_codex**, or another location you prefer. Extract everything and keep **Prism.exe**, **Prism.exe.config**, **app/**, **runtime/** and the remaining supplied files together. Do not copy just the EXE or run it from inside the ZIP.

[![Extracted portable folder with the launch executable marked](../images/install-prism-exe-20261211-preview.webp)](../images/install-prism-exe-20261211.png)

*Double-click the **Prism.exe** marked by the owner's red arrow. The executable uses the other files in this folder.*

If an older Prism is running, choose **退出 Prism** from its window or tray first. X hides it in the tray and does not fully exit it. Keep existing Codex storage to retain themes and wallpapers.

## 3. Connect and confirm the version

| Current state | Action |
| --- | --- |
| Codex is fully closed | Open Prism.exe; it attempts to launch and connect to Codex. |
| Codex already has a verified local connection | Click **连接 Codex / 重新连接** to connect or retry. |
| Codex is running without a usable local connection | Save drafts, finish tasks and fully exit Codex; then click **连接 Codex**. |
| An older Prism instance is running | Exit it completely, then open the new executable. |

Check **0.9.0-alpha.19** in Prism, **已连接 Codex**, and working Prism controls in the Codex page. If the version is old, inspect desktop, Start-menu and pinned shortcuts as well as running instances. [Connection details and troubleshooting](Standalone.md).

[![Prism alpha.11 control window connected to Codex](../images/windows-live-prism-control-center-alpha11-20261211-preview.webp)](../images/windows-live-prism-control-center-alpha11-20261211.png)

*The native window shows alpha.11, connected status, Today tokens, automatic collection and the incomplete-history notice. Today is a different range from the all-records images.*

## 4. Learn the toolbar

[![Actual Prism toolbar with drag, appearance, usage, wallpaper, history, pause and minimize](../images/windows-live-prism-toolbar-20261211-preview.webp)](../images/windows-live-prism-toolbar-20261211.png)

*Owner-supplied toolbar crop. The original drag/minimize tooltips remain visible.*

| Left to right | Use |
| --- | --- |
| Six-dot handle | Drag the toolbar to a convenient place. |
| Palette | Open appearance, background and More settings. |
| Bar chart | Open local usage statistics. |
| Shuffle | Request one new random wallpaper. |
| Down arrow | Open saved random-wallpaper records. |
| Pause | Pause visual effects; the control then offers resume. |
| Minus | Collapse the toolbar. Click the remaining Prism icon to expand it. |

Position and minimized state save locally. Use **更多 → 快捷栏 → 恢复默认位置**, double-click the handle, or press Home on it to reset. [Full movement and keyboard controls](Toolbar.md).

## 5. Choose a background

Open the palette, then **背景**. Select **选择图片** for a local picture and keep **显示背景图片** enabled. Scroll inside the middle column for category, fit, position, dimming and blur controls.

[![Background settings with the selected wallpaper and built-in appearance preview](../images/windows-live-prism-background-20261211-preview.webp)](../images/windows-live-prism-background-20261211.png)

*The middle column shows the selected wallpaper and size. The right-hand miniature is the panel's built-in appearance preview. Wallpaper artwork keeps its respective owners' rights.*

## 6. Randomize a wallpaper or return to an earlier one

Prism uses **[栗次元 / Alcy](https://t.alcy.cc/)** for user-requested new pictures. Choose a category, then click shuffle to download one. Hover over shuffle or click its adjacent arrow to browse history; click a saved thumbnail to restore it locally without a new Alcy request.

[![Expanded wallpaper history with thumbnails and the current-image marker](../images/windows-live-prism-history-20261211-preview.webp)](../images/windows-live-prism-history-20261211.png)

*The screenshot reports 29 saved pictures at capture time. The saved December 8 timestamps describe individual records, rather than the client version. The current-picture marker, Alcy credit and storage-limit text remain visible.*

History retains up to **30 distinct pictures / 64 MiB** and removes the oldest entries when either limit is exceeded. Keep a separate original for pictures you want to retain permanently. [Wallpapers and offline history](Wallpapers.md).

## 7. Read local usage and reference estimates

Click the chart button **Prism 用量统计**. Choose a date range and model, read the three summary cards, then scroll to **每日用量与参考费用** for daily rows.

[![Live alpha.11 statistics panel with all records selected and daily estimates](../images/windows-live-prism-usage-alpha11-20261211-preview.webp)](../images/windows-live-prism-usage-alpha11-20261211.png)

*This owner-supplied alpha.11 screenshot selects **全部记录 / 全部模型**. The totals are real partial local records and known reference estimates, not an invoice, balance or complete account history. Missing-baseline, price-date and unpriced-model notices remain visible.*

- **所选范围 Token:** total tokens in the selected range, with input/output detail.
- **缓存输入占比:** cached input share; cached tokens are already part of input, so do not add them again.
- **已知参考费用:** known reference-cost subtotal, excluding usage without a known price.
- **每日用量与参考费用:** per-date totals and estimates, with partial rows marked.

Prism scans at startup, on refresh and every **30 seconds**. Only usage already persisted by Codex can be counted. Missing logs or baselines cannot be recreated by refreshing. Reference estimates do not represent provider invoices or relay deductions. [Collection and pricing limits](Usage-Statistics.md).

## Continue exploring

Under **外观 → 像素小伙伴**, choose the cat/Clawd, pet them, drag independently, stack or separate them, and choose seasonal decorations. [Companion controls](Pixel-Companions.md).

[![Separate pixel companions with winter decoration](../images/windows-live-prism-companions-20261211-preview.webp)](../images/windows-live-prism-companions-20261211.png)

[![Pixel cat riding on Clawd's head](../images/windows-live-prism-companions-stacked-20261211-preview.webp)](../images/windows-live-prism-companions-stacked-20261211.png)

*Actual owner-supplied separate/stacked crops. Workspace permission, model and project labels are captured state, rather than Prism installation requirements.*

Alpha.11 also offers **外观 → 界面配色 → 窗口按钮随主题适配** for the verified Windows host. It temporarily synchronizes Codex's native appearance setting and affects other Codex windows. Normal pause, automatic theme, switch-off or disconnect restores the prior mode unless a later user change takes precedence. [Compatibility and recovery](Toolbar.md#native-window-button-contrast-alpha11).

X keeps Prism in the tray; **退出 Prism** exits it. **检查更新** checks releases; confirm installation only after saving drafts and finishing tasks, because that update flow restarts Prism and Codex. [Daily use](Daily-Use.md) · [Updates](Updates.md) · [Privacy](Privacy-and-Permissions.md).

## Reference Projects and Acknowledgements

Thanks to **[Obsidian Prism / RMvdesi](https://github.com/RMvdesi/obsidian-prism)** for the adapted theme, optical/motion and companion foundations, and **[Agy Powertools / WhiteBr1ck and contributors](https://github.com/WhiteBr1ck/agy-powertools)** for adapted task-lighting work and usage-layout references. Thanks also to the credited upstream authors, component maintainers, Alcy wallpaper service and users sharing screenshots and feedback. [Detailed scope, licenses and acknowledgements](Acknowledgements.md).
