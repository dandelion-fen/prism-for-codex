# Pixel Companions — Little Cat and Clawd

**Available since Prism 0.9.0-alpha.9; current release: alpha.12.** A purple cat and orange Clawd sit above the Codex composer, with independent dragging, head stacking and seasonal decorations. No extra extension, image download or API key is needed.

[![Actual pixel cat and Clawd sitting side by side](../images/windows-live-prism-companions-20261211-preview.webp)](../images/windows-live-prism-companions-20261211.png)

[![Actual pixel cat stacked on Clawd's head](../images/windows-live-prism-companions-stacked-20261211-preview.webp)](../images/windows-live-prism-companions-stacked-20261211.png)

*Owner-supplied live crops, provided on 2026-12-11, showing separate and stacked arrangements with winter decoration. Codex permission, project and model labels describe the captured workspace and are not installation requirements. Gesture and seasonal lifecycle coverage is separately verified in isolated regressions.*

![Stacked companions and winter snow](../images/pixel-companions-winter-stacked.png)

*Implemented alpha.9 renderer in an isolated synthetic Codex preview: the cat sits on Clawd's head above a winter snow ridge. This automated capture is separate from live-client verification.*

## Enable and configure

1. Open the palette button **Prism Local 外观**.
2. In **Appearance / 外观**, find **像素小伙伴**.
3. Keep **显示像素小伙伴** on. **伙伴组合** selects both, just the cat or just Clawd.
4. **伙伴像素大小** changes pixel scale from 2–4 px. **伙伴在输入框上沿的位置** repositions the arrangement and resets the two saved individual positions.
5. **伙伴叠放** selects **并排**, **小喵在小蟹头上** or **小蟹在小喵头上**. This also offers a mouse-free way to stack them.
6. **季节装饰** selects automatic, off, or a specific season. Close settings to see the result. Settings save locally and participate in configuration export/import.

Existing themes, wallpapers, pause settings and the previous group position are retained. Individual positions initialize from that position until either is moved. Turning the feature off hides both immediately.

## Pet, drag, stack and unstack

| Action | Result |
| --- | --- |
| Click a companion, or focus it and press Enter/Space | Happy pose and a pixel heart |
| Drag one horizontally, then release | Move that companion along the rail; the other stays in place where safe |
| Lift one and place its feet near the other companion's head | The target glows; release to stack the held companion on top |
| Drag the lower companion in a stack | Carry both together |
| Drag the upper companion away and release away from the head | Unstack; it returns to the composer rail at the new horizontal position |
| Left/Right with a companion focused | Move it in 5% steps; in a stack, move the base and rider together |
| Home/End with a companion focused | Move toward the corresponding rail edge, with collision avoidance |
| Up with a companion focused | Put it on the other companion's head |
| Down with a companion focused | Separate the pair |
| Pointer cancel, lost capture or window blur during a drag | Cancel the unfinished move and restore the preceding arrangement |

Both stack orders and individual positions survive normal reloads. Placement stays within the visible composer and yields to Prism's toolbar. Narrow composers may reduce the scale or show only the cat; insufficient vertical room temporarily displays them separately. Your preferred stack can return when enough space is available. This supports two companions; it does not promise the upstream multi-species physics system.

Turn **允许抚摸和拖动** off for decorative display. Companions then ignore pointer hits and leave the keyboard tab order. Seasonal snow and particles always pass clicks through to Codex controls.

## Seasonal decorations

**跟随季节** uses the local computer's month, with a Northern Hemisphere mapping. This is a visual calendar choice, not a weather service or geolocation feature. Choose a season manually for another hemisphere or your preferred look.

| Season | Automatic months | Decorations |
| --- | --- | --- |
| Spring / 春 | March–May | Small flowers and drifting pink petals |
| Summer / 夏 | June–August | Green sprouts and soft firefly-like lights |
| Autumn / 秋 | September–November | Warm leaves and drifting leaf particles |
| Winter / 冬 | December–February | Local snowfall above the composer, a snow ridge along its top, snow caps/scarves and a Clawd winter hat |
| Off / 关闭 | Explicit selection | Usual companion artwork without seasonal additions |

The lower companion's winter hat yields to a rider so it does not overlap the stack. Petting hearts remain visible. Decorations are bundled and make no external requests.

## Motion, visibility and recovery

- Typing causes a brief paw reaction; only the input event is observed, never text or keystrokes. Gaze follows the pointer horizontally. Recognized visible working indicators add a small work pose.
- After about 30 idle seconds the companions rest and animation timers stop, including snowfall. Interaction wakes them.
- **轻量动态效果** off or reduced motion leaves static companions and static seasonal decorations. Blur suspends animation.
- Hidden pages, visual pause, missing or clipped composers, and open settings/dialogs temporarily hide companions and decorations.
- Navigation, scroll and resize reattach them to the visible main/new-chat composer. Input, send, attachment and model controls remain available.

If controls are missing, confirm **0.9.0-alpha.16** in the Prism window and usage dialog. Extracting a ZIP does not replace an older running instance. Exit the old Prism through **退出 Prism**, open the new EXE and correct old shortcuts. From alpha.8 onward the confirmed in-app updater retains the installation path. A future Codex layout change can require an adapter update.

## Source and local behavior

Bundled pixel parts/palettes are adapted from [Obsidian Prism by RMvdesi](https://github.com/RMvdesi/obsidian-prism/blob/f7568cea57672d0d51dcee96d4f2e52b4a87601e/dual-mascot-rig.js), retaining GPL-3.0-only attribution and the credited 0DNANCY pixel foundation. Upstream stacking and winter modules informed the behavior. Codex positioning, independent two-actor drag/stack/carry/dismount, persistence, calendar mapping, compact seasonal drawing and animation lifecycle are implemented locally. See **LOCAL_NOTICES.md** for the referenced snapshot.

Companions load no upstream host scripts, read no input values or chat text, and send no API requests. Wallpaper and usage features retain their separately documented behavior.
