# SHAMBO × Omarchy

**Version:** `1.0.0` (`versionCode 8`)

A thoughtful, offline-first personal launcher inspired by **Omalauncher** (Omarchy tiling aesthetic) and **ZaLauncher** (calm live tiles, paper/glass craft, reading cards, and mindful telemetry), integrating **GymMane** (workout tracking) and **Big Brother × Lumen** (local-first privacy photo gallery & capture handoff) alongside workspaces, Money RM ledger, Unlock Pet, Notification Inbox, Firebase Cloud Sync, and a JSON CLI console.

## Key Features

### Omarchy Shell & Thoughtful Design
- **Single-Source Waybar**: Workspace numbers `1`–`5`, live clock, unread inbox bell, Omaracle voice orb, active Omarchy theme badge, network/battery telemetry, and `OMARCHY` Menu (`Alt+Space`) live once in the top bar—zero duplicate chrome.
- **6 Thoughtful Setups**: *Quiet Paper*, *Night Rice*, *Glass Atelier*, *Risograph*, *Blueprint*, and *Phosphor*—each paired with curated typography, glass softness, adaptive icon tinting, and subtle tilt parallax (respecting `prefers-reduced-motion`).
- **8 Original Fine-Art Wallpapers**: Curated impressionist and modernist plates with optional **time-of-day rotation** (`morning`, `afternoon`, `night`) and the `art` command.
- **E-Ink & Scheduled Grayscale**: Toggle crisp `mono` or warm `paper` e-ink surfaces (`Alt+E` or `eink [on|off]`) manually or on a daily schedule.
- **24 Omarchy & SHAMBO Themes**: Dark and light palettes (*Tokyo Night, Catppuccin Mocha/Latte, Gruvbox Dark, Nord, Rosé Pine, Kanagawa, Everforest, Dracula, One Dark, Solarized Dark/Light, Matte Black, Osaka Jade, Ristretto, Ethereal, Ayu Dark, Flexoki Light, Monochrome*, and more) with live `colors.toml` theme switching.
- **5 Home Faces**: Switch between **Grid**, **Terminal**, **Bauhaus**, **Manga**, and **Search-First Instant Home** (safe built-in math evaluator + instant note capture).
- **23 `.owl` Widgets**: Searchable `.owlstore` featuring **ASCII Sun Arc & Weather** (offline solar arc + optional Open-Meteo fetch), **Essay Reader**, **Field Compass**, **Quiet Meter**, *SysFetch*, *GymMane Weekly Ring*, *Lumen Frame*, *World Clocks*, *Pomodoro Sprint*, and 12+ additional live tiles plus custom `.owl` JSON specs.
- **Local TUI Note Stream**: Type `note <text>`, `todo <text>`, or `idea <text>` in Search home or the console to capture directly into your active workspace.
- **A–Z Quick Jump Rail**: Instant initial-letter filtering inside Apps.
- **One-Thumb Radial Wheel & Gestures**: Swipe left/right between pages `1`–`5`, or trigger the 6-slot radial wheel (`Alt+W` or bottom-left orb).
- **Keyboard Shortcuts**: `Ctrl/Cmd+K` / `Alt+D` (Palette), `Alt+T` (Console), `Alt+E` (E-Ink), `Alt+G` (GymMane), `Alt+L` (Big Brother × Lumen), `Alt+I` (Notification Inbox), `Alt+O` (Omaracle Orb), `Alt+W` (Radial Wheel), `Alt+S` (Appearance), `Alt+Space` (Omarchy Menu), `1`–`5` (Home pages), `Esc` (back/close).

### Automations, Cloud Sync, CLI & Packaging
- **Firebase Cloud Sync**: Optional Google Sign-In cloud sync across devices with resilient long-polling, per-category sync toggles, and calm offline fallback.
- **Smart Mode Automations**: Time-window rules (*Morning Clarity*, *Deep Study*, *Evening Iron*, *Wind Down*) that shift setups and start focus timers automatically when enabled, or run on demand.
- **Encrypted Vault (`.shambo.enc`)**: Zero-knowledge AES-256-GCM + PBKDF2-SHA256 local backup export/import.
- **`shambo` JSON CLI**: Scriptable console subcommands: `shambo battery`, `shambo devices`, `shambo auto`, `shambo notify <title> [body]`, `shambo essay`, and `shambo version` (`1.0.0`, `versionCode 8`).
- **PWA Offline & Android Blueprints**: Installable offline-first PWA (`vite-plugin-pwa`, Web Share Target, shortcuts) plus downloadable `capacitor.config.json`, `MainActivity.java`, `AndroidManifest-home-role.xml`, and `build-android.sh` snippets for native Default Home wrapping.

### GymMane, Big Brother × Lumen & Core Modules
- **GymMane**: Interactive front/back body map, 30-day heatmap, set types (`WU`, `W`, `D`, `F`, `RP`, `T`), plate calculator, rest timer, 50+ exercises, routines, PRs/Epley 1RM, nutrition, and CSV export.
- **Big Brother × Lumen**: Local IndexedDB photo vault with SHA-256 PIN lock, tone/mood filter bar, Grid/Exhibition plaque view, natural-language search, OCR handoff to Money/Workspaces, photo editor, and transparent PNG subject cutout.
- **Money, Workspaces, Unlock Pet & LAbel**: Exact-sen RM ledger, bill splitter, focus recipes, pixel-art companion tied to daily unlock goals, customizable music card, and Notification Inbox with digest/pin/snooze.

## Development
```bash
npm install
npm run dev      # starts on http://localhost:3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # production build
```

See [RELEASE_NOTES.md](./RELEASE_NOTES.md) for the full `v1.0.0 (versionCode 8)` changelog.
