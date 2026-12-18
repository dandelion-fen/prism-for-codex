# Prism 0.9.0-alpha.18 — Performance Presets and Maintenance Center

Prism now provides three visual performance presets, a native diagnostic report and a backup browser with merge previews. Existing appearance settings are not changed automatically on upgrade.

- **更多 → 性能预设:** Light keeps static themes, wallpapers and companions while disabling animation/light effects and blur. Balanced uses default effect parameters. Full enables Ultra motion and continuous ambient effects. The first selection saves the preceding visual parameters; **恢复原设置** restores them while retaining theme, wallpaper and companion placement.
- **维护中心:** open it from the native dashboard or tray. Inspect the running version/location, connection count, scan duration/status, aggregate quota-query state and renderer root/style counts. **采样 30 秒** measures the native Prism window and backend on request, then stops. Cancel or close the window to stop early. Export a JSON report locally; it excludes installation paths, keys, account labels/addresses, chat text and usage amounts. Codex renderer/GPU work is outside this CPU sample and still needs an effects-on/off comparison.
- **Backup list and restore preview:** browse daily, rolling and migration/recovery checkpoints. Select a backup, preview additions/duplicates/conflicts, then explicitly confirm a merge. Current newer events stay; conflicting evidence is held. A recovery checkpoint is saved before writing. Tokens are deduplicated and an old backup is never copied over the current ledger. Previews expire after ten minutes and are rejected if the candidate or ledger evidence changed.

The list shows at most 100 backup entries and limits eager reads; deferred entries are validated on preview. Invalid, foreign-timezone or unsupported backups cannot be merged. This restores numeric history only, not chats, images or credentials. Existing legacy schema-v6 import remains a separate tray action.

This release also rereads a previously missing source from its beginning when it returns, even if the operating system reused the same file identity. Confirmed history stays deduplicated and the source-availability status can reconcile correctly. The regression uses a deterministic move/return fixture rather than relying on inode reuse.

Validation includes 225 local unit tests, isolated CDP preset/restore and diagnostic checks, native maintenance/backup preview/export tests, a real bounded 30-second sampling fixture, existing quota-vault and layout tests, and source-return/restart deduplication. No real personal backup is restored as a test.

Download **Prism-Standalone-0.9.0-alpha.18-win-x64.zip** and its SHA256 file. [Maintenance guide](https://github.com/dandelion-fen/prism-for-codex/wiki/Maintenance) · [Performance guide](https://github.com/dandelion-fen/prism-for-codex/wiki/Performance).

## Acknowledgements

See [Reference Projects and Acknowledgements](https://github.com/dandelion-fen/prism-for-codex/wiki/Acknowledgements) for upstream foundations, interface references and component licenses. This is an independent, unofficial project.
