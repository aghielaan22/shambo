import { CustomOwlWidgetSpec, LauncherApp } from '../types';

export const OWL_WIDGET_STORE: CustomOwlWidgetSpec[] = [
  {
    id: 'owl-app-outlook',
    name: 'Outlook',
    description: 'One-tap mail & inbox card — launches Microsoft Outlook on your phone',
    author: 'apps',
    category: 'Productivity',
    kind: 'app_card',
    launchPackage: 'com.microsoft.office.outlook',
    webUrl: 'https://outlook.live.com/',
    subtitle: 'Mail & Calendar',
    accent: '#4F9CF9',
  },
  {
    id: 'owl-app-gemini',
    name: 'Gemini',
    description: 'Quick launch card for Google Gemini on your phone or web',
    author: 'apps',
    category: 'Productivity',
    kind: 'app_card',
    launchPackage: 'com.google.android.apps.bard',
    webUrl: 'https://gemini.google.com/',
    subtitle: 'Assistant',
    accent: '#A78BFA',
  },
  {
    id: 'owl-app-maps',
    name: 'Google Maps',
    description: 'One-tap navigation & saved places card — launches Google Maps',
    author: 'apps',
    category: 'Utility',
    kind: 'app_card',
    launchPackage: 'com.google.android.apps.maps',
    webUrl: 'https://maps.google.com/',
    subtitle: 'Directions & places',
    accent: '#4ADE80',
  },
  {
    id: 'owl-app-calendar',
    name: 'Calendar',
    description: 'Quick jump to your schedule & upcoming events',
    author: 'apps',
    category: 'Productivity',
    kind: 'app_card',
    launchPackage: 'com.google.android.calendar',
    webUrl: 'https://calendar.google.com/',
    subtitle: 'Schedule & events',
    accent: '#FB7185',
  },
  {
    id: 'owl-app-spotify',
    name: 'Spotify',
    description: 'One-tap audio card — opens Spotify directly',
    author: 'apps',
    category: 'Media',
    kind: 'app_card',
    launchPackage: 'com.spotify.music',
    webUrl: 'https://open.spotify.com/',
    subtitle: 'Music & podcasts',
    accent: '#22C55E',
  },
  {
    id: 'owl-app-whatsapp',
    name: 'WhatsApp',
    description: 'Quick jump straight into your messages',
    author: 'apps',
    category: 'Utility',
    kind: 'app_card',
    launchPackage: 'com.whatsapp',
    webUrl: 'https://web.whatsapp.com/',
    subtitle: 'Chats & calls',
    accent: '#34D399',
  },
  {
    id: 'owl-app-youtube',
    name: 'YouTube',
    description: 'One-tap video launch card',
    author: 'apps',
    category: 'Media',
    kind: 'app_card',
    launchPackage: 'com.google.android.youtube',
    webUrl: 'https://www.youtube.com/',
    subtitle: 'Videos',
    accent: '#F87171',
  },
  {
    id: 'owl-app-drive',
    name: 'Google Drive',
    description: 'Open cloud documents, folders, and PDFs in one tap',
    author: 'apps',
    category: 'Productivity',
    kind: 'app_card',
    launchPackage: 'com.google.android.apps.docs',
    webUrl: 'https://drive.google.com/',
    subtitle: 'Cloud files',
    accent: '#FBBF24',
  },
  {
    id: 'owl-sysfetch',
    name: 'SysFetch',
    description: 'Omarchy fastfetch-style live system summary block',
    author: 'omalauncher',
    category: 'System',
    kind: 'fetch',
    command: 'system',
  },
  {
    id: 'owl-gym-ring',
    name: 'GymMane Weekly',
    description: 'Weekly workout ring, streak, and quick train button',
    author: 'gymmane',
    category: 'Fitness',
    kind: 'gym_ring',
    command: 'gym',
  },
  {
    id: 'owl-lumen-latest',
    name: 'Lumen Frame',
    description: 'Shows your latest private photo from Lumen gallery',
    author: 'lumen',
    category: 'Photos',
    kind: 'lumen_latest',
    command: 'lumen',
  },
  {
    id: 'owl-worldclock',
    name: 'World Clocks',
    description: 'Clean monospace times for KL, Tokyo, London, and NYC',
    author: 'omalauncher',
    category: 'Utility',
    kind: 'worldclock',
  },
  {
    id: 'owl-pomodoro',
    name: 'Pomodoro Sprint',
    description: 'One-tap 25m / 5m / 45m focus launcher',
    author: 'shambo',
    category: 'Productivity',
    kind: 'pomodoro',
    command: 'brief',
  },
  {
    id: 'owl-notes',
    name: 'Quick Scratchpad',
    description: 'Pinned reminder & workspace next action card',
    author: 'shambo',
    category: 'Productivity',
    kind: 'notes',
    command: 'workspace',
  },
  {
    id: 'owl-quote',
    name: 'Daily Maxim',
    description: 'Calm minimalist desk focus prompt',
    author: 'omalauncher',
    category: 'Utility',
    kind: 'quote',
  },
  {
    id: 'owl-essay',
    name: 'Essay Reader',
    description: 'Calm swipeable reading card for notes & mindful essays (ZaLauncher)',
    author: 'zalauncher',
    category: 'Productivity',
    kind: 'essay',
  },
  {
    id: 'owl-compass',
    name: 'Field Compass',
    description: 'Minimalist heading dial using device orientation or manual drag',
    author: 'zalauncher',
    category: 'Utility',
    kind: 'compass',
  },
  {
    id: 'owl-quiet-meter',
    name: 'Quiet Meter',
    description: 'Screen-time mindfulness gauge synced with Unlock Pet daily goal',
    author: 'zalauncher',
    category: 'Fitness',
    kind: 'quiet_meter',
    command: 'pet',
  },
  {
    id: 'owl-breathe',
    name: 'Box Breathing',
    description: 'Calm 4-4-4-4 breathing pacer ring with live phase guide & round count',
    author: 'shambo',
    category: 'Fitness',
    kind: 'breathe',
  },
  {
    id: 'owl-habit-grid',
    name: 'Habit Matrix',
    description: '7-day daily check-in grid inspired by sprout (r/tui), saved locally',
    author: 'sprout-tui',
    category: 'Productivity',
    kind: 'habit_grid',
  },
  {
    id: 'owl-calc-mini',
    name: 'Quick Calculator',
    description: 'Inline arithmetic evaluator with tap-to-copy result & quick keys',
    author: 'kiss',
    category: 'Utility',
    kind: 'calc_mini',
  },
  {
    id: 'owl-countdown',
    name: 'Day Countdown',
    description: 'Track days remaining until any custom milestone or travel date',
    author: 'glint-tui',
    category: 'Productivity',
    kind: 'countdown',
  },
  {
    id: 'owl-water-log',
    name: 'Hydration Counter',
    description: 'One-tap water cup logger synced live with your GymMane daily log',
    author: 'gymmane',
    category: 'Fitness',
    kind: 'water_log',
    command: 'gym',
  },
  {
    id: 'owl-year-progress',
    name: 'Year in Bars',
    description: 'ASCII block progress gauges for today, this month, and the year (r/unixporn)',
    author: 'unixporn',
    category: 'System',
    kind: 'year_progress',
  },
  {
    id: 'owl-money-pulse',
    name: 'RM Spending Pulse',
    description: 'Live monthly spend, remaining budget, and top category from Money',
    author: 'shambo',
    category: 'Productivity',
    kind: 'money_pulse',
    command: 'money',
  },
  {
    id: 'owl-ascii-clock',
    name: 'CRT Mono Clock',
    description: 'Phosphor-inspired chunky monospace clock with seconds & day progress',
    author: 'phosphor-tui',
    category: 'System',
    kind: 'ascii_clock',
  },
  {
    id: 'owl-mini-calendar',
    name: 'Month Calendar',
    description: 'Clean monthly date grid marking today and days you logged workouts',
    author: 'glint-tui',
    category: 'Utility',
    kind: 'mini_calendar',
    command: 'gym',
  },
  {
    id: 'owl-color-swatch',
    name: 'Palette Swatches',
    description: 'Active Omarchy theme hex tokens with instant tap-to-copy',
    author: 'omarchy',
    category: 'Media',
    kind: 'color_swatch',
    command: 'appearance',
  },
  {
    id: 'owl-shortcut-deck',
    name: 'Quick Jump Deck',
    description: 'Compact 6-tile launch strip for Gym, Lumen, Money, Files, E-Ink & Settings',
    author: 'omalauncher',
    category: 'System',
    kind: 'shortcut_deck',
  },
  {
    id: 'owl-ambient-timer',
    name: 'Lap Stopwatch',
    description: 'Zero-distraction stopwatch with live tenths and lap split history',
    author: 'shambo',
    category: 'Utility',
    kind: 'ambient_timer',
  },
  {
    id: 'owl-sun-arc',
    name: 'ASCII Sun Arc',
    description: 'Braille solar horizon arc with offline sunrise/sunset & optional live weather (Phosphor)',
    author: 'phosphor-tui',
    category: 'Utility',
    kind: 'sun_arc',
  },
];

