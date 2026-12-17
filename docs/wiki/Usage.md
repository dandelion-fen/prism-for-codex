# Using Prism

For alpha.12 price discovery and the **同步参考价** control, see [Automatic Official Prices](Price-Sync.md).

Start with [Installation](Installation.md), then [Daily Use](Daily-Use.md). Once Prism is connected, the controls below customize the workspace and settings save automatically.

**Panel navigation:** choose a tab on the left, then scroll **inside the middle settings column** to reach controls below the visible area. The appearance, background-layout, message-export, and configuration sections can extend beyond the first screen.

## Toolbar and label glossary

| Icon / English meaning | Current UI label | Action |
| --- | --- | --- |
| Six-dot handle | `拖动 Prism 快捷栏` | Drag the toolbar; double-click or press Home to reset |
| Minus / minimized Prism icon | `最小化 Prism 快捷栏` / `展开 Prism 快捷栏` | Collapse or expand the toolbar |
| Palette — appearance | `Prism Local 外观` | Open the appearance control center |
| Bar chart — usage | `Prism 用量统计` | Open the detailed token dashboard |
| Wallet — API quotas | `Prism API 额度` | Open provider quota cards; **管理 API** opens the native editor |
| Remaining-quota circle | Selected account / remaining percentage | Appears after **设为当前**; hover for amounts, click for details; [colors and selection](API-Quotas.md) |
| Shuffle — wallpaper | `随机换一张背景` | Request one image in the selected category |
| Arrow beside shuffle | `展开随机壁纸记录` | Open local random-image thumbnails; select one to restore |
| Pause / play | `暂停视觉效果` / `恢复视觉效果` | Pause or restore visual styling and effects |
| Appearance tab | `外观` | Themes, materials, light, motion, and accents |
| Background tab | `背景` | Local picture, random image, positioning, dimming, blur |
| More tab | `更多` | Task effects, message tools, statistics, and configuration |

From alpha.10, drag the left handle to reposition the toolbar, use its right minus button to minimize, and click the remaining Prism icon to expand. The minimized entry also supports dragging. Positions and minimized state save automatically; **更多 → 快捷栏 → 恢复默认位置** resets placement. See [Toolbar](Toolbar.md).

Controls initially float near the lower right. On a narrow **new-chat** screen they move below the inline usage content. Open a conversation or inspect that panel if the expected floating position is empty. If the entire Prism interface is absent, check the host connection first.

[![Actual Prism toolbar with drag, appearance, usage, wallpaper, history, pause and minimize](../images/windows-live-prism-toolbar-20261211-preview.webp)](../images/windows-live-prism-toolbar-20261211.png)

*Owner-supplied crop, provided on 2026-12-11. Left to right: drag handle, appearance, detailed usage, shuffle, history arrow, pause and minimize. The highlighted handle and visible tooltips are part of the supplied screenshot.*

## Choose an appearance

1. Open the palette button and select **Appearance / 外观**.
2. Choose **Automatic**, **Obsidian Dark**, **Warm Charcoal**, **Daylight Crystal**, or **Warm Alabaster**.
3. Adjust the accent, surface opacity, conversation opacity, glass blur, and faceted material settings.
4. In the light/motion section, tune the optical field, pointer effects, pointer strength, rim lighting, and animation level.

| English preset | Label in Prism |
| --- | --- |
| Automatic | `跟随系统` |
| Obsidian Dark | `黑曜石` |
| Warm Charcoal | `暖炭灰` |
| Daylight Crystal | `日光水晶` |
| Warm Alabaster | `暖雪花石` |

**Check:** switch between a dark and light preset and confirm that the workspace changes. Reopen the panel to confirm the selection is retained. You do not need to rebuild the package or restart Codex after changing a theme.

