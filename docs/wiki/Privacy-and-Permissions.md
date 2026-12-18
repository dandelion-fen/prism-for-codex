# Prism — Privacy, Permissions and Licensing

## Local execution and connection

Prism.exe and its bundled Node runtime execute as your Windows user. The connector checks the installed Codex executable and the owning process of the local debugging listener. It accepts a verified loopback connection and does not patch Codex application files or change normal account/API settings.

The loopback DevTools connection can control the local Codex page. Use a trusted build. Prism's renderer bridge exposes numeric usage, sanitized API quota snapshots/actions and fixed wallpaper operations rather than arbitrary caller-selected files or shell commands.

## Local token collection

Prism reads raw local log bytes under **CODEX_HOME/sessions** and **archived_sessions**, defaulting to **~/.codex**, to extract timestamp/model/token metadata. Message text, instructions, tool arguments, keys and raw paths are not retained in the private index or sent to the statistics UI.

The index **%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v2.json** stores numeric counters, event timestamps, model names, offsets and hashed identifiers. Only day/model aggregates reach the renderer. Scans run at startup, refresh and every 30 seconds. Confirmed events survive source-log deletion or rewriting. Automatic local backups and recovery checkpoints are stored in usage-backups; the original v1 file is preserved. [Retention and recovery](Usage-History.md).

## Optional API quota monitoring

Alpha.14 lets you enter named sub2api endpoint/key profiles in Prism's native window. **api-accounts-v1.dpapi** and its `.previous` backup use Windows DPAPI CurrentUser encryption. Keys are decrypted locally and passed to the bundled backend through its private standard-input pipe; no credentials reach the Codex renderer, command lines, activity logs or repository. DPAPI protects saved data, not a compromised Windows account. Prism does not read or change your existing Codex key or API route.

Each configured service receives that profile's key in its Authorization header and ordinary quota requests/IP address. Only HTTPS (or loopback HTTP) is allowed, redirects are refused, and response size/time/concurrency are bounded. The page sees sanitized account labels/addresses and numeric quota data. Provider values stay independent of local Token estimates. The current-use marker is manual. [Supported protocol and credential recovery](API-Quotas.md).

## Update checks and confirmed installation

After startup, Prism reads the public **dandelion-fen/prism-for-codex** releases API once; the manual button can check again. GitHub sees the request/IP address and ordinary updater user-agent. No GitHub token, Codex API key, relay setting, chat or usage index is sent. Downloading assets is a separate operation after native confirmation.

Confirmed installation uses a bundled local PowerShell worker to verify/extract the release, retain a previous-folder backup, replace the portable application and restart Prism/Codex. It first requests normal Codex window close; if verified package processes remain, that confirmed restart may stop them. The activity check covers recognized visible indicators, so save drafts and finish hidden work yourself. Replacement/startup failures attempt rollback. See [Updates](Updates.md).

## Reference prices

The bundled Standard reference fallback works offline. Alpha.12 schedules startup/daily checks of fixed public official pricing pages, OpenAI news RSS and supported model announcements; **同步参考价** can force a check. Official servers see ordinary requests/IP address and a pricing user-agent. No API key, account/relay setting, chat, usage total or locally used model list is sent. Source text is parsed as data; scripts are never executed.

Validated official entries are staged into **official-prices-v1.json**, with per-model source, date and source hash. Offline or unsupported sources retain the last valid data and bundled fallback. Optional local supplements remain in the preserved **pricing.json**. Unknown model IDs remain separately unpriced; estimates are not balances or invoices. [Discovery rules and limits](Price-Sync.md).

## Native appearance synchronization

On the verified Windows Codex build, **窗口按钮随主题适配** temporarily writes the host `appearanceTheme` setting to match an explicit Prism palette. This affects other Codex windows. Prior/last-written enum values are stored in a bounded local recovery marker; normal pause/disconnect restores the previous mode unless the user has since changed it. An origin-scoped Web Lock prevents competing owners. Forced termination may require a compatible reconnection or manual restoration in Codex Appearance settings. Unknown host builds do not write this setting. [Scope and recovery](Toolbar.md#native-window-button-contrast-alpha11).

## Settings and wallpapers

Appearance settings use localStorage and images/history use IndexedDB in the Codex origin. Preview profiles are separate. Configuration export contains settings, not picture pixels or the usage index.

Requesting a new random wallpaper contacts **[Alcy](https://t.alcy.cc/)**, which can observe the request and IP address. Saved history is browsed/restored locally. Wallpaper artwork keeps its respective owners' rights.

## Pixel companions

Companion artwork is bundled. This decoration observes input events inside the recognized composer and pointer coordinates without reading or retaining input values, keys or chat text. It uses recognized visible activity indicators for a work pose. Preferences save in the existing local configuration store; it makes no network requests or additional filesystem access.

## Loaded-message tools

Search/export accesses the visible user/assistant messages already loaded in the current page. It does not retrieve every stored conversation, unloaded history, attachment files or hidden tool outputs. Exported content should be handled as private user data.

## Reporting and removal

Alpha.18 **维护中心** returns aggregate health and an optional manual 30-second native/backend CPU-memory sample. Export saves a JSON report only to the local path you choose; it excludes installation paths, chats, model IDs, usage amounts, account names/addresses and keys. No report is uploaded automatically. Backup previews read only recognized numeric checkpoints; confirmation merges accepted missing events with a pre-write recovery checkpoint. [Diagnostic and recovery scope](Maintenance.md).

Do not publish indexes, raw logs, keys or private chats. Remove personal data from screenshots and error excerpts. To remove Prism, exit it and remove the extracted application folder; settings/pictures and the private data directory are separate.

## License and source attribution

Prism's combined source is **GPL-3.0-only**. Complete corresponding source and required copyright/license notices accompany the portable build. The repository's **LICENSE**, **NOTICE**, **THIRD_PARTY_NOTICES.md** and **LOCAL_NOTICES.md** preserve original contributor credits. Runtime components and wallpaper artwork retain their own licenses. This is an unofficial application.
