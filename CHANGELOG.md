# Changelog

## 0.9.0-alpha.19 — Update-check caching and cooldown — 2026-12-18

- Persist successful public release metadata and reuse it for startup checks within 24 hours; manual checks wait at least five minutes and use ETag revalidation.
- Honor GitHub Retry-After and exhausted-quota reset times, persist cooldown across restarts and increase repeated rate-limit backoff. Preserve a verified cached update on check failure.
- Show a disabled retry-time button until the deadline. Distinguish ordinary HTTP 403 from rate limiting; no GitHub token or API relay credentials are read.


## 0.9.0-alpha.18 — Performance presets and maintenance — 2026-12-18

- Reconcile returned missing sources from offset zero, including reused file identities; retain confirmed totals and deduplicate replay.

- Add Light/Balanced/Full visual presets and restoration of the preceding visual parameters; upgrade keeps the user's existing configuration.
- Add a native Maintenance Center with aggregate health, bounded manual 30-second CPU/memory sampling and local diagnostic JSON export.
- Browse usage checkpoints and preview a deduplicated merge before confirmation. Preserve newer records, hold conflicts, checkpoint before writes and reject changed/expired previews.
- Bound eager backup-list reads and isolate maintenance from ongoing scans/recovery. No change to the collector interval, encrypted API profiles or Codex routing.

## 0.9.0-alpha.17 — Unicode backend input — 2026-12-17

- Fix non-ASCII API names becoming replacement characters between the native window and Node backend. Send every native JSON command as explicit UTF-8 bytes without a BOM.
- Preserve existing encrypted names, keys, selection and statistics; recover names on restart without rewriting profiles.
- Add a real Windows C#-to-Node multilingual/name/path/emoji regression and browser title/avatar/tooltip checks. Preserve full Unicode avatar initials in native and renderer cards.

## 0.9.0-alpha.16 — Restore saved API profiles at startup — 2026-12-17

- Fix input-handler initialization losing saved API configuration during asynchronous startup. Add a native/backend readiness handshake before sending profiles.
- Preserve existing encrypted keys and current selection; include the alpha.15 card/ring redesign unchanged.
- Add an isolated real-host regression demonstrating the pre-fix failure and post-fix profile/selection delivery without exposing keys.

## 0.9.0-alpha.15 — Quota cards and remaining ring — 2026-12-17

- Redesign native and renderer quota cards with clear primary actions, prominent remaining percentage, grouped Today/total metrics and a native overflow menu.
- Add a toolbar ring only for the selected API: green >20% remaining, orange >0–20%, red zero, gray unknown; show stale data explicitly and use the tightest known limit window.
- Replace the duplicate quota chart icon with a wallet. Selection waits for saved state, persists across restart and never changes Codex routing.
- Preserve encrypted account configuration, keys and usage ledgers. Add threshold, unknown/stale and active-selection regressions, expanded browser coverage and updated synthetic screenshots/tutorial.

## 0.9.0-alpha.14 — Multiple API quotas — 2026-12-17

- Add up to 50 named sub2api API profiles with separate quota/remaining/wallet/subscription/today/total cards, bounded concurrent querying and last-success data on error.
- Add a native masked credential editor, DPAPI CurrentUser encrypted storage and encrypted previous-file backup; block editing on decryption failure instead of overwriting evidence.
- Add Codex API quota toolbar entry, per-profile/all-profile refresh, native management shortcut and persistent manual current-use marking without modifying Codex routing.
- Keep provider metrics separate from local Token history/reference estimates. Preserve existing settings and usage files; document protocol limits and source/license credits.
- Add adapter/privacy/concurrency/browser/Windows credential-store checks and synthetic screenshots/tutorial.

## 0.9.0-alpha.13 — 2026-12-15

- Retain confirmed numeric token history after source-log deletion, moves, truncation or rewriting; disclose source availability and conflicting rewritten counts.
- Migrate to a separate v2 ledger while preserving v1. Add rolling/14 daily backups, recovery checkpoints and validated startup fallback without replacing damaged evidence with empty totals.
- Add tray recovery for consistent timestamped schema-v6 numeric source rows with duplicate/fork checks and held ambiguity; preserve local numeric recovery reports.
- Show retained/recovered history and backup status in date/model-filtered homepage/detail views. Keep reference prices and local settings independent.

## 0.9.0-alpha.12 — GPT-6.3 Astra and automatic official prices — 2026-12-14

- Add exact-ID gpt-6.3-astra at $8 input / $0.40 cached input / $40 output per million tokens, verified from the official announcement; preserve older entries' original verification dates.
- Add startup/daily official Standard table and RSS-announcement discovery, validated exact-ID cache, manual native/tray sync and last-valid fallback without overwriting user supplements.
- Recalculate retained historical tokens after successful price updates without restarting Codex. Show ready/partial/offline status and last successful check in the usage panel.
- Preserve table-price precedence over older announcement evidence; bound requests, parse as data and hold ambiguous/extreme changes. Unknown and unsupported models remain unpriced.
- Add parser/scheduler/cache regressions, historical repricing checks and browser status coverage. The legacy local import remains available in the tray.

