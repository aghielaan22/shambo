import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Download, Lock, Play, Plus, RotateCcw, Search, ShieldCheck, Trash2, Upload } from 'lucide-react';
import {
  Appearance,
  AutomationRule,
  DeviceSyncFlags,
  GestureAction,
  GestureConfig,
  ItemKind,
  RadialSlot,
  Recipe,
  SavedItem,
  SyncedDevice,
  TerminalPalette,
  Workspace,
  WorkspaceData,
} from '../../types';
import {
  isNativeLauncherBridgeAvailable,
  isNativeLockServiceEnabled,
  openNativeAccessibilitySettings,
  probeBridgeCapabilities,
} from '../../lib/androidBridge';
import { canRunCommand } from '../../lib/commands';
import { GESTURE_ACTION_LABELS } from '../../lib/theme';
import { todayIsoDate } from '../../lib/money';
import { AndroidPackagingCard, AutomationsCard, DeviceSyncCard } from '../AutomationsSyncCards';
import { CloudSyncCard } from '../CloudSyncCard';
import { PWAInstallButton } from '../PWAInstallButton';
import { TerminalButton, TerminalCard, TerminalInput } from '../TerminalCard';

export const WorkspaceScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  data: WorkspaceData;
  initialQuery?: string;
  onUpdate: (next: WorkspaceData) => void;
  onOpenItem: (id: string) => void;
  onNotice: (msg: string) => void;
}> = ({ appearance, palette, data, initialQuery = '', onUpdate, onOpenItem, onNotice }) => {
  const [mode, setMode] = useState<'list' | 'new_ws' | 'edit_ws' | 'new_note' | 'new_action'>('list');
  const [name, setName] = useState(initialQuery);
  const [nextAction, setNextAction] = useState('');
  const [body, setBody] = useState('');
  const [dueOn, setDueOn] = useState('');

  const visible = data.spaces.filter((s) => s.name.toLowerCase().includes(initialQuery.toLowerCase()));
  const active = data.spaces.find((s) => s.id === data.activeId);

  const saveWorkspace = () => {
    if (!name.trim()) return;
    if (mode === 'edit_ws' && active) {
      onUpdate({
        ...data,
        spaces: data.spaces.map((s) =>
          s.id === active.id ? { ...s, name: name.trim(), next: nextAction.trim() } : s
        ),
      });
    } else {
      const ws: Workspace = {
        id: `ws-${Date.now()}`,
        name: name.trim(),
        next: nextAction.trim(),
        nextItemId: '',
        home: { useWorkspaceDock: false, dockFavorites: null, includeSharedPins: true },
      };
      onUpdate({ ...data, spaces: [...data.spaces, ws], activeId: ws.id });
    }
    setMode('list');
    setName('');
    setNextAction('');
  };

  const saveItem = (kind: ItemKind) => {
    const val = body.trim();
    if (!val) return;
    if (kind === ItemKind.ACTION && !canRunCommand(val)) {
      onNotice('Enter a complete SHAMBO command, such as open Money or battery.');
      return;
    }
    const item: SavedItem = {
      id: `item-${Date.now()}`,
      kind,
      title: val.split('\n')[0].slice(0, 80),
      body: val,
      category: kind === ItemKind.ACTION ? 'Action' : 'Note',
      workspaceId: data.activeId,
      suggestion: '',
      dueOn,
      createdAt: Date.now(),
      tags: [],
      suggestedTags: [],
      sourceItemId: '',
    };
    onUpdate({ ...data, items: [item, ...data.items] });
    setBody('');
    setDueOn('');
    setMode('list');
  };

  if (mode === 'new_ws' || mode === 'edit_ws') {
    return (
      <TerminalCard
        title={mode === 'edit_ws' ? 'Edit workspace' : 'New workspace'}
        appearance={appearance}
        palette={palette}
      >
        <TerminalInput
          palette={palette}
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 40))}
          placeholder="Workspace name"
        />
        <TerminalInput
          palette={palette}
          value={nextAction}
          onChange={(e) => setNextAction(e.target.value.slice(0, 160))}
          placeholder="Next action"
        />
        <div className="flex gap-2">
          <TerminalButton palette={palette} variant="primary" disabled={!name.trim()} onClick={saveWorkspace}>
            Save workspace
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => setMode('list')}>
            Cancel
          </TerminalButton>
        </div>
      </TerminalCard>
    );
  }

  if (mode === 'new_note' || mode === 'new_action') {
    const isAction = mode === 'new_action';
    return (
      <TerminalCard
        title={isAction ? 'Pin command' : 'New note'}
        appearance={appearance}
        palette={palette}
      >
        {isAction ? (
          <TerminalInput
            palette={palette}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Command to pin (e.g. focus 25, split, battery)"
          />
        ) : (
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Write a workspace note…"
            style={{
              backgroundColor: `${palette.background}B0`,
              color: palette.text,
              borderColor: palette.line,
            }}
            className="w-full rounded-lg border p-3 text-sm outline-none focus:border-[var(--shambo-primary)]"
          />
        )}
        {!isAction && (
          <label className="flex flex-col gap-1 text-xs">
            <span style={{ color: palette.muted }}>Due date (optional reminder)</span>
            <TerminalInput palette={palette} type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
          </label>
        )}
        <div className="flex gap-2">
          <TerminalButton
            palette={palette}
            variant="primary"
            disabled={!body.trim()}
            onClick={() => saveItem(isAction ? ItemKind.ACTION : ItemKind.NOTE)}
          >
            Save
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => setMode('list')}>
            Cancel
          </TerminalButton>
        </div>
      </TerminalCard>
    );
  }

  const activeItems = active ? data.items.filter((i) => i.workspaceId === active.id) : [];
  const inboxItems = data.items.filter((i) => !i.workspaceId);

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard
        title="Workspaces"
        appearance={appearance}
        palette={palette}
        action={
          <TerminalButton
            palette={palette}
            variant="primary"
            onClick={() => {
              setName('');
              setNextAction('');
              setMode('new_ws');
            }}
          >
            <Plus size={14} />
            New workspace
          </TerminalButton>
        }
      >
        <div className="flex flex-wrap gap-2">
          {visible.map((ws) => {
            const isActive = ws.id === data.activeId;
            return (
              <TerminalButton
                key={ws.id}
                palette={palette}
                variant={isActive ? 'primary' : 'outline'}
                onClick={() => onUpdate({ ...data, activeId: ws.id })}
              >
                {isActive ? `${ws.name} · Active` : ws.name}
              </TerminalButton>
            );
          })}
        </div>

        {active && (
          <div
            style={{ borderColor: palette.line, backgroundColor: `${palette.background}55` }}
            className="mt-1 flex flex-col gap-3 rounded-xl border p-4"
          >
            <div className="text-sm font-medium" style={{ color: palette.text }}>
              {active.next || 'Add a next action to make this workspace easy to resume.'}
            </div>
            <div className="flex flex-wrap gap-2">
              <TerminalButton
                palette={palette}
                onClick={() => {
                  setName(active.name);
                  setNextAction(active.next);
                  setMode('edit_ws');
                }}
              >
                Edit next action
              </TerminalButton>
              <TerminalButton palette={palette} onClick={() => setMode('new_note')}>
                New note
              </TerminalButton>
              <TerminalButton palette={palette} onClick={() => setMode('new_action')}>
                Pin command
              </TerminalButton>
            </div>
          </div>
        )}
      </TerminalCard>

      {active && activeItems.length > 0 && (
        <TerminalCard title={`${active.name} items`} appearance={appearance} palette={palette}>
          <div className="divide-y" style={{ borderColor: palette.line }}>
            {activeItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onOpenItem(it.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 py-2.5 text-left first:pt-0 last:pb-0 hover:opacity-85"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                    {it.title}
                  </div>
                  <div className="text-xs" style={{ color: palette.muted }}>
                    {it.category || it.kind}
                    {it.dueOn ? ` · Due ${it.dueOn}` : ''}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </TerminalCard>
      )}

      {inboxItems.length > 0 && (
        <TerminalCard title="Shared / Inbox" appearance={appearance} palette={palette}>
          <div className="divide-y" style={{ borderColor: palette.line }}>
            {inboxItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onOpenItem(it.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 py-2.5 text-left first:pt-0 last:pb-0 hover:opacity-85"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                    {it.title}
                  </div>
                  <div className="text-xs" style={{ color: palette.muted }}>
                    {it.category || it.kind}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </TerminalCard>
      )}
    </div>
  );
};

export const RecipeScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  data: WorkspaceData;
  onUpdate: (next: WorkspaceData) => void;
  onRunRecipe: (recipe: Recipe) => void;
}> = ({ appearance, palette, data, onUpdate, onRunRecipe }) => {
  const [editing, setEditing] = useState<Recipe | 'new' | null>(null);
  const [name, setName] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [minutes, setMinutes] = useState('25');
  const [next, setNext] = useState('');

  const save = () => {
    const dur = minutes ? Math.max(0, Math.min(180, Number(minutes) || 0)) : 0;
    if (!name.trim() || (!workspaceId && dur <= 0)) return;
    const rec: Recipe = {
      id: editing && editing !== 'new' ? editing.id : `rec-${Date.now()}`,
      name: name.trim(),
      workspaceId,
      minutes: dur,
      next: next.trim(),
    };
    onUpdate({
      ...data,
      recipes: [...data.recipes.filter((r) => r.id !== rec.id), rec],
    });
    setEditing(null);
  };

  if (editing !== null) {
    return (
      <TerminalCard
        title={editing === 'new' ? 'New recipe' : 'Edit recipe'}
        appearance={appearance}
        palette={palette}
      >
        <TerminalInput palette={palette} value={name} onChange={(e) => setName(e.target.value)} placeholder="Recipe name" />
        <label className="flex flex-col gap-1 text-xs">
          <span style={{ color: palette.muted }}>Switch to workspace (optional)</span>
          <select
            value={workspaceId}
            onChange={(e) => setWorkspaceId(e.target.value)}
            style={{ backgroundColor: `${palette.background}B0`, color: palette.text, borderColor: palette.line }}
            className="min-h-[42px] rounded-lg border px-3 text-sm"
          >
            <option value="">None</option>
            {data.spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <TerminalInput
          palette={palette}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 3))}
          placeholder="Focus timer minutes (1–180)"
        />
        {workspaceId && (
          <TerminalInput
            palette={palette}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="Next action to set (optional)"
          />
        )}
        <div className="flex gap-2">
          <TerminalButton palette={palette} variant="primary" onClick={save}>
            Save recipe
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => setEditing(null)}>
            Cancel
          </TerminalButton>
        </div>
      </TerminalCard>
    );
  }

  return (
    <TerminalCard
      title="Recipes"
      appearance={appearance}
      palette={palette}
      action={
        <TerminalButton
          palette={palette}
          variant="primary"
          onClick={() => {
            setName('');
            setWorkspaceId(data.activeId || '');
            setMinutes('25');
            setNext('');
            setEditing('new');
          }}
        >
          <Plus size={14} />
          New recipe
        </TerminalButton>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {data.recipes.map((r) => {
          const space = data.spaces.find((s) => s.id === r.workspaceId);
          return (
            <div
              key={r.id}
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
              className="flex flex-col justify-between gap-3 rounded-xl border p-4"
            >
              <div>
                <div className="text-sm font-semibold" style={{ color: palette.primary }}>
                  {r.name}
                </div>
                <div className="mt-1 flex flex-col gap-0.5 text-xs" style={{ color: palette.muted }}>
                  {space && <span>Switch to {space.name}</span>}
                  {r.minutes > 0 && <span>Start {r.minutes}-minute focus timer</span>}
                  {r.next && <span>Next: {r.next}</span>}
                </div>
              </div>
              <div className="flex gap-2">
                <TerminalButton palette={palette} variant="primary" onClick={() => onRunRecipe(r)}>
                  <Play size={13} />
                  Run
                </TerminalButton>
                <TerminalButton
                  palette={palette}
                  onClick={() => {
                    setName(r.name);
                    setWorkspaceId(r.workspaceId);
                    setMinutes(r.minutes ? String(r.minutes) : '');
                    setNext(r.next);
                    setEditing(r);
                  }}
                >
                  Edit
                </TerminalButton>
              </div>
            </div>
          );
        })}
      </div>
    </TerminalCard>
  );
};

