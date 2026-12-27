import { FeaturePage, HomeFace, LauncherApp, LauncherPanel, ThemeProfile } from '../types';
import { appMatches, resolveSavedComponent } from './appsCatalog';
import { nextThemeProfile, THEME_ORDER, THEME_PROFILES } from './theme';

export const FEATURE_KEYWORDS = [
  'guide',
  'big brother',
  'workspace',
  'resume',
  'recipe',
  'run',
  'focus',
  'brief',
  'find',
  'money',
  'tools',
  'settings',
  'split',
  'calc',
  'pet',
  'gym',
  'workout',
  'lumen',
  'photos',
  'widgets',
  'store',
  'files',
  'inbox',
  'notifications',
];

const COMMAND_LIST: { keyword: string; usage: string; description: string }[] = [
  { keyword: 'help', usage: 'help', description: 'Show commands' },
  { keyword: 'home', usage: 'home', description: 'Open home panel' },
  { keyword: 'apps', usage: 'apps', description: 'Open app index' },
  { keyword: 'features', usage: 'features', description: 'Open SHAMBO features' },
  { keyword: 'system', usage: 'system', description: 'Open system panel' },
  { keyword: 'open', usage: 'open <app>', description: 'Launch an app by name, package, or component' },
  { keyword: 'search', usage: 'search <app>', description: 'Search applications' },
  { keyword: 'battery', usage: 'battery', description: 'Show battery information' },
  { keyword: 'theme', usage: 'theme <name|next>', description: 'Switch Omarchy/SHAMBO theme' },
  { keyword: 'face', usage: 'face <grid|search|terminal|bauhaus|manga>', description: 'Switch Home face layout' },
  { keyword: 'page', usage: 'page <1-9>', description: 'Jump to Home grid page' },
  { keyword: 'appearance', usage: 'appearance', description: 'Customize themes, faces & glass' },
  { keyword: 'deck', usage: 'deck', description: 'Open Control Deck' },
  { keyword: 'history', usage: 'history', description: 'Show previous commands' },
  { keyword: 'clear', usage: 'clear', description: 'Clear console' },
];

export type ParsedFeatureRequest =
  | { kind: 'big_brother'; section: '' | 'scan' | 'library'; query: string }
  | { kind: 'workspaces'; name: string; resume: boolean }
  | { kind: 'recipes'; name: string; run: boolean }
  | { kind: 'focus'; minutes: number }
  | { kind: 'find'; query: string }
  | { kind: 'guide' }
  | { kind: 'brief' }
  | { kind: 'money' }
  | { kind: 'tools' }
  | { kind: 'settings' }
  | { kind: 'split' }
  | { kind: 'calc' }
  | { kind: 'pet' }
  | { kind: 'gym'; tab?: 'train' | 'bodymap' | 'exercises' | 'routines' | 'progress' | 'nutrition' }
  | { kind: 'lumen'; tab?: 'photos' | 'capture' | 'scan' | 'search' | 'people' | 'albums' | 'library' | 'vault' }
  | { kind: 'widgets_store' }
  | { kind: 'files' }
  | { kind: 'inbox' }
  | { kind: 'invalid'; usage: string };

export function parseCommand(input: string): { keyword: string; argument: string } {
  const trimmed = input.trim();
  if (!trimmed) return { keyword: '', argument: '' };
  const match = trimmed.match(/^(\S+)(?:\s+([\s\S]*))?$/);
  const keyword = (match?.[1] ?? '').toLowerCase();
  const argument = (match?.[2] ?? '').trim();
  if (keyword === 'big') {
    const tail = argument.match(/^(\S+)(?:\s+([\s\S]*))?$/);
    if ((tail?.[1] ?? '').toLowerCase() === 'brother') {
      return { keyword: 'big brother', argument: (tail?.[2] ?? '').trim() };
    }
  }
  return { keyword, argument };
}

