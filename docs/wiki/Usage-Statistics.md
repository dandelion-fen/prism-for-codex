# Usage Statistics and Official Reference Costs

**Current version: 0.9.0-alpha.14 standalone. Reference costs are calculated locally.**

## Open the correct version

Open the chart icon **Prism 用量统计** or the homepage **打开详细用量统计** button. Confirm **0.9.0-alpha.14** in the dialog title area. If it shows an older version, exit old Prism and correct all shortcuts before reopening.

## Choose a range and model

- Homepage: **今天 / 7 天 / 30 天 / 全部**. Default: 7 days.
- Detailed dialog: **今天 / 最近 7 天 / 最近 30 天 / 最近 90 天 / 全部记录**. Default: 30 days.
- Choose one model or all models. Date/model filters apply to headline and daily totals.
- **每日用量与参考费用** lists recorded dates newest first, 30 per page. Use **较早记录 / 较新记录** to navigate.
- Missing dates are not fabricated as zero-cost rows. A known zero and missing data remain distinct.

![Daily usage and cost detail](../images/standalone-history-costs.png)

*Synthetic test data in the implemented UI. No private-account amounts or chat content.*

## Actual alpha.11 panel

[![Actual alpha.11 usage totals, cached input share and daily reference estimates](../images/windows-live-prism-usage-alpha11-20261211-preview.webp)](../images/windows-live-prism-usage-alpha11-20261211.png)

*Owner-supplied screenshot, provided on 2026-12-11. **全部记录 / 全部模型** selects all recorded dates and models. The amounts are the owner's real partial local history, not an invoice. The missing-starting-baseline warning, pricing date and unpriced-model notice remain visible.*

Read the top cards as selected-range tokens, cached-input share and the known reference-cost subtotal. Cached input is already part of input, so it must not be added again. The table below lists each recorded date; missing prices are excluded and partial rows remain labeled. The synthetic example above remains useful for comparing known-zero, unknown and partial states.

## Official prices

The **2026-12-14** bundled fallback adds GPT-6.3 Astra; the six earlier models retain their **2026-12-08** verification dates. Rates are Standard / short-context reference estimates:

| Model | Input | Cached input | Output |
| --- | ---: | ---: | ---: |
| gpt-6.3-astra | $8 | $0.40 | $40 |
| gpt-6.2-astra | $8 | $0.40 | $40 |
| gpt-6.2-sol | $2 | $0.10 | $10 |
| gpt-6-astra | $10 | $1 | $50 |
| gpt-6.1-sol | $2 | $0.10 | $10 |
| gpt-5.6-sol | $5 | $0.50 | $30 |
| gpt-5.5 | $5 | $0.50 | $30 |

Units: **USD per million text tokens**. Sources and verification record: [official reference prices](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/OFFICIAL-REFERENCE-PRICES.md), [OpenAI pricing](https://developers.openai.com/api/docs/pricing).

Validated synchronized official entries take precedence over the bundled fallback and optional local supplements. The fallback works offline without an API key. Other exact model IDs can use rates from **数据目录 → pricing.json**; tray **导入已有本地参考价** can supplement them. The user's local file is preserved. GPT-6.3 prices and its exact ID were verified against the [official announcement](https://openai.com/index/introducing-gpt-6-3-astra/).

Calculation: **((input − cached input) × input rate + cached input × cached rate + output × output rate) / 1,000,000**. Cached input is counted once; reasoning is already included in output.

This is a current-price reference estimate for recorded tokens, not a reconstruction of past invoices. Daily aggregates do not reveal all actual speed tiers, long-context premiums, cache writes, regional processing or tool fees. Startup/daily checks and **同步参考价** can add supported official entries without restarting Codex. The usage panel distinguishes complete-table, partial-announcement and offline states; old per-entry verification dates remain intact. [Automatic official prices](Price-Sync.md).

## Unknown and partial prices

- **已知参考费用** means some rows are priced and their subtotal is shown.
- **已知部分** marks a partial day/model subtotal; unpriced usage is excluded.
- **--** means no known price for that selection.
- **$0.00** is a genuine known-zero estimate.
- **codex-auto-review** has no verified independent public rate in this snapshot. It remains listed as unpriced and does not erase the other models' subtotal.

If an old page still hides the entire range, first check its loaded version. A fresh price import does not update an old running renderer.

## Native collection and timing

Prism scans **CODEX_HOME/sessions** and **archived_sessions**, defaulting to **~/.codex**. It runs on startup, refresh and every **30 seconds**. Newer modified logs are prioritized, large histories resume across bounded passes, cumulative repeats and copied fork history are deduplicated.

Today is the local calendar day in the collector's timezone. Usage appears after Codex writes a token event, not on every streamed token. Historical missing baselines, malformed rows, partial writes and unreadable files remain disclosed. Refresh cannot infer missing events or account balances.

## Retained history and recovery

Alpha.13 keeps confirmed events even when source logs are deleted or rewritten. Rolling and 14 daily backups protect the local ledger; the original v1 index is preserved. Right-click the Prism tray icon → **恢复历史用量…** to select a supported old numeric cache. Accepted source rows are reconciled without duplicate counts; inconsistent evidence is held. The homepage/detail notice shows retained/recovered tokens for the current filters. [Complete retention/recovery tutorial](Usage-History.md).

## Local data

The index **%LOCALAPPDATA%/Prism for Codex/Standalone/usage-v2.json** retains numeric counters, event timestamps, model names, offsets and hashed identifiers. Raw log bytes are read locally for relevant metadata; chat text, prompts, tool arguments, API keys and raw paths are not retained or sent to statistics. Confirmed history survives source-log deletion or rewriting; source availability is disclosed. See [history retention and recovery](Usage-History.md). Do not upload private indexes or raw logs.

Request counts, TTFT, output speed and account quota remain **--** because the collector does not provide those metrics. [Standalone](Standalone.md), [privacy](Privacy-and-Permissions.md) and [validation](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/STANDALONE-VALIDATION.md) explain the scope.

Alpha.14 adds a separate **Prism API 额度** panel for provider-reported sub2api quotas, requests, tokens and actual costs. Add keys through Prism's native window. These values are not merged into the local collector or reference estimates. [API quota tutorial](API-Quotas.md).
