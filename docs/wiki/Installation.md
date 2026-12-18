# Install Prism for Codex

**Current: Prism 0.9.0-alpha.19 · Windows x64 preview**

Prism is a desktop companion with its own control window, loader, bundled runtime and local usage collector. Install Codex and complete its normal sign-in/API setup first.

For a step-by-step picture guide, start with [Illustrated Installation and Tour](Illustrated-Guide.md). Chinese readers can use the [中文图文教程](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/PROMOTION-AND-INSTALL.zh-CN.md).

## Download

Open the [current release](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.19) and download **Prism-Standalone-0.9.0-alpha.19-win-x64.zip**. A SHA256 checksum is provided alongside it.

Extract the **entire folder** into a permanent location. Keep **Prism.exe**, **app/** and **runtime/** together. No terminal command or separate runtime installation is needed for the portable application.

## Start

1. If another Prism instance is running, click **退出 Prism** in its window or tray.
2. Open the extracted **Prism.exe**.
3. If Codex is closed, Prism attempts to launch and connect to it. An existing verified local connection can be reused.
4. If Codex is running without a usable local connection, save work and fully exit Codex before clicking **连接 Codex**.
5. Check **0.9.0-alpha.19**, **已连接 Codex**, and working palette/chart/shuffle controls in Codex.

[![Prism alpha.11 control window connected to Codex](../images/windows-live-prism-control-center-alpha11-20261211-preview.webp)](../images/windows-live-prism-control-center-alpha11-20261211.png)

*Owner-supplied alpha.11 capture, provided on 2026-12-11. It shows connected status, real local Today counts and automatic collection. The incomplete-history notice remains visible; the counters are not an invoice.*

## Update

Exit Prism completely; X only hides it in the tray. Extract the new version and update every desktop, Start-menu and pinned shortcut to its EXE. Check the version in the control window and usage dialog.

Keep Codex browser storage to preserve settings and wallpapers. Prism's numeric index and optional local prices are stored separately under **%LOCALAPPDATA%/Prism for Codex/Standalone/**.

Continue with [the full setup guide](Standalone.md), [daily use](Daily-Use.md) or [troubleshooting](Troubleshooting.md).
