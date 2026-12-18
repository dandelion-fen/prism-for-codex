# Standalone 0.9.0-alpha.19 validation — 2026-12-18

The current version is **0.9.0-alpha.19**, adding persistent update-check caching and rate-limit cooldown. Alpha.18 presets, maintenance and backup behavior remain covered.

## Alpha.19 update-check throttling

The first CI run passed the unit and Windows jobs but raced a next-frame dock reposition after a viewport resize. The dock browser assertion now waits up to three seconds for the same strict bounds; it does not change toolbar behavior or loosen the limits. Final CI must cover that test correction.

**230 local unit tests passed on Windows.** New regressions cover repeated/concurrent clicks, startup/restart cache reuse, the five-minute manual interval, 24-hour startup freshness, ETag/304 reuse, Retry-After/reset deadlines, increasing backoff, ordinary 403 classification, retained verified update metadata and invalid/linked cache rejection. Native fixtures verify a disabled retry-time button and re-enabling after expiry. Requests still omit credentials; downloads retain repository/origin/digest/checksum verification. A bundled-host fixture proves manual and startup checks reuse a persisted cooldown without an update network request. A point-in-time unauthenticated live metadata check returned HTTP 200; it does not establish the cause of the earlier screenshot or guarantee future availability.

## Alpha.18 maintenance and performance checks

**225 local unit tests passed on Windows.** The final isolated CDP run and native dashboard/maintenance/quota fixtures also passed. Backup tests conservatively hold a candidate lineage when applying it could split current unresolved child evidence and count it twice.

The first Linux CI run exposed the previously intermittent returned-source retained-state regression. Missing sources now restart reconciliation from offset zero when they return; the test deterministically preserves file identity by moving the source out and back. Confirmed totals remain deduplicated. Final CI must cover the corrected commit.

- Presets retain personal theme, wallpaper/layout and companion positions; the preceding visual parameters restore exactly. CDP browser checks exercise all three presets and restoration through actual buttons.
- Backup tests cover additive merge, duplicates, conflicting counters, independent sessions/forks, changed/expired/replayed previews, invalid/timezone/future evidence and rejected paths/links. A native-scanner integration checks checkpoint creation, source return and restart without duplicate tokens. A separately bundled host verifies the native maintenance JSON protocol against isolated data.
- Native checks cover backup selection, preview confirmation gate, stale-preview invalidation, report omission of paths/tokens and unavailable-backend cancellation. A real 30-second fixture checks automatic timer termination and JSON export. Synthetic process samples are functional validation, not a resource benchmark.
- The diagnostic schema whitelists aggregate status and effect settings; reports omit chats, credentials, labels/addresses, model IDs and usage amounts. CPU/memory sampling excludes Codex rendering/GPU overhead.

New maintenance tests use temporary data, not a real user's recovery operation. Existing main-window 100/125/150/200% layouts, quota vault/cards and update transaction regressions remain part of validation. Per-run evidence and CI establish the final result; historical counts below describe those earlier versions.

## Alpha.17 Unicode transport regression

**215 unit tests on Windows** (156 shared + 59 standalone). The real .NET Framework fixture starts Node with redirected input and verifies exact Chinese/multilingual names, a Chinese file path and supplementary characters. It reproduces failure with the system-code-page writer and passes with the shared explicit UTF-8 transport; no fixture/key values are logged. This Windows-only test also runs explicitly in Windows CI. Browser CDP checks exact Unicode card names, avatar initials, ring title and accessible label. Existing encrypted profiles do not need rewriting.

## Alpha.16 saved-profile startup regression

**214 unit tests** (156 shared + 58 standalone). An isolated bundled host receives a synthetic saved profile while loading a deliberately slow build-metadata fixture. Before the fix, the profile was lost; after moving input initialization and adding the native/backend ready event, it reaches the sanitized quota snapshot with its saved current selection and no key. Personal API keys/data are not used in that regression.

## Alpha.15 selection and remaining ring — 2026-12-17

**213 unit tests** (156 shared + 57 standalone), including exact >20 / >0–20 / zero thresholds, unknown limits/wallet-only, authoritative remaining, tightest-window choice, stale readings, explicit saved selection and deleted accounts. Browser checks cover hidden-before-selection, delayed save feedback, exclusive switch, clear/hide, green/orange/red/<1/unknown states, stale tooltip, ring click, narrow/light layout, reload and full cleanup. Native selection/clear and redesigned card/editor snapshots plus encrypted-vault checks passed. Toolbar dragging/minimization regression and 100/125/150/200% main-window layouts passed. Screenshots use synthetic data.

