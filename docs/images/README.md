# Documentation Images

## Maintenance and performance presets — 2026-12-18

- `maintenance-alpha18-synthetic.png`: alpha.18 native EXE `--render-maintenance-preview`, with synthetic diagnosis and backup rows. It illustrates the implemented preview/confirm controls without reading or restoring a personal ledger.
- `performance-presets-alpha18-synthetic.png`: isolated `standalone/browser-test.cjs` capture of the actual More settings tab and its four performance controls in a synthetic workspace.

Both PNGs are copied unchanged from inspected test artifacts. They contain no live chat, real-account values, addresses or credentials. They demonstrate functionality, not resource benchmarks. Normal GPL-3.0-only project attribution applies.

## Installation and live feature captures supplied on 2026-12-11

The owner supplied ten distinct screenshots for documentation and promotion: six installation/feature images and four additional images embedded in the locally edited article. Each original PNG below is copied byte-for-byte from that material. The two identical supplied wallpaper-history crops are represented by one file. No labels, numbers, notices, dates or artwork have been replaced or removed.

| Original PNG stem | What it shows | Version and data context |
| --- | --- | --- |
| `install-download-entry-20261211` | Project-page download link with the owner's red box | The screenshot says alpha.10; current instructions link to alpha.11. |
| `install-prism-exe-20261211` | Extracted portable folder with the owner's arrow pointing to Prism.exe | A launch-entry illustration, without asserting a build number from the image. |
| `windows-live-prism-toolbar-20261211` | Toolbar with drag handle, palette, usage, shuffle, history, pause and minimize | Original tooltips and surrounding workspace crop remain visible; no visible build label. |
| `windows-live-prism-background-20261211` | Actual Background settings with a selected wallpaper | The right miniature is the panel's built-in appearance preview; no visible build label. |
| `windows-live-prism-history-20261211` | Saved-wallpaper thumbnails, current-picture marker and Alcy credit | 29 saved pictures at capture time. December 8 entry timestamps are saved-record dates, not a client version. |
| `windows-live-prism-usage-alpha11-20261211` | Actual usage dashboard showing alpha.11, date/model filters and daily rows | All records/all models selected. Real partial local usage and known reference estimates, with missing-baseline, unpriced-model and pricing-date notices retained. Not an invoice, balance or complete account history. |
| `windows-live-prism-overview-20261211` | Workspace, homepage usage overview, toolbar and stacked companions | All records selected. Real partial local usage and estimates; capture time and selection differ from the native Today window and detailed dashboard. No visible build number. |
| `windows-live-prism-control-center-alpha11-20261211` | Actual alpha.11 native window with connected state, Today tokens and automatic collection | Real local Today counts and incomplete-history notice; not the all-records selection used by the workspace picture. |
| `windows-live-prism-companions-20261211` | Pixel companions sitting side by side above the composer with winter decoration | Original workspace/model/permission labels remain visible and are not installation requirements. No visible Prism version. |
| `windows-live-prism-companions-stacked-20261211` | Cat sitting on Clawd's head above the composer | Actual supplied stack arrangement, with no asserted version label; not a recording of every gesture. |

The `20261211` suffix identifies the date the owner supplied the documentation material, rather than a claim about when every pictured record or UI capture was created.

### Lightweight previews and unchanged originals

README, the illustrated guides and Wiki embed the corresponding `-preview.webp` files and link them to the PNG originals. Previews retain the full composition, resize proportionally to at most 1600 pixels wide without enlargement, and use lossy WebP. Small text and figures can be inspected in the full-resolution original.