## 0.9.0-alpha.11 — Native window button contrast — 2026-12-11

- Synchronize Codex native appearance with explicit Prism dark/light palettes on the verified Windows host so minimize/maximize/close symbols remain readable.
- Add **窗口按钮随主题适配** under Appearance, enabled by default; pause, automatic mode, disable and normal disconnect restore the prior host mode.
- Preserve later manual host choices, serialize rapid switches, coordinate multiple windows and retain a bounded recovery marker across reload/forced termination.
- Gate the internal appearance service to the tested Codex renderer; unknown builds keep native behavior without installation-file changes.
- Add native appearance state/compatibility tests and browser lifecycle regression; await restoration before closing the standalone bridge.

## 0.9.0-alpha.10 — Movable toolbar and native caption fix — 2026-12-11

- Remove the high-z-index gray rectangle behind native window controls reported in issue #1; native controls and hit testing remain host-owned.
- Add a dedicated toolbar drag handle, minimized Prism entry, persistent positions/state and mouse/keyboard/settings reset.
- Clamp manual placement below a verified native titlebar area and inside the viewport after resize/expansion; retain default narrow-home flow until manual movement.
- Keep an active wallpaper download cancellation control when minimized and update companion collision avoidance when the toolbar moves.
- Add configuration/geometry tests and browser regressions for dragging, cancellation, reload, minimize/restore, home navigation, native overlay geometry and multiple pixel densities.

## 0.9.0-alpha.9 — Head stacking and seasonal companions — 2026-12-10

- Move each companion independently, drop either onto the other’s head, carry the rider by dragging its base, and drag the rider away to unstack.
- Persist each resolved position and stack order; add keyboard Up/Down plus settings alternatives, cancel recovery, headroom and toolbar avoidance.
- Add local-month automatic/manual/off seasonal decorations: winter snowfall, composer snow ridge and outfits; spring flowers/petals, summer sprouts/fireflies and autumn leaves.
- Keep reduced-motion static decorations; suspend animation on blur, idle, hide, pause and disposal. No new network or input-text access.
- Expand geometry/config/calendar and real browser pointer/stack/season/lifecycle regressions and document the new controls.

## 0.9.0-alpha.8 — Confirmed in-app updates — 2026-12-10

- Add native footer/tray update controls and one public GitHub metadata check after startup.
- Offer newer complete Windows releases; download/install/Prism-and-Codex restart requires native confirmation.
- Verify GitHub/adjacent SHA256, extract a bounded validated payload, preserve the executable path and retain the old folder.
- Add visible-task deferral, startup acknowledgement and rollback/reopen on replacement/startup failure.
- Keep update/connection/Today states separate and document first-upgrade, network access, restart behavior and recovery.
- Test downloads/origins/version selection, native states, CDP guard and isolated Windows process/swap/rollback paths.

## 0.9.0-alpha.7 — Companion toolbar avoidance — 2026-12-10

- Fix a narrow-home stacking-context collision found by Linux CI: companion hit targets now avoid visible Prism toolbar bounds.
- Hide the group when no rail space is available; keep the saved preferred position for later layouts.
- Add geometry and actual history-arrow hit-target regressions and retain the original alpha.6 release assets.

## 0.9.0-alpha.6 — Pixel companions — 2026-12-10

- Add a bundled purple cat and orange Clawd above the visible Codex composer, adapted from the credited Obsidian Prism sprite subset.
- Add petting, gaze, typing/work poses, bounded group dragging/keyboard placement, persistent size/mode/position and a decorative mode.
- Stop companion animation for idle sleep, reduced motion, blur/visibility, pause and cleanup; temporarily yield to dialogs/menus.
- Add configuration/geometry and browser regressions, English Wiki instructions and a small synthetic preview capture.
- Preserve existing wallpaper/settings stores, native collection and the 2026-12-08 reference-price snapshot.

## Repository identity — 2026-12-08

