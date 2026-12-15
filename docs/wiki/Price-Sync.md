# Automatic Official Model Prices

**Available since Prism 0.9.0-alpha.12.** Prism checks public official sources for new exact model IDs and Standard text-token reference rates. Validated entries apply to collected historical tokens without reinstalling Prism or restarting Codex.

## GPT-6.3 Astra

The exact model ID is **`gpt-6.3-astra`**. OpenAI's [official announcement](https://openai.com/index/introducing-gpt-6-3-astra/) states that its API rates are unchanged from GPT-6.2 Astra:

| USD per million tokens | Rate |
| --- | ---: |
| Input | $8.00 |
| Cached input | $0.40 |
| Output | $40.00 |

This entry was checked on **2026-12-14** and is bundled for offline use. The six older bundled models retain their **2026-12-08** verification dates. An abbreviated ID such as `gpt-6.3` is not silently treated as Astra; unknown aliases stay unpriced until an exact official or local rate exists.

## Schedule and controls

- Startup schedules a background check after about eight seconds. A successful check is reused until 24 hours have elapsed.
- While Prism runs, an hourly wake-up checks whether the 24-hour interval is due. Failed attempts can retry on a later hourly wake-up.
- Click **同步参考价** in the native window, or **同步官方参考价** in the tray, to check immediately. Concurrent checks share a single request sequence.
- The old local catalog import remains in the tray as **导入已有本地参考价**.
- The statistics panel shows the bundled snapshot date, synchronization state, last successful check and synchronized entry count.

Prism must be running for background checks. It does not install a Windows task or background service. Updating prices itself does not restart Prism or Codex.

## Sources and automatic acceptance

1. Read the official [developer pricing page](https://developers.openai.com/api/docs/pricing) or its Markdown representation. Accept a text-token table only when Standard tier, USD-per-million units, exact model ID and input/cached-input/output columns are explicit.
2. Read [OpenAI's official news RSS](https://openai.com/news/rss.xml), then inspect up to six recent GPT model-announcement articles from the preceding 120 days. Accept an article only when an exact API ID and an explicit three-rate statement appear in one paragraph or an adjacent pair.
3. Use current table prices before announcement evidence. Announcements add new entries but do not overwrite a later synchronized price for an existing model.
4. Validate finite rates, cached-input relationships, duplicate/conflicting rows, approved source URLs, dates and response sizes. An extreme change of more than tenfold is held rather than silently applied.

There is no guessing from similar model names or assumption that a new model has its predecessor's rate. Batch, Flex, Priority, long-context or multimodal rates are not substituted for the Standard text-token estimate. Formats that cannot be parsed unambiguously are skipped.

## Status meanings

| Statistics-panel state | Meaning |
| --- | --- |
| **已同步价格表** | A supported official Standard table supplied validated entries. The entry count covers the synchronized cache, including older retained entries. |
| **已同步官方发布，价格表暂不可达** | Official release information supplied prices or recent-news discovery succeeded, while a complete supported price table could not be read. Older entries keep their own verification dates. |
| **连接或解析未完成，保留上次有效价** | Network, source format or validation prevented a full update; existing valid prices remain usable. |
| **等待首次检查** | Bundled prices are active while the first check is pending. |

The last check time does not mean every retained price was reverified at that time. Per-model source URL, verification date and source-content hash are retained in the official cache. During the **2026-12-14** live check, developer pages returned 403; RSS discovery and the official GPT-6.3 Astra announcement successfully produced its validated entry and a partial status.

## Storage and fallback

The independent cache is **%LOCALAPPDATA%/Prism for Codex/Standalone/official-prices-v1.json**. A validated replacement is staged to a temporary file before renaming. Invalid downloads do not replace the previous valid cache. Remote code is never executed.

Resolution order is **validated synchronized official entry → bundled offline entry → optional user pricing.json entry → unknown**. Synchronization does not overwrite your **pricing.json**. Token collection continues even if price synchronization fails. Successful updates recalculate recorded historical costs on the next scan.

## Privacy and practical limits

Only fixed public official sources receive ordinary read requests and the Prism pricing user-agent. No API key, account setting, relay configuration, conversation, usage total or list of locally used models is sent. The source server sees the request and IP address.

Automatic discovery depends on network access and recognizable official source formats. It cannot guarantee that every future model is immediately priced; a blocked page, ambiguous article, missing cached-input rate or changed layout retains existing prices and visible status. Parser changes may require a later Prism release. Reference estimates still do not reconstruct historical tariffs, speed tiers, long-context/cache-write/tool charges, actual provider invoices or relay deductions. [Usage statistics](Usage-Statistics.md) · [Privacy](Privacy-and-Permissions.md).