## Alpha.14 API quota checks — 2026-12-17

**208 unit tests** (151 shared + 57 standalone) cover recognized quota/wallet/subscription/totals fields, unknown/zero distinctions, URL rules, bounded concurrency, independent errors, last-good values, configuration changes during fetch and secret-echo rejection. A real loopback HTTP fixture verifies the Authorization header and redirect refusal without real credentials. Browser CDP integration covers multiple cards, current-use marking, native management event, per-profile refresh, narrow layout, reload and cleanup without page errors. Native Windows tests verify DPAPI encrypted roundtrip/previous-file/corruption behavior, synthetic account cards/editor and 100/125/150/200% main-window layouts.

Screenshots are synthetic. No real service key was entered or imported during development; provider balance accuracy remains to be verified by the user with a compatible endpoint. The active marker is manual, not automatic route detection. Only sub2api `/v1/usage` is supported by this adapter; other upstream Win-CodexBar providers are not bundled. Credential files are private and excluded from packaging.

## Alpha.13 retained-history checks — 2026-12-15

Migration preserves the original v1 bytes and adds exact numeric identities to retained v2 events. Dedicated regressions cover source deletion/moves/rewrites/truncation, surviving copied forks after v1 migration, returned recovered sources, repeat imports, inconsistent/fork-inherited/future/malformed legacy evidence, corrupt-state fallback, fourteen-date backup rotation and backup failure preserving the current ledger. Private message text, raw paths and session IDs are excluded. The initial local-data rehearsal imported only consistent numeric source rows and a second pass added no events; that private rehearsal is not shipped.

## Passed checks

- Alpha.12 pricing tests cover supported Standard text-token tables, announcement paragraph discovery, exact model IDs, units, conflicting/invalid values, approved source URLs, daily/manual/concurrent checks, old-article precedence, last-valid cache preservation, oversized/redirected responses and historical repricing without changing user supplements. A live official RSS/announcement check saved GPT-6.3 Astra at 8 / 0.4 / 40 while the developer pricing page returned 403; this is explicitly a partial state. Browser checks cover ready/partial/offline notices and preserved historical totals.

- Native appearance tests cover undefined-configured fallback, dark/light switches, automatic mode, pause/dispose, later manual selection, in-flight writes, reload/forced-exit marker recovery, invalid/stale markers, same-origin lease exclusion, unavailable storage and strict host/runtime gates. Browser integration covers actual settings controls, host-theme feedback, pause/resume, automatic mode, reload and awaited cleanup without external requests or page errors. Native window actions remain owned by Codex.

- Toolbar regression covers dedicated-handle drag, saved position, retained button clicks, minimized-entry drag, expansion/reload, edge clamping, keyboard/reset, cancellation, native-titlebar geometry changes, narrow-home manual/default placement, multiple pixel densities and teardown. No extra native caption backing is created; synthetic caption targets/text stay clickable and unobscured.

- **198 unit tests**: companion configuration migration/rail/tower/head-drop geometry and all calendar months plus token/calendar/model summaries, partial prices, genuine zero estimates, cumulative repeats, fork history, restarts/incremental offsets, partial writes, resets, byte budgets, source replacement/deletion, cancellation, junction rejection, private-text exclusion and optional local-price migration.
- Companion browser regression covers actual canvas pixels, petting, gaze/typing, verified working/waiting indicators, native input/send/attachment hit targets, independent drag, stationary partner, both stack orders, target feedback, carry/dismount, pointer cancellation, saved drag/keyboard/stack position, automatic/manual/off seasons, settings/reload, thread/home/narrow layouts, decorative mode, reduced motion, blur, idle sleep/wake, visibility, pause, missing composer and cleanup. No external requests or page errors are allowed.
- Updater tests cover release/SemVer selection, approved origins, bounded streaming, SHA256/checksum mismatch, native update-button states and the CDP busy-state guard. Windows tests use generated dummy executables to exercise real process waiting, exact-path stop, replacement and startup acknowledgement; synthetic startup failures restore the previous directory. ZIP traversal/duplicates/runtime tampering are rejected before replacement. The user's real Codex is not restarted by these tests.
- Official-price tests cover seven bundled exact IDs and discovered entries, priority over outdated local rates, preserved local catalogs, no arbitrary alias matching and historical calculations without a local catalog. Unknown identifiers remain unpriced.
- Historical-cost browser regression covers known subtotals, daily known/partial/unknown/zero costs, date/model filters, 30-date pagination, narrow windows and cleanup without external requests.
- Existing Today/home/detail/import regressions and standalone CDP injection/RPC/reload/reinjection/disposal passed, without page errors.
- Native compilation/render/state checks passed at **100%, 125%, 150% and 200%**. Price notifications do not replace connection status; repeated events and pause/log states remain consistent.
- The bundled official **Node 24.14.0 Windows x64** binary matches SHA256 **63c259c81e5d472b5f11c8d506070130cb04a1ecf84b80377a34ed6ec9048088**. Full runtime license and corresponding source are included.