export function parseCustomOwlJson(raw: string): { spec: CustomOwlWidgetSpec | null; error?: string } {
  try {
    const obj = JSON.parse(raw) as Partial<CustomOwlWidgetSpec>;
    if (!obj || typeof obj !== 'object') return { spec: null, error: 'Widget must be a JSON object.' };
    if (!obj.name || typeof obj.name !== 'string' || !obj.name.trim()) {
      return { spec: null, error: 'Missing required "name" string.' };
    }
    const lines = Array.isArray(obj.customLines)
      ? obj.customLines.map((l) => String(l)).slice(0, 12)
      : ['Custom .owl widget ready.'];
    const spec: CustomOwlWidgetSpec = {
      id: `owl-custom-${Date.now()}`,
      name: obj.name.trim().slice(0, 36),
      description: typeof obj.description === 'string' ? obj.description.slice(0, 120) : 'Custom declarative widget',
      author: 'local',
      category: 'Utility',
      kind: 'custom_text',
      customLines: lines,
      command: typeof obj.command === 'string' ? obj.command.trim() : undefined,
    };
    return { spec };
  } catch {
    return { spec: null, error: 'Invalid JSON syntax.' };
  }
}

export const SAMPLE_OWL_JSON = JSON.stringify(
  {
    name: 'Daily Checklist',
    description: 'My morning tiling desk routine',
    customLines: [
      '01 · Review Briefing & focus sprint',
      '02 · Log workout in GymMane',
      '03 · Capture receipts in Big Brother',
    ],
    command: 'brief',
  },
  null,
  2
);

