import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Folder,
  Pin,
  Plus,
  Search,
  Star,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppFolder,
  ConsoleEntry,
  DockStyle,
  FeaturePage,
  FolderEntry,
  HomeSection,
  HomeWidget,
  ItemKind,
  LauncherApp,
  LauncherOverlay,
  LauncherPanel,
  Recipe,
  SavedItem,
  WidgetPlacement,
} from './types';
import { DEFAULT_APPS } from './lib/appsCatalog';
import { executeCommand, featurePageFromRequest } from './lib/commands';
import { todayIsoDate } from './lib/money';
import { syncPetDay } from './lib/pet';
import {
  createDefaultState,
  exportBackupJson,
  loadStoredState,
  saveStoredState,
  ShamboBackup,
} from './lib/storage';
import { DEFAULT_LABEL_STYLE, glassCss, resolveFontFamily, resolvePalette } from './lib/theme';
import { BackdropCanvas } from './components/BackdropCanvas';
import { HomeClock } from './components/HomeClock';
import { AppIcon } from './components/AppIcon';
import { TerminalButton, TerminalCard } from './components/TerminalCard';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ConsoleModal } from './components/ConsoleModal';
import { AppearanceStudio } from './components/AppearanceStudio';
import { ControlDeck } from './components/ControlDeck';
import { AppsPanel } from './components/AppsPanel';
import { SystemPanel, useSystemReadings } from './components/SystemPanel';
import { FeaturesPanel } from './components/FeaturesPanel';
import { FolderModal } from './components/FolderModal';
import { LabelMusicCard } from './components/LabelMusicCard';
import { PixelPetCanvas } from './components/PixelPetCanvas';
import { BillSplitScreen, CalculatorScreen, MoneyScreen, ToolsScreen } from './components/features/MoneyScreens';
import { BigBrotherScreen } from './components/features/BigBrotherScreen';
import {
  BriefScreen,
  FindScreen,
  GuideScreen,
  ItemDetailScreen,
  RecipeScreen,
  SettingsScreen,
  WorkspaceScreen,
} from './components/features/WorkspaceScreens';
import { UnlockPetScreen } from './components/features/UnlockPetScreen';

const HOME_COMMANDS: { label: string; cmd: string }[] = [
  { label: 'Big Brother', cmd: 'big brother' },
  { label: 'Workspaces', cmd: 'workspace' },
  { label: 'Recipes', cmd: 'recipe' },
  { label: 'Briefing', cmd: 'brief' },
  { label: 'Tools', cmd: 'tools' },
  { label: 'Money', cmd: 'money' },
  { label: 'Settings', cmd: 'settings' },
  { label: 'Split bill', cmd: 'split' },
  { label: 'Apps', cmd: 'apps' },
  { label: 'Battery', cmd: 'battery' },
  { label: 'Guide', cmd: 'guide' },
  { label: 'Next palette', cmd: 'theme next' },
];

