# Features and Limits

| Area | Available | Scope / limitation |
| --- | --- | --- |
| Standalone loader | Prism.exe, tray controls, bundled runtime and own local Codex bridge | Windows x64 alpha; validate each Codex build |
| Toolbar | Dedicated drag handle, minimized entry, saved position/state, keyboard movement and reset | Auto narrow-home flow before manual placement; native titlebar area excluded |
| Native dashboard | Dark card layout, custom title bar, activity toggle, version label and original Prism icon | X hides to tray; exit fully before upgrading |
| [Performance presets](Performance.md) | Light/Balanced/Full and restore-original visual parameters | Upgrade keeps existing settings; no fixed resource guarantee |
| [Maintenance Center](Maintenance.md) | Aggregate health, manual 30-second sample/export, backup list and preview/confirmed merge | Sample excludes Codex rendering/GPU; restore only accepted numeric evidence, never chat/key/image backups |
| In-app updates | Startup/manual check, explicit download/restart confirmation, verified portable swap and rollback | Windows x64; public alpha releases included; save work before confirming Codex restart |
| Reference costs | Seven bundled official Standard entries plus validated synchronized prices, partial known subtotals and daily cost history | Current-price reference estimate; unsupported IDs remain unpriced |
| Native collection | Incremental local token events, 30-second/start/manual scans and fork deduplication | Standalone only; missing historic baselines remain partial; no account or billing API |
| Palettes | Four upstream-derived palettes plus automatic mode | Native host structure and fonts differ from Antigravity; no pixel-identical claim |
| Materials | Facets, glass, highlights, graphite controls, configurable opacity/blur | Selectors can require updates after a Codex release |
| Optical field | Glyph/refraction field, pointer aura, wakes, click ripples | Dedicated local canvas; bounded rendering and 2D fallback |
| Spectral edge | Composer rim, local glass light, pointer reflection | Main composer only; not every window edge |
| Motion | Upstream-derived spring curves, pause/idle/visibility behavior | Reduced motion and reduced transparency are respected |
| Pixel companions | Purple cat + orange Clawd, petting, independent drag, head stacking/carry/dismount, typing response, size/mode/position settings | Main/new-chat composer; motion/power/idle handling; no upstream multi-species ecosystem |
| Seasonal companions | Local-month automatic or manual season; winter snow ridge/fall/outfits, spring petals, summer sprouts/fireflies, autumn leaves | Northern Hemisphere month mapping; visual decoration rather than weather data; motion suspends with companions |
| Task beams | Composer perimeter and sidebar sweep/pulse; five palettes | Reads verified visible activity indicators; no guessed invisible state |
| Local wallpaper | PNG/JPEG/WebP; position, fit, opacity, blur, dimming | Static images only; bounded file/pixel size |
| Random wallpaper | User-requested [Alcy](https://t.alcy.cc/) download; six categories, cancel, restore local | Network only on request; third-party availability and rights apply |
| Random history | Hover/arrow expansion, persistent thumbnails, click to restore offline | Recent 30 distinct pictures / 64 MiB; oldest evicted, original local image backed up separately |
| Inline usage | New-chat overview, six metrics, Today/model/date filters, 364-day heatmap | Prism collects recorded local events; yearly heatmap stays historical when Today is selected |
| Detailed usage | Today/date/model filters, daily token/cost table with pagination, trends, heatmap, model table and cache ratio | No request timing, account quota, or provider-bill data; no zero is invented for a missing Today record |
| [API quotas](API-Quotas.md) | Multiple named sub2api keys; independent quota/usage cards, encrypted local credentials, manual current-use marker, conditional remaining-quota ring and per-profile refresh | Requires the service's `/v1/usage`; no automatic Codex route switching or universal relay support |
| Automatic official prices | Startup/daily discovery, manual sync, exact-ID validation and cached fallback | Official access/layout restrictions can leave partial or offline status; no guessed prices |
| Message tools | Literal search, jump, Markdown export | Currently loaded visible user/assistant messages only |
| Configuration | Local persistence, import/export, defaults, pause | Configuration export does not include wallpaper pixels |

See [Performance and Responsiveness](Performance.md) for effect settings, the three pause/exit scopes and slowdown comparisons. Functional tests do not establish fixed resource budgets.

## Deliberately absent capabilities

Account switching, proxy/SSH/WSL management, a context-capacity bottle, model period tables, thought translation, video/GIF wallpapers, remote fonts/scripts and Antigravity file/browser commands remain outside this release. API quota checks support only the documented sub2api protocol.

It does not replace Codex's send, attachment, permission, branch, or model-selection workflows. It does not provide hidden request-level data or fabricate missing session/message/request counts.

## Version history

- **0.1:** original local appearance package.
- **0.2:** upstream-derived Prism palettes, materials, optics, and motion under GPL-3.0-only.
- **0.3:** wave propagation and pointer interaction.
- **0.4:** spectral composer edge, task beams, and loaded-message tools.
- **0.5:** authorized Node adapter and detailed local aggregate dashboard.
- **0.6:** explicit random wallpaper request/cancellation and local restore copy.
- **0.7:** inline new-chat statistics and shared aggregation. The publishing source also includes a public window-controls-overlay backing adaptation.
- **0.7.1:** calendar-day Today filtering in both views, combined stale/incomplete/missing-today notices, visible home cache timestamp, and scan-versus-reread guidance. No new backend access.
- **0.8.0:** persistent bounded Alcy image history, hover/arrow/keyboard/touch access, offline restoration, existing-image preservation, and explicit provider documentation.
- **0.8.1:** reduce installed development dependencies and validate isolated runtime installation.
- **0.9.0-alpha.1:** independent Windows loader/tray/runtime and native collection.
- **0.9.0-alpha.2:** redesigned native control window and Prism application icon.
- **0.9.0-alpha.3:** known historical subtotals and daily reference-cost rows.
- **0.9.0-alpha.4:** verified official Standard price snapshot, visible build/source/date and updated standalone-first publication.

- **0.9.0-alpha.5:** Prism-focused guides, release descriptions, application branding and status messages.
- **0.9.0-alpha.6:** bundled pixel cat/Clawd with a local Codex composer adapter, interactions, preferences and power lifecycle.
- **0.9.0-alpha.7:** toolbar collision avoidance found by Linux browser CI, with geometry and history-arrow hit-target regressions.
- **0.9.0-alpha.8:** native/tray update entry, user-confirmed download/verification, in-place replacement, automatic Prism/Codex restart and rollback.

- **0.9.0-alpha.9:** independent companion dragging, both stack orders, carry/dismount, persistent layouts and local seasonal decorations.

- **0.9.0-alpha.10:** remove the gray caption-backing rectangle; add draggable/minimizable toolbar, saved state and accessible reset.

For source-by-source attribution and earlier validation notes, see `PORTING.md`, `NOTICE`, and `LOCAL_NOTICES.md` in the main repository. Historical preview tests are separate from live-client acceptance.

- **0.9.0-alpha.11:** native Windows caption theme synchronization for the verified host, optional control, prior-setting restoration, reload recovery and same-origin multi-window coordination.

- **0.9.0-alpha.13:** retained token history, automatic rolling/daily backups, startup recovery and explicit validated numeric-cache import. [Tutorial](Usage-History.md).
- **0.9.0-alpha.14:** independent multi-API sub2api quotas and Windows-encrypted local key management.
- **0.9.0-alpha.15:** redesigned API cards, saved current selection and a conditional remaining-quota toolbar ring. [Tutorial](API-Quotas.md).
- **0.9.0-alpha.16:** reliable native/backend startup handshake restores saved API profiles and selection after restart.
- **0.9.0-alpha.17:** explicit UTF-8 native/backend input preserves Chinese/multilingual API names and local paths.
- **0.9.0-alpha.18:** visual presets/restoration, bounded manual diagnostics/export and usage backup preview/merge.
- **0.9.0-alpha.12:** GPT-6.3 Astra reference prices and validated startup/daily official-source discovery with manual sync, last-valid cache and historical repricing.
