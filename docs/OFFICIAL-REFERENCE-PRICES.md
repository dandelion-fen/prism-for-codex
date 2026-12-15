# Official Standard reference prices — 0.9.0-alpha.13

Alpha.12 adds GPT-6.3 Astra and validated background official-source discovery. The old six-entry snapshot is retained with its original verification dates; new official entries take precedence without overwriting user supplements.

The native collector resolves validated synchronized official entries, then seven bundled exact-ID fallbacks, then optional local supplements. Price discovery uses public official URLs without API keys, account settings, chat or usage data. Existing `pricing.json` remains intact. Unknown IDs, including `codex-auto-review`, are not silently mapped to another model or counted as free. Shared views preserve known subtotals and list unpriced models. The usage dialog now shows its actual loaded build version and the price verification date.

## Snapshot provenance

Bundled update **2026-12-14**, USD per million text tokens, **Standard / short context**. GPT-6.3 Astra was checked on December 14; the six older entries retain their December 8 verification dates:

| Exact model | Input | Cached input | Output | Source |
| --- | ---: | ---: | ---: | --- |
| gpt-6.3-astra | 8 | 0.4 | 40 | [Official announcement, checked 2026-12-14](https://openai.com/index/introducing-gpt-6-3-astra/) |
| gpt-6.2-astra | 8 | 0.4 | 40 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-6.2-sol | 2 | 0.1 | 10 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-6-astra | 10 | 1 | 50 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-6.1-sol | 2 | 0.1 | 10 | [Official pricing](https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true&site_locale=en) |
| gpt-5.6-sol | 5 | 0.5 | 30 | [Official model page](https://developers.openai.com/api/docs/models/gpt-5.6-sol) |
| gpt-5.5 | 5 | 0.5 | 30 | [Official model page](https://developers.openai.com/api/docs/models/gpt-5.5) |

Historical days use these current reference rates, not reconstructed historical tariffs or invoices. Daily aggregates do not identify per-request long-context premiums, speed tiers, cache-write quantities, tools, regional processing or other charges. See `standalone/official-prices.js` for the editable snapshot and exact-match resolver. Startup and daily checks now discover supported official prices; **同步参考价** forces a check. [Automatic synchronization and limits](wiki/Price-Sync.md).

Regressions cover historical calculations without a local catalog, official precedence over outdated local rates, preservation of local settings, unknown model IDs, partial historical costs, price-source rendering and the injected renderer's version/date/cost metadata. Switching the active host still requires exiting the older Prism instance; building a new folder alone does not hot-replace it.

## Historical alpha.4 local verification

After the user exited alpha.2, alpha.4 was started and verified against the actual Codex page on the loopback connection. Its own usage dialog reported alpha.4, displayed an official source/date, a numeric estimate and historical daily cost rows. The verification read only Prism's widget metadata/booleans and did not copy chat text or private usage amounts into the repository. Shared tests (126), standalone tests (12), historical-cost and detailed-usage browser regressions, standalone RPC/injection/reload/cleanup and native layout/state checks passed. The reference build and its publication are recorded in the release history.

## Alpha.12 automatic discovery and real-source check — 2026-12-14

The developer pricing page returned 403 during the real-source check. OpenAI's public RSS identified the official GPT-6.3 Astra announcement; its exact API ID and explicit $8 input / $0.40 cached input / $40 output per million tokens parsed successfully. The announcement states these rates are unchanged from GPT-6.2 Astra. The synchronizer stored that entry with a source hash and per-entry verification date and reported partial discovery. No abbreviated `gpt-6.3` alias or invented variant is added.

Supported official Standard text-token tables can update prices. Recent official model announcements add new entries but cannot overwrite later cached table prices. The daily scheduler is active while Prism runs, manual checks are available, and cache replacement is staged. Unsupported/ambiguous formats, network failures or suspicious changes retain the last valid cache. User **pricing.json** remains separate from **official-prices-v1.json**.

Regression coverage includes exact-ID GPT-6.3 estimates, new-model discovery, Standard-vs-Batch/Flex/long-context separation, announcement fallback, rate changes, old-announcement precedence, daily throttling/manual force/concurrency, offline preservation, size/origin/format rejection, historical revaluation and preservation of local supplements. Browser regression verifies ready/partial/offline notices and historical known/partial/unknown/zero cost behavior.
