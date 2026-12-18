# Performance and Responsiveness

Visual effects use the same local CPU/GPU and memory resources as the Codex interface. Prism does not accelerate model responses. Resource use depends on the selected effects, window size, display scaling, graphics hardware, conversation and other running applications. A short stall after an update is a useful observation, but timing alone does not establish its cause.

## Apply a visual preset

From alpha.18, open the palette → **更多 → 性能预设**. **轻量** keeps static themes, wallpapers and companions, disables animation/light effects and sets glass/image blur to zero. **均衡** uses default effect parameters. **完整** enables Ultra motion and continuous ambient effects. Theme, picture choice and companion placement stay unchanged. No preset is applied automatically during upgrade.

The first selection saves your preceding visual parameters. Switching between presets keeps that original snapshot; **恢复原设置** restores it and clears the snapshot. Later theme/layout edits remain because restoration covers only the visual-performance parameters. Existing visual pause state stays as you set it. These are presets, not measured frame-rate/CPU guarantees. The restoration snapshot is local to this Codex origin and is separate from configuration export.

![Performance presets in the More settings tab](../images/performance-presets-alpha18-synthetic.png)

*Alpha.18 captured in an isolated synthetic workspace on 2026-12-18; no private conversation or account data is shown.*

## Adjust individual effects

Open the palette button, choose **外观**, then scroll inside the middle settings column. Change one setting at a time so that you can compare the same typing, scrolling or window movement.

| Control | Suggested comparison |
| --- | --- |
| **光学与动态 → 持续环境波场** | Turn it off first; it is off by default. Continuous ambient motion is optional. |
| **光学与动态 → 轻量动态效果** | Turn it off to compare with animation reduced. The three intensity choices are **轻柔** (Subtle), **标准** (Standard) and **灵动** (Ultra); Standard is the default. |
| **外观 → 玻璃模糊** | Lower the radius, for example to 0–8 px, and compare. This is a suggested starting range, not a measured hardware requirement. |
| **背景 → 图片模糊** | Lower or disable image blur separately from glass blur. |
| **光学与动态 → 棱镜波场 / 鼠标交互波纹 / 鼠标光谱边缘** | Turn off individual light effects to identify a costly combination. |
| **更多 → Powertools → 输入框任务流光 / 侧栏任务流光** | Disable task lighting if an active conversation remains slow. |
| **外观 → 像素小伙伴** | Turn off **显示像素小伙伴**, or use **季节装饰 → 关闭**, to compare companion/seasonal rendering. |

These individual controls remain available alongside the presets. They save locally. Reduced-motion preferences and background/idle suspension reduce some animation; they do not guarantee low resource use in every workload.

## Compare three levels of suspension

| Action | What changes | What continues |
| --- | --- | --- |
| Codex toolbar **暂停视觉效果** | Pauses Prism's visual styling/effects; click **恢复视觉效果** to resume | Toolbar, statistics/API quota controls and native collection remain available |
| Prism control window **暂停增强** | Removes the injected Prism interface; **恢复增强** reconnects it | Prism's native window, local collector and quota checks continue |
| Window/tray **退出 Prism** | Exits Prism, removes its enhancement and stops its backend | Codex stays open; saved settings, pictures, history and encrypted accounts remain on disk |

The native window's X only hides it in the tray. It is not a suspension or exit control. None of the three actions above requires restarting Codex. With an existing usable local connection, reopening the same **Prism.exe** can reconnect.

## Capture a repeatable slowdown

1. Note whether only Codex is slow or the whole computer is slow, whether a response is streaming, and how long it lasts. Record the Prism and Codex versions.
2. Open Windows Task Manager during the slowdown. Check CPU, Memory, Disk and GPU, including the Performance tab's available memory and committed-memory figures. High paging and disk activity can slow the whole machine even when one application's CPU is low.
3. Click the toolbar's **暂停视觉效果** and repeat the same action. If practical, restore it once to check whether the difference repeats.
4. If the result is unclear, compare **暂停增强**, then **退出 Prism**. Preserve your Codex task and current settings. A single recovery may reflect another workload finishing; an on/off comparison is stronger evidence.
5. Report the versions, effect settings, reproduction steps and before/after observations in an [issue](https://github.com/dandelion-fen/prism-for-codex/issues).

Prism has a native **Prism.exe** window and a bundled **node.exe** backend. Its visual effects also execute **inside Codex's renderer/GPU processes**. Low usage in the first two processes alone does not rule out rendering overhead. Other applications can also contribute to memory pressure. Task Manager's active RAM, private committed memory and virtual address space are different measures; do not compare them as if they were the same number.

Do not terminate an unidentified Node process: other applications may use Node too. Do not clear Codex site data or delete usage/account files to diagnose slowness. For an issue, share a cropped/redacted capture or a short resource summary; keep chat contents, keys, API addresses, account names and raw logs private. [Data and reporting scope](Privacy-and-Permissions.md).

## Collection and background work

Local Token scans run on startup, every **30 seconds**, and on refresh/statistics requests. History scanning is incremental and bounded, although inventory, ledger validation, aggregation and backup work also have a cost. Large histories can take multiple passes. API quota checks run approximately every **5 minutes** per profile, with at most three network requests at once. Official price checks run at startup/when due, normally reusing a successful result for 24 hours. [Usage history](Usage-History.md) · [API quotas](API-Quotas.md) · [Price synchronization](Price-Sync.md).

Alpha.18 presets do not change the automatic Token scan interval. **维护中心** adds a manual 30-second sample and local diagnostic export; it does not continuously profile Codex or GPU work. [Diagnostic scope and controls](Maintenance.md). The project's functional/layout tests are not a benchmark or a promise of a fixed CPU, memory, frame-rate or hardware minimum. If a slowdown cannot be reproduced, retain that uncertainty and compare again when it occurs.
