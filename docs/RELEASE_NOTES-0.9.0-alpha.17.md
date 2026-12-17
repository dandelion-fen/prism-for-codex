# Prism 0.9.0-alpha.17 — Correct Unicode API Names

Fix API names appearing as replacement characters in Codex's quota cards and toolbar tooltip while the native Prism window still showed the correct saved name. The .NET Framework input writer used the Windows code page while the Node backend decoded UTF-8. Native commands now write explicit UTF-8 bytes without a BOM through one shared transport.

The fix also protects non-ASCII text in other backend commands, including local recovery paths. Saved encrypted profiles, keys, current selection and quota totals are unchanged. Existing names recover automatically after restarting Prism; no rename or key re-entry is needed. Native and renderer avatar initials also preserve supplementary Unicode characters.

Validation: **215 unit tests on Windows** (156 shared + 59 standalone). A real .NET Framework-to-Node pipe regression fails with the original writer and passes after the fix for Chinese/multilingual names, paths and emoji. The native test is skipped on non-Windows runners. Browser integration checks exact Unicode card names, avatar initials and toolbar tooltip/accessible labels, alongside existing quota and lifecycle checks.

Download **Prism-Standalone-0.9.0-alpha.17-win-x64.zip** and its SHA256 file. [API quota guide](https://github.com/dandelion-fen/prism-for-codex/wiki/API-Quotas).

## Acknowledgements

Existing [Win-CodexBar](https://github.com/nesszer/Win-CodexBar) protocol and [CC Switch](https://github.com/farion1231/cc-switch) interaction references remain credited. The encoding fix is an independent Prism implementation.
