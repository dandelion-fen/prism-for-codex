# Reference Projects and Acknowledgements

Prism for Codex thanks the original authors, upstream contributors and users who made this project possible. This page explains the scope of each reference; the complete source and component notices remain in the repository.

## Obsidian Prism — RMvdesi

**Project:** [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)

Obsidian Prism is the principal visual and code foundation for this port. Adapted work includes the four theme palettes, glass/material styles, optical-field and wave mathematics, spring motion, and the cat/Clawd pixel-art subset. The companion foundation also carries the upstream credit to **0DNANCY / agy-claude-style**.

Prism for Codex adds local Codex attachment and lifecycle adapters, independent companion interaction/seasonal code, a native Windows application, loader and local numeric usage collector. This is a scoped adaptation, rather than a claim that every upstream Antigravity feature is available in Codex.

The recorded visual baseline is `f9294d6bb617ed45a1830b441ac5e1ca2795d6b7`; the companion subset is recorded at `f7568cea57672d0d51dcee96d4f2e52b4a87601e`. The combined derivative is distributed under GPL-3.0-only, with RMvdesi's attribution and the preserved upstream notices. [Source mapping](https://github.com/dandelion-fen/prism-for-codex/blob/main/PORTING.md) · [NOTICE](https://github.com/dandelion-fen/prism-for-codex/blob/main/NOTICE).

## Agy Powertools — WhiteBr1ck and contributors

**Project:** [WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools)

The composer perimeter-beam shader and sidebar animation vocabulary are adapted from Agy Powertools, with Codex-specific rendering ownership, reduced-motion handling and cleanup. Its usage layout informed the independently implemented overview. The upstream telemetry backend and complete application are not bundled; the current local collector and loaded-message tools are independent implementations.

The recorded baseline is **2.19.19**, snapshot `7f4d57b961cbc7ee41c8802a4d47a0f10fdb6737`. Its MIT notice is preserved in [LICENSE-AGY](https://github.com/dandelion-fen/prism-for-codex/blob/main/LICENSE-AGY) and the component source. [Adaptation details](https://github.com/dandelion-fen/prism-for-codex/blob/main/LOCAL_NOTICES.md).

## Additional components and services

**[CC Switch](https://github.com/farion1231/cc-switch)** — Jason Young and contributors. Alpha.15's fixed account-selection action and selected-state presentation are inspired by ProviderCardActions at **94ce2d6971c2e801b3372c57d739dde4ad8dd110**, reviewed 2026-12-17. This is an interaction reference; Prism's C#/JavaScript controls are independently implemented and no upstream routing or source component is bundled.

**[Win-CodexBar](https://github.com/nesszer/Win-CodexBar)** — nesszer and upstream contributors, including the MIT copyright credit to Peter Steinberger. Reviewed sub2api protocol/path and fixtures at `76812ee1848f3e2c101b1389733bceaa0a154d47` on 2026-12-17. Prism adds its own JavaScript adapter, native DPAPI credential management and multi-profile/current-use UI; it does not bundle the upstream application or claim all its providers. [Preserved MIT notice](https://github.com/dandelion-fen/prism-for-codex/blob/main/LICENSE-WIN-CODEXBAR) · [API quota guide](API-Quotas.md).

| Project / resource | Credit and role | Recorded notice |
| --- | --- | --- |
| [agy-claude-style](https://github.com/0DNANCY/agy-claude-style) | 0DNANCY; underlying visual/pixel foundation credited through Obsidian Prism | [Preserved upstream notices](https://github.com/dandelion-fen/prism-for-codex/blob/main/THIRD_PARTY_NOTICES.md) |
| [Lucide](https://github.com/lucide-icons/lucide) | Lucide contributors and the credited Feather foundation; interface icons | [Local component notices](https://github.com/dandelion-fen/prism-for-codex/blob/main/LOCAL_NOTICES.md) |
| [Node.js](https://nodejs.org/) | Node.js contributors; bundled runtime for the independent loader and collector | [Complete bundled-runtime license](https://github.com/dandelion-fen/prism-for-codex/blob/main/standalone/NODE-LICENSE.txt) |
| [栗次元 / Alcy](https://t.alcy.cc/) | User-requested random-wallpaper service; artwork rights belong to the respective rights holders | [Wallpaper behavior and source credit](Wallpapers.md) |

Further credits inherited through Obsidian Prism remain in [THIRD_PARTY_NOTICES.md](https://github.com/dandelion-fen/prism-for-codex/blob/main/THIRD_PARTY_NOTICES.md). That upstream record describes the upstream project's scope and does not mean every listed component is shipped in this port. Historical component acknowledgements remain in [LOCAL_NOTICES.md](https://github.com/dandelion-fen/prism-for-codex/blob/main/LOCAL_NOTICES.md).

## Community thanks and project status

Thank you to users who supplied screenshots, reported issues, tested installations and suggested improvements. Owner-supplied images and their context are recorded in [image provenance](https://github.com/dandelion-fen/prism-for-codex/blob/main/docs/images/README.md).

Prism for Codex is an independent, unofficial project. Credits do not imply endorsement or affiliation with the original authors, OpenAI or the wallpaper service. The combined code license does not relicense third-party wallpaper artwork. The source mapping, copyright notices and component licenses remain the detailed record for distributions.
