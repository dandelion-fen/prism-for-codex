# Prism 0.9.0-alpha.16 — Restore Saved API Selection at Startup

Fix a startup race that could leave the quota backend with no profiles even though the encrypted account file still contained saved APIs and a current selection. The host now attaches its input handler without an intervening asynchronous read, then sends a readiness event; the native UI sends saved profiles after that event. Existing encrypted keys and selection are preserved.

This release includes the alpha.15 redesign: rounded account cards, **设为当前 → 使用中**, a native **⋯** menu, and a conditional toolbar remaining-quota ring. The ring is hidden without a selection; green means >20% remains, orange means >0–20%, red means zero, gray means unknown. Selection remains independent of Codex routing.

Validation: **214 unit tests** (156 shared + 58 standalone). A real isolated host-process regression reproduces the startup loss before the fix and passes after it, without reading personal configuration. Browser ring thresholds/selection/clear/stale/reload/cleanup and native cards, encrypted-vault and layout checks also pass.

Download **Prism-Standalone-0.9.0-alpha.16-win-x64.zip** and its SHA256 file. Existing API profiles do not need to be re-entered. [Setup and ring tutorial](https://github.com/dandelion-fen/prism-for-codex/wiki/API-Quotas).

## Acknowledgements

[Win-CodexBar](https://github.com/nesszer/Win-CodexBar) supplies the sub2api protocol reference; [CC Switch](https://github.com/farion1231/cc-switch) inspired the fixed selection-action interaction. Prism's controls, ring and startup handshake are independent implementations.