export function App() {
  const [store, setStore] = useState<ShamboBackup>(() => {
    const loaded = loadStoredState();
    return {
      ...loaded,
      petState: syncPetDay(loaded.petState, loaded.petSettings, Date.now(), todayIsoDate()),
    };
  });

  const [panel, setPanel] = useState<LauncherPanel>(LauncherPanel.HOME);
  const [featurePage, setFeaturePage] = useState<FeaturePage | null>(null);
  const [overlay, setOverlay] = useState<LauncherOverlay | null>(null);
  const [editingHome, setEditingHome] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [appQuery, setAppQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [appOptions, setAppOptions] = useState<LauncherApp | null>(null);
  const [folderModal, setFolderModal] = useState<{ folderId?: string | null; pending?: FolderEntry | null } | null>(null);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [removedPin, setRemovedPin] = useState<SavedItem | null>(null);
  const [stackIdx, setStackIdx] = useState(0);

  const readings = useSystemReadings();
  const palette = useMemo(() => resolvePalette(store.appearance), [store.appearance]);

  // Persist to localStorage
  useEffect(() => {
    saveStoredState(store);
  }, [store]);

  // Sync CSS theme variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--shambo-bg', palette.background);
    root.style.setProperty('--shambo-panel', palette.panel);
    root.style.setProperty('--shambo-primary', palette.primary);
    root.style.setProperty('--shambo-secondary', palette.secondary);
    root.style.setProperty('--shambo-text', palette.text);
    root.style.setProperty('--shambo-muted', palette.muted);
    root.style.setProperty('--shambo-line', palette.line);
    root.style.fontFamily = resolveFontFamily(store.appearance.font);
  }, [palette, store.appearance.font]);

  // Timer tick for Today card
  useEffect(() => {
    if (!store.workspaces.timerEndsAt) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [store.workspaces.timerEndsAt]);

  // Global keyboard shortcut: Ctrl/Cmd+K -> Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOverlay((curr) => (curr === LauncherOverlay.PALETTE ? null : LauncherOverlay.PALETTE));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const appendConsole = useCallback((input: string, output: string, isError = false) => {
    setConsoleEntries((prev) => [
      ...prev,
      { id: `ce-${Date.now()}-${Math.random()}`, input, output, isError, timestamp: Date.now() },
    ]);
  }, []);

  const runCommand = useCallback(
    (raw: string, fromConsole = false) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      setCommandHistory((h) => [...h.slice(-49), trimmed]);

      const res = executeCommand(trimmed, DEFAULT_APPS, store.appearance.palette, commandHistory);
      switch (res.type) {
        case 'clear':
          setConsoleEntries([]);
          return;
        case 'message':
          appendConsole(trimmed, res.text, res.isError);
          if (!fromConsole) setOverlay(LauncherOverlay.CONSOLE);
          return;
        case 'battery':
          appendConsole(trimmed, `Battery: ${readings.batteryText} (${readings.batteryDetail})`);
          if (!fromConsole) setOverlay(LauncherOverlay.CONSOLE);
          return;
        case 'navigate':
          setFeaturePage(null);
          setOverlay(null);
          setPanel(res.panel);
          if (fromConsole) appendConsole(trimmed, `Opened ${res.panel.toLowerCase()}.`);
          return;
        case 'search':
          setFeaturePage(null);
          setOverlay(null);
          setPanel(LauncherPanel.APPS);
          setAppQuery(res.query);
          if (fromConsole) appendConsole(trimmed, `Searching apps for “${res.query}”.`);
          return;
        case 'theme':
          setStore((s) => ({ ...s, appearance: { ...s.appearance, palette: res.profile } }));
          flashNotice(`Switched palette to ${res.profile.toLowerCase()}.`);
          if (fromConsole) appendConsole(trimmed, `Theme changed to ${res.profile}.`);
          return;
        case 'appearance':
          setOverlay(LauncherOverlay.APPEARANCE);
          return;
        case 'deck':
          setOverlay(LauncherOverlay.DECK);
          return;
        case 'launch':
          setOverlay(null);
          if (res.app.command) {
            runCommand(res.app.command, false);
          } else {
            flashNotice(`Launched ${res.app.label}.`);
          }
          if (fromConsole) appendConsole(trimmed, `Launched ${res.app.label}.`);
          return;
        case 'feature': {
          if (res.request.kind === 'focus') {
            const ends = Date.now() + res.request.minutes * 60_000;
            setStore((s) => ({ ...s, workspaces: { ...s.workspaces, timerEndsAt: ends } }));
            flashNotice(`Started ${res.request.minutes}-minute focus timer.`);
          }
          if (res.request.kind === 'recipes' && res.request.run) {
            const rec = store.workspaces.recipes.find((r) =>
              r.name.toLowerCase().includes(res.request.kind === 'recipes' ? res.request.name.toLowerCase() : '')
            );
            if (rec) {
              applyRecipe(rec);
              return;
            }
          }
          setOverlay(null);
          setFeaturePage(featurePageFromRequest(res.request));
          if (fromConsole) appendConsole(trimmed, `Opened ${res.request.kind.replace('_', ' ')}.`);
          return;
        }
      }
    },
    [appendConsole, commandHistory, flashNotice, readings.batteryDetail, readings.batteryText, store.appearance.palette, store.workspaces.recipes]
  );

  const launchApp = useCallback(
    (app: LauncherApp) => {
      if (app.command) runCommand(app.command, false);
      else flashNotice(`Opened ${app.label}.`);
    },
    [flashNotice, runCommand]
  );

  const applyRecipe = (recipe: Recipe) => {
    setStore((s) => {
      const ws = { ...s.workspaces };
      if (recipe.workspaceId) {
        ws.activeId = recipe.workspaceId;
        if (recipe.next) {
          ws.spaces = ws.spaces.map((sp) => (sp.id === recipe.workspaceId ? { ...sp, next: recipe.next } : sp));
        }
      }
      if (recipe.minutes > 0) {
        ws.timerEndsAt = Date.now() + recipe.minutes * 60_000;
      }
      return { ...s, workspaces: ws };
    });
    setFeaturePage({ type: 'brief' });
    flashNotice(`Ran recipe “${recipe.name}”.`);
  };

  const pinAction = (title: string, command: string) => {
    const exists = store.workspaces.items.some(
      (i) => i.kind === ItemKind.ACTION && i.body.toLowerCase() === command.toLowerCase()
    );
    if (exists) {
      flashNotice(`“${title}” is already pinned.`);
      return;
    }
    const item: SavedItem = {
      id: `pin-${Date.now()}`,
      kind: ItemKind.ACTION,
      title,
      body: command,
      category: 'Action',
      workspaceId: '',
      suggestion: '',
      dueOn: '',
      createdAt: Date.now(),
      tags: [],
      suggestedTags: [],
      sourceItemId: '',
    };
    setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
    flashNotice(`Pinned “${title}” to Home.`);
  };

  const unpinItem = (item: SavedItem) => {
    setRemovedPin(item);
    setStore((s) => ({
      ...s,
      workspaces: { ...s.workspaces, items: s.workspaces.items.filter((i) => i.id !== item.id) },
    }));
  };

  const restorePin = () => {
    if (!removedPin) return;
    const item = removedPin;
    setRemovedPin(null);
    setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
  };

  const toggleDockFavorite = (app: LauncherApp) => {
    setStore((s) => {
      const exists = s.dockFavorites.includes(app.component);
      const next = exists
        ? s.dockFavorites.filter((c) => c !== app.component)
        : [...s.dockFavorites.slice(0, 5), app.component];
      return { ...s, dockFavorites: next };
    });
    flashNotice(
      store.dockFavorites.includes(app.component)
        ? `Removed ${app.label} from dock.`
        : `Added ${app.label} to dock.`
    );
  };

  const addHomeWidget = (kind: 'label' | 'zarchiver' | 'pet') => {
    const id = `w-${kind}-${Date.now()}`;
    const widget: HomeWidget =
      kind === 'label'
        ? { id, kind: 'label', label: 'LAbel', style: { ...DEFAULT_LABEL_STYLE } }
        : kind === 'pet'
        ? { id, kind: 'pet', label: 'Unlock Pet' }
        : { id, kind: 'zarchiver', label: 'ZArchiver' };
    setStore((s) => ({
      ...s,
      widgets: {
        widgets: [...s.widgets.widgets, widget],
        placements: { ...s.widgets.placements, [id]: 'Home' },
      },
    }));
    setPickerOpen(false);
    flashNotice(`Added ${widget.label} card to Home.`);
  };

  const moveWidgetPlacement = (widgetId: string, target: WidgetPlacement) => {
    setStore((s) => ({
      ...s,
      widgets: {
        ...s.widgets,
        placements: { ...s.widgets.placements, [widgetId]: target },
      },
    }));
    flashNotice(`Moved widget to ${target}.`);
  };

  const removeWidget = (widgetId: string) => {
    setStore((s) => {
      const nextPlacements = { ...s.widgets.placements };
      delete nextPlacements[widgetId];
      return {
        ...s,
        widgets: {
          widgets: s.widgets.widgets.filter((w) => w.id !== widgetId),
          placements: nextPlacements,
        },
      };
    });
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ShamboBackup;
        if (!parsed.appearance || !parsed.workspaces) throw new Error('Invalid format');
        setStore(parsed);
        flashNotice('Backup restored successfully.');
      } catch {
        flashNotice('Could not restore backup file.');
      }
    };
    reader.readAsText(file);
  };

  const favorites = useMemo(
    () =>
      store.dockFavorites
        .map((comp) => DEFAULT_APPS.find((a) => a.component === comp))
        .filter((a): a is LauncherApp => Boolean(a)),
    [store.dockFavorites]
  );

  const activeWorkspace = store.workspaces.spaces.find((s) => s.id === store.workspaces.activeId) ?? null;
  const homePins = store.workspaces.items.filter(
    (it) => it.kind === ItemKind.ACTION && (!it.workspaceId || it.workspaceId === activeWorkspace?.id)
  );
  const dueReminders = store.workspaces.items.filter(
    (it) => it.dueOn && it.dueOn <= todayIsoDate() && (!it.workspaceId || it.workspaceId === activeWorkspace?.id)
  );
  const homeWidgets = store.widgets.widgets.filter((w) => store.widgets.placements[w.id] === 'Home' || !store.widgets.placements[w.id]);

  const dockEl = (
    <div
      className={`mx-auto flex w-full flex-col gap-2 ${
        store.appearance.dock === DockStyle.FULL
          ? 'max-w-none'
          : store.appearance.dock === DockStyle.COMPACT
          ? 'max-w-sm'
          : 'max-w-4xl'
      }`}
    >
      {panel === LauncherPanel.HOME && !editingHome && favorites.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {favorites.map((app) => (
            <button
              key={app.component}
              type="button"
              onClick={() => launchApp(app)}
              style={{
                borderColor: palette.line,
                backgroundColor: `${palette.panel}B8`,
                color: palette.text,
              }}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-medium backdrop-blur-md transition-colors hover:border-[var(--shambo-primary)]"
            >
              <AppIcon iconKey={app.iconKey} accent={app.accent} size={14} className="!h-6 !w-6 !rounded-lg" />
              <span className="whitespace-nowrap">{app.label}</span>
            </button>
          ))}
        </div>
      )}

      <div
        style={{
          ...glassCss(palette, store.appearance, { minimumOpacity: 0.56 }),
          padding: '6px 8px',
        }}
        className="flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setOverlay(LauncherOverlay.PALETTE)}
          style={{
            borderColor: palette.line,
            backgroundColor: `${palette.background}7A`,
            color: palette.text,
          }}
          className="flex min-h-[46px] flex-1 cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 text-left text-sm transition-colors hover:border-[var(--shambo-primary)]"
        >
          <span className="text-base font-bold" style={{ color: palette.primary }}>
            ›
          </span>
          <span className="truncate opacity-90">
            {store.appearance.dock === DockStyle.COMPACT ? 'Search' : 'Search apps or commands'}
          </span>
          <span className="ml-auto hidden text-[11px] opacity-55 sm:inline">Ctrl+K</span>
        </button>
        <TerminalButton
          palette={palette}
          className="min-h-[46px]"
          style={{ color: palette.primary }}
          onClick={() => setOverlay(LauncherOverlay.CONSOLE)}
        >
          <Terminal size={15} />
          Console
        </TerminalButton>
      </div>
    </div>
  );

  // Full-screen overlays
  if (overlay === LauncherOverlay.APPEARANCE) {
    return (
      <div className="relative min-h-screen">
        <BackdropCanvas appearance={store.appearance} palette={palette} />
        <AppearanceStudio
          appearance={store.appearance}
          palette={palette}
          onChange={(appearance) => setStore((s) => ({ ...s, appearance }))}
          onClose={() => setOverlay(null)}
        />
      </div>
    );
  }

  if (overlay === LauncherOverlay.DECK) {
    return (
      <div className="relative min-h-screen">
        <BackdropCanvas appearance={store.appearance} palette={palette} />
        <ControlDeck
          appearance={store.appearance}
          palette={palette}
          workspaces={store.workspaces}
          widgets={store.widgets}
          batteryText={readings.batteryText}
          networkText={readings.networkText}
          onClose={() => setOverlay(null)}
          onCommand={(cmd) => runCommand(cmd, false)}
          onActivateWorkspace={(id) =>
            setStore((s) => ({ ...s, workspaces: { ...s.workspaces, activeId: id } }))
          }
          onMoveWidget={(wid, target) => moveWidgetPlacement(wid, target)}
        />
      </div>
    );
  }

  const featureTitle = (() => {
    if (!featurePage) return '';
    switch (featurePage.type) {
      case 'big_brother': return 'Big Brother';
      case 'workspaces': return 'Workspaces';
      case 'recipes': return 'Recipes';
      case 'brief': return 'Briefing and focus';
      case 'find': return 'Saved items';
      case 'guide': return 'Guide';
      case 'money': return 'Money';
      case 'tools': return 'Tools';
      case 'settings': return 'Launcher settings';
      case 'split': return 'Split bill';
      case 'calc': return 'Calculator';
      case 'pet': return 'Unlock Pet';
      case 'item': return 'Item';
    }
  })();

  const renderHomeSection = (section: HomeSection) => {
    switch (section) {
      case HomeSection.CLOCK:
        return <HomeClock key={section} appearance={store.appearance} palette={palette} />;

      case HomeSection.FOLDERS:
        return (
          <TerminalCard
            key={section}
            title="Folders"
            appearance={store.appearance}
            palette={palette}
            action={
              editingHome && (
                <button
                  type="button"
                  onClick={() => setFolderModal({})}
                  className="cursor-pointer text-xs font-semibold"
                  style={{ color: palette.secondary }}
                >
                  Manage folders
                </button>
              )
            }
          >
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {store.folders.map((folder: AppFolder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setFolderModal({ folderId: folder.id })}
                  style={{
                    borderColor: palette.line,
                    backgroundColor: `${palette.background}66`,
                    color: palette.text,
                  }}
                  className="flex min-h-[54px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-left transition-colors hover:border-[var(--shambo-primary)]"
                >
                  <Folder size={17} style={{ color: palette.primary }} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{folder.name}</div>
                    <div className="text-[11px]" style={{ color: palette.muted }}>
                      {folder.entries.length} {folder.entries.length === 1 ? 'item' : 'items'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </TerminalCard>
        );

      case HomeSection.READINGS:
        return (
          <TerminalCard key={section} title="System readings" appearance={store.appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <div style={{ color: palette.muted }}>Battery</div>
                <div className="mt-0.5 font-semibold tabular-nums" style={{ color: palette.text }}>
                  {readings.batteryText}
                </div>
              </div>
              <div>
                <div style={{ color: palette.muted }}>Network</div>
                <div className="mt-0.5 font-semibold" style={{ color: palette.text }}>
                  {readings.networkText}
                </div>
              </div>
              <div>
                <div style={{ color: palette.muted }}>Storage</div>
                <div className="mt-0.5 font-semibold tabular-nums" style={{ color: palette.text }}>
                  {readings.storageText}
                </div>
              </div>
            </div>
          </TerminalCard>
        );

      case HomeSection.RESUME: {
        const timerEnds = store.workspaces.timerEndsAt;
        const remainingSec = timerEnds > 0 ? Math.max(0, Math.ceil((timerEnds - nowTick) / 1000)) : 0;
        if (!activeWorkspace && dueReminders.length === 0 && timerEnds <= 0) return null;
        return (
          <TerminalCard key={section} title="Today" appearance={store.appearance} palette={palette}>
            {activeWorkspace && (
              <div className="flex flex-col gap-1.5">
                <div className="text-sm font-semibold" style={{ color: palette.text }}>
                  {activeWorkspace.name}
                </div>
                {activeWorkspace.next && (
                  <div className="text-xs" style={{ color: palette.muted }}>
                    {activeWorkspace.next}
                  </div>
                )}
                <div className="pt-1">
                  <TerminalButton
                    palette={palette}
                    onClick={() => {
                      const nextItem = store.workspaces.items.find(
                        (i) => i.id === activeWorkspace.nextItemId && i.workspaceId === activeWorkspace.id
                      );
                      if (nextItem) setFeaturePage({ type: 'item', id: nextItem.id });
                      else setFeaturePage({ type: 'workspaces', query: '' });
                    }}
                  >
                    {activeWorkspace.nextItemId ? 'Open next item' : 'Resume workspace'}
                  </TerminalButton>
                </div>
              </div>
            )}
            {timerEnds > 0 && (
              <button
                type="button"
                onClick={() => setFeaturePage({ type: 'brief' })}
                className="cursor-pointer text-left text-xs font-semibold tabular-nums hover:underline"
                style={{ color: palette.primary }}
              >
                {remainingSec > 0
                  ? `Focus timer · ${Math.floor(remainingSec / 60)}:${String(remainingSec % 60).padStart(2, '0')}`
                  : 'Focus timer finished'}
              </button>
            )}
            {dueReminders.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t pt-2.5" style={{ borderColor: palette.line }}>
                <span className="text-xs font-medium" style={{ color: palette.muted }}>
                  Due reminders
                </span>
                {dueReminders.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFeaturePage({ type: 'item', id: item.id })}
                    style={{ borderColor: palette.line, backgroundColor: `${palette.background}55`, color: palette.text }}
                    className="min-h-[38px] cursor-pointer rounded-lg border px-3 text-left text-xs font-medium hover:border-[var(--shambo-primary)]"
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            )}
          </TerminalCard>
        );
      }

      case HomeSection.PINS:
        if (homePins.length === 0 && !removedPin) return null;
        return (
          <TerminalCard key={section} title="Pinned actions" appearance={store.appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-2">
              {homePins.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center gap-1.5">
                  <TerminalButton palette={palette} className="flex-1 justify-start" onClick={() => runCommand(item.body)}>
                    <Pin size={13} style={{ color: palette.primary }} />
                    <span className="truncate">{item.title}</span>
                  </TerminalButton>
                  <button
                    type="button"
                    onClick={() => unpinItem(item)}
                    aria-label={`Unpin ${item.title}`}
                    className="inline-flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-xs hover:bg-white/10"
                    style={{ color: palette.muted }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            {removedPin && (
              <div className="flex items-center justify-between text-xs pt-1" style={{ color: palette.secondary }}>
                <span>Unpinned {removedPin.title}</span>
                <button type="button" onClick={restorePin} className="cursor-pointer font-semibold underline">
                  Undo
                </button>
              </div>
            )}
          </TerminalCard>
        );

      case HomeSection.WIDGETS: {
        if (homeWidgets.length === 0 && !editingHome) return null;
        const safeIdx = homeWidgets.length > 0 ? stackIdx % homeWidgets.length : 0;
        const showStack = !editingHome && homeWidgets.length > 1;
        const visible = showStack ? [homeWidgets[safeIdx]] : homeWidgets;
        return (
          <TerminalCard
            key={section}
            title={showStack ? `Widgets · ${safeIdx + 1}/${homeWidgets.length}` : 'Widgets'}
            appearance={store.appearance}
            palette={palette}
            action={
              showStack ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setStackIdx((i) => (i - 1 + homeWidgets.length) % homeWidgets.length)}
                    aria-label="Previous widget card"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-white/10"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStackIdx((i) => (i + 1) % homeWidgets.length)}
                    aria-label="Next widget card"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-white/10"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              ) : undefined
            }
          >
            {visible.length === 0 ? (
              <div className="text-xs" style={{ color: palette.muted }}>
                No widgets on Home. Tap Add widget to add LAbel, Unlock Pet, or ZArchiver.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {visible.map((w) => (
                  <div key={w.id} className="flex flex-col gap-2">
                    {w.kind === 'label' ? (
                      <LabelMusicCard
                        appearance={store.appearance}
                        palette={palette}
                        styleConfig={w.style}
                        editing={editingHome}
                        onUpdateStyle={(style) =>
                          setStore((s) => ({
                            ...s,
                            widgets: {
                              ...s.widgets,
                              widgets: s.widgets.widgets.map((item) =>
                                item.id === w.id && item.kind === 'label' ? { ...item, style } : item
                              ),
                            },
                          }))
                        }
                      />
                    ) : w.kind === 'pet' ? (
                      <div
                        style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                        className="flex items-center justify-between gap-4 rounded-xl border p-3.5"
                      >
                        <div className="flex items-center gap-3.5">
                          <PixelPetCanvas
                            species={store.petSettings.pixelSpecies}
                            mood={store.petState.mood}
                            colorOption={store.petSettings.petColor}
                            accessory={store.petSettings.petAccessory}
                            scene={store.petSettings.petScene}
                            palette={palette}
                            size={64}
                            onClick={() => setFeaturePage({ type: 'pet' })}
                          />
                          <div>
                            <div className="text-sm font-semibold" style={{ color: palette.primary }}>
                              {store.petSettings.petName}
                            </div>
                            <div className="text-xs tabular-nums" style={{ color: palette.muted }}>
                              HP {store.petState.health}/100 · {store.petState.unlocksToday}/{store.petSettings.dailyUnlockGoal} unlocks
                            </div>
                          </div>
                        </div>
                        <TerminalButton palette={palette} onClick={() => setFeaturePage({ type: 'pet' })}>
                          Open
                        </TerminalButton>
                      </div>
                    ) : (
                      <div
                        style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                        className="flex items-center justify-between gap-3 rounded-xl border p-4"
                      >
                        <div>
                          <div className="text-sm font-semibold" style={{ color: palette.primary }}>
                            {w.label}
                          </div>
                          <div className="text-xs" style={{ color: palette.muted }}>
                            Backup and archive tools available in Settings.
                          </div>
                        </div>
                        <TerminalButton palette={palette} onClick={() => setFeaturePage({ type: 'settings' })}>
                          Backup
                        </TerminalButton>
                      </div>
                    )}
                    {editingHome && (
                      <div className="flex flex-wrap gap-2">
                        <TerminalButton palette={palette} onClick={() => moveWidgetPlacement(w.id, 'Deck')}>
                          Move to Deck
                        </TerminalButton>
                        <TerminalButton palette={palette} variant="danger" onClick={() => removeWidget(w.id)}>
                          <Trash2 size={13} />
                          Remove
                        </TerminalButton>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TerminalCard>
        );
      }

      case HomeSection.COMMANDS:
        return (
          <TerminalCard key={section} title="Quick commands" appearance={store.appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {HOME_COMMANDS.map((c) => (
                <TerminalButton
                  key={c.cmd}
                  palette={palette}
                  className="min-h-[44px] w-full"
                  onClick={() => runCommand(c.cmd)}
                >
                  {c.label}
                </TerminalButton>
              ))}
            </div>
          </TerminalCard>
        );
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <BackdropCanvas appearance={store.appearance} palette={palette} />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-3 pb-8 sm:px-6">
        {/* Header (Top Bar Contract) */}
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 min-h-[48px]">
            <div className="flex items-center gap-2.5 shrink-0">
              {store.appearance.showBrand && (
                <button
                  type="button"
                  onClick={() => {
                    setFeaturePage(null);
                    setPanel(LauncherPanel.HOME);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2.5"
                >
                  <img
                    src="/shambo-mark.png"
                    alt=""
                    className="h-7 w-7 rounded-md"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <span
                    className="whitespace-nowrap text-base font-bold tracking-[0.12em]"
                    style={{ color: palette.text }}
                  >
                    SHAMBO
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => setOverlay(LauncherOverlay.DECK)}
                className="cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors hover:bg-white/10"
                style={{ color: palette.primary }}
              >
                Deck
              </button>
              <button
                type="button"
                onClick={() => setOverlay(LauncherOverlay.APPEARANCE)}
                className="cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors hover:bg-white/10"
                style={{ color: palette.secondary }}
              >
                Appearance
              </button>
            </div>
          </div>

          {!featurePage && (
            <nav
              aria-label="Launcher panels"
              style={{
                ...glassCss(palette, store.appearance, { elevationMultiplier: 0.35 }),
              }}
              className="grid grid-cols-4 gap-1 p-1"
            >
              {[
                { id: LauncherPanel.HOME, label: 'Home' },
                { id: LauncherPanel.APPS, label: 'Apps' },
                { id: LauncherPanel.FEATURES, label: 'Features' },
                { id: LauncherPanel.SYSTEM, label: 'System' },
              ].map((t) => {
                const active = panel === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setEditingHome(false);
                      setPanel(t.id);
                    }}
                    style={{
                      backgroundColor: active ? `${palette.primary}22` : 'transparent',
                      color: active ? palette.primary : palette.text,
                    }}
                    className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-lg text-xs font-semibold transition-colors hover:bg-white/5"
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>
          )}
        </header>

        {/* Top Dock */}
        {!featurePage && store.appearance.dockOnTop && dockEl}

        {/* Notice banner */}
        {notice && (
          <div
            style={{
              borderColor: `${palette.primary}55`,
              backgroundColor: `${palette.panel}E6`,
              color: palette.secondary,
            }}
            className="flex items-center justify-between rounded-xl border px-4 py-2 text-xs font-medium backdrop-blur-md"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
              className="cursor-pointer opacity-70 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Feature Sub-screen OR Main Panel */}
        <main className="flex flex-1 flex-col gap-4">
          {featurePage ? (
            <>
              <div
                style={glassCss(palette, store.appearance, { minimumOpacity: 0.65 })}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (featurePage.type === 'item' && featurePage.back) setFeaturePage(featurePage.back);
                      else setFeaturePage(null);
                    }}
                    aria-label="Back"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
                    style={{ color: palette.primary }}
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <h1 className="truncate text-base font-bold" style={{ color: palette.text }}>
                    {featureTitle}
                  </h1>
                </div>
                <TerminalButton palette={palette} variant="ghost" onClick={() => setFeaturePage(null)}>
                  Home
                </TerminalButton>
              </div>

              {featurePage.type === 'big_brother' && (
                <BigBrotherScreen
                  appearance={store.appearance}
                  palette={palette}
                  section={featurePage.section}
                  initialQuery={featurePage.query}
                  scanResults={featurePage.scanResults}
                  items={store.workspaces.items}
                  activeWorkspaceId={store.workspaces.activeId}
                  onChangeSection={(section) => setFeaturePage({ ...featurePage, section })}
                  onSaveItem={(item) =>
                    setStore((s) => ({
                      ...s,
                      workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] },
                    }))
                  }
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onLogReceipt={(item) => setFeaturePage({ type: 'money', receiptId: item.id })}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'money' && (
                <MoneyScreen
                  appearance={store.appearance}
                  palette={palette}
                  ledger={store.money}
                  initialMonth={featurePage.month}
                  receipt={
                    featurePage.receiptId
                      ? store.workspaces.items.find((i) => i.id === featurePage.receiptId) ?? null
                      : null
                  }
                  onUpdateLedger={(money) => setStore((s) => ({ ...s, money }))}
                  onOpenSplit={() => setFeaturePage({ type: 'split' })}
                  onBackFromReceipt={() => setFeaturePage({ type: 'money' })}
                />
              )}
              {featurePage.type === 'split' && (
                <BillSplitScreen appearance={store.appearance} palette={palette} />
              )}
              {featurePage.type === 'calc' && (
                <CalculatorScreen appearance={store.appearance} palette={palette} />
              )}
              {featurePage.type === 'tools' && (
                <ToolsScreen
                  appearance={store.appearance}
                  palette={palette}
                  onCommand={(cmd) => runCommand(cmd, false)}
                />
              )}
              {featurePage.type === 'workspaces' && (
                <WorkspaceScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.workspaces}
                  initialQuery={featurePage.query}
                  onUpdate={(workspaces) => setStore((s) => ({ ...s, workspaces }))}
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'recipes' && (
                <RecipeScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.workspaces}
                  onUpdate={(workspaces) => setStore((s) => ({ ...s, workspaces }))}
                  onRunRecipe={applyRecipe}
                />
              )}
              {featurePage.type === 'brief' && (
                <BriefScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.workspaces}
                  onStartTimer={(min) => {
                    setStore((s) => ({
                      ...s,
                      workspaces: { ...s.workspaces, timerEndsAt: Date.now() + min * 60_000 },
                    }));
                    flashNotice(`Started ${min}-minute focus timer.`);
                  }}
                  onClearTimer={() =>
                    setStore((s) => ({ ...s, workspaces: { ...s.workspaces, timerEndsAt: 0 } }))
                  }
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onOpenWorkspaces={() => setFeaturePage({ type: 'workspaces', query: '' })}
                />
              )}
              {featurePage.type === 'find' && (
                <FindScreen
                  appearance={store.appearance}
                  palette={palette}
                  initialQuery={featurePage.query}
                  items={store.workspaces.items}
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                />
              )}
              {featurePage.type === 'item' && (() => {
                const found = store.workspaces.items.find((i) => i.id === featurePage.id);
                if (!found) {
                  return (
                    <TerminalCard title="Not found" appearance={store.appearance} palette={palette}>
                      <div className="text-sm" style={{ color: palette.muted }}>
                        This item was deleted or is no longer available.
                      </div>
                    </TerminalCard>
                  );
                }
                return (
                  <ItemDetailScreen
                    appearance={store.appearance}
                    palette={palette}
                    item={found}
                    spaces={store.workspaces.spaces}
                    onMoveWorkspace={(itemId, wsId) =>
                      setStore((s) => ({
                        ...s,
                        workspaces: {
                          ...s.workspaces,
                          items: s.workspaces.items.map((it) =>
                            it.id === itemId ? { ...it, workspaceId: wsId } : it
                          ),
                        },
                      }))
                    }
                    onDelete={(itemId) => {
                      setStore((s) => ({
                        ...s,
                        workspaces: {
                          ...s.workspaces,
                          items: s.workspaces.items.filter((it) => it.id !== itemId),
                        },
                      }));
                      setFeaturePage(featurePage.back ?? null);
                    }}
                    onLogReceipt={(item) => setFeaturePage({ type: 'money', receiptId: item.id })}
                    onCommand={(cmd) => runCommand(cmd, false)}
                  />
                );
              })()}
              {featurePage.type === 'guide' && (
                <GuideScreen
                  appearance={store.appearance}
                  palette={palette}
                  onCommand={(cmd) => runCommand(cmd, false)}
                />
              )}
              {featurePage.type === 'settings' && (
                <SettingsScreen
                  appearance={store.appearance}
                  palette={palette}
                  gestures={store.gestures}
                  onUpdateGestures={(gestures) => setStore((s) => ({ ...s, gestures }))}
                  onExportBackup={() => {
                    exportBackupJson(store);
                    flashNotice('Exported SHAMBO backup JSON.');
                  }}
                  onImportBackup={handleImportBackup}
                  onResetAll={() => {
                    const fresh = createDefaultState();
                    setStore(fresh);
                    flashNotice('Launcher data reset to defaults.');
                  }}
                  onCommand={(cmd) => runCommand(cmd, false)}
                />
              )}
              {featurePage.type === 'pet' && (
                <UnlockPetScreen
                  appearance={store.appearance}
                  palette={palette}
                  settings={store.petSettings}
                  state={store.petState}
                  onUpdateSettings={(petSettings) => setStore((s) => ({ ...s, petSettings }))}
                  onUpdateState={(petState) => setStore((s) => ({ ...s, petState }))}
                  onNotice={flashNotice}
                />
              )}
            </>
          ) : panel === LauncherPanel.HOME ? (
            <>
              <div className="flex items-center justify-end gap-2">
                {editingHome && (
                  <TerminalButton palette={palette} onClick={() => setPickerOpen(true)}>
                    <Plus size={14} />
                    Add widget
                  </TerminalButton>
                )}
                <button
                  type="button"
                  onClick={() => setEditingHome((v) => !v)}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10"
                  style={{ color: editingHome ? palette.primary : palette.secondary }}
                >
                  {editingHome ? 'Done editing' : 'Edit Home'}
                </button>
              </div>
              {store.appearance.order
                .filter(
                  (sec) =>
                    !store.appearance.hidden.includes(sec) ||
                    (editingHome && (sec === HomeSection.WIDGETS || sec === HomeSection.FOLDERS))
                )
                .map((sec) => renderHomeSection(sec))}
            </>
          ) : panel === LauncherPanel.APPS ? (
            <AppsPanel
              appearance={store.appearance}
              palette={palette}
              apps={DEFAULT_APPS}
              query={appQuery}
              onQueryChange={setAppQuery}
              onRefresh={() => flashNotice('App index refreshed.')}
              onLaunch={launchApp}
              onAppOptions={(app) => setAppOptions(app)}
              onOpenFolders={() => setFolderModal({})}
            />
          ) : panel === LauncherPanel.FEATURES ? (
            <FeaturesPanel
              appearance={store.appearance}
              palette={palette}
              onCommand={(cmd) => runCommand(cmd, false)}
              onSavedItems={() => setFeaturePage({ type: 'find', query: '' })}
              onEditHome={() => {
                setPanel(LauncherPanel.HOME);
                setEditingHome(true);
              }}
            />
          ) : (
            <SystemPanel appearance={store.appearance} palette={palette} readings={readings} />
          )}
        </main>

        {/* Bottom Dock */}
        {!featurePage && !store.appearance.dockOnTop && dockEl}
      </div>

      {/* Overlays & Dialogs */}
      {overlay === LauncherOverlay.PALETTE && (
        <CommandPaletteModal
          appearance={store.appearance}
          palette={palette}
          apps={DEFAULT_APPS}
          onClose={() => setOverlay(null)}
          onExecuteCommand={(cmd) => runCommand(cmd, false)}
          onLaunchApp={launchApp}
          onPinAction={pinAction}
        />
      )}

      {overlay === LauncherOverlay.CONSOLE && (
        <ConsoleModal
          appearance={store.appearance}
          palette={palette}
          apps={DEFAULT_APPS}
          entries={consoleEntries}
          history={commandHistory}
          onClose={() => setOverlay(null)}
          onRun={(cmd) => runCommand(cmd, true)}
          onClear={() => setConsoleEntries([])}
        />
      )}

      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setPickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={glassCss(palette, store.appearance, { minimumOpacity: 0.9 })}
            className="flex w-full max-w-md flex-col gap-3 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold" style={{ color: palette.text }}>
                Add widget card
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>
            <TerminalButton palette={palette} onClick={() => addHomeWidget('label')}>
              LAbel music card
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => addHomeWidget('pet')}>
              Unlock Pet card
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => addHomeWidget('zarchiver')}>
              ZArchiver card
            </TerminalButton>
          </div>
        </div>
      )}

      {appOptions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setAppOptions(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={glassCss(palette, store.appearance, { minimumOpacity: 0.9 })}
            className="flex w-full max-w-sm flex-col gap-3 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AppIcon iconKey={appOptions.iconKey} accent={appOptions.accent} size={20} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold" style={{ color: palette.text }}>
                    {appOptions.label}
                  </div>
                  <div className="truncate text-xs" style={{ color: palette.muted }}>
                    {appOptions.category}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAppOptions(null)}
                aria-label="Close"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>
            <TerminalButton
              palette={palette}
              variant="primary"
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                launchApp(a);
              }}
            >
              Open
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                toggleDockFavorite(a);
              }}
            >
              <Star size={14} />
              {store.dockFavorites.includes(appOptions.component) ? 'Remove from dock' : 'Add to dock'}
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                setFolderModal({
                  pending: { type: 'app', key: `app:${a.component}`, component: a.component, label: a.label },
                });
              }}
            >
              <Folder size={14} />
              Add to folder
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                pinAction(a.label, `open ${a.component}`);
              }}
            >
              <Pin size={14} />
              Pin to Home
            </TerminalButton>
            {appOptions.shortcuts.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t pt-2.5" style={{ borderColor: palette.line }}>
                <span className="text-[11px] font-medium" style={{ color: palette.muted }}>
                  Shortcuts
                </span>
                {appOptions.shortcuts.map((sc) => (
                  <TerminalButton
                    key={sc.id}
                    palette={palette}
                    variant="ghost"
                    className="justify-start"
                    onClick={() => {
                      setAppOptions(null);
                      runCommand(sc.command, false);
                    }}
                  >
                    <Search size={13} />
                    {sc.label}
                  </TerminalButton>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {folderModal && (
        <FolderModal
          appearance={store.appearance}
          palette={palette}
          folders={store.folders}
          apps={DEFAULT_APPS}
          initialFolderId={folderModal.folderId}
          pendingAddEntry={folderModal.pending}
          onClose={() => setFolderModal(null)}
          onUpdateFolders={(folders) => setStore((s) => ({ ...s, folders }))}
          onLaunchEntry={(entry) => {
            if (entry.type === 'app') {
              const app = DEFAULT_APPS.find((a) => a.component === entry.component);
              if (app) launchApp(app);
            } else {
              runCommand(entry.command, false);
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