export function parseFeatureRequest(keyword: string, argument: string): ParsedFeatureRequest | null {
  switch (keyword) {
    case 'guide':
      return !argument ? { kind: 'guide' } : { kind: 'invalid', usage: 'guide' };
    case 'big brother': {
      if (!argument) return { kind: 'big_brother', section: '', query: '' };
      if (argument.toLowerCase() === 'scan') return { kind: 'big_brother', section: 'scan', query: '' };
      if (argument.toLowerCase() === 'library' || argument.toLowerCase() === 'find') {
        return { kind: 'big_brother', section: 'library', query: '' };
      }
      if (argument.toLowerCase().startsWith('find ')) {
        return { kind: 'big_brother', section: 'library', query: argument.slice(5).trim() };
      }
      return { kind: 'invalid', usage: 'big brother [scan|library|find <term>]' };
    }
    case 'workspace':
      return { kind: 'workspaces', name: argument, resume: false };
    case 'resume':
      return { kind: 'workspaces', name: argument, resume: true };
    case 'recipe':
      return { kind: 'recipes', name: argument, run: false };
    case 'run':
      return argument ? { kind: 'recipes', name: argument, run: true } : { kind: 'invalid', usage: 'run <recipe>' };
    case 'focus': {
      const minutes = !argument ? 25 : /^\d+$/.test(argument) ? parseInt(argument, 10) : 0;
      return minutes >= 1 && minutes <= 180
        ? { kind: 'focus', minutes }
        : { kind: 'invalid', usage: 'focus <1–180 minutes>' };
    }
    case 'brief':
      return !argument ? { kind: 'brief' } : { kind: 'invalid', usage: 'brief' };
    case 'money':
      return !argument ? { kind: 'money' } : { kind: 'invalid', usage: 'money' };
    case 'tools':
      return !argument ? { kind: 'tools' } : { kind: 'invalid', usage: 'tools' };
    case 'settings':
      return !argument ? { kind: 'settings' } : { kind: 'invalid', usage: 'settings' };
    case 'split':
      return !argument ? { kind: 'split' } : { kind: 'invalid', usage: 'split' };
    case 'calc':
      return !argument ? { kind: 'calc' } : { kind: 'invalid', usage: 'calc' };
    case 'find':
      return argument ? { kind: 'find', query: argument } : { kind: 'invalid', usage: 'find <term>' };
    case 'pet':
      return !argument ? { kind: 'pet' } : { kind: 'invalid', usage: 'pet' };
    case 'gym':
    case 'workout': {
      const lower = argument.toLowerCase();
      if (!lower) return { kind: 'gym' };
      const validTabs = ['train', 'bodymap', 'exercises', 'routines', 'progress', 'nutrition'] as const;
      const found = validTabs.find((t) => t === lower);
      return found ? { kind: 'gym', tab: found } : { kind: 'invalid', usage: 'gym [train|bodymap|exercises|routines|progress|nutrition]' };
    }
    case 'lumen':
    case 'photos':
    case 'gallery': {
      const lower = argument.toLowerCase();
      if (!lower) return { kind: 'lumen' };
      const validTabs = ['photos', 'capture', 'scan', 'search', 'people', 'albums', 'library', 'vault'] as const;
      const found = validTabs.find((t) => t === lower);
      return found ? { kind: 'lumen', tab: found } : { kind: 'invalid', usage: 'lumen [photos|capture|scan|search|people|albums|library|vault]' };
    }
    case 'widgets':
    case 'store':
      return !argument ? { kind: 'widgets_store' } : { kind: 'invalid', usage: 'widgets' };
    case 'files':
      return !argument ? { kind: 'files' } : { kind: 'invalid', usage: 'files' };
    case 'inbox':
    case 'notifications':
      return !argument ? { kind: 'inbox' } : { kind: 'invalid', usage: 'inbox' };
    default:
      return null;
  }
}

export type TerminalCommandResult =
  | { type: 'message'; text: string; isError?: boolean }
  | { type: 'navigate'; panel: LauncherPanel }
  | { type: 'search'; query: string }
  | { type: 'launch'; app: LauncherApp }
  | { type: 'theme'; profile: ThemeProfile }
  | { type: 'face'; face: HomeFace }
  | { type: 'page'; page: number }
  | { type: 'appearance' }
  | { type: 'deck' }
  | { type: 'feature'; request: Exclude<ParsedFeatureRequest, { kind: 'invalid' }> }
  | { type: 'battery' }
  | { type: 'clear' };