## Alpha.9 local checks — 2026-12-10

The listed 155 unit tests, expanded companion browser suite, wallpaper history, historical-cost, standalone CDP/RPC/busy-state/reload/cleanup, clean runtime installation, and native render checks at 100/125/150/200 percent passed locally. The local deployment retains the existing portable installation path; development/build output remains separate. Live widget metadata confirmed alpha.9, two companions, winter decoration, a snow ridge/particle layer and the native bridge without a startup error. The Codex listener process remained unchanged. This metadata check does not claim that every gesture was exercised in the live client; those gestures were verified in isolated browser tests.

## Alpha.10 implementation and scope — 2026-12-11

The local alpha.9 reference client exposed an opaque **rgb(128,128,128)** Prism caption backing with **z-index 2147483646** at the native controls region. Alpha.10 removes its DOM creation and CSS. Synthetic browser checks cover unobscured caption targets/text; these do not click actual native minimize/maximize/close controls or establish identical native colors across Windows/Codex versions. The toolbar uses public geometry to keep manual positions below a visible native titlebar, without issuing native window commands.

After the local installation was switched to alpha.10, live metadata confirmed zero Prism caption-backing elements, the drag/minimize controls, a valid native bridge and no boot error. An actual toolbar minimize/expand cycle restored its previous state. Codex's listener process remained unchanged. The installed files matched the portable payload and existing shortcuts retained the selected installation path. Native window actions were left untouched during this live check.

## Actual reference installation

Reference host: **Windows x64, Codex 26.1201.5006.0**. Initial standalone migration and a later newer Codex process were verified on Prism's own **127.0.0.1:9346** listener with Prism's own loader and collector active. The connector checks listener ownership and rejects non-loopback connections.

The December 8 follow-up found that a desktop link had been updated while a Start-menu link still launched alpha.2. After the user exited that instance, **the alpha.4 reference renderer was verified**. Its usage dialog reported alpha.4 and displayed an official source/date, a numeric estimate and historical daily cost rows. The live check read only Prism widget metadata/booleans, not chat bodies or private amounts for publication.

Existing settings and wallpaper storage were retained. An earlier live standalone check restored a cached wallpaper selection with **zero requests to Alcy**. That is a historical acceptance check; this publication did not download a new wallpaper or export private pictures.

## Limits

- This remains an **unsigned Windows x64 alpha**. Other Codex builds, first-ever startup conditions, nonstandard registration, Windows ARM64, macOS and Linux need separate acceptance.
- Only persisted usage can be counted. Missing earlier cumulative baselines, malformed relevant rows, incomplete writes and inaccessible files remain disclosed; unknown data is not invented.
- Fees use a bundled Standard / short-context reference snapshot, extended **2026-12-14** with GPT-6.3 Astra; older entries retain their **2026-12-08** verification dates. It does not reconstruct historical tariffs, actual speed tiers, long-context/cache-write/tool/regional charges or relay invoices. Unknown IDs are listed separately. Supported public official prices are now checked automatically, with cached fallback and visible partial/offline states; see [price synchronization](wiki/Price-Sync.md).
- Confirmed history survives source deletion/rewriting in usage-v2.json. Rolling/14 daily backups and migration/recovery checkpoints stay local. Ambiguous legacy rows are held.
- A new folder does not replace a running instance or every old shortcut. Exit fully and verify the loaded version.

## Reproduce

```sh
npm ci --include=dev --ignore-scripts
npm test
npm run test:standalone
npm run build:preview
npm run test:mascots
npm run test:dock
npm run test:native-caption
node tests/home-integration.cjs
npm run test:history
npm run test:usage-history-cost
npm run build:standalone
npm run test:update-windows
npm run test:standalone-browser
```

The build requires the verified official Node binary and Windows .NET Framework C# compiler. Set **PRISM_STANDALONE_OUT** to another folder instead of rebuilding over a running EXE. Native **--render-preview** uses synthetic data without connecting to Codex. The developer-only **scripts/verify-live-prism.mjs** checks the actual Prism widget on a local connection; it is not routine startup.

Images label synthetic/live provenance. Private logs, indexes, API/account configuration, test browser profiles and shortcut backups are excluded from release archives.
