# Third-Party Notices

## Win-CodexBar sub2api reference (2026-12-17)

The endpoint construction and recognized response fields in **standalone/api-quota.js** are adapted to JavaScript from **nesszer/Win-CodexBar**, `rust/src/providers/sub2api/mod.rs` and tests, commit **76812ee1848f3e2c101b1389733bceaa0a154d47**. Source: https://github.com/nesszer/Win-CodexBar/tree/76812ee1848f3e2c101b1389733bceaa0a154d47/rust/src/providers/sub2api . Copyright (c) 2025 Peter Steinberger; MIT License, preserved in **LICENSE-WIN-CODEXBAR**. Thanks to nesszer and upstream contributors. The native DPAPI vault/editor, multi-profile scheduling, current-use marker and Codex panel are Prism additions under GPL-3.0-only. The upstream executable, telemetry and other provider implementations are not bundled.

## Confirmed Prism update workflow (2026-12-10)

The native update controls, GitHub release/download verification in **standalone/updates.js**, and Windows staging/restart/rollback worker in **standalone/update-windows.ps1** are original additions under the combined project's GPL-3.0-only terms. They add no runtime dependency or bundled third-party executable beyond the existing runtime. The public GitHub Releases API and installed Windows facilities are used; no account or API relay settings are imported into update requests.

## Pixel companion subset (2026-12-10)

The bundled cat/Clawd pixel parts and palettes in **src/mascot-art.js** are adapted from **RMvdesi / Obsidian Prism**, **dual-mascot-rig.js**, snapshot **f7568cea57672d0d51dcee96d4f2e52b4a87601e**:
https://github.com/RMvdesi/obsidian-prism/blob/f7568cea57672d0d51dcee96d4f2e52b4a87601e/dual-mascot-rig.js

Copyright (C) 2026 RMvdesi. The upstream pixel foundation credits Copyright (c) 2026 0DNANCY (agy-claude-style); its MIT notice is retained in THIRD_PARTY_NOTICES.md.

Modified 2026-12-10: a bounded bundled sprite subset, local pose compositor and independent Codex attachment/drag/input/lifecycle adapter. The combined derivative remains GPL-3.0-only and retains visible source attribution in settings. Alpha.9 adds locally implemented two-actor stacking/carry/dismount and seasonal effects, informed by the upstream stacking behavior and `src/runtime/mascot-winter-decor.js` / `holiday-snow-enhancer.js` at the same snapshot. Its compact outfit drawing, particles, calendar mapping and composer ridge are local code; the upstream Antigravity holiday hooks and multi-species ecosystem are not included. No third-party model brand endorsement is implied.

## Prism standalone visual identity (2026-12-08)

The faceted Prism icon in `standalone/Brand.cs`, its SVG counterpart under
`standalone/assets`, and the custom native dashboard controls are original
project additions under the combined project's GPL-3.0-only terms. Icon PNG
and ICO variants are generated from code; they do not contain a third-party
brand logo or copied artwork. The 10 ICO sizes span 16–256 px.

## Standalone Windows development build (2026-12-08)

`standalone/` adds a Prism-owned loopback CDP loader and incremental numeric
usage scanner. These components reuse the existing Prism renderer under this project's
GPL-3.0-only terms and retain its upstream notices.

The Windows packaged-app activation interface uses standard Windows COM
identifiers and Prism-specific connection ownership checks.

The portable Windows x64 artifact bundles the official Node.js v24.14.0
runtime, with SHA256 checked against the Node release manifest. Its complete
license, including third-party dependency notices, is retained in
`standalone/NODE-LICENSE.txt` and `runtime/LICENSE.txt` in the portable folder.
The source build script records the runtime checksum in `BUILD-INFO.json`.

## Historical documentation image copyright

Earlier documentation included images from https://github.com/codex-tweaks/codex-tweaks at commit 6f7d7499685519267e39a331a7849953530c73b8. Those images are removed from the current product guides. Their original copyright notice is retained here for attribution history:

