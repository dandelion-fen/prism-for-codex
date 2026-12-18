# Prism — Frequently Asked Questions

## What does Prism do?

Prism customizes the Codex desktop workspace with themes, glass effects, wallpapers, optical/task lighting, loaded-message tools, local token/cost statistics and optional multiple-API quota cards. It provides its own Windows control window, tray icon, runtime and local connection.

## What must I install?

Install Codex for your Windows user and complete its normal sign-in/API setup. Then extract the full Prism portable ZIP and open **Prism.exe**. No separate Node.js installation, npm, Git or terminal command is needed to run the portable application.

## How do I open it each day?

Open **Prism.exe**, or a shortcut to its current location. Prism attempts to launch Codex when closed. A verified existing connection can be reused. If Codex is running without a usable connection, save work and fully quit Codex before reconnecting through Prism.

## Why did I keep opening an old version?

A new ZIP does not replace a running instance or every shortcut. Click **退出 Prism**, update desktop/Start-menu/pinned links to the new EXE, and check **0.9.0-alpha.18** in the control window and statistics dialog. X only hides Prism in the tray.

## Why is a historical reference cost partial?

Prism keeps known costs visible and lists unpriced model IDs. Seven bundled entries include GPT-6.3 Astra verified **2026-12-14**; older entries retain their December 8 dates. Startup/daily official-source discovery and **同步参考价** apply validated updates; failed checks preserve existing prices. See [automatic pricing](Price-Sync.md). **codex-auto-review** has no verified independent public rate in this snapshot. Daily history and date/model filters show earlier recorded costs. See [Usage Statistics](Usage-Statistics.md).

## Does Prism need an API key?

Local Token statistics and official reference-price estimates need no API key. Optional **API 额度** monitoring requires you to add a supported sub2api service address and its key in the native editor. Those credentials are encrypted locally with Windows DPAPI; the Codex page receives sanitized quota data, never keys. Prism does not change Codex's normal account/API configuration. The manual current-use marker does not switch the actual route. [Quota setup and limits](API-Quotas.md).

## Does Prism speed up model responses?

Prism customizes the local interface. Model responses still depend on Codex and the configured model service. Animated effects use local CPU/GPU and memory resources; pause them to compare responsiveness on your machine. [Performance settings and slowdown diagnosis](Performance.md).

## Why is my Chinese API name garbled only inside Codex?

Alpha.17 fixes a native/backend input-encoding mismatch. If the native window still shows the correct saved name, fully exit the old Prism and reopen alpha.18; existing encrypted accounts are retained. Renaming the profile or re-entering the key is unnecessary. See [Troubleshooting](Troubleshooting.md).

## Is a short slowdown after updating proof of a Prism problem?

Capture the slowdown, check system resources and compare visual effects on/off. Prism's effects run inside Codex too, so checking only Prism's two standalone processes is insufficient. A single recovery does not prove which application caused it. [Comparison steps and pause controls](Performance.md).

## Which platforms are supported?

The portable build targets **Windows x64**. Other Codex builds, Windows ARM64, macOS and Linux need separate validation. This is an unsigned alpha preview.

## Will settings and pictures survive updates?

The same Codex origin reuses Prism settings and IndexedDB images. Exit Prism, extract the new folder and update shortcuts. Do not clear Codex site data. Configuration export contains settings, not picture pixels or the numeric usage index; keep original pictures for backup.

## Where do random wallpapers come from?

Prism requests static images from **[栗次元 / Alcy](https://t.alcy.cc/)** when you click shuffle. Hover over shuffle or use its arrow to open saved thumbnails and restore offline. History keeps up to **30 distinct pictures / 64 MiB**. See [Wallpapers](Wallpapers.md).

## Why are the interface labels Chinese?

The current UI is mainly Simplified Chinese. The [control glossary](Usage.md) maps current labels to English. A complete English application UI is not yet implemented.

## Does message export back up every conversation?

It exports the visible user/assistant messages already loaded in the page, within disclosed limits. Unloaded history, attachments and hidden tool outputs are not included.

## What data does Prism store?

The private index retains numeric token usage, model names, offsets and hashed identifiers. Settings/pictures use Codex browser storage. See [Privacy and Permissions](Privacy-and-Permissions.md) and [Troubleshooting](Troubleshooting.md).
