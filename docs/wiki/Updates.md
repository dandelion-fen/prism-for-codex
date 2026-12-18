# Check for Updates and Restart

**Available from Prism 0.9.0-alpha.8 on Windows x64.**

Prism checks its public [GitHub releases](https://github.com/dandelion-fen/prism-for-codex/releases) after startup. From **alpha.19**, a successful result is reused at startup for 24 hours, including across Prism restarts. Manual checks have a five-minute minimum interval and use ETag conditional requests when available. Checking only reads release metadata. It does not download a program, install an update or restart Codex without your confirmation. The native window and tray menu also have a **Check for updates / 检查更新** entry.

A newly detected version also raises one tray notification per version during that run, subject to Windows notification settings. Clicking the notification opens Prism; it does not authorize installation.

![Native Prism window with the update button](../images/standalone-updates.png)

*Native alpha.8 render with synthetic token values. The bottom update button is real; preview mode does not download or restart anything.*

## First upgrade from an older copy

An already-running alpha.4–alpha.7 does not contain the updater. Install alpha.8 once:

1. Download the **alpha.8 portable Windows ZIP** from the [release page](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.8) and extract the complete folder.
2. Click **退出 Prism** in the old window or tray. X only hides it.
3. Open the new **Prism.exe** and point old shortcuts to this EXE.
4. Confirm **0.9.0-alpha.8** in the native window and statistics dialog. The footer now includes **检查更新**.

Existing verified Codex connections can be reused for this first launch. Keep your settings, wallpaper history and local statistics. Subsequent in-app updates preserve the executable's installed path, so shortcuts to that path continue to work.

## Update from inside Prism

1. Click **检查更新**, or wait for the startup check.
2. If a newer complete Windows release exists, the footer button changes to **更新至 VERSION** and a notice shows the version. Public prereleases are included during this alpha phase; versions compare numerically, so alpha.10 is newer than alpha.9.
3. Finish current Codex tasks and save any unsent input or other work. Click the version button. Confirm the dialog explaining that **Prism and Codex will both restart**.
4. Prism downloads the portable ZIP and its checksum, showing download/verification progress. The current program remains in place during this stage.
5. Prism checks all connected pages for recognized visible working/approval/input indicators. If a task is active, it keeps the prepared update and asks you to finish it before clicking again.
6. After verification, Prism exits, restarts the installed Codex application, replaces its own portable folder in place and starts the new Prism. The new backend reconnects to Codex and acknowledges successful startup.

Checking, download and error messages do not replace the connection state or Today token count. A failed check can be retried after its cooldown. Downloading or restarting updates does not change your API account, API relay configuration or keys.

## If GitHub limits a check

**GitHub 请求频率受限** concerns the update metadata request. It does not indicate that your model API, Token collector or quota account was limited. A shared network/proxy can also contribute to GitHub's request budget; the message alone cannot establish which application caused it.

Alpha.19 honors GitHub's **Retry-After** and exhausted-quota reset headers, saves the deadline locally and increases the delay after repeated rate-limit responses. Reopening Prism retains the wait. The button shows **可重试 HH:mm** and stays disabled until that time when there is no cached newer release. A known eligible cached update remains available; errors do not erase it. No retry loop runs in the background. After the deadline, use the button to retry; an ordinary HTTP 403 is reported as an access refusal rather than automatically called a rate limit.

The fixed local **update-check-v1.json** contains request timing, ETag and the latest eligible public release metadata, without credentials or account data. Prism does not read GitHub CLI credentials or request a personal GitHub token. The check remains unauthenticated, so local throttling reduces unnecessary requests but cannot remove a server-side/network limit. You can also open the [release page](https://github.com/dandelion-fen/prism-for-codex/releases) to inspect/download a version manually.

These waiting rules follow [GitHub's documented rate-limit handling](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). Checks still require the complete ZIP/checksum pair and the existing origin/hash checks.

**The restart confirmation matters:** the activity check covers recognized visible host indicators. It cannot guarantee that hidden work is idle or that every draft/editor is saved. After confirmation, the worker first asks the verified Codex processes to close, then stops remaining processes from that exact installed package path if needed to complete the requested restart. It does not stop unrelated applications.

## Verification, backup and rollback

- Updates come only from **dandelion-fen/prism-for-codex**. An eligible release must include the exact Windows ZIP and checksum file with GitHub SHA256 digests.
- The ZIP must match both its GitHub digest and the adjacent checksum. Redirects stay on GitHub's approved HTTPS asset hosts.
- Extraction rejects traversal, absolute/device/duplicate paths, links and excessive sizes; the embedded version and Node runtime digest are verified.
- The new payload is prepared beside the current folder. The old folder is renamed to **.prism-backup-TRANSACTION** and retained after a successful switch. No existing program files are overwritten while running.
- A successful new connection acknowledges startup. If the replacement or new startup fails, Prism attempts to restore the old directory and reopen the previous copy at the same path.
- Settings/wallpapers remain in Codex storage; the usage index and optional prices remain in their separate data directory.

The update needs a writable portable folder and free space for the download, extracted payload and old backup. Administrative elevation is not requested. Move a read-only or protected portable folder to a writable location and update its shortcut before retrying.

Transaction downloads, plans and local results are under **%LOCALAPPDATA%/Prism for Codex/Standalone/updates/TRANSACTION/**. **result.json** records prepared/restarting/complete/rolled-back state. Failed staging folders and old backups are retained for recovery; they are not automatically pruned. Remove them manually only after confirming the active version works.

Checksums establish consistency with the trusted repository release; they are not an Authenticode publisher signature. The preview remains unsigned. GitHub/network outages and rate limits can delay checks or downloads.

## Validation scope

Automated tests cover release selection, version ordering, origins, byte limits, checksum/digest mismatch, extraction rejection, replacement/rollback, native update-button state and the CDP busy guard. Windows process tests use locally compiled dummy executables to exercise the actual wait/stop/start and ready-handshake paths. Those tests never restart the user's real Codex; a production update on each Codex build still needs acceptance.