export const BriefScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  data: WorkspaceData;
  onStartTimer: (min: number) => void;
  onClearTimer: () => void;
  onOpenItem: (id: string) => void;
  onOpenWorkspaces: () => void;
}> = ({ appearance, palette, data, onStartTimer, onClearTimer, onOpenItem, onOpenWorkspaces }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!data.timerEndsAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [data.timerEndsAt]);

  const active = data.spaces.find((s) => s.id === data.activeId);
  const remainingSec = data.timerEndsAt > 0 ? Math.max(0, Math.ceil((data.timerEndsAt - now) / 1000)) : 0;
  const today = todayIsoDate();
  const due = data.items.filter((i) => i.dueOn && i.dueOn <= today).sort((a, b) => a.dueOn.localeCompare(b.dueOn));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <TerminalCard title="Focus timer" appearance={appearance} palette={palette}>
        {data.timerEndsAt > 0 ? (
          <>
            <div className="font-mono text-3xl font-bold tabular-nums" style={{ color: palette.primary }}>
              {remainingSec === 0
                ? 'Finished'
                : `${Math.floor(remainingSec / 60)}:${String(remainingSec % 60).padStart(2, '0')}`}
            </div>
            <TerminalButton palette={palette} onClick={onClearTimer}>
              {remainingSec === 0 ? 'Clear timer' : 'Stop timer'}
            </TerminalButton>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            <TerminalButton palette={palette} variant="primary" onClick={() => onStartTimer(25)}>
              Start 25-min timer
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => onStartTimer(45)}>
              45 min
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => onStartTimer(60)}>
              60 min
            </TerminalButton>
          </div>
        )}
      </TerminalCard>

      <TerminalCard title="Active workspace" appearance={appearance} palette={palette}>
        {active ? (
          <>
            <div className="text-sm font-semibold" style={{ color: palette.primary }}>
              {active.name}
            </div>
            <p className="text-xs" style={{ color: palette.text }}>
              {active.next || 'No next action set.'}
            </p>
            <TerminalButton palette={palette} onClick={onOpenWorkspaces}>
              Continue {active.name}
            </TerminalButton>
          </>
        ) : (
          <div className="text-xs" style={{ color: palette.muted }}>
            No active workspace selected.
          </div>
        )}
      </TerminalCard>

      <TerminalCard title="Due reminders" appearance={appearance} palette={palette} className="md:col-span-2">
        {due.length === 0 ? (
          <div className="text-sm" style={{ color: palette.muted }}>
            No reminders due today.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: palette.line }}>
            {due.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onOpenItem(it.id)}
                className="flex w-full cursor-pointer items-center justify-between py-2.5 text-left first:pt-0 last:pb-0 hover:opacity-85"
              >
                <span className="text-sm font-medium" style={{ color: palette.text }}>
                  {it.title}
                </span>
                <span className="text-xs tabular-nums" style={{ color: palette.muted }}>
                  Due {it.dueOn}
                </span>
              </button>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};