export function findApps(argument: string, apps: LauncherApp[]): LauncherApp[] {
  const saved = resolveSavedComponent(apps, argument);
  if (saved) return [saved];
  const lower = argument.toLowerCase();
  const exact = apps.filter(
    (a) =>
      a.label.toLowerCase() === lower ||
      a.packageName.toLowerCase() === lower ||
      a.component.toLowerCase() === lower
  );
  if (exact.length > 0) return exact;
  return apps.filter((a) => appMatches(a, argument));
}

export function canRunCommand(input: string): boolean {
  const { keyword, argument } = parseCommand(input);
  if (!keyword) return false;
  const feature = parseFeatureRequest(keyword, argument);
  if (feature) return feature.kind !== 'invalid';
  const cmd = COMMAND_LIST.find((c) => c.keyword === keyword);
  if (!cmd) return false;
  if (keyword === 'open' || keyword === 'search' || keyword === 'face' || keyword === 'page') return argument.length > 0;
  if (keyword === 'theme') return true;
  return argument.length === 0;
}

export function executeCommand(
  input: string,
  apps: LauncherApp[],
  currentTheme: ThemeProfile,
  history: string[]
): TerminalCommandResult {
  const { keyword, argument } = parseCommand(input);
  if (!keyword) return { type: 'message', text: 'EMPTY COMMAND', isError: true };

  const feature = parseFeatureRequest(keyword, argument);
  if (feature) {
    if (feature.kind === 'invalid') {
      return { type: 'message', text: `USAGE: ${feature.usage}`, isError: true };
    }
    return { type: 'feature', request: feature };
  }

  switch (keyword) {
    case 'help': {
      const base = COMMAND_LIST.map((c) => `${c.usage.padEnd(28)} ${c.description}`).join('\n');
      return {
        type: 'message',
        text:
          `AVAILABLE COMMANDS\n\n${base}\n\n` +
          `gym [train|bodymap|progress]   lumen [photos|search|vault]\n` +
          `widgets                        files\n` +
          `big brother [scan|library]     workspace [name]\n` +
          `recipe [name]                  run <recipe>\n` +
          `focus [minutes]                brief\n` +
          `find <term>                    guide\n` +
          `money | split | calc | tools   settings | pet`,
      };
    }
    case 'home':
      return { type: 'navigate', panel: LauncherPanel.HOME };
    case 'apps':
      return { type: 'navigate', panel: LauncherPanel.APPS };
    case 'features':
      return { type: 'navigate', panel: LauncherPanel.FEATURES };
    case 'system':
      return { type: 'navigate', panel: LauncherPanel.SYSTEM };
    case 'open': {
      if (!argument) return { type: 'message', text: 'USAGE: open <application>', isError: true };
      const matches = findApps(argument, apps);
      if (matches.length === 0) {
        return { type: 'message', text: `APPLICATION NOT FOUND: ${argument}`, isError: true };
      }
      if (matches.length === 1) {
        return { type: 'launch', app: matches[0] };
      }
      return {
        type: 'message',
        text:
          'MULTIPLE MATCHES\n' +
          matches
            .slice(0, 5)
            .map((m) => `${m.label} → open ${m.component}`)
            .join('\n'),
      };
    }
    case 'search':
      if (!argument) return { type: 'message', text: 'USAGE: search <application>', isError: true };
      return { type: 'search', query: argument };
    case 'battery':
      return { type: 'battery' };
    case 'face': {
      const lower = argument.toLowerCase();
      const map: Record<string, HomeFace> = {
        grid: HomeFace.GRID,
        search: HomeFace.SEARCH,
        terminal: HomeFace.TERMINAL,
        bauhaus: HomeFace.BAUHAUS,
        manga: HomeFace.MANGA,
      };
      const face = map[lower];
      if (!face) return { type: 'message', text: 'USAGE: face <grid|search|terminal|bauhaus|manga>', isError: true };
      return { type: 'face', face };
    }
    case 'page': {
      const n = /^\d+$/.test(argument) ? parseInt(argument, 10) : 0;
      if (n < 1 || n > 9) return { type: 'message', text: 'USAGE: page <1-9>', isError: true };
      return { type: 'page', page: n - 1 };
    }
    case 'theme': {
      if (!argument || argument.toLowerCase() === 'next') {
        return { type: 'theme', profile: nextThemeProfile(currentTheme) };
      }
      const lower = argument.toLowerCase();
      if (lower === 'phosphor') return { type: 'theme', profile: ThemeProfile.GREEN };
      if (lower === 'mocha') return { type: 'theme', profile: ThemeProfile.CATPPUCCIN_MOCHA };
      if (lower === 'tokyonight') return { type: 'theme', profile: ThemeProfile.TOKYO_NIGHT };
      const found = THEME_ORDER.find(
        (p) =>
          THEME_PROFILES[p].keyword.toLowerCase() === lower ||
          THEME_PROFILES[p].title.toLowerCase().includes(lower)
      );
      if (!found) {
        return {
          type: 'message',
          text: `UNKNOWN THEME: ${argument}\nTry: ${THEME_ORDER.slice(0, 10).map((p) => THEME_PROFILES[p].keyword).join(', ')}`,
          isError: true,
        };
      }
      return { type: 'theme', profile: found };
    }
    case 'appearance':
      return argument ? { type: 'message', text: 'USAGE: appearance', isError: true } : { type: 'appearance' };
    case 'deck':
      return argument ? { type: 'message', text: 'USAGE: deck', isError: true } : { type: 'deck' };
    case 'history':
      return {
        type: 'message',
        text: history.length === 0 ? 'NO COMMAND HISTORY' : history.slice(-12).map((h) => `> ${h}`).join('\n'),
      };
    case 'clear':
      return { type: 'clear' };
    default:
      return { type: 'message', text: `UNKNOWN COMMAND: ${keyword} — type help`, isError: true };
  }
}

