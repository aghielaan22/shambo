import {
  Appearance,
  AppFolder,
  AutomationRule,
  EssayEntry,
  GestureConfig,
  GymData,
  HomeFace,
  HomeWidget,
  ItemKind,
  LumenData,
  MoneyLedger,
  NotificationItem,
  RadialSlot,
  SyncedDevice,
  ThemeProfile,
  WidgetLayoutState,
  WorkspaceData,
} from '../types';
import { DEFAULT_DOCK_FAVORITES } from './appsCatalog';
import { createDefaultAutomations, createDefaultDevices, createDefaultEssays } from './automations';
import { createDefaultGymData } from './gymData';
import { createDefaultLumenData } from './lumenData';
import { todayIsoDate } from './money';
import { OWL_WIDGET_STORE } from './owlWidgets';
import { createInitialPetState, DEFAULT_PET_SETTINGS, PetSettings, PetState } from './pet';
import { DEFAULT_APPEARANCE, DEFAULT_GESTURES, DEFAULT_LABEL_STYLE, THEME_PROFILES } from './theme';

export interface ShamboBackup {
  version: number;
  exportedAt: string;
  appearance: Appearance;
  gestures: GestureConfig;
  dockFavorites: string[];
  folders: AppFolder[];
  workspaces: WorkspaceData;
  money: MoneyLedger;
  widgets: WidgetLayoutState;
  petSettings: PetSettings;
  petState: PetState;
  gym: GymData;
  lumen: LumenData;
  notifications: NotificationItem[];
  radialSlots: RadialSlot[];
  automations: AutomationRule[];
  devices: SyncedDevice[];
  essays: EssayEntry[];
  deviceId: string;
}