export const ItemDetailScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  item: SavedItem;
  spaces: Workspace[];
  onMoveWorkspace: (itemId: string, wsId: string) => void;
  onDelete: (itemId: string) => void;
  onLogReceipt: (item: SavedItem) => void;
  onCommand: (cmd: string) => void;
}> = ({ appearance, palette, item, spaces, onMoveWorkspace, onDelete, onLogReceipt, onCommand }) => (
  <TerminalCard title={item.title} appearance={appearance} palette={palette}>
    <div className="text-xs" style={{ color: palette.muted }}>
      {item.category || item.kind}
      {item.dueOn ? ` · Due ${item.dueOn}` : ''}
      {item.tags.length ? ` · ${item.tags.join(', ')}` : ''}
    </div>
    {item.imageDataUrl && (
      <img
        src={item.imageDataUrl}
        alt={item.title}
        className="max-h-72 w-full rounded-xl border object-cover"
        style={{ borderColor: palette.line }}
      />
    )}
    {item.body && (
      <pre
        style={{ borderColor: palette.line, backgroundColor: `${palette.background}80`, color: palette.text }}
        className="whitespace-pre-wrap break-words rounded-xl border p-4 font-mono text-xs leading-relaxed"
      >
        {item.body}
      </pre>
    )}
    <label className="flex flex-col gap-1 text-xs">
      <span style={{ color: palette.muted }}>Workspace</span>
      <select
        value={item.workspaceId}
        onChange={(e) => onMoveWorkspace(item.id, e.target.value)}
        style={{ backgroundColor: `${palette.background}B0`, color: palette.text, borderColor: palette.line }}
        className="min-h-[42px] rounded-lg border px-3 text-sm"
      >
        <option value="">Shared / Inbox</option>
        {spaces.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
    <div className="flex flex-wrap gap-2 pt-1">
      {item.kind === ItemKind.ACTION && (
        <TerminalButton palette={palette} variant="primary" onClick={() => onCommand(item.body)}>
          Run command
        </TerminalButton>
      )}
      {(item.kind === ItemKind.PHOTO || item.kind === ItemKind.SCAN) && item.body && (
        <TerminalButton palette={palette} variant="primary" onClick={() => onLogReceipt(item)}>
          Log receipt in Money
        </TerminalButton>
      )}
      <TerminalButton palette={palette} variant="danger" onClick={() => onDelete(item.id)}>
        <Trash2 size={14} />
        Delete
      </TerminalButton>
    </div>
  </TerminalCard>
);

export const FindScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  initialQuery: string;
  items: SavedItem[];
  onOpenItem: (id: string) => void;
}> = ({ appearance, palette, initialQuery, items, onOpenItem }) => {
  const [query, setQuery] = useState(initialQuery);
  const q = query.trim().toLowerCase();
  const matches = items.filter(
    (it) =>
      !q ||
      it.title.toLowerCase().includes(q) ||
      it.body.toLowerCase().includes(q) ||
      it.category.toLowerCase().includes(q) ||
      it.tags.some((t) => t.toLowerCase().includes(q))
  );

  return (
    <TerminalCard title={`Saved items · ${matches.length}`} appearance={appearance} palette={palette}>
      <div className="relative">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-60"
          style={{ color: palette.primary }}
        />
        <TerminalInput
          palette={palette}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes, scans, photos, and actions…"
          className="pl-9"
        />
      </div>
      {matches.length === 0 ? (
        <div className="py-6 text-sm" style={{ color: palette.muted }}>
          No saved items match that search.
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: palette.line }}>
          {matches.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => onOpenItem(it.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left first:pt-0 last:pb-0 hover:opacity-85"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                  {it.title}
                </div>
                <div className="text-xs" style={{ color: palette.muted }}>
                  {it.category || it.kind}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </TerminalCard>
  );
};

export const GuideScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  onCommand: (cmd: string) => void;
}> = ({ appearance, palette, onCommand }) => {
  const entries = [
    {
      title: 'Default Home & 120Hz Android Setup',
      detail: 'Copy android-overrides/AndroidManifest.xml and MainActivity.java into your generated Capacitor android/ project, rebuild, then tap Omarchy Menu → Set as default home app. MainActivity automatically selects your phone’s highest refresh rate (up to 120Hz).',
      cmd: 'settings',
    },
    {
      title: 'Voice & Microphone Permissions',
      detail: 'Tap the Mic icon in the top bar or command bar. On Android, allow Microphone access (RECORD_AUDIO) when prompted—or enable it under Settings → Apps → SHAMBO → Permissions → Microphone. WebView speech recognition requires an active internet connection.',
      cmd: 'system',
    },
    {
      title: 'Top Bar, Pages & Control Deck',
      detail: 'The Omarchy top bar stays minimal: Menu on the left, and Cloud Sync, Notifications, Control Deck icon, Voice Orb, and Theme on the right. Home page numbers (1–5) sit inside Home directly. Swipe-up deck gesture has been replaced by the dedicated Control Deck icon beside Notifications.',
      cmd: 'deck',
    },
    {
      title: 'Apps vs. Features Separation',
      detail: 'The Apps tab scans and launches only actual installed phone apps (via QUERY_ALL_PACKAGES on Android). Built-in SHAMBO tools—GymMane, Big Brother × Lumen, Money, Workspaces, Unlock Pet, and Files—live cleanly in the Features tab or via quick commands.',
      cmd: 'apps',
    },
    {
      title: 'Direct Widget Placement (+ Home / + Deck)',
      detail: 'Open the Widgets Store to add Outlook, Gemini, Google Maps, Calendar, Spotify, WhatsApp, YouTube, Drive, or any .owl widget directly to Home or Control Deck. Move widgets between Home and Deck anytime without scrolling through stacks.',
      cmd: 'widgets',
    },
    {
      title: 'Search Bar & Quick Commands',
      detail: 'The Search & Command bar sits cleanly above the Home clock. Try: gym, lumen, money, note <text>, todo <text>, idea <text>, eink on/off, art next, focus 25, or theme gruvbox. Press Ctrl+K for the instant command palette.',
      cmd: 'help',
    },
    {
      title: 'Liquid Glass Optical Studio',
      detail: 'Choose from 6 optical glass presets (Optical Clear, Liquid Prism, Frosted Crystal, Smoked Obsidian, Amber Apothecary, Ultra Thin), or fine-tune blur, refraction, chromatic dispersion, lens depth, reflection sheen, width, light angle (0–360°), rim thickness, and corner radius.',
      cmd: 'appearance',
    },
    {
      title: 'Original App Icons & Custom Packs (Cuscon)',
      detail: 'Open Appearance → Theme → App icons & custom icon packs to show real Android app icons or pick any installed ADW/Nova/Lawnchair icon pack (including Cuscon). Works automatically after rebuilding the APK with MainActivity.java v2.',
      cmd: 'appearance',
    },
    {
      title: 'Custom Wallpapers & Accessibility Sizing',
      detail: 'Upload any image from your phone inside Appearance → Backdrop → Custom wallpaper (stored safely in IndexedDB). In Appearance → Layout, use Accessibility & sizing presets or sliders to enlarge text, icons, buttons, spacing, and contrast.',
      cmd: 'appearance',
    },
    {
      title: 'Real System Monitor & Email Cloud Sync',
      detail: 'Inside the Android APK, System reads real device model, Android version, resolution, refresh rate (Hz), free/total RAM, storage, battery health, and permissions. In Settings → Firebase Cloud Sync, use Email & Password inside the APK (since WebView blocks Google popups) and verify your email once to enable sync.',
      cmd: 'settings',
    },
  ];
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {entries.map((e) => (
        <TerminalCard key={e.title} title={e.title} appearance={appearance} palette={palette} className="min-w-0">
          <p className="text-xs leading-relaxed" style={{ color: palette.text }}>
            {e.detail}
          </p>
          <TerminalButton palette={palette} onClick={() => onCommand(e.cmd)}>
            Open
          </TerminalButton>
        </TerminalCard>
      ))}
    </div>
  );
};

