<div align="center">

<img width="88" src="public/shambo-mark.png" alt="SHAMBO icon">

# SHAMBO

**A customizable launcher with a command palette, workspaces, and everyday tools — rewritten as a React web application.**

</div>

SHAMBO puts your folders, commands, capture notes, RM money ledger, workspaces, focus timer, and pixel companion in one customizable glassmorphic launcher interface.

## What you can do

- **Home & Apps:** Organize app folders, launch favorites from the dock, reorder or hide Home sections, and browse apps in Icon list, Icon grid, or Text list mode.
- **Command Palette & Console:** Press `Ctrl+K` (or click the search bar) to search apps or run commands like `big brother`, `money`, `split`, `calc`, `workspace`, `recipe`, `focus 25`, `pet`, `deck`, `appearance`, `theme amber`, `battery`, and `help`.
- **Appearance Studio:** Switch between `Prism`, `Nocturne`, `Ember`, and `Terminal` presets, four terminal palettes (`Green`, `Amber`, `Cyan`, `Purple`) plus custom hex accents, five backdrops (including custom image upload), glass controls, five clock styles (`Digital`, `Stacked`, `Analog`, `Seven-segment`, `Minimal`), and typography settings.
- **Control Deck:** View browser-reported device metrics, toggle quick modes, switch workspaces, and interact with widgets placed in the Deck.
- **Big Brother:** Import images, store text/scans in the searchable Capture Library, and use Handoff to parse event dates, times, locations, and RM receipt totals.
- **Money & Bill Splitting:** Track RM income and expenses in sen, set monthly and category budgets, log expenses directly from receipts, and split bills down to the exact sen.
- **Workspaces, Recipes & Briefing:** Group notes, links, and pinned actions by workspace, run one-tap recipes, and run focus timers with due reminders.
- **Unlock Pet:** Interactive 24×24 pixel-art companion (11 species, accessories, scenes, gestures, daily quests, focus coins, and 7-day history chart).
- **Backup & Restore:** Export and import your entire launcher state as a JSON file from **Features → Launcher settings**. All data is stored locally in `localStorage`.

## Local development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Notes on Android-specific features

Because this version runs in the browser, Android-only system integrations were adapted:

- Device app discovery uses a curated launcher catalog matching SHAMBO's built-in tools and cards.
- On-device ML Kit OCR/barcode scanning is replaced with image import plus manual/pasted text review and Handoff parsing.
- Android widget hosting (`AppWidgetHost`) is replaced with native React cards (LAbel music card with Card/Poster/Vinyl/Mini layouts and customizer, Unlock Pet card, ZArchiver utility card).
- System metrics use browser-available Battery, Storage Estimate, Memory, and Network APIs with graceful fallbacks.
- Unlock Pet supports manual unlock and 30-minute break logging in place of Android `UsageStatsManager`.
