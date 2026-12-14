# Prism 0.9.0-alpha.12 — GPT-6.3 Astra and Automatic Official Prices

Add the exact official model **gpt-6.3-astra**, verified from OpenAI's official announcement on **2026-12-14**: **$8 input / $0.40 cached input / $40 output per million tokens**. Historical tokens using that exact ID are estimated immediately; shortened or unknown model names remain unpriced.

- Background official-source discovery runs after startup and when due every 24 hours while Prism is open. The native **同步参考价** tile and tray **同步官方参考价** force a check.
- Supported official Standard text-token tables supply prices. Official RSS-discovered model announcements provide a partial fallback when their exact API ID and all three rates are explicit.
- Validated synchronized prices override the bundled offline fallback; unknown IDs can use preserved user supplements. The old import entry remains in the tray as **导入已有本地参考价**.
- Ready/partial/offline status, last check and synchronized-entry count appear in the usage panel. Per-entry verification date, official source and source hash stay in the local official cache.
- New prices recalculate recorded historical costs without restarting Codex or reinstalling Prism. Network, access or parsing errors retain the last valid data. Announcements cannot overwrite later cached table prices.

The real official-source check succeeded through the GPT-6.3 announcement/RSS fallback while the developer price site returned 403. This is reported as partial discovery, rather than a claim that every older rate was reverified. Future source layouts or ambiguous pricing can still require an adapter update; unknown prices are never guessed or recorded as zero.

Price requests access fixed public official URLs without API keys, account/relay settings, usage totals or chat data. **official-prices-v1.json** is separate from the user's **pricing.json**, which is preserved. Reference estimates remain distinct from invoices, relay deductions, speed tiers and long-context/multimodal/tool charges.

Download **Prism-Standalone-0.9.0-alpha.12-win-x64.zip** and its SHA256 file. Existing alpha.8+ users can use the confirmed application updater after completing tasks and saving drafts. Local reference deployment retains **G:\codex\prism_codex** and reuses the running Codex connection.

Validation: **188 unit tests**, real official-source discovery/cache creation, historical repricing/preserved supplements, pricing-status browser regression, standalone injection/RPC/reload/cleanup and native layout/state checks at 100/125/150/200%. This remains an unsigned Windows x64 alpha. [Automatic price synchronization](https://github.com/dandelion-fen/prism-for-codex/wiki/Price-Sync).
