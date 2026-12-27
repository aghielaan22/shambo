import {
  Appearance,
  AppFolder,
  GestureConfig,
  HomeWidget,
  ItemKind,
  MoneyKind,
  MoneyLedger,
  WidgetLayoutState,
  WorkspaceData,
} from '../types';
import { DEFAULT_DOCK_FAVORITES } from './appsCatalog';
import { todayIsoDate } from './money';
import { createInitialPetState, DEFAULT_PET_SETTINGS, PetSettings, PetState } from './pet';
import { DEFAULT_APPEARANCE, DEFAULT_GESTURES, DEFAULT_LABEL_STYLE } from './theme';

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
}

export const STORAGE_KEY = 'shambo_launcher_state_v1';

export function createDefaultState(): ShamboBackup {
  const today = todayIsoDate();
  const focusWorkspaceId = 'ws-daily';
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    appearance: DEFAULT_APPEARANCE,
    gestures: DEFAULT_GESTURES,
    dockFavorites: [...DEFAULT_DOCK_FAVORITES],
    folders: [
      {
        id: 'fld-essentials',
        name: 'Essentials',
        entries: [
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.BigBrother',
            component: 'com.aghielaan22.shambo/.BigBrother',
            label: 'Big Brother',
          },
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.Money',
            component: 'com.aghielaan22.shambo/.Money',
            label: 'Money',
          },
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.Calculator',
            component: 'com.aghielaan22.shambo/.Calculator',
            label: 'Calculator',
          },
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.SplitBill',
            component: 'com.aghielaan22.shambo/.SplitBill',
            label: 'Split Bill',
          },
        ],
      },
      {
        id: 'fld-focus',
        name: 'Focus',
        entries: [
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.Workspaces',
            component: 'com.aghielaan22.shambo/.Workspaces',
            label: 'Workspaces',
          },
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.Recipes',
            component: 'com.aghielaan22.shambo/.Recipes',
            label: 'Recipes',
          },
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.Briefing',
            component: 'com.aghielaan22.shambo/.Briefing',
            label: 'Briefing',
          },
          {
            type: 'app',
            key: 'app:com.aghielaan22.shambo/.UnlockPet',
            component: 'com.aghielaan22.shambo/.UnlockPet',
            label: 'Unlock Pet',
          },
        ],
      },
    ],
    workspaces: {
      activeId: focusWorkspaceId,
      spaces: [
        {
          id: focusWorkspaceId,
          name: 'Daily Desk',
          next: 'Review budget and pin quick shortcuts',
          nextItemId: 'item-welcome-note',
          home: {
            useWorkspaceDock: false,
            dockFavorites: null,
            includeSharedPins: true,
          },
        },
        {
          id: 'ws-study',
          name: 'Deep Study',
          next: 'Run a 25-minute focus sprint',
          nextItemId: '',
          home: {
            useWorkspaceDock: false,
            dockFavorites: null,
            includeSharedPins: true,
          },
        },
      ],
      items: [
        {
          id: 'item-welcome-note',
          kind: ItemKind.NOTE,
          title: 'Getting started with SHAMBO',
          body: 'Use the command palette (› or Ctrl+K) to open tools, switch themes with "theme amber", or run "focus 25". Import a photo or receipt in Big Brother to extract drafts with Handoff.',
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
          title: 'Scan QR or barcode',
          body: 'big brother scan',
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
          title: 'Start 25m focus',
          body: 'focus 25',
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
        {
          id: 'rec-focus',
          name: 'Deep Focus',
          workspaceId: 'ws-study',
          minutes: 25,
          next: 'Finish current milestone without switching apps',
        },
        {
          id: 'rec-wrapup',
          name: 'Daily Reset',
          workspaceId: focusWorkspaceId,
          minutes: 10,
          next: 'Log today’s receipts in Money',
        },
      ],
      timerEndsAt: 0,
      notificationApps: ['com.shambo.notes', 'com.android.calendar'],
      later: [],
    },
    money: {
      entries: [],
      budgets: {},
      categoryBudgets: {},
    },
    widgets: {
      widgets: [
        {
          id: 'w-label-1',
          kind: 'label',
          label: 'LAbel',
          style: { ...DEFAULT_LABEL_STYLE },
        },
        {
          id: 'w-pet-1',
          kind: 'pet',
          label: 'Unlock Pet',
        },
        {
          id: 'w-zarch-1',
          kind: 'zarchiver',
          label: 'ZArchiver',
        },
      ] as HomeWidget[],
      placements: {
        'w-label-1': 'Home',
        'w-pet-1': 'Home',
        'w-zarch-1': 'Deck',
      },
    },
    petSettings: { ...DEFAULT_PET_SETTINGS },
    petState: createInitialPetState(today),
  };
}

export function loadStoredState(): ShamboBackup {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<ShamboBackup>;
    const defaults = createDefaultState();
    return {
      ...defaults,
      ...parsed,
      appearance: {
        ...defaults.appearance,
        ...(parsed.appearance ?? {}),
        glass: { ...defaults.appearance.glass, ...(parsed.appearance?.glass ?? {}) },
        clock: { ...defaults.appearance.clock, ...(parsed.appearance?.clock ?? {}) },
        order:
          Array.isArray(parsed.appearance?.order) && parsed.appearance.order.length > 0
            ? parsed.appearance.order
            : defaults.appearance.order,
        hidden: Array.isArray(parsed.appearance?.hidden) ? parsed.appearance.hidden : [],
      },
      gestures: { ...defaults.gestures, ...(parsed.gestures ?? {}) },
      dockFavorites: Array.isArray(parsed.dockFavorites) ? parsed.dockFavorites : defaults.dockFavorites,
      folders: Array.isArray(parsed.folders) ? parsed.folders : defaults.folders,
      workspaces: {
        ...defaults.workspaces,
        ...(parsed.workspaces ?? {}),
        spaces: Array.isArray(parsed.workspaces?.spaces) ? parsed.workspaces.spaces : defaults.workspaces.spaces,
        items: Array.isArray(parsed.workspaces?.items) ? parsed.workspaces.items : defaults.workspaces.items,
        recipes: Array.isArray(parsed.workspaces?.recipes) ? parsed.workspaces.recipes : defaults.workspaces.recipes,
        notificationApps: Array.isArray(parsed.workspaces?.notificationApps)
          ? parsed.workspaces.notificationApps
          : defaults.workspaces.notificationApps,
        later: Array.isArray(parsed.workspaces?.later) ? parsed.workspaces.later : [],
      },
      money: {
        ...defaults.money,
        ...(parsed.money ?? {}),
        entries: Array.isArray(parsed.money?.entries) ? parsed.money.entries : [],
        budgets: parsed.money?.budgets ?? {},
        categoryBudgets: parsed.money?.categoryBudgets ?? {},
      },
      widgets: {
        widgets: Array.isArray(parsed.widgets?.widgets) ? parsed.widgets.widgets : defaults.widgets.widgets,
        placements: parsed.widgets?.placements ?? defaults.widgets.placements,
      },
      petSettings: { ...defaults.petSettings, ...(parsed.petSettings ?? {}) },
      petState: { ...defaults.petState, ...(parsed.petState ?? {}) },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveStoredState(state: ShamboBackup): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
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