| PNG stem | Original bytes | Preview dimensions | Preview bytes |
| --- | ---: | --- | ---: |
| `install-download-entry-20261211` | 165,011 | 1600 × 571 | 85,572 |
| `install-prism-exe-20261211` | 96,952 | 1174 × 831 | 82,142 |
| `windows-live-prism-toolbar-20261211` | 190,805 | 840 × 293 | 12,290 |
| `windows-live-prism-background-20261211` | 1,136,282 | 1600 × 1088 | 60,876 |
| `windows-live-prism-history-20261211` | 711,870 | 848 × 1062 | 77,064 |
| `windows-live-prism-usage-alpha11-20261211` | 537,195 | 1600 × 853 | 51,774 |
| `windows-live-prism-overview-20261211` | 1,877,904 | 1600 × 863 | 62,556 |
| `windows-live-prism-control-center-alpha11-20261211` | 155,322 | 1279 × 911 | 47,666 |
| `windows-live-prism-companions-20261211` | 120,273 | 1290 × 250 | 11,992 |
| `windows-live-prism-companions-stacked-20261211` | 137,209 | 1340 × 286 | 13,532 |

The ten originals total **5,128,823 bytes**; the ten previews total **505,464 bytes**, reducing transfer for this image set by about **90%**. Recipe: Sharp **0.35.5** / libwebp **1.6.0**, `resize({ width: 1600, withoutEnlargement: true })`, then `webp({ quality: 86, effort: 6, smartSubsample: true })`. This documentation utility adds no application runtime dependency. PNG hashes were checked against the supplied originals.

Visible local usage totals, record dates, project labels and the short surrounding workspace fragment are part of the owner's supplied material. No separate logs, usage index, account configuration or API-key files are included. Wallpaper and thumbnail artwork retain their respective owners' rights; the code license does not relicense that artwork. These are UI documentation images, not a wallpaper collection.

## Native updater — 2026-12-10

**standalone-updates.png** is generated by the alpha.8 native EXE in **--render-preview** mode. It shows the real footer update entry and synthetic usage/connection values, without network/update/restart activity. It contains no live-account statistics or private chat. The native dashboard and update controls are project additions under GPL-3.0-only.

## Pixel companions — 2026-12-10

**pixel-companions-closeup.png** is a crop captured by **tests/mascots.cjs** from the implemented alpha.6 renderer in the isolated synthetic Codex preview. The purple cat and orange Clawd show their petting/heart pose above the composer. The workspace text is a fixture; no live chat, account, key, real usage index or downloaded wallpaper is used. It is not a live-client acceptance screenshot.

The pixel artwork derives from Obsidian Prism's credited cat/Clawd subset; see **src/mascot-art.js**, **PORTING.md**, **NOTICE** and **LOCAL_NOTICES.md**. The combined project remains GPL-3.0-only. This small PNG is embedded directly; the earlier large owner-supplied screenshots continue using lightweight linked WebP previews.

## Owner-supplied live Prism captures — 2026-12-08

The project owner supplied these three screenshots as documentation material on 2026-12-08. They are copied byte-for-byte, with no cropping, retouching, replaced numbers or relabeled version text:

- `windows-live-prism-overview.png`: actual Windows Codex workspace with wallpaper, glass surfaces and the seven-day usage overview.
- `windows-live-prism-wallpaper-history.png`: actual saved-wallpaper panel, current-picture marker, Alcy source credit and 29 saved records at capture time.
- `windows-live-prism-control-center.png`: owner-provided crop of the native Prism window, showing version **0.9.0-alpha.4**, connection status, Today tokens and expanded activity.

These are live alpha.4 captures, not alpha.5 screenshots or synthetic fixtures. Earlier panel labels can differ from the current release. The overview's seven-day statistics and native window's Today value cover different selections; they must not be presented as the same period. Visible costs are known reference estimates with unpriced usage excluded. The incomplete-history warning remains visible and must not be described as a complete account history or invoice.

### Lightweight web previews

README and Wiki pages display these smaller derivatives, with each image linking to its full-resolution PNG above:

| Preview | Dimensions | File size | Original PNG |
| --- | --- | --- | --- |
| `windows-live-prism-overview-preview.webp` | 1600 × 969 | 72,614 bytes | 2,683,765 bytes |
| `windows-live-prism-wallpaper-history-preview.webp` | 1600 × 676 | 74,360 bytes | 1,812,079 bytes |

