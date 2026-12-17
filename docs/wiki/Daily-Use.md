# Daily Use — Prism Standalone 0.9.0-alpha.17

## Start

Open **Prism.exe**, or a shortcut pointing to the current extracted EXE. Leave Prism running while using its enhancements. Prism includes the runtime and collector needed for daily use.

If Codex is closed, Prism attempts to launch it with a local connection. If Codex is running without a usable connection, save work and fully quit Codex before using **连接 Codex**. An existing verified connection can be reused without restarting Codex.

Check **0.9.0-alpha.17** and **已连接 Codex**. See [Standalone](Standalone.md) for all startup states.

## Use the controls

Drag the toolbar using its left handle. The right minus button minimizes it; the remaining Prism icon expands it and can itself be dragged. **更多 → 快捷栏** offers minimize/reset controls. See [Toolbar](Toolbar.md).

- Palette → **外观**: choose a theme, opacity, glass and motion.
- **外观 → 像素小伙伴**: choose the cat/Clawd, pet, drag independently, stack/carry/unstack or choose seasonal decorations. See [companion controls](Pixel-Companions.md).
- **背景 → 选择图片**: choose a local raster wallpaper.
- Shuffle: download one image from [Alcy](https://t.alcy.cc/). Hover or use its arrow to restore saved thumbnails offline.
- Chart → **Prism 用量统计**: Today/date/model filters, official reference costs and daily history.
- **Prism API 额度**: separate sub2api account quotas/usage and a manual current-use marker. **管理 API** opens the native masked key editor. [Setup](API-Quotas.md).
- **更多**: task effects, loaded-message tools and configuration import/export.

Changes save locally. Configuration export contains settings, not picture pixels or a private usage index. Keep original images for backup.

## Adjust visual load

For a lighter setup, open **外观 → 光学与动态**: leave **持续环境波场** off, start with **轻柔 / 标准**, or disable **轻量动态效果** for comparison. Lower **玻璃模糊** and **背景 → 图片模糊** if needed. These are individual settings, not a bundled performance preset. Use [Performance and Responsiveness](Performance.md) for all controls and a repeatable slowdown check.

## Tray, pause and exit

| Goal | Action |
| --- | --- |
| Hide the control window | Click X; it remains in the tray |
| Reopen the window | Double-click the Prism tray icon |
| Pause visual effects; retain toolbar and data controls | Toolbar **暂停视觉效果**, then **恢复视觉效果** |
| Remove/restore the injected Prism interface | Native window **暂停增强**, then **恢复增强**; background collection continues |
| Rescan recorded usage | **刷新**; automatic scans also run every 30 seconds |
| Fully stop Prism | **退出 Prism** in its window or tray; Codex remains open |

The toolbar's pause button controls visual treatment. The native control window's pause removes/restores the enhancement; the collector remains available until exit.

## Update without reopening an old build

1. Click **退出 Prism**, not only X.
2. Extract the new complete portable folder.
3. Point desktop, Start-menu and pinned shortcuts to the new EXE.
4. Open it and verify the version in both the native window and statistics dialog.

A new ZIP does not update an already-running process. Use a shortcut to the current Prism EXE. Do not clear Codex browser storage; existing themes and wallpaper history are reused.

The latest release is [alpha.17](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.17). From alpha.8 onward, use the native **检查更新** button or tray entry. A newer version changes the button to **更新至 VERSION**; your confirmation authorizes download/verification and automatic restart of Prism and Codex. The installed path is preserved and an old-folder backup is retained. See [Updates](Updates.md). Windows login-startup installation remains manual.
