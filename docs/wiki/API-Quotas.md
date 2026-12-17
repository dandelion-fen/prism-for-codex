# API Quotas — Multiple Accounts in Prism

Multi-account quotas were introduced in **0.9.0-alpha.14**. **Alpha.15** redesigns the cards and adds a conditional toolbar ring. Add multiple named API keys and monitor each separately. The adapter supports services implementing **sub2api `GET /v1/usage`**, referenced from [Win-CodexBar](https://github.com/nesszer/Win-CodexBar). The upstream application is not required.

Use **alpha.16 or later** for reliable restoration of saved profiles and current selection at startup. Alpha.14/15 could miss the native window's first configuration message; the encrypted file was preserved. Upgrade and restart Prism to reload it without re-entering keys.

Use **alpha.17 or later** for correct Unicode names on Windows. Older native-to-backend input could use the Windows code page while Node expected UTF-8, producing replacement characters only in Codex. The saved name remains intact; restarting the fixed version reloads it. No renaming or key re-entry is needed.

## Add your APIs

1. Open **Prism.exe** and select **API 额度**. The tray also has **API 额度与账户…**.
2. Click **添加 API** and enter a recognizable name, such as **Main API** or **Backup API**.
3. Enter the service's HTTPS base address. A root URL, `/v1`, or deployment prefix is accepted. For example, `https://api.example.com/v1` queries `https://api.example.com/v1/usage`. A base already ending in `/v1/usage` works too.
4. Paste that service's API key in the masked **API Key** field. Click **保存**. Prism queries it immediately.
5. Repeat for each additional API. Each key gets a separate card, including keys sharing one service address. Up to **50** profiles can be saved.

The service must provide the sub2api usage endpoint. OpenAI-compatible inference support alone does **not** imply a compatible quota API. Ordinary OpenAI keys, New API dashboard tokens and arbitrary reseller sites are not automatically supported. A 404 or unsupported response is shown explicitly; Prism does not invent a balance.

![Native multi-account window with synthetic quota data](../images/api-quota-native-synthetic.png)

*Synthetic example. Addresses, accounts and amounts are test fixtures, not a real provider account.*

## Read quotas inside Codex

Click **Prism API 额度** beside **Prism 用量统计** in the floating toolbar. The quota panel shows fields supplied by your service:

- **总额度**: used amount, limit, remaining amount and used percentage when sufficient values exist.
- **每日 / 每周 / 每月套餐**: subscription usage and limits.
- **周期额度**: additional rate windows and reset timestamps.
- **余额**: wallet balance.
- **今日 / 累计**: provider-reported requests, tokens and actual cost. Missing values show **—**, not zero.
- **最近成功**: the last successful query time. A failed refresh retains last-good values and labels them as old.

![Codex API quota panel with two synthetic accounts](../images/api-quotas-synthetic.png)

**刷新此 API** queries one profile. **刷新全部** queries all profiles. Automatic checks run approximately every **5 minutes** while Prism is open; manual retries have a **10-second per-profile** minimum. At most three requests run concurrently. A failing profile does not hide another profile's result.

## Mark the API you are using

Click **设为当前** at the upper right of a card. The action changes to **✓ 当前使用中**; other cards keep their **设为当前** button. Selection waits for the saved backend state, with a pending indicator and retry message on failure. Only one account is selected at a time. The native window uses the same fixed-position primary action, and **⋯** contains refresh, edit, cancel-selection and delete actions. **取消当前选择** clears the selection. It survives normal Prism restarts without requiring you to enter the key again.

## Toolbar remaining-quota ring

The circular indicator appears **only after you select an API**. Clearing the selection or removing the selected account hides it. The separate wallet-shaped **Prism API 额度** button remains available to manage accounts even with nothing selected.

![Toolbar ring showing a synthetic current API with 92 percent remaining](../images/api-quota-toolbar-synthetic.png)

The number and filled arc represent **remaining percentage**:

| State | Remaining quota |
| --- | --- |
| Green | More than 20% remains |
| Orange | More than 0%, up to and including 20% remains |
| Red | 0% remains |
| Gray — | The service did not return a usable limit/remaining pair; wallet balance alone cannot establish a percentage |

Hover to see the account name, remaining amount/limit and freshness. Click the ring to open the quota panel. With multiple returned limit windows, the lowest remaining percentage controls the indicator; the tooltip names that window. Returned remaining values take priority over a calculation from limit minus used. A failed query or data older than ten minutes dims the arc and adds a small dot; the tooltip labels it as last-known data. A positive remainder below 1% displays **<1**, rather than a misleading zero. All quota values still come from the provider, independently of local Token estimates.

This is a manual confirmation aid. Prism does not rewrite Codex account settings, switch providers, read your current Codex key, or automatically verify the marker against the runtime route. When changing your relay in Codex, update the marker yourself.

## Edit, delete and manage secrets

**管理 API** opens the native Prism window. Open the card's **⋯ → 编辑 API…** to change a name/address; leaving the key field empty retains the saved key. **⋯ → 删除 API…** removes a profile after confirmation. The native window never reveals the saved key again.

Profiles and keys are stored in **`%LOCALAPPDATA%/Prism for Codex/Standalone/api-accounts-v1.dpapi`**, encrypted with Windows **DPAPI CurrentUser**. The previous successful encrypted file is retained as `.previous`. Secrets are decrypted locally and passed to the bundled backend through its private standard-input pipe. They are not written to source, logs, command-line arguments, renderer storage or GitHub. The Codex page receives account labels/addresses and sanitized numeric results, never keys.

DPAPI is tied to the Windows user/profile. Copying this file to another user or PC is not a supported migration method; re-enter keys there. If decryption fails, Prism preserves the file and blocks editing instead of replacing it. The configured service receives its key only in the quota request's Authorization header. Redirects are refused. HTTPS is required except loopback HTTP for a local relay.

The encrypted previous file may still contain a removed key. To erase local saved copies, exit Prism and remove both files after deciding whether recovery is needed. Deleting a profile does not revoke the key at the provider; revoke it in that provider's dashboard if needed.

## Troubleshooting and measurement scope

| State | Meaning / next action |
| --- | --- |
| Key rejected | The endpoint returned 401/403 or `isValid: false`; edit the profile and check that service's key |
| Endpoint missing | `/v1/usage` returned 404; confirm the base path and service protocol |
| Unsupported/invalid response | Missing recognized quota/usage fields, invalid JSON, or response larger than 256 KiB |
| Too many requests | The service returned 429; wait before refreshing |
| Network failure | Check the address, connection and TLS; last-good values remain marked as old |
| Unknown amount | A field was absent or invalid; **—** does not mean zero or unlimited |

Provider totals may cover other clients, reset periods, discounts or provider-specific accounting. **API 额度** is independent of Prism's **local Token history and official reference-price estimates**. Their totals need not agree. Additional service adapters require documented endpoint/authentication behavior and separate tests.

## Source and acknowledgement

Protocol/path and response-field reference: [nesszer/Win-CodexBar](https://github.com/nesszer/Win-CodexBar), `rust/src/providers/sub2api/mod.rs` and fixtures, reviewed at commit **76812ee1848f3e2c101b1389733bceaa0a154d47** on **2026-12-17**. Prism implements its own JavaScript adapter, native credential editor and multi-profile UI. The MIT notice is preserved in [LICENSE-WIN-CODEXBAR](https://github.com/dandelion-fen/prism-for-codex/blob/main/LICENSE-WIN-CODEXBAR). See [Acknowledgements](Acknowledgements.md).

The fixed primary-action / selected-state interaction is inspired by [CC Switch](https://github.com/farion1231/cc-switch), reviewed at **94ce2d6971c2e801b3372c57d739dde4ad8dd110**. Prism implements its own controls and does not include CC Switch's account-routing implementation.
