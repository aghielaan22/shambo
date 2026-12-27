import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Copy,
  Image as ImageIcon,
  Pin,
  Search,
  StickyNote,
  Terminal,
  X,
} from 'lucide-react';
import {
  Appearance,
  EssayEntry,
  GymData,
  HomeWidget,
  LauncherApp,
  LumenData,
  MoneyLedger,
  SavedItem,
  TerminalPalette,
  WorkspaceData,
} from '../types';
import { tryEvaluateMath } from '../lib/safeCalc';
import { workoutsThisWeekCount } from '../lib/gymData';
import { glassCss } from '../lib/theme';
import { AppIcon } from './AppIcon';
import { OwlWidgetCard } from './HomeFaces';

interface InstantSearchHomeProps {
  appearance: Appearance;
  palette: TerminalPalette;
  apps: LauncherApp[];
  workspaces: WorkspaceData;
  lumen: LumenData;
  essays: EssayEntry[];
  gym: GymData;
  batteryText: string;
  networkText?: string;
  widgets?: HomeWidget[];
  pins?: SavedItem[];
  money?: MoneyLedger;
  unlocksToday?: number;
  unlockGoal?: number;
  onLaunchApp: (app: LauncherApp) => void;
  onCommand: (cmd: string) => void;
  onOpenItem: (id: string) => void;
  onToggleEssayFavorite?: (essayId: string) => void;
  onLogWater?: (delta: number) => void;
  onNotice: (msg: string) => void;
}

const QUICK_COMMANDS = [
  { cmd: 'gym', label: 'GymMane', hint: 'Workouts & routines' },
  { cmd: 'lumen', label: 'Lumen', hint: 'Private gallery & receipts' },
  { cmd: 'money', label: 'Money (RM)', hint: 'Spending & bill split' },
  { cmd: 'widgets', label: '.owl Store', hint: 'Browse 22 home widgets' },
  { cmd: 'appearance', label: 'Appearance', hint: 'Themes, art & E-Ink' },
  { cmd: 'eink', label: 'Toggle E-Ink', hint: 'Calm grayscale paper mode' },
  { cmd: 'art next', label: 'Next painting', hint: 'Rotate fine-art wallpaper' },
  { cmd: 'shambo sync', label: 'Cloud sync status', hint: 'Inspect sync state' },
];

