# Prism 0.9.0-alpha.14 — Multiple API Quotas

Add multiple named API keys in **Prism → API 额度 → 添加 API**. Each key gets a separate card with provider-reported limits, used/remaining amounts, wallet/subscription windows, Today and total usage when available. The first adapter supports **sub2api `/v1/usage`**, referenced from Win-CodexBar; the upstream application is not required.

The Codex toolbar includes **Prism API 额度**, all-profile/single-profile refresh, a persistent **current-use marker**, and **管理 API** to open the native credential editor. The marker is manual and does not change or inspect Codex routing settings. Automatic queries run about every five minutes; failed profiles retain clearly labeled last-successful data.

Profiles and keys use Windows **DPAPI CurrentUser** encryption, atomic replacement and an encrypted previous file. No API key goes to the Codex renderer or source/logs/command lines. Queries go only to the configured HTTPS service (loopback HTTP allowed), refuse redirects, and enforce time/size/concurrency limits. Undecryptable credential files are preserved without being overwritten.

Local Token history, backups, wallpaper history, themes and reference prices remain independent of provider quota measurements. A compatible OpenAI inference API alone does not guarantee a quota endpoint. Missing data stays unknown; arbitrary relays and all upstream Win-CodexBar providers are not claimed as supported.

[Step-by-step API quota guide](https://github.com/dandelion-fen/prism-for-codex/wiki/API-Quotas). Download **Prism-Standalone-0.9.0-alpha.14-win-x64.zip** and its SHA256 file. This is an unsigned Windows x64 alpha.

Validation: 208 unit tests; standalone browser quota cards/mark/manage/per-profile refresh/narrow layout and existing RPC lifecycle; Windows DPAPI encrypt/decrypt/previous-file/corruption tests; native synthetic layout checks. Real provider balance verification requires a compatible endpoint and key entered locally; no real quota account is included in screenshots or tests.

## Acknowledgements

Thanks to [nesszer/Win-CodexBar](https://github.com/nesszer/Win-CodexBar) and upstream contributors for the sub2api protocol reference. The MIT notice is retained in LICENSE-WIN-CODEXBAR; existing credits remain in the README's final acknowledgements section.