Automatic maps the native host brightness to Obsidian Dark or Daylight Crystal. On the verified Windows host, explicit presets also synchronize the native Codex appearance mode when **窗口按钮随主题适配** is enabled (default). Disabling it, pausing, choosing automatic mode or disconnecting normally restores the previous mode unless the user has since changed it. Other Codex windows share that native appearance setting. See [native contrast scope and recovery](Toolbar.md#native-window-button-contrast-alpha11). Native code and popup surfaces can differ between client versions.

Pointer light and ripples are painted above the background image. They do not warp or move the original image. Ambient animation stops when idle by default; continuous ambient motion is an explicit option. Reduced-motion preferences limit or disable animation. For lighter settings and a repeatable pause/on comparison, see [Performance and Responsiveness](Performance.md).

![Appearance control center](../images/settings.png)

## Pixel companions

Open **外观 → 像素小伙伴**. Use **显示像素小伙伴** to turn the feature on/off, **伙伴组合** to choose both/cat/Clawd, and the size/position sliders to adjust their appearance. Click a companion for a heart; drag companions independently, drop either onto the other’s head to stack, carry the stack by its base or drag the rider away to unstack. Choose automatic/manual seasonal decoration in the same section. **允许抚摸和拖动** off makes the decoration ignore pointer hits. See [Pixel Companions](Pixel-Companions.md) for keyboard controls, sleep behavior, reduced motion, troubleshooting and source credits.

## Set a local wallpaper

1. Open **Background / 背景 → Choose image / 选择图片** and select a local PNG, JPEG, or WebP image. Keep **Show background image / 显示背景图片** on.
2. Under **Fit / 适配方式**, select **Cover / 填满窗口**, **Contain / 完整显示**, or **Tile / 平铺**, then adjust position, image opacity, dimming, and image blur.
3. Close and reopen the panel to verify that the selection persists.

[![Actual Background tab with a selected picture and built-in appearance preview](../images/windows-live-prism-background-20261211-preview.webp)](../images/windows-live-prism-background-20261211.png)

*Owner-supplied capture, provided on 2026-12-11. The middle column shows the selected wallpaper and size, **选择图片**, the visibility switch and category settings below. Scroll inside this column for lower controls. The miniature on the right is a built-in preview; wallpaper rights remain with their owners.*

Input is limited to 20 MiB and 60 million pixels; the longest edge is reduced to 3840 pixels before storage. The picture is stored in the current app origin's IndexedDB, not copied into the source repository or uploaded.

## Request a random wallpaper

Random wallpapers come from **[栗次元 / Alcy (t.alcy.cc)](https://t.alcy.cc/)**. Choose a category, then click shuffle or the random-image button. Changing the category alone does not contact the network. There is no startup download or automatic rotation.

**Hover over shuffle** to expand your saved random-wallpaper thumbnails, or click its small arrow. **Clicking shuffle itself still downloads one new picture.** In the expanded records, click any thumbnail to return to that saved wallpaper offline. Records also open from **Background → Random records / 随机记录**. See [Wallpapers and History](Wallpapers.md) for keyboard/touch controls, storage limits, and upgrade behavior.

| Category | Meaning |
| --- | --- |
| `pc` | Anime landscape |
| `fj` | Scenery |
| `moe` | Moe illustrations |
| `ys` | Genshin Impact |
| `miku` | Hatsune Miku |
| `mp` | Mobile portrait |

Cancel stops the current request. A failed, cancelled, or invalid image does not replace the current wallpaper. The first random replacement preserves the previous local picture; use **Restore local image / 恢复本地图片** to return to it. More random requests do not overwrite that preserved local copy. Removing the current image also does not erase the separate restore-local copy.

Random images use Prism's background service. Direct-file preview supports local pictures but not new random downloads. See [Privacy and Permissions](Privacy-and-Permissions.md) for the remote service and image rights.

## Task lighting

Use the **More / 更多** tab to enable the composer beam and sidebar effects, choose one of five beam palettes, select sweep/inner-pulse/outer-pulse styles, and set speed from 0.25× to 2×.

Effects use only recognized **visible native Codex activity indicators**. If the current sidebar row is hidden, clipped, folded away, or has no recognized indicator, Prism conservatively stops the effect. This is not an independent task-status or telemetry service.

![More tab: usage entry, task effects, and loaded-message search](../images/settings-more.png)

**Check:** send a normal task using Codex's existing controls and watch the visible composer/sidebar indicator. Idle conversations need not animate. If you prefer a lighter UI, turn these effects off; no package rebuild is needed.

## Search and export loaded messages

The message tools in **More** search literal text in loaded, visible user/assistant message bodies. Select a result to jump to and briefly highlight that message. Export downloads those loaded messages as a local Markdown file, preserving common code fences, lists, links, tables, and headings within size limits.

1. Open the conversation you want to work with; allow the relevant messages to load.
2. Open **More / 更多** and type a phrase from a visible message into **Search loaded messages / 搜索已加载消息**.
3. Press Enter or use the search button. Select a result to jump to that message. Use **Refresh loaded messages / 刷新已加载消息** after more content loads.
4. Select **Export loaded messages / 导出已加载消息** to download the current loaded-message snapshot as Markdown. Open the downloaded file and check any truncation notice before treating it as a copy of your messages.

Unloaded history, tool outputs, hidden content, attachment files, and disk chat logs are outside the export. A truncated search/export is disclosed rather than silently claiming a complete conversation backup.

## Save, export, reset, and pause

Small configuration changes save automatically to localStorage. Export produces configuration JSON **without pictures**; import validates known settings. Restore defaults resets appearance settings without deleting stored images. The remove-picture action handles the current background separately.

For a backup, open **More → Configuration / 配置 → Export / 导出** and keep the JSON with your original picture files. To restore, use **Import / 导入**, select that settings JSON, and reselect an image if needed. Importing a picture and importing settings are separate actions.

Pause/resume is a quick visual toggle. In standalone mode use **暂停增强 / 恢复增强** to remove/restore the enhancement or **退出 Prism** to stop the application/background process. Cleanup removes owned elements, observers, animation work, and reversible style changes.

For token panels, see [Usage Statistics](Usage-Statistics.md).

## See today's usage

In the home overview choose **Today / 今天** in the date buttons. In the detailed dashboard set **Date range / 日期范围 → Today / 今天**. Both retain model filtering and use the cache's timezone, so Today is a local calendar day rather than a rolling 24-hour window. The existing 7-day/home and 30-day/dashboard defaults are unchanged.

The headline becomes **Today tokens / 今日 Token**. A missing day or model record displays `--`, while an actual recorded zero remains `0`. In standalone mode, refresh triggers Prism's own local scan; it also scans every 30 seconds. Missing historical baselines cannot be reconstructed by refreshing. Account quota refresh is separate from local token collection.

![Today selected in the detailed dashboard, synthetic data](../images/usage-today.png)

## Native window button contrast (alpha.11)

Open **外观 → 界面配色 → 窗口按钮随主题适配**. This option is on by default for explicit dark/light palettes. It aligns Codex’s appearance setting so Windows draws readable caption symbols; the setting affects all Codex windows. Pause, choose automatic theme, disable the option or disconnect normally to restore the previous mode. A later manual host appearance selection takes precedence. [Compatibility and recovery](Toolbar.md#native-window-button-contrast-alpha11).