export const SettingsScreen: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  gestures: GestureConfig;
  radialSlots: RadialSlot[];
  automations: AutomationRule[];
  deviceId: string;
  devices: SyncedDevice[];
  cloudSync: {
    authReady: boolean;
    user: User | null;
    autoSync: boolean;
    syncing: boolean;
    lastSyncedAt: number | null;
    error: string | null;
    flags: DeviceSyncFlags;
    onSignIn: () => void;
    onGitHubSignIn?: () => void;
    onEmailSignIn?: (email: string, password: string) => void;
    onEmailSignUp?: (email: string, password: string) => void;
    onResendVerification?: () => void;
    onSignOut: () => void;
    onToggleAutoSync: (enabled: boolean) => void;
    onToggleFlag: (key: keyof DeviceSyncFlags) => void;
    onPushNow: () => void;
    onPullNow: () => void;
  };
  onUpdateGestures: (next: GestureConfig) => void;
  onUpdateRadialSlots: (next: RadialSlot[]) => void;
  onUpdateAutomations: (next: AutomationRule[]) => void;
  onRunAutomation: (rule: AutomationRule) => void;
  onUpdateDevices: (next: SyncedDevice[]) => void;
  onExportBackup: () => void;
  onExportEncrypted: (passphrase: string) => Promise<void>;
  onImportBackup: (file: File, passphrase?: string) => void;
  onResetAll: () => void;
  onCommand: (cmd: string) => void;
  onNotice: (msg: string) => void;
}> = ({
  appearance,
  palette,
  gestures,
  radialSlots,
  automations,
  deviceId,
  devices,
  cloudSync,
  onUpdateGestures,
  onUpdateRadialSlots,
  onUpdateAutomations,
  onRunAutomation,
  onUpdateDevices,
  onExportBackup,
  onExportEncrypted,
  onImportBackup,
  onResetAll,
  onCommand,
  onNotice,
}) => {
  const actions = Object.values(GestureAction);
  const [vaultPass, setVaultPass] = useState('');
  const [vaultBusy, setVaultBusy] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const capabilities = useMemo(() => probeBridgeCapabilities(), []);

  const handleEncryptedExport = async () => {
    setVaultError(null);
    if (vaultPass.trim().length < 4) {
      setVaultError('Enter a passphrase (4+ chars) to seal your encrypted vault.');
      return;
    }
    setVaultBusy(true);
    try {
      await onExportEncrypted(vaultPass);
      setVaultPass('');
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Encryption failed.');
    } finally {
      setVaultBusy(false);
    }
  };

  return (
    <div className="grid w-full max-w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
      <CloudSyncCard
        appearance={appearance}
        palette={palette}
        deviceId={deviceId}
        {...cloudSync}
      />
      <TerminalCard title="Encrypted Vault Sync (.shambo.enc)" appearance={appearance} palette={palette}>
        <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
          Turns your launcher setup, notes, workspaces, and logs into one password-locked <span className="font-mono">.shambo.enc</span> backup file (AES-256-GCM). Your passphrase never leaves your phone — great for safe offline backups or moving data between devices without cloud sync.
        </p>
        <TerminalInput
          palette={palette}
          type="password"
          value={vaultPass}
          onChange={(e) => setVaultPass(e.target.value)}
          placeholder="Passphrase for encrypt / decrypt (4+ chars)"
        />
        {vaultError && (
          <div className="text-xs font-medium" style={{ color: '#F7768E' }}>
            {vaultError}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} variant="primary" disabled={vaultBusy} onClick={handleEncryptedExport}>
            <Lock size={14} />
            {vaultBusy ? 'Encrypting…' : 'Export encrypted'}
          </TerminalButton>
          <label
            style={{ borderColor: palette.line, color: palette.text }}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border px-4 text-xs font-semibold hover:brightness-110"
          >
            <Upload size={14} />
            Import .enc / .json
            <input
              type="file"
              accept=".enc,.json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportBackup(f, vaultPass);
                e.target.value = '';
              }}
            />
          </label>
          <TerminalButton palette={palette} variant="ghost" onClick={onExportBackup}>
            <Download size={14} />
            Plain JSON
          </TerminalButton>
        </div>
      </TerminalCard>

      <TerminalCard title="Install PWA & Offline" appearance={appearance} palette={palette}>
        <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
          Install SHAMBO as a standalone offline-first app with quick home shortcuts (GymMane, Lumen, Money, Inbox) and Web Share Target support.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton palette={palette} />
          <span className="font-mono text-[11px]" style={{ color: palette.secondary }}>
            {typeof navigator !== 'undefined' && navigator.onLine ? 'Online · Cache primed' : 'Offline mode active'}
          </span>
        </div>
      </TerminalCard>

      <TerminalCard title="Launcher gestures & thumb swipe" appearance={appearance} palette={palette}>
        <p className="text-[11px]" style={{ color: palette.muted }}>
          Swipe left/right on Home to switch pages 1–5. Use the bottom-left orb (or Alt+W) for the one-thumb radial wheel.
        </p>
        {(
          [
            ['doubleTapHome', 'Double-tap Home'],
            ['swipeDownHeader', 'Swipe down on Home'],
            ['swipeUpDock', 'Swipe up dock'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex flex-col gap-1 text-xs">
            <span style={{ color: palette.muted }}>{label}</span>
            <select
              value={gestures[key]}
              onChange={(e) => onUpdateGestures({ ...gestures, [key]: e.target.value as GestureAction })}
              style={{ backgroundColor: `${palette.background}B0`, color: palette.text, borderColor: palette.line }}
              className="min-h-[40px] rounded-lg border px-3 text-sm"
            >
              {actions.map((a) => (
                <option key={a} value={a}>
                  {GESTURE_ACTION_LABELS[a]}
                </option>
              ))}
            </select>
          </label>
        ))}
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[11px]"
          style={{ borderColor: palette.line, backgroundColor: `${palette.background}66`, color: palette.muted }}
        >
          <span>
            Double-tap screen lock:{' '}
            <strong style={{ color: isNativeLockServiceEnabled() ? palette.primary : palette.text }}>
              {isNativeLockServiceEnabled()
                ? 'Active'
                : isNativeLauncherBridgeAvailable()
                ? 'Needs Accessibility permission'
                : 'Android APK required'}
            </strong>
          </span>
          {isNativeLauncherBridgeAvailable() && !isNativeLockServiceEnabled() && (
            <TerminalButton
              palette={palette}
              onClick={() => {
                if (!openNativeAccessibilitySettings()) {
                  onNotice('Update MainActivity.java & ShamboLockService from android-overrides/.');
                }
              }}
            >
              Enable lock
            </TerminalButton>
          )}
        </div>
      </TerminalCard>

      <TerminalCard title="One-thumb radial wheel slots" appearance={appearance} palette={palette}>
        <div className="flex flex-col gap-2">
          {radialSlots.map((slot, idx) => (
            <div key={slot.id} className="grid grid-cols-[1fr_1fr] gap-2">
              <TerminalInput
                palette={palette}
                value={slot.label}
                aria-label={`Slot ${idx + 1} label`}
                onChange={(e) => {
                  const next = radialSlots.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s));
                  onUpdateRadialSlots(next);
                }}
                placeholder="Label"
              />
              <TerminalInput
                palette={palette}
                value={slot.command}
                aria-label={`Slot ${idx + 1} command`}
                onChange={(e) => {
                  const next = radialSlots.map((s, i) => (i === idx ? { ...s, command: e.target.value } : s));
                  onUpdateRadialSlots(next);
                }}
                placeholder="Command (e.g. gym)"
              />
            </div>
          ))}
        </div>
      </TerminalCard>

      <AutomationsCard
        appearance={appearance}
        palette={palette}
        rules={automations}
        onUpdate={onUpdateAutomations}
        onRunRule={onRunAutomation}
      />

      <DeviceSyncCard
        appearance={appearance}
        palette={palette}
        deviceId={deviceId}
        devices={devices}
        onUpdate={onUpdateDevices}
        onNotice={onNotice}
      />

      <AndroidPackagingCard
        appearance={appearance}
        palette={palette}
        onNotice={onNotice}
      />

      <TerminalCard title="Android & PWA bridge readiness" appearance={appearance} palette={palette} className="md:col-span-2">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((cap) => {
            const color =
              cap.status === 'ready'
                ? palette.primary
                : cap.status === 'permission'
                ? palette.secondary
                : cap.status === 'native_only'
                ? '#F7C670'
                : palette.muted;
            const badge =
              cap.status === 'ready'
                ? 'READY'
                : cap.status === 'permission'
                ? cap.id === 'share' ? 'CLIPBOARD' : 'OPT-IN'
                : cap.status === 'native_only'
                ? 'NATIVE APK'
                : 'N/A';
            return (
              <div
                key={cap.id}
                className="flex min-w-0 flex-col gap-1 border p-3"
                style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold" style={{ color: palette.text }}>
                    <ShieldCheck size={12} className="shrink-0" style={{ color }} />
                    <span className="truncate">{cap.label}</span>
                  </span>
                  <span className="shrink-0 font-bold" style={{ color }}>
                    {badge}
                  </span>
                </div>
                <span className="text-[11px] leading-snug break-words" style={{ color: palette.muted }}>
                  {cap.detail}
                </span>
              </div>
            );
          })}
        </div>
      </TerminalCard>

      <TerminalCard title="Quick links & reset" appearance={appearance} palette={palette} className="md:col-span-2">
        <div className="flex flex-wrap gap-2">
          <TerminalButton palette={palette} onClick={() => onCommand('appearance')}>
            Appearance studio
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('inbox')}>
            Notification inbox
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => onCommand('guide')}>
            Open guide
          </TerminalButton>
          <TerminalButton palette={palette} variant="danger" onClick={onResetAll}>
            <RotateCcw size={14} />
            Reset launcher data
          </TerminalButton>
        </div>
      </TerminalCard>
    </div>
  );
};
