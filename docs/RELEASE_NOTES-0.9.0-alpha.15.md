# Prism 0.9.0-alpha.15 — Quota Cards and Toolbar Ring

Redesign the native API window and Codex quota panel with rounded account cards, a prominent remaining amount/percentage, paired Today/total metrics and a fixed primary action. **设为当前** becomes **✓ 使用中** after selection is saved; native refresh/edit/delete move into **⋯**. The independent manual selection does not modify Codex's actual API route.

Selecting an API adds a **remaining-quota ring** to the toolbar. It is hidden when nothing is selected. Green means **more than 20% remaining**, orange means **0–20% remaining, excluding zero**, and red means **zero**. Unknown limits use gray **—**. The tightest known window controls the ring; tooltips show its name and amount. Failed/stale readings keep the last-known value with a visible freshness indicator. Click the ring to open the API quota panel.

The quota-management icon is now a wallet to distinguish it from local Token statistics. Existing encrypted keys, saved selection, Token history, prices, themes and wallpapers are retained. The API protocol remains sub2api `/v1/usage`.

Validation: **213 unit tests**; browser selection/clear, hidden/visible ring, 20%/zero/sub-1%/unknown states, stale indication, click, reinjection and cleanup; native exclusive selection, card/editor snapshots and Windows encrypted-vault checks; toolbar drag/minimize regression. Screenshots use synthetic accounts and amounts.

[API quota tutorial](https://github.com/dandelion-fen/prism-for-codex/wiki/API-Quotas) · Download **Prism-Standalone-0.9.0-alpha.15-win-x64.zip** and its SHA256 file.

## Acknowledgements

Thanks to [CC Switch](https://github.com/farion1231/cc-switch) for the primary-action/selected-state interaction reference, and [Win-CodexBar](https://github.com/nesszer/Win-CodexBar) for the sub2api protocol reference. Prism's controls and ring are independent implementations; the existing MIT notices remain bundled.