function classifyAppForWidget(app: LauncherApp): {
  category: CustomOwlWidgetSpec['category'];
  subtitle: string;
  accent: string;
} {
  const hay = `${app.label} ${app.packageName}`.toLowerCase();
  if (/(label|music|spotify|audio|sound|podcast|deezer|tidal|vlc|player|radio|youtube music)/.test(hay)) {
    return { category: 'Media', subtitle: 'Audio & music', accent: '#22C55E' };
  }
  if (/(youtube|netflix|twitch|video|movie|plex|disney|tiktok)/.test(hay)) {
    return { category: 'Media', subtitle: 'Video & streams', accent: '#F87171' };
  }
  if (/(photo|camera|gallery|lumen|instagram|snapseed|lightroom|pinterest)/.test(hay)) {
    return { category: 'Photos', subtitle: 'Photos & camera', accent: '#F472B6' };
  }
  if (/(gym|fit|health|run|strava|workout|step|sleep|calm|meditat)/.test(hay)) {
    return { category: 'Fitness', subtitle: 'Health & fitness', accent: '#34D399' };
  }
  if (/(mail|outlook|gmail|calendar|doc|sheet|drive|notion|note|todo|task|slack|teams|gemini|chatgpt|claude|office|pdf)/.test(hay)) {
    return { category: 'Productivity', subtitle: 'Work & notes', accent: '#60A5FA' };
  }
  if (/(setting|system|file|browser|chrome|brave|firefox|terminal|termux|clock|alarm|calc|bank|pay|wallet|maybank|grab|tng)/.test(hay)) {
    return { category: 'System', subtitle: 'System & tools', accent: '#FBBF24' };
  }
  return { category: 'Utility', subtitle: 'Quick launch', accent: app.accent || '#A78BFA' };
}

export function generateWidgetsFromApps(apps: LauncherApp[]): CustomOwlWidgetSpec[] {
  const existingPkgs = new Set(
    OWL_WIDGET_STORE.map((w) => w.launchPackage?.toLowerCase()).filter(Boolean)
  );
  const seen = new Set<string>();
  const out: CustomOwlWidgetSpec[] = [];

  for (const app of apps) {
    const pkg = app.packageName?.trim();
    if (!pkg) continue;
    const key = pkg.toLowerCase();
    if (seen.has(key) || existingPkgs.has(key)) continue;
    // Skip internal SHAMBO shortcut entries (those already live in Features)
    if (app.command) continue;
    seen.add(key);

    const meta = classifyAppForWidget(app);
    const isLabel = /label/i.test(app.label) || /label/i.test(pkg);
    out.push({
      id: `owl-scan-${pkg.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
      name: app.label,
      description: isLabel
        ? `Custom music launch card generated for ${app.label} on your phone.`
        : `Auto-generated quick launch widget for ${app.label} (${pkg}).`,
      author: 'scanned',
      category: meta.category,
      kind: 'app_card',
      launchPackage: pkg,
      subtitle: isLabel ? 'Music player app' : meta.subtitle,
      accent: isLabel ? '#EC4899' : meta.accent,
    });
  }

  return out;
}