export const InstantSearchHome: React.FC<InstantSearchHomeProps> = ({
  appearance,
  palette,
  apps,
  workspaces,
  lumen,
  essays,
  gym,
  batteryText,
  networkText = 'Online',
  widgets = [],
  pins = [],
  money,
  unlocksToday = 0,
  unlockGoal = 40,
  onLaunchApp,
  onCommand,
  onOpenItem,
  onToggleEssayFavorite,
  onLogWater,
  onNotice,
}) => {
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [openEssay, setOpenEssay] = useState<EssayEntry | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  // Press '/' anywhere to jump back to omnibox
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const quickNoteMatch = query.trim().match(/^(note|todo|idea)\s+(.+)$/i);
  const mathResult = useMemo(() => (q && !quickNoteMatch ? tryEvaluateMath(query) : null), [q, query, quickNoteMatch]);

  const matchedApps = useMemo(() => {
    if (!q) return apps.slice(0, 6);
    return apps
      .filter(
        (a) =>
          a.label.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q) ||
          (a.command && a.command.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [apps, q]);

  const matchedItems = useMemo(() => {
    if (!q) return [];
    return workspaces.items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.body.toLowerCase().includes(q) ||
          it.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 4);
  }, [q, workspaces.items]);

  const matchedPhotos = useMemo(() => {
    if (!q) return [];
    return lumen.photos
      .filter(
        (p) =>
          !p.hidden &&
          (p.title.toLowerCase().includes(q) ||
            p.caption.toLowerCase().includes(q) ||
            p.ocrText.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)))
      )
      .slice(0, 4);
  }, [lumen.photos, q]);

  const matchedEssays = useMemo(() => {
    if (!q) return [];
    return essays
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.excerpt.toLowerCase().includes(q) ||
          (e.topic ?? '').toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [essays, q]);

  const matchedCommands = useMemo(() => {
    if (!q) return QUICK_COMMANDS.slice(0, 6);
    return QUICK_COMMANDS.filter(
      (c) =>
        c.cmd.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.hint.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [q]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q) return;
    if (quickNoteMatch) {
      onCommand(query.trim());
      setQuery('');
      return;
    }
    if (mathResult) {
      void navigator.clipboard?.writeText(mathResult.replace(/,/g, ''));
      onNotice(`Copied ${mathResult}.`);
      return;
    }
    if (matchedApps.length > 0) {
      onLaunchApp(matchedApps[0]);
      setQuery('');
      return;
    }
    if (matchedCommands.length > 0) {
      onCommand(matchedCommands[0].cmd);
      setQuery('');
      return;
    }
    if (matchedItems.length > 0) {
      onOpenItem(matchedItems[0].id);
      setQuery('');
      return;
    }
    onCommand(query.trim());
    setQuery('');
  };

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const hasAny =
    Boolean(mathResult) ||
    matchedApps.length > 0 ||
    matchedItems.length > 0 ||
    matchedPhotos.length > 0 ||
    matchedEssays.length > 0 ||
    matchedCommands.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 py-4 sm:py-8">
      {/* Calm minimalist clock & single-line context */}
      <div className="flex flex-col items-center gap-1 text-center">
        <div
          className="text-6xl font-light tracking-tight tabular-nums sm:text-7xl"
          style={{ color: palette.text }}
        >
          {hh}:{mm}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs" style={{ color: palette.muted }}>
          <span>{dateLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{workoutsThisWeekCount(gym.workouts)}/{gym.weeklyGoal} workouts</span>
          <span aria-hidden="true">·</span>
          <span>{batteryText}</span>
        </div>
      </div>

      {/* Omnibox */}
      <form
        onSubmit={handleSubmit}
        style={glassCss(palette, appearance, { minimumOpacity: 0.78 })}
        className="flex items-center gap-3 px-4 py-3"
      >
        <Search size={18} style={{ color: palette.primary }} className="shrink-0" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpenEssay(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
          }}
          placeholder="Search apps, math, receipts — or type: note buy coffee"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none sm:text-base"
          style={{ color: palette.text }}
          aria-label="Instant search"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md oma-hover"
            style={{ color: palette.muted }}
          >
            <X size={15} />
          </button>
        )}
      </form>

      {/* Local TUI Quick-Note Stream Preview */}
      {quickNoteMatch && (
        <button
          type="button"
          onClick={() => {
            onCommand(query.trim());
            setQuery('');
          }}
          style={glassCss(palette, appearance, { minimumOpacity: 0.78 })}
          className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-opacity hover:opacity-90"
        >
          <div className="flex min-w-0 items-center gap-3">
            <StickyNote size={18} style={{ color: palette.primary }} className="shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] capitalize" style={{ color: palette.muted }}>
                Save {quickNoteMatch[1].toLowerCase()} to active workspace
              </div>
              <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                {quickNoteMatch[2].trim()}
              </div>
            </div>
          </div>
          <span className="shrink-0 text-xs font-medium" style={{ color: palette.primary }}>
            Enter ↵
          </span>
        </button>
      )}

      {/* Instant Inline Calculator Result */}
      {mathResult && (
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(mathResult.replace(/,/g, ''));
            onNotice(`Copied ${mathResult}.`);
          }}
          style={glassCss(palette, appearance, { minimumOpacity: 0.7 })}
          className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-opacity hover:opacity-90"
        >
          <div className="flex items-center gap-3">
            <Calculator size={18} style={{ color: palette.primary }} />
            <div>
              <div className="text-[11px]" style={{ color: palette.muted }}>
                {query.trim()}
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: palette.text }}>
                = {mathResult}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: palette.primary }}>
            <Copy size={13} />
            Copy
          </span>
        </button>
      )}

      {/* Results Stream (single elevation, hairline rows, zero pill clutter) */}
      <div
        style={glassCss(palette, appearance, { minimumOpacity: 0.68 })}
        className="flex flex-col divide-y px-4 py-2"
      >
        {!hasAny && q && (
          <button
            type="button"
            onClick={() => {
              onCommand(query.trim());
              setQuery('');
            }}
            className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 py-3 text-left text-sm"
            style={{ color: palette.text }}
          >
            <span className="flex items-center gap-2.5">
              <Terminal size={15} style={{ color: palette.primary }} />
              Run command “{query.trim()}”
            </span>
            <ArrowRight size={14} style={{ color: palette.muted }} />
          </button>
        )}

        {matchedApps.length > 0 && (
          <div className="flex flex-col gap-1 py-2.5" style={{ borderColor: palette.line }}>
            <div className="pb-1 text-[11px] font-medium" style={{ color: palette.muted }}>
              {q ? 'Apps' : 'Frequent apps'}
            </div>
            <div className="grid gap-1 sm:grid-cols-2">
              {matchedApps.map((app) => (
                <button
                  key={app.component || app.packageName}
                  type="button"
                  onClick={() => {
                    onLaunchApp(app);
                    setQuery('');
                  }}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors oma-hover"
                >
                  <AppIcon
                    iconKey={app.iconKey}
                    accent={app.accent}
                    size={16}
                    tintMode={appearance.iconTint}
                    palette={palette}
                  />
                  <span className="truncate text-sm font-medium" style={{ color: palette.text }}>
                    {app.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {matchedCommands.length > 0 && (
          <div className="flex flex-col gap-1 py-2.5" style={{ borderColor: palette.line }}>
            <div className="pb-1 text-[11px] font-medium" style={{ color: palette.muted }}>
              Commands
            </div>
            {matchedCommands.map((c) => (
              <button
                key={c.cmd}
                type="button"
                onClick={() => {
                  onCommand(c.cmd);
                  setQuery('');
                }}
                className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors oma-hover"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Terminal size={14} style={{ color: palette.primary }} className="shrink-0" />
                  <span className="truncate text-sm font-medium" style={{ color: palette.text }}>
                    {c.label}
                  </span>
                  <span className="hidden truncate text-xs sm:inline" style={{ color: palette.muted }}>
                    · {c.hint}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px]" style={{ color: palette.secondary }}>
                  {c.cmd}
                </span>
              </button>
            ))}
          </div>
        )}

        {matchedItems.length > 0 && (
          <div className="flex flex-col gap-1 py-2.5" style={{ borderColor: palette.line }}>
            <div className="pb-1 text-[11px] font-medium" style={{ color: palette.muted }}>
              Notes &amp; reminders
            </div>
            {matchedItems.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onOpenItem(it.id)}
                className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors oma-hover"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <StickyNote size={14} style={{ color: palette.secondary }} className="shrink-0" />
                  <span className="truncate text-sm" style={{ color: palette.text }}>
                    {it.title}
                  </span>
                </span>
                <span className="shrink-0 text-[11px]" style={{ color: palette.muted }}>
                  {it.category || it.kind.toLowerCase()}
                </span>
              </button>
            ))}
          </div>
        )}

        {matchedPhotos.length > 0 && (
          <div className="flex flex-col gap-1 py-2.5" style={{ borderColor: palette.line }}>
            <div className="pb-1 text-[11px] font-medium" style={{ color: palette.muted }}>
              Lumen photos &amp; receipts
            </div>
            {matchedPhotos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onCommand('lumen')}
                className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors oma-hover"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <ImageIcon size={14} style={{ color: palette.primary }} className="shrink-0" />
                  <span className="truncate text-sm" style={{ color: palette.text }}>
                    {p.title}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] tabular-nums" style={{ color: palette.muted }}>
                  {p.date} · {p.dominantTone}
                </span>
              </button>
            ))}
          </div>
        )}

        {matchedEssays.length > 0 && (
          <div className="flex flex-col gap-1 py-2.5" style={{ borderColor: palette.line }}>
            <div className="pb-1 text-[11px] font-medium" style={{ color: palette.muted }}>
              Essays
            </div>
            {matchedEssays.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setOpenEssay((curr) => (curr?.id === e.id ? null : e))}
                className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors oma-hover"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <BookOpen size={14} style={{ color: palette.secondary }} className="shrink-0" />
                  <span className="truncate text-sm" style={{ color: palette.text }}>
                    {e.title}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] capitalize" style={{ color: palette.muted }}>
                  {e.topic ?? 'note'} · {e.readMinutes}m
                </span>
              </button>
            ))}
            {openEssay && (
              <div className="px-2.5 pt-2 text-xs leading-relaxed" style={{ color: palette.muted }}>
                <span className="block pb-1 font-medium" style={{ color: palette.text, fontFamily: "'Lora', Georgia, serif" }}>
                  {openEssay.title}
                </span>
                {openEssay.body}
              </div>
            )}
          </div>
        )}
      </div>

      {!q && (widgets.length > 0 || pins.length > 0 || workspaces.spaces.length > 0) && (
        <div className="flex flex-col gap-3">
          {pins.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {pins.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCommand(item.body)}
                  className="inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-semibold oma-hover"
                  style={{ borderColor: palette.line, backgroundColor: `${palette.panel}CC`, color: palette.text }}
                >
                  <Pin size={11} style={{ color: palette.primary }} />
                  <span className="truncate max-w-[140px]">{item.title}</span>
                </button>
              ))}
            </div>
          )}

          {(() => {
            const activeWs = workspaces.spaces.find((s) => s.id === workspaces.activeId);
            if (!activeWs) return null;
            return (
              <div
                style={glassCss(palette, appearance, { minimumOpacity: 0.65 })}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: palette.primary }}>
                    Active · {activeWs.name}
                  </div>
                  <div className="truncate text-xs" style={{ color: palette.text }}>
                    {activeWs.next || 'No next action set.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCommand('workspace')}
                  className="cursor-pointer font-mono text-xs font-semibold oma-hover"
                  style={{ color: palette.primary }}
                >
                  Open
                </button>
              </div>
            );
          })()}

          {widgets.some((w) => w.kind === 'owl') && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {widgets
                .filter((w): w is Extract<HomeWidget, { kind: 'owl' }> => w.kind === 'owl')
                .map((w) => (
                  <OwlWidgetCard
                    key={w.id}
                    spec={w.owlSpec}
                    appearance={appearance}
                    palette={palette}
                    gym={gym}
                    lumen={lumen}
                    workspaces={workspaces}
                    money={money}
                    essays={essays}
                    unlocksToday={unlocksToday}
                    unlockGoal={unlockGoal}
                    batteryText={batteryText}
                    networkText={networkText}
                    onCommand={onCommand}
                    onToggleEssayFavorite={onToggleEssayFavorite}
                    onLogWater={onLogWater}
                  />
                ))}
            </div>
          )}
        </div>
      )}

      <div className="text-center text-[11px]" style={{ color: palette.muted }}>
        Press / to search · Enter to launch top match · Esc to clear
      </div>
    </div>
  );
};