The two previews total 146,974 bytes instead of 4,495,844 bytes, reducing inline transfer by about **97%**. They preserve the full composition and use proportional resizing plus lossy WebP encoding; fine details are available in the linked originals. No labels, values, controls or wallpaper content were added, removed or replaced. Original PNG files remain byte-for-byte unchanged.

Encoding recipe: Sharp **0.35.5** / libwebp **1.6.0**, `resize({ width: 1600, withoutEnlargement: true })`, then `webp({ quality: 86, effort: 6, smartSubsample: true })`. This documentation operation uses a local image utility and adds no application runtime dependency.

The screenshots contain the owner's chosen visible project label and real usage amounts. No separate cache, log, account configuration or API-key file is included. Wallpaper and thumbnail artwork retain their respective owners' rights; the code license does not relicense that artwork. These files are UI documentation, not a wallpaper collection.

## Current Prism control window and historical costs

- `standalone-control-center.png`: generated by the native EXE's `--render-preview` mode, with synthetic counts and no connection to real Codex. It shows the implemented dark native layout and original Prism icon.
- `standalone-history-costs.png` and `standalone-history-costs-mobile.png`: generated by `tests/usage-history-cost.cjs` from the implemented UI in an isolated browser. Model names, token counts and costs are fixtures; external requests are blocked. They show official price provenance, partial/unknown/zero cost states and recorded daily history, not actual bills or private usage.

The originals are generated under ignored test artifacts and copied here only after visual inspection. No private chat, user index, real-account total, API settings or downloaded artwork is included. Normal GPL-3.0-only source attribution applies.

## Standalone native-usage preview

`standalone-native-usage.png` comes from `standalone/browser-test.cjs` on 2026-12-08. It captures the actual standalone renderer injected through Prism's own CDP client into an isolated synthetic workspace. The model name and token values are fixtures; the picture is not a real-account screenshot. It illustrates the native-source label and Today filter without including a user's chat, usage index, account settings, keys or downloaded artwork. It follows the project's existing GPL-3.0-only attribution.

## Generated Prism preview captures

These eleven PNG files are generated by `npm run docs:screenshots` from the isolated local preview:

- `workspace-dark.png`, `workspace-light.png`: simulated conversation workspace.
- `toolbar.png`: crop of the four real Prism toolbar controls in that preview.
- `settings.png`, `settings-background.png`, `settings-more.png`: the three settings tabs.
- `wallpaper-history.png`: expanded recent-image records with locally generated demonstration pictures.
- `home-usage.png`, `home-today.png`: new-chat statistics, using synthetic aggregates.
- `usage-dashboard.png`, `usage-today.png`: detailed statistics, using synthetic aggregates.

The conversation and usage values are fixtures. The background-tab picture is generated locally with canvas by the screenshot script. These files contain no user's private conversations, account details, API credentials, real usage cache, Windows wallpaper, or downloaded Alcy artwork. The screenshot run blocks external network requests and checks for page errors. They illustrate the implemented renderer, not a claim of successful injection into a particular installed Codex build. Prism's normal GPL-3.0-only attribution applies.

**pixel-companions-winter-stacked.png** is an alpha.9 isolated synthetic browser capture of the implemented head stack, winter outfits, snow ridge and snowfall. It contains no live-account statistics or private conversation text. The compact sprite adaptation and local seasonal/interaction code are under the combined GPL-3.0-only terms; attribution is in LOCAL_NOTICES.md.

**toolbar-movable.png** and **toolbar-minimized.png** are isolated synthetic alpha.10 browser captures of the draggable toolbar and its collapsed entry. They contain no real chat or usage data. Native-caption actions are represented only by synthetic test targets; the screenshots do not prove native Windows button behavior.

## API quota examples — alpha.15

api-quota-native-synthetic.png, api-quotas-synthetic.png and api-quota-toolbar-synthetic.png are generated on 2026-12-17 by the native quota preview and isolated CDP browser tests. Names, endpoints, amounts and errors are synthetic fixtures. No real keys, provider accounts, chats or private usage are included. They illustrate the redesigned sub2api quota cards, saved current selection and conditional toolbar remaining ring. Earlier versions of the first two pictures remain in Git history.