export function commandSuggestions(input: string, apps: LauncherApp[]): string[] {
  const trimmed = input.trimStart();
  if (!trimmed) return [];
  const { keyword, argument } = parseCommand(trimmed);
  if (!/\s/.test(trimmed)) {
    const all = [...COMMAND_LIST.map((c) => c.keyword), ...FEATURE_KEYWORDS];
    return Array.from(new Set(all.filter((k) => k.startsWith(keyword)))).slice(0, 8);
  }
  if (keyword === 'big' && 'brother'.startsWith(argument.toLowerCase())) {
    return ['big brother'];
  }
  if (keyword === 'big brother') {
    return ['scan', 'library', 'find']
      .filter((s) => s.startsWith(argument.toLowerCase()))
      .map((s) => `big brother ${s}`);
  }
  if (keyword === 'gym' || keyword === 'workout') {
    return ['train', 'bodymap', 'exercises', 'routines', 'progress', 'nutrition']
      .filter((s) => s.startsWith(argument.toLowerCase()))
      .map((s) => `gym ${s}`);
  }
  if (keyword === 'lumen' || keyword === 'photos') {
    return ['photos', 'capture', 'scan', 'search', 'people', 'albums', 'library', 'vault']
      .filter((s) => s.startsWith(argument.toLowerCase()))
      .map((s) => `lumen ${s}`);
  }
  if (keyword === 'face') {
    return ['grid', 'terminal', 'bauhaus', 'manga']
      .filter((s) => s.startsWith(argument.toLowerCase()))
      .map((s) => `face ${s}`);
  }
  if (keyword === 'theme') {
    return [...THEME_ORDER.map((p) => THEME_PROFILES[p].keyword), 'next']
      .filter((s) => s.startsWith(argument.toLowerCase()))
      .slice(0, 8)
      .map((s) => `theme ${s}`);
  }
  if (keyword === 'open' || keyword === 'search') {
    const out: string[] = [];
    for (const app of apps) {
      if (!appMatches(app, argument)) continue;
      const target = keyword === 'open' && findApps(app.label, apps).length > 1 ? app.component : app.label;
      const line = `${keyword} ${target}`;
      if (!out.includes(line)) out.push(line);
      if (out.length >= 4) break;
    }
    return out;
  }
  return [];
}