- Publish the project as **dandelion-fen/prism-for-codex** and align repository, guide, image and download links.
- Name future corresponding-source archive folders **prism-for-codex/**.
- Preserve application storage identifiers, installed settings and saved wallpaper records.

## 0.9.0-alpha.5 — Prism-focused presentation

- Rewrite product descriptions, installation, FAQ, troubleshooting, templates and release notes around Prism.
- Update portable English/Chinese guides and remove obsolete manager setup screenshots.
- Use Prism-only statistics branding and clearer application messages while preserving licenses and source credits.
- Retain native collection, historical fees, official reference prices, themes, wallpaper history and existing settings.

## 0.9.0-alpha.4 — Native dashboard and reference costs

- Embed verified OpenAI Standard / short-context reference prices for six exact model IDs, dated 2026-12-08. Preserve existing local catalogs; keep unsupported IDs separately unpriced.
- Show loaded version, official price source/date, known cost subtotals and historical daily fees in the usage dialog.
- Publish the redesigned native window and multiresolution Prism icon developed in alpha.2, plus historical-cost fixes from alpha.3.
- Align main-branch metadata, English README/Wiki, screenshots, portable/source packages and release links with alpha.4. Keep older tags for rollback.
- Pass 138 unit tests and focused browser/native checks; verify the actual alpha.4 renderer on the reference Codex connection with numeric historical fees.

## 0.9.0-alpha.3 — Historical daily costs (local development)

- Retain known reference cost subtotals when other selected rows are unpriced; distinguish partial costs, wholly unknown prices and genuine zero estimates.
- Add newest-first daily token/cost rows, model/date filters and bounded pagination. Keep key columns visible in narrow windows.

## 0.9.0-alpha.2 — Native dashboard redesign (local development)

- Replace the old log-oriented window with a dark native dashboard, custom title bar, separate status/usage cards, shortcut tiles and collapsible activity.
- Add an original Prism icon for the EXE, tray and shortcuts; validate 100/125/150/200% logical layouts.
- Keep connection status independent from import notifications and suppress repeated identical activity.

## 0.9.0-alpha.1 — Independent Windows application

- Add Prism.exe with tray controls, its own verified loopback Codex loader, bundled Node runtime and cleanup lifecycle. The portable build includes its runtime.
- Collect native local usage with incremental offsets, recent-file priority, repeated-cumulative/fork-history deduplication and bounded scans on start/refresh/every 30 seconds. Keep numeric/hashed indexes private and expose only day/model aggregates.
- Add optional one-time migration of valid numeric reference prices into Prism's own data directory. Missing prices and incomplete historical baselines remain explicit.
- Reuse existing renderer, local settings, wallpapers/history, task effects and message tools; verify retained state and offline history restoration on the reference installation.
- Pass 135 unit tests and isolated injection/reload/cleanup regression; verify both the existing migration connection and a newer Codex process on standalone port 9346. Retain the unsigned Windows x64 alpha boundary.
- Publish an independent portable ZIP, complete corresponding source, Node/upstream notices, checksum and English/Chinese guides. Preserve source attribution and corresponding-source availability.

## 0.8.1 — Runtime dependency installation

- Include package-local `.npmrc` with `omit=dev`, keeping Playwright and preview/test tooling out of the runtime dependency tree. The source archive explicitly preserves this file.
- Require `npm ci --include=dev --ignore-scripts` for development checkouts and CI; pinned development versions and all 0.8.0 features remain available.
- Add a clean-runtime integration check for the separate pre-build and Node-start npm installs, pinned npx compiler, missing dev packages, and compiled RPC startup.
- Document Windows `EPERM` recovery, package-only dependency isolation, and the difference between build success and Node runtime success. No privilege escalation, trust-store edits, or new runtime permissions.

## 0.8.0 — Alcy wallpaper history

- Expand local random-wallpaper records when hovering over shuffle, using its adjacent arrow, or pressing Arrow Down; clicking shuffle still downloads one picture.
- Save validated random pictures and local thumbnails, with offline click-to-restore, save times, current-image markers, and keyboard/touch access.
- Retain up to 30 distinct pictures / 64 MiB of history; deduplicate identical processed image bytes and evict oldest metadata/blobs together. Preserve the original local-image backup separately.
- Keep storage changes atomic: failed/cancelled writes leave the current image and history intact. Preserve the old current random picture on first history use; previously overwritten pictures cannot be reconstructed.
- Identify [栗次元 / Alcy](https://t.alcy.cc/) in the README, dedicated wallpaper guide, settings, and history panel; correct `mp` to mobile portrait. No new remote hosts or dependencies.
- Add history unit/browser regressions, synthetic history documentation capture, and a Linux browser CI job. The package manifest's updated reason/version requires the normal current-revision trust review.

## 0.7.1 — Today filtering and cache status

- Add **Today / 今天** to the home overview and detailed usage dashboard, using the cache's local calendar day and retaining model filtering.
- Distinguish missing Today/model records (`--`) from explicit recorded zeros, and label the selected range clearly.
- Combine incomplete-scan, expired-cache, and missing-current-day notices; identify a previous-day scan before 24 hours and disclose unknown timestamps.
- Show the cache timestamp in the home status line and explain that refresh rereads the cache with explicit scan timing.
- Document local token-history scan recovery separately from account quota/API refresh, including relay setups.
- Add timezone/DST/zero-data regressions and updated synthetic screenshots. No new backend methods, permissions, dependencies, or automatic scans.

Existing 7-day/home and 30-day/detail defaults remain unchanged.

## 0.7.0 — initial public source publication

- Inline new-chat usage overview with date/model filters and shared sanitized local aggregates.
- Preserved four upstream-derived themes, materials, optics, pointer effects, task beams, local/random wallpaper, loaded-message tools, and detailed usage views.
- Public window-controls-overlay caption backing adaptation from the existing development source.
- English README and eight-page Wiki source, a UI-label glossary, connection/trust troubleshooting, and synthetic documentation screenshots.
- Reproducible preview setup with pinned Playwright, source-validation CI, and an allowlisted source release archive.
- English Node permission description. Execution permissions remain explicit.

The current app labels remain primarily Simplified Chinese. Live-client connection and appearance acceptance are distinct from the isolated test results. Upstream source mappings and earlier 0.1–0.7 development history are retained in `PORTING.md` and the legal notices.
