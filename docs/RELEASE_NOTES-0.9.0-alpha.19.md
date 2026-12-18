# Prism 0.9.0-alpha.19 — Update-check caching and cooldown

Prism now avoids repeated release checks after startup, repeated button clicks and restarts. This fixes the updater's missing cooldown/cache behavior and improves the previously generic GitHub error message.

- Successful public release metadata is reused at startup for 24 hours. Manual checks wait at least five minutes and use ETag conditional revalidation when available.
- GitHub Retry-After and exhausted-quota reset times are honored. Repeated rate-limit errors increase the delay; the local deadline survives restarts. No background retry loop is started.
- With no known newer release, the native button shows **可重试 HH:mm** and stays disabled until the deadline, then re-enables automatically. A cached eligible update remains available when a later check fails.
- An ordinary HTTP 403 is shown as an access refusal, rather than automatically called a rate limit. Error-body text and credentials are not displayed or cached.

The check cache contains only public release metadata, ETag and timing. Prism does not read GitHub CLI credentials or model API keys for updating. Local throttling reduces unnecessary requests; it cannot remove an external GitHub/network restriction. Connection, Token collection and API quotas remain usable while an update check is waiting. Download origin, size, SHA256, checksum and explicit restart-confirmation rules remain in force.

Validation: 230 local unit tests, including repeat/restart/ETag/deadline/error-classification/cache-path regressions. Native fixtures verify disabled retry-time controls and expiry; existing browser and Windows update-transaction checks remain required. A point-in-time unauthenticated request returned HTTP 200, which does not establish the cause of the earlier screenshot or guarantee future availability.

Download **Prism-Standalone-0.9.0-alpha.19-win-x64.zip** and its SHA256 file. [Update and cooldown guide](https://github.com/dandelion-fen/prism-for-codex/wiki/Updates).

## Acknowledgements

See [Reference Projects and Acknowledgements](https://github.com/dandelion-fen/prism-for-codex/wiki/Acknowledgements) for upstream foundations, interface references and component licenses. This is an independent, unofficial project.