export type PaletteAction =
  | { type: 'app'; app: LauncherApp }
  | { type: 'command'; input: string }
  | { type: 'complete'; input: string };

export interface PaletteCommand {
  text: string;
  action: PaletteAction;
}

export interface PaletteResults {
  apps: LauncherApp[];
  commands: PaletteCommand[];
  submit: PaletteAction | null;
  searchesApps: boolean;
}

function matchRank(app: LauncherApp, query: string): number {
  const q = query.toLowerCase();
  const label = app.label.toLowerCase();
  if (label === q || app.packageName.toLowerCase() === q || app.component.toLowerCase() === q) return 0;
  if (label.startsWith(q)) return 1;
  if (label.includes(q)) return 2;
  return 3;
}

function commandAction(text: string): PaletteCommand {
  return {
    text,
    action: canRunCommand(text) ? { type: 'command', input: text } : { type: 'complete', input: `${text} ` },
  };
}

export function paletteSearch(query: string, appsCatalog: LauncherApp[]): PaletteResults {
  const input = query.trimStart();
  if (!input) {
    return {
      apps: [],
      commands: ['gym', 'lumen', 'widgets', 'files', 'big brother', 'money', 'workspace', 'appearance', 'help'].map(
        commandAction
      ),
      submit: null,
      searchesApps: false,
    };
  }
  const trimmed = input.trimEnd();
  const { keyword, argument } = parseCommand(input);
  const isOpenQuery = keyword === 'open' && /\s/.test(input);
  const appQuery = isOpenQuery ? argument : trimmed;
  const apps = appsCatalog
    .filter((a) => appMatches(a, appQuery))
    .sort((a, b) => matchRank(a, appQuery) - matchRank(b, appQuery));
  const runnable = canRunCommand(trimmed);
  const suggestions = isOpenQuery ? [] : commandSuggestions(input, appsCatalog);
  const commands = suggestions.map(commandAction);

  const themeCompletion =
    keyword === 'theme' && argument.length > 0 && commands.length === 1 && commands[0].action.type === 'command'
      ? commands[0].action
      : null;

  let submit: PaletteAction | null = null;
  if (themeCompletion) {
    submit = themeCompletion;
  } else if (runnable) {
    submit = { type: 'command', input: trimmed };
  } else if (appQuery) {
    const byComp = apps.find((a) => a.component === appQuery);
    const exact = apps.filter((a) => matchRank(a, appQuery) === 0);
    if (byComp) submit = { type: 'app', app: byComp };
    else if (exact.length === 1) submit = { type: 'app', app: exact[0] };
    else if (apps.length === 1 && commands.length === 0) submit = { type: 'app', app: apps[0] };
  }

  return {
    apps,
    commands,
    submit,
    searchesApps: !runnable || isOpenQuery,
  };
}

export function featurePageFromRequest(req: Exclude<ParsedFeatureRequest, { kind: 'invalid' }>): FeaturePage {
  switch (req.kind) {
    case 'big_brother':
      return { type: 'big_brother', section: req.section, query: req.query, scanResults: [] };
    case 'workspaces':
      return { type: 'workspaces', query: req.name, resume: req.resume };
    case 'recipes':
      return { type: 'recipes', query: req.name, run: req.run };
    case 'find':
      return { type: 'find', query: req.query };
    case 'guide':
      return { type: 'guide' };
    case 'brief':
    case 'focus':
      return { type: 'brief' };
    case 'money':
      return { type: 'money' };
    case 'tools':
      return { type: 'tools' };
    case 'settings':
      return { type: 'settings' };
    case 'split':
      return { type: 'split' };
    case 'calc':
      return { type: 'calc' };
    case 'pet':
      return { type: 'pet' };
    case 'gym':
      return { type: 'gym', tab: req.tab };
    case 'lumen':
      return { type: 'lumen', tab: req.tab };
    case 'widgets_store':
      return { type: 'widgets_store' };
    case 'files':
      return { type: 'files' };
    case 'inbox':
      return { type: 'inbox' };
  }
}