MIT License

Copyright (c) 2026 cr-zhichen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Lucide 0.468.0

ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

## Obsidian Prism Derivation

Version 0.1 used Obsidian Prism by RMvdesi only as a design reference.
Version 0.2 includes adapted palette values, material styles, optical-field
mathematics, and spring-motion code from that project. Version 0.3 additionally
adapts its wave propagation solver and pointer-driven skimmer/disturbance
behavior. The combined port is
distributed under GPL-3.0-only; see LICENSE, NOTICE, THIRD_PARTY_NOTICES.md,
and PORTING.md for the upstream attribution and source mapping.
Prism for Codex is an independent, unofficial port and is not affiliated with
the upstream author or OpenAI.

## Agy Powertools Derivation

Version 0.4 adapts the rounded-perimeter composer beam shader and sidebar
animation vocabulary from Agy Powertools 2.19.19, by WhiteBr1ck and contributors.
Snapshot: `7f4d57b961cbc7ee41c8802a4d47a0f10fdb6737`.
Sources: `lib/native-ui.js` and `lib/native-sidebar-monitor.js`.
The beam shader retains the upstream palette, phase and rounded perimeter
math, with corrected smoothstep ordering, independent canvas ownership,
reduced-motion support, bounded resolution and lifecycle cleanup.
Sidebar effects are an adapted CSS implementation, not a pixel-identical port.
The loaded-message search/export implementation is independent.

The original MIT notice is preserved in [LICENSE-AGY](./LICENSE-AGY) and
`src/power-beam.js`. The combined distribution remains GPL-3.0-only.

Version 0.5 adds an independently implemented Agy-inspired statistics overview
in `src/usage-dashboard.js` and `.css`, informed by `lib/native-panels.js`.
It does not copy the Antigravity telemetry backend. The fixed read-only
local aggregate adapter parses existing schema-6 data and uses the user's existing
local price cache; no external aggregate-source code or private data is redistributed.

## New-Chat Usage Overview

Version 0.7 independently implements an inline new-chat usage overview inspired
by the upstream welcome panel. It shares the existing sanitized local
aggregation logic, does not copy an Antigravity telemetry backend, and does not
invent missing session, message or quota metrics. No new dependencies or
network destinations are introduced.

## Alcy Random Wallpaper Integration

Version 0.6 adds an independently implemented, user-triggered integration with
栗次元 (Alcy), `https://t.alcy.cc/`. It requests the service's category JSON
endpoint and validated static images on the same HTTPS origin. It does not
copy service source code, bundle wallpapers, load remote executable code or add
npm dependencies. Supported category keys are `pc`, `fj`, `moe`, `ys`, `miku`
and `mp` (mixed orientations).

The service is contacted only when the user requests a random wallpaper, not
on activation or a timer. It receives the request and IP address, but no
cookies, chat, account information or local-file uploads. Downloads are bounded
to 25 seconds, 20 MiB and 60 million image pixels, with static raster validation.
Images are kept in the user's local IndexedDB; a preceding local wallpaper is
preserved separately for restoration. Cancellation or failure does not replace
the current wallpaper.

Third-party images retain their respective rights. The code's GPL-3.0-only
license does not grant rights to images supplied by the service. This package
does not claim affiliation with or endorsement by Alcy or image rights holders.
The integration requires the normal trust review of the new Node revision;
Node permission grants full code execution as the current user. Direct-file
preview does not support random downloads; HTTP preview and the authorized
Codex backend use separate local storage contexts.

## Toolbar placement and native caption fix (2026-12-11)

The bounded toolbar drag/minimize adapter and geometry helpers in **src/dock.js** and **src/dock-layout.js** are local GPL-3.0-only additions. They use pointer capture and public window-controls-overlay geometry without native command hooks. Alpha.10 removes the earlier high-z-index gray caption backing. Existing adapted toolbar visual styles retain their upstream attribution.