function makeDeviceId(): string {
  return `shambo-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export const DEFAULT_RADIAL_SLOTS: RadialSlot[] = [
  { id: 'rad-gym', label: 'GymMane', command: 'gym', iconKey: 'dumbbell' },
  { id: 'rad-lumen', label: 'Lumen', command: 'lumen', iconKey: 'image' },
  { id: 'rad-bb', label: 'Capture', command: 'big brother', iconKey: 'camera' },
  { id: 'rad-money', label: 'Money', command: 'money', iconKey: 'wallet' },
  { id: 'rad-inbox', label: 'Inbox', command: 'inbox', iconKey: 'bell' },
  { id: 'rad-orb', label: 'Voice Orb', command: 'omaracle', iconKey: 'mic' },
];

export function createDefaultNotifications(): NotificationItem[] {
  const now = Date.now();
  return [
    {
      id: 'ntf-welcome',
      source: 'SHAMBO',
      title: 'Offline PWA & Vault ready',
      body: 'Install SHAMBO to your home screen from Settings or export an AES-256 encrypted backup anytime.',
      priority: 'normal',
      createdAt: now - 12 * 60_000,
      read: false,
      pinned: true,
      actionCommand: 'settings',
    },
    {
      id: 'ntf-gym',
      source: 'GymMane',
      title: 'Weekly workout goal reminder',
      body: 'Start a session or log water cups from GymMane or the Omaracle orb.',
      priority: 'digest',
      createdAt: now - 48 * 60_000,
      read: false,
      actionCommand: 'gym',
    },
    {
      id: 'ntf-lumen',
      source: 'Big Brother × Lumen',
      title: 'Receipt capture ready',
      body: 'Drop a receipt photo to extract RM totals and mirror the image straight into Lumen.',
      priority: 'digest',
      createdAt: now - 3 * 3600_000,
      read: true,
      actionCommand: 'lumen capture',
    },
  ];
}

export const STORAGE_KEY = 'shambo_launcher_state_v1';

export function createDefaultState(): ShamboBackup {
  const today = todayIsoDate();
  const focusWorkspaceId = 'ws-daily';
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    appearance: { ...DEFAULT_APPEARANCE },
    gestures: { ...DEFAULT_GESTURES },
    dockFavorites: [...DEFAULT_DOCK_FAVORITES],
    folders: [
      {
        id: 'fld-essentials',
        name: 'Essentials',
        entries: [
          { type: 'app', key: 'app:com.aghielaan22.shambo/.BigBrother', component: 'com.aghielaan22.shambo/.BigBrother', label: 'Big Brother' },
          { type: 'app', key: 'app:com.aghielaan22.shambo/.Money', component: 'com.aghielaan22.shambo/.Money', label: 'Money' },
          { type: 'app', key: 'app:com.aghielaan22.shambo/.Calculator', component: 'com.aghielaan22.shambo/.Calculator', label: 'Calculator' },
          { type: 'app', key: 'app:com.aghielaan22.shambo/.SplitBill', component: 'com.aghielaan22.shambo/.SplitBill', label: 'Split Bill' },
        ],
      },
      {
        id: 'fld-life',
        name: 'Body & Media',
        entries: [
          { type: 'app', key: 'app:com.inlitx.gymmane/.MainActivity', component: 'com.inlitx.gymmane/.MainActivity', label: 'GymMane' },
          { type: 'app', key: 'app:com.subhash.lumen/.GalleryActivity', component: 'com.subhash.lumen/.GalleryActivity', label: 'Lumen' },
          { type: 'app', key: 'app:com.omalauncher.widgets/.StoreActivity', component: 'com.omalauncher.widgets/.StoreActivity', label: 'Widget Store' },
          { type: 'app', key: 'app:com.omalauncher.files/.FilesActivity', component: 'com.omalauncher.files/.FilesActivity', label: 'Files' },
        ],
      },
      {
        id: 'fld-focus',
        name: 'Focus',
        entries: [
          { type: 'app', key: 'app:com.aghielaan22.shambo/.Workspaces', component: 'com.aghielaan22.shambo/.Workspaces', label: 'Workspaces' },
          { type: 'app', key: 'app:com.aghielaan22.shambo/.Recipes', component: 'com.aghielaan22.shambo/.Recipes', label: 'Recipes' },
          { type: 'app', key: 'app:com.aghielaan22.shambo/.Briefing', component: 'com.aghielaan22.shambo/.Briefing', label: 'Briefing' },
          { type: 'app', key: 'app:com.aghielaan22.shambo/.UnlockPet', component: 'com.aghielaan22.shambo/.UnlockPet', label: 'Unlock Pet' },
        ],
      },
    ],
    workspaces: {
      activeId: focusWorkspaceId,
      spaces: [
        {
          id: focusWorkspaceId,
          name: 'Daily Desk',
          next: 'Log today’s workout & check budget',
          nextItemId: 'item-welcome-note',
          home: { useWorkspaceDock: false, dockFavorites: null, includeSharedPins: true },
        },
        {
          id: 'ws-study',
          name: 'Deep Study',
          next: 'Run a 25-minute focus sprint',
          nextItemId: '',
          home: { useWorkspaceDock: false, dockFavorites: null, includeSharedPins: true },
        },
      ],
      items: [
        {
          id: 'item-welcome-note',
          kind: ItemKind.NOTE,
          title: 'SHAMBO × Omalauncher ready',
          body: 'Press 1–3 to switch Home pages, Ctrl+K for the command palette, Alt+G for GymMane, Alt+L for Lumen, or use the bottom prompt bar (try "theme gruvbox" or "face terminal").',
          category: 'Note',
          workspaceId: focusWorkspaceId,
          suggestion: '',
          dueOn: today,
          createdAt: Date.now(),
          tags: ['guide'],
          suggestedTags: [],
          sourceItemId: '',
        },
        {
          id: 'item-sample-action-1',
          kind: ItemKind.ACTION,
          title: 'Open GymMane',
          body: 'gym',
          category: 'Action',
          workspaceId: '',
          suggestion: '',
          dueOn: '',
          createdAt: Date.now(),
          tags: [],
          suggestedTags: [],
          sourceItemId: '',
        },
        {
          id: 'item-sample-action-2',
          kind: ItemKind.ACTION,
          title: 'Open Lumen',
          body: 'lumen',
          category: 'Action',
          workspaceId: '',
          suggestion: '',
          dueOn: '',
          createdAt: Date.now(),
          tags: [],
          suggestedTags: [],
          sourceItemId: '',
        },
        {
          id: 'item-sample-receipt',
          kind: ItemKind.SCAN,
          title: 'Sample Coffee Receipt',
          body: `Kopi & Toast KL\nDate: ${today}\nLatte x1  RM 12.50\nKaya Toast  RM 6.00\nGrand Total: RM 18.50\nVenue: Jalan Telawi 3, Bangsar`,
          category: 'Receipt',
          workspaceId: focusWorkspaceId,
          suggestion: 'Possible receipt or event',
          dueOn: '',
          createdAt: Date.now(),
          tags: ['receipt', 'coffee'],
          suggestedTags: ['food'],
          sourceItemId: '',
        },
      ],
      recipes: [
        { id: 'rec-focus', name: 'Deep Focus', workspaceId: 'ws-study', minutes: 25, next: 'Finish current milestone without switching apps' },
        { id: 'rec-wrapup', name: 'Daily Reset', workspaceId: focusWorkspaceId, minutes: 10, next: 'Log today’s receipts in Money' },
      ],
      timerEndsAt: 0,
      notificationApps: ['com.shambo.notes', 'com.android.calendar'],
      later: [],
    },
    money: { entries: [], budgets: {}, categoryBudgets: {} },
    widgets: {
      widgets: [
        { id: 'w-owl-fetch', kind: 'owl', label: 'SysFetch', owlSpec: OWL_WIDGET_STORE[0], page: 0 },
        { id: 'w-owl-essay', kind: 'owl', label: 'Essay Reader', owlSpec: OWL_WIDGET_STORE[7], page: 0 },
        { id: 'w-owl-gym', kind: 'owl', label: 'GymMane Weekly', owlSpec: OWL_WIDGET_STORE[1], page: 1 },
        { id: 'w-owl-lumen', kind: 'owl', label: 'Lumen Frame', owlSpec: OWL_WIDGET_STORE[2], page: 1 },
        { id: 'w-label-1', kind: 'label', label: 'LAbel', style: { ...DEFAULT_LABEL_STYLE }, page: 2 },
        { id: 'w-pet-1', kind: 'pet', label: 'Unlock Pet', page: 2 },
      ] as HomeWidget[],
      placements: {
        'w-owl-fetch': 'Home',
        'w-owl-essay': 'Home',
        'w-owl-gym': 'Home',
        'w-owl-lumen': 'Home',
        'w-label-1': 'Home',
        'w-pet-1': 'Home',
      },
    },
    petSettings: { ...DEFAULT_PET_SETTINGS },
    petState: createInitialPetState(today),
    gym: createDefaultGymData(),
    lumen: createDefaultLumenData(),
    notifications: createDefaultNotifications(),
    radialSlots: DEFAULT_RADIAL_SLOTS.map((s) => ({ ...s })),
    automations: createDefaultAutomations(),
    devices: createDefaultDevices(),
    essays: createDefaultEssays(),
    deviceId: makeDeviceId(),
  };
}

function isValidTheme(val: unknown): val is ThemeProfile {
  return typeof val === 'string' && val in THEME_PROFILES;
}

function isValidFace(val: unknown): val is HomeFace {
  return (
    val === HomeFace.GRID ||
    val === HomeFace.SEARCH ||
    val === HomeFace.TERMINAL ||
    val === HomeFace.BAUHAUS ||
    val === HomeFace.MANGA
  );
}

function safeNum(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

export function sanitizeState(parsed: unknown): ShamboBackup {
  const defaults = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return defaults;
  const p = parsed as Partial<ShamboBackup>;
  const rawApp = (p.appearance ?? {}) as Partial<Appearance>;

  return {
    version: 2,
    exportedAt: typeof p.exportedAt === 'string' ? p.exportedAt : new Date().toISOString(),
    appearance: {
      ...defaults.appearance,
      ...rawApp,
      palette: isValidTheme(rawApp.palette) ? rawApp.palette : defaults.appearance.palette,
      homeFace: isValidFace(rawApp.homeFace) ? rawApp.homeFace : defaults.appearance.homeFace,
      pageCount: Math.max(1, Math.min(5, Math.round(safeNum(rawApp.pageCount, defaults.appearance.pageCount ?? 3)))),
      grayscaleTone: rawApp.grayscaleTone === 'paper' ? 'paper' : 'mono',
      grayscaleSchedule: rawApp.grayscaleSchedule
        ? {
            enabled: Boolean(rawApp.grayscaleSchedule.enabled),
            startHour: Math.max(0, Math.min(23, Math.round(safeNum(rawApp.grayscaleSchedule.startHour, 22)))),
            endHour: Math.max(0, Math.min(23, Math.round(safeNum(rawApp.grayscaleSchedule.endHour, 7)))),
          }
        : undefined,
      glass: { ...defaults.appearance.glass, ...(rawApp.glass ?? {}) },
      clock: { ...defaults.appearance.clock, ...(rawApp.clock ?? {}) },
      order:
        Array.isArray(rawApp.order) && rawApp.order.length > 0 ? rawApp.order : defaults.appearance.order,
      hidden: Array.isArray(rawApp.hidden) ? rawApp.hidden : [],
    },
    gestures: { ...defaults.gestures, ...(p.gestures ?? {}) },
    dockFavorites: Array.isArray(p.dockFavorites) ? p.dockFavorites.filter((s) => typeof s === 'string') : defaults.dockFavorites,
    folders: Array.isArray(p.folders) ? p.folders : defaults.folders,
    workspaces: {
      ...defaults.workspaces,
      ...(p.workspaces ?? {}),
      spaces: Array.isArray(p.workspaces?.spaces) && p.workspaces.spaces.length > 0 ? p.workspaces.spaces : defaults.workspaces.spaces,
      items: Array.isArray(p.workspaces?.items) ? p.workspaces.items : defaults.workspaces.items,
      recipes: Array.isArray(p.workspaces?.recipes) ? p.workspaces.recipes : defaults.workspaces.recipes,
      timerEndsAt: safeNum(p.workspaces?.timerEndsAt, 0),
      notificationApps: Array.isArray(p.workspaces?.notificationApps) ? p.workspaces.notificationApps : defaults.workspaces.notificationApps,
      later: Array.isArray(p.workspaces?.later) ? p.workspaces.later : [],
    },
    money: {
      ...defaults.money,
      ...(p.money ?? {}),
      entries: Array.isArray(p.money?.entries) ? p.money.entries : [],
      budgets: p.money?.budgets && typeof p.money.budgets === 'object' ? p.money.budgets : {},
      categoryBudgets: p.money?.categoryBudgets && typeof p.money.categoryBudgets === 'object' ? p.money.categoryBudgets : {},
    },
    widgets: {
      widgets: (Array.isArray(p.widgets?.widgets) ? p.widgets.widgets : defaults.widgets.widgets).filter(
        (w) => w && typeof w === 'object' && (w as { kind?: string }).kind !== 'zarchiver'
      ),
      placements: p.widgets?.placements && typeof p.widgets.placements === 'object' ? p.widgets.placements : defaults.widgets.placements,
    },
    petSettings: { ...defaults.petSettings, ...(p.petSettings ?? {}) },
    petState: { ...defaults.petState, ...(p.petState ?? {}) },
    gym: (() => {
      const gDef = createDefaultGymData();
      const raw = (p.gym ?? {}) as Partial<GymData>;
      return {
        ...gDef,
        ...raw,
        unit: raw.unit === 'lb' ? 'lb' : 'kg',
        weeklyGoal: Math.max(1, Math.min(14, Math.round(safeNum(raw.weeklyGoal, gDef.weeklyGoal)))),
        places: Array.isArray(raw.places) && raw.places.length > 0 ? raw.places : gDef.places,
        customExercises: Array.isArray(raw.customExercises) ? raw.customExercises : [],
        routines: Array.isArray(raw.routines) ? raw.routines : gDef.routines,
        workouts: Array.isArray(raw.workouts) ? raw.workouts : [],
        activeWorkout: raw.activeWorkout && typeof raw.activeWorkout === 'object' ? raw.activeWorkout : null,
        measurements: Array.isArray(raw.measurements) ? raw.measurements : [],
        journal: Array.isArray(raw.journal) ? raw.journal : [],
        nutrition: Array.isArray(raw.nutrition) ? raw.nutrition : [],
        waterCupsByDate: raw.waterCupsByDate && typeof raw.waterCupsByDate === 'object' ? raw.waterCupsByDate : {},
        supplements: Array.isArray(raw.supplements) ? raw.supplements : gDef.supplements,
        restTimerSec: Math.max(15, Math.min(600, Math.round(safeNum(raw.restTimerSec, 90)))),
      };
    })(),
    lumen: (() => {
      const lDef = createDefaultLumenData();
      const raw = (p.lumen ?? {}) as Partial<LumenData>;
      return {
        photos: Array.isArray(raw.photos) ? raw.photos : [],
        albums: Array.isArray(raw.albums) && raw.albums.length > 0 ? raw.albums : lDef.albums,
        vaultPinHash: typeof raw.vaultPinHash === 'string' ? raw.vaultPinHash : null,
        seeded: Boolean(raw.seeded),
      };
    })(),
    notifications: Array.isArray(p.notifications) ? p.notifications : defaults.notifications,
    radialSlots:
      Array.isArray(p.radialSlots) && p.radialSlots.length >= 3
        ? p.radialSlots
        : DEFAULT_RADIAL_SLOTS.map((s) => ({ ...s })),
    automations: Array.isArray(p.automations) && p.automations.length > 0 ? p.automations : defaults.automations,
    devices: Array.isArray(p.devices) ? p.devices : defaults.devices,
    essays: (() => {
      if (!Array.isArray(p.essays) || p.essays.length === 0) return defaults.essays;
      const defaultById = new Map(defaults.essays.map((e) => [e.id, e]));
      const merged = p.essays.map((e) => {
        const def = defaultById.get(e.id);
        return def && !e.topic ? { ...e, topic: def.topic, source: def.source } : e;
      });
      const existingIds = new Set(merged.map((e) => e.id));
      for (const def of defaults.essays) {
        if (!existingIds.has(def.id)) merged.push(def);
      }
      return merged;
    })(),
    deviceId: typeof p.deviceId === 'string' && p.deviceId ? p.deviceId : defaults.deviceId,
  };
}

export function loadStoredState(): ShamboBackup {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveStoredState(state: ShamboBackup): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportBackupJson(state: ShamboBackup): void {
  const payload = { ...state, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shambo-backup-${todayIsoDate()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
