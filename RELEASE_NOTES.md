# SHAMBO v1.0.0 Release Notes

**Version:** `1.0.0`  
**Version Code:** `8`  
**Channel:** Stable  

---

## Highlights

### 1. Braille / ASCII Sun Arc & Weather `.owl` Widget
- Added the new **Sun Arc** `.owl` widget to the `.owlstore` (now **23 live widgets** total).
- Offline solar horizon calculation renders a crisp 4-row Braille/ASCII sun arc, sunrise/sunset times, and daylight progress for Kuala Lumpur, Tokyo, London, and New York.
- Optional one-tap **Live weather** refresh powered by Open-Meteo (no API key required) with graceful offline fallback.

### 2. Local TUI Note Stream (`note`, `todo`, `idea`)
- Capture thoughts directly from the **Search** instant home bar or the command console:
  - `note <text>` — saves a quick note to your active workspace.
  - `todo <text>` — creates an action item due today.
  - `idea <text>` — captures an idea tagged for later review.
- Search home shows a live instant-save preview (`Enter ↵`) while disabling math evaluation for note prefixes.

### 3. Everything Included in 1.0.0
- **5 Home Faces**: Grid, Terminal, Bauhaus, Manga, and **Search-First Instant Home** (with safe built-in calculator and instant capture).
- **8 Original Fine-Art Wallpapers**: Impressionist & modernist plates with optional **time-of-day auto-rotation** (`morning`, `afternoon`, `night`).
- **E-Ink & Scheduled Grayscale**: `mono` and `paper` tones, scheduled quiet windows, `Alt+E` shortcut, and `eink [on|off]` command.
- **23 `.owl` Widgets**: Live searchable `.owlstore` spanning *Media*, *Telemetry*, *Focus*, *Reading*, and *Utility* tiles.
- **Live Firebase Cloud Sync**: Long-polling transport resilience, clean offline handling when disconnected, and per-device sync toggles.
- **GymMane & Big Brother × Lumen**: Full workout tracking, body map, PRs, encrypted local photo vault, tone/mood filters, and exhibition plaque view.
- **Android Home Blueprints**: Updated packaging script and manifest snippets configured for `versionName "1.0.0"` / `versionCode 8`.

---

## Stability & Fixes
- Fixed a persistence bug where reloading on the **Search** home face reverted to **Grid** (`HomeFace.SEARCH` added to storage validation).
- Added sanitization for grayscale tone and scheduled grayscale hour bounds (`0–23`).
- Fixed `runCommand` workspace closure dependencies so `note` / `todo` / `idea` always save into the currently active workspace.
- Hardened Firestore connectivity with `experimentalForceLongPolling` and transient offline guards so offline use stays calm and reliable.
- Unified app versioning across `package.json`, `src/lib/version.ts`, `shambo version` CLI output, SysFetch badge, and Android build blueprints (`1.0.0` / `versionCode 8`).
- Updated `.gitignore` to keep build outputs and local `.env` files out of GitHub commits.
