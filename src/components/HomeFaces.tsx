import React, { useEffect, useState } from 'react';
import { Bookmark, BookOpen, ChevronLeft, ChevronRight, Compass, Dumbbell, ExternalLink, Folder, Image as ImageIcon, Pin, Timer } from 'lucide-react';
import {
  Appearance,
  AppFolder,
  CustomOwlWidgetSpec,
  EssayEntry,
  GymData,
  HomeWidget,
  LumenData,
  MoneyLedger,
  SavedItem,
  TerminalPalette,
  WorkspaceData,
} from '../types';
import { launchNativeApp } from '../lib/androidBridge';
import { workoutsThisWeekCount } from '../lib/gymData';
import { DEFAULT_PET_SETTINGS, PetMood, PetSettings, PetState } from '../lib/pet';
import { contrastOn, glassCss, THEME_PROFILES } from '../lib/theme';
import { LabelMusicCard } from './LabelMusicCard';
import { OwlExtraWidget } from './OwlExtraWidgets';
import { PixelPetCanvas } from './PixelPetCanvas';
import { TerminalButton } from './TerminalCard';

interface OwlWidgetCardProps {
  spec: CustomOwlWidgetSpec;
  appearance: Appearance;
  palette: TerminalPalette;
  gym: GymData;
  lumen: LumenData;
  workspaces: WorkspaceData;
  money?: MoneyLedger;
  essays?: EssayEntry[];
  unlocksToday?: number;
  unlockGoal?: number;
  batteryText: string;
  networkText: string;
  onCommand: (cmd: string) => void;
  onToggleEssayFavorite?: (essayId: string) => void;
  onLogWater?: (delta: number) => void;
}

const WORLD_ZONES = [
  { label: 'KUL', tz: 'Asia/Kuala_Lumpur' },
  { label: 'TYO', tz: 'Asia/Tokyo' },
  { label: 'LDN', tz: 'Europe/London' },
  { label: 'NYC', tz: 'America/New_York' },
];

export const OwlWidgetCard: React.FC<OwlWidgetCardProps> = ({
  spec,
  appearance,
  palette,
  gym,
  lumen,
  workspaces,
  money,
  essays = [],
  unlocksToday = 0,
  unlockGoal = 40,
  batteryText,
  networkText,
  onCommand,
  onToggleEssayFavorite,
  onLogWater,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [essayIdx, setEssayIdx] = useState(0);
  const [essayExpanded, setEssayExpanded] = useState(false);
  const [essayTopic, setEssayTopic] = useState<'all' | 'art' | 'music' | 'tech'>('all');
  const [heading, setHeading] = useState<number>(38);

  useEffect(() => {
    if (spec.kind !== 'worldclock') return;
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, [spec.kind]);

  useEffect(() => {
    if (spec.kind !== 'compass') return;
    const onOrient = (ev: DeviceOrientationEvent) => {
      if (typeof ev.alpha === 'number') setHeading(Math.round((360 - ev.alpha) % 360));
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [spec.kind]);

  const themeTitle = THEME_PROFILES[appearance.palette]?.title ?? appearance.palette;
  const activeWs = workspaces.spaces.find((s) => s.id === workspaces.activeId);

  if (spec.kind === 'app_card') {
    const accent = spec.accent || palette.primary;
    const handleOpen = () => {
      if (spec.launchPackage && launchNativeApp(spec.launchPackage)) return;
      if (spec.webUrl) {
        const a = document.createElement('a');
        a.href = spec.webUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
        return;
      }
      if (spec.command) onCommand(spec.command);
    };
    return (
      <button
        type="button"
        onClick={handleOpen}
        className="flex w-full cursor-pointer items-center justify-between gap-3 border p-3.5 text-left transition-colors oma-hover hover:border-[var(--shambo-primary)]"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-sm font-bold"
            style={{
              borderColor: `${accent}66`,
              backgroundColor: `${accent}22`,
              color: accent,
            }}
          >
            {spec.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold" style={{ color: palette.text }}>
              {spec.name}
            </div>
            <div className="truncate text-[11px]" style={{ color: palette.muted }}>
              {spec.subtitle ?? spec.description}
            </div>
          </div>
        </div>
        <ExternalLink size={14} className="shrink-0 opacity-70" style={{ color: accent }} />
      </button>
    );
  }

  if (spec.kind === 'fetch') {
    return (
      <div
        className="flex flex-col gap-2 border p-3.5 font-mono text-xs"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}AA`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex items-center justify-between">
          <span className="font-bold" style={{ color: palette.primary }}>
            shambo@omalauncher
          </span>
          <span style={{ color: palette.muted }}>v1.0.0</span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-0.5 tabular-nums sm:grid-cols-3">
          <div><span style={{ color: palette.muted }}>theme: </span><span style={{ color: palette.text }}>{themeTitle.toLowerCase()}</span></div>
          <div><span style={{ color: palette.muted }}>face: </span><span style={{ color: palette.text }}>{(appearance.homeFace ?? 'GRID').toLowerCase()}</span></div>
          <div><span style={{ color: palette.muted }}>bat: </span><span style={{ color: palette.text }}>{batteryText}</span></div>
          <div><span style={{ color: palette.muted }}>net: </span><span style={{ color: palette.text }}>{networkText}</span></div>
          <div><span style={{ color: palette.muted }}>ws: </span><span style={{ color: palette.text }}>{activeWs?.name ?? 'none'}</span></div>
          <div><span style={{ color: palette.muted }}>sets: </span><span style={{ color: palette.text }}>{gym.workouts.length} logs</span></div>
        </div>
        <div className="flex items-center gap-1.5 pt-1">
          {[palette.primary, palette.secondary, palette.text, palette.muted, palette.line].map((c, idx) => (
            <span key={idx} className="h-2.5 w-6" style={{ backgroundColor: c }} />
          ))}
        </div>
      </div>
    );
  }

  if (spec.kind === 'gym_ring') {
    const done = workoutsThisWeekCount(gym.workouts);
    const goal = Math.max(1, gym.weeklyGoal);
    const pct = Math.min(1, done / goal);
    const r = 24;
    const circ = 2 * Math.PI * r;
    const dash = circ * (1 - pct);
    return (
      <div
        className="flex items-center justify-between gap-4 border p-3.5"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex items-center gap-3.5">
          <svg width={60} height={60} viewBox="0 0 60 60" className="shrink-0">
            <circle cx={30} cy={30} r={r} fill="none" stroke={palette.line} strokeWidth={5} />
            <circle
              cx={30}
              cy={30}
              r={r}
              fill="none"
              stroke={palette.primary}
              strokeWidth={5}
              strokeDasharray={circ}
              strokeDashoffset={dash}
              strokeLinecap="butt"
              transform="rotate(-90 30 30)"
            />
            <text
              x={30}
              y={34}
              textAnchor="middle"
              fill={palette.text}
              fontSize={12}
              fontWeight={700}
              className="font-mono tabular-nums"
            >
              {done}/{goal}
            </text>
          </svg>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: palette.text }}>
              <Dumbbell size={14} style={{ color: palette.primary }} />
              GymMane
            </div>
            <div className="text-xs tabular-nums" style={{ color: palette.muted }}>
              {gym.activeWorkout
                ? `Active: ${gym.activeWorkout.name}`
                : `${gym.workouts.length} workouts logged`}
            </div>
          </div>
        </div>
        <TerminalButton palette={palette} onClick={() => onCommand('gym')}>
          {gym.activeWorkout ? 'Resume' : 'Train'}
        </TerminalButton>
      </div>
    );
  }

  if (spec.kind === 'lumen_latest') {
    const latest = lumen.photos.find((p) => !p.hidden);
    return (
      <button
        type="button"
        onClick={() => onCommand('lumen')}
        className="flex w-full cursor-pointer items-center justify-between gap-3 border p-3 text-left transition-colors hover:border-[var(--shambo-primary)]"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex min-w-0 items-center gap-3">
          {latest?.thumbDataUrl ? (
            <img
              src={latest.thumbDataUrl}
              alt={latest.title}
              className="h-14 w-14 shrink-0 border object-cover"
              style={{ borderColor: palette.line }}
            />
          ) : (
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center border"
              style={{ borderColor: palette.line, color: palette.primary }}
            >
              <ImageIcon size={20} />
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-bold" style={{ color: palette.text }}>
              {latest ? latest.title : 'Lumen Gallery'}
            </div>
            <div className="truncate text-xs" style={{ color: palette.muted }}>
              {lumen.photos.filter((p) => !p.hidden).length} local photos · private
            </div>
          </div>
        </div>
        <span className="shrink-0 font-mono text-xs font-semibold" style={{ color: palette.primary }}>
          Open
        </span>
      </button>
    );
  }

  if (spec.kind === 'worldclock') {
    return (
      <div
        className="grid grid-cols-2 gap-2 border p-3.5 font-mono sm:grid-cols-4"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        {WORLD_ZONES.map((z) => {
          const formatted = new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: z.tz,
          }).format(now);
          return (
            <div key={z.label}>
              <div className="text-[10px] tracking-widest" style={{ color: palette.muted }}>
                {z.label}
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: palette.text }}>
                {formatted}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (spec.kind === 'pomodoro') {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-2 border p-3.5"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: palette.text }}>
          <Timer size={15} style={{ color: palette.primary }} />
          Focus Sprint
        </div>
        <div className="flex items-center gap-1.5">
          {[15, 25, 45].map((m) => (
            <TerminalButton key={m} palette={palette} onClick={() => onCommand(`focus ${m}`)}>
              {m}m
            </TerminalButton>
          ))}
        </div>
      </div>
    );
  }

  if (spec.kind === 'notes') {
    return (
      <div
        className="flex flex-col gap-1.5 border p-3.5"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: palette.primary }}>
          {activeWs?.name ?? 'Scratchpad'}
        </div>
        <div className="text-xs leading-relaxed" style={{ color: palette.text }}>
          {activeWs?.next || 'No next action set yet.'}
        </div>
      </div>
    );
  }

  if (spec.kind === 'quote') {
    return (
      <div
        className="border p-3.5 font-mono text-xs italic"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          color: palette.secondary,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        “Clarity is cutting everything that does not serve the current window.”
      </div>
    );
  }

  if (spec.kind === 'essay') {
    const filteredEssays =
      essayTopic === 'all' ? essays : essays.filter((e) => (e.topic ?? 'tech') === essayTopic);
    const list = filteredEssays.length > 0 ? filteredEssays : essays;
    const safeIdx = list.length > 0 ? essayIdx % list.length : 0;
    const essay = list[safeIdx];
    if (!essay) {
      return (
        <div
          className="border p-4 font-mono text-xs"
          style={{ borderColor: palette.line, color: palette.muted }}
        >
          No essays yet.
        </div>
      );
    }
    const topicLabel = essay.topic ? essay.topic.charAt(0).toUpperCase() + essay.topic.slice(1) : 'Note';
    return (
      <article
        className="flex flex-col gap-3 border p-4"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}A8`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="tablist" aria-label="Essay topics">
            {(['all', 'art', 'music', 'tech'] as const).map((t) => {
              const active = essayTopic === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setEssayTopic(t);
                    setEssayIdx(0);
                    setEssayExpanded(false);
                  }}
                  className="cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium capitalize transition-colors oma-hover"
                  style={{
                    backgroundColor: active ? `${palette.primary}22` : 'transparent',
                    color: active ? palette.primary : palette.muted,
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-0.5 text-[11px]" style={{ color: palette.muted }}>
            {onToggleEssayFavorite && (
              <button
                type="button"
                aria-label={essay.favorite ? 'Remove bookmark' : 'Bookmark essay'}
                onClick={() => onToggleEssayFavorite(essay.id)}
                className="cursor-pointer p-1 oma-hover"
                style={{ color: essay.favorite ? palette.primary : palette.muted }}
              >
                <Bookmark size={13} fill={essay.favorite ? 'currentColor' : 'none'} />
              </button>
            )}
            {list.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous essay"
                  onClick={() => {
                    setEssayExpanded(false);
                    setEssayIdx((i) => (i - 1 + list.length) % list.length);
                  }}
                  className="cursor-pointer p-1 oma-hover"
                >
                  <ChevronLeft size={13} />
                </button>
                <span className="tabular-nums">{safeIdx + 1}/{list.length}</span>
                <button
                  type="button"
                  aria-label="Next essay"
                  onClick={() => {
                    setEssayExpanded(false);
                    setEssayIdx((i) => (i + 1) % list.length);
                  }}
                  className="cursor-pointer p-1 oma-hover"
                >
                  <ChevronRight size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px]" style={{ color: palette.muted }}>
          <BookOpen size={12} style={{ color: palette.primary }} />
          <span style={{ color: palette.primary }}>{topicLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{essay.source}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{essay.readMinutes} min read</span>
        </div>

        <h3
          className="text-base font-semibold leading-snug tracking-tight"
          style={{ color: palette.text, fontFamily: "'Lora', Georgia, serif" }}
        >
          {essay.title}
        </h3>
        <p className="max-w-prose text-xs leading-relaxed" style={{ color: essayExpanded ? palette.text : palette.muted }}>
          {essayExpanded ? essay.body : essay.excerpt}
        </p>
        <button
          type="button"
          onClick={() => setEssayExpanded((v) => !v)}
          className="w-fit cursor-pointer text-xs font-semibold hover:underline"
          style={{ color: palette.primary }}
        >
          {essayExpanded ? 'Show less' : 'Read essay'}
        </button>
      </article>
    );
  }

  if (spec.kind === 'compass') {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const cardinal = dirs[Math.round(heading / 45) % 8];
    return (
      <div
        className="flex items-center justify-between gap-4 border p-4"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex items-center gap-3.5">
          <div
            className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2"
            style={{ borderColor: palette.primary }}
          >
            <Compass
              size={24}
              style={{
                color: palette.primary,
                transform: `rotate(${-heading}deg)`,
                transition: 'transform 160ms ease-out',
              }}
            />
          </div>
          <div>
            <div className="font-mono text-xl font-bold tabular-nums" style={{ color: palette.text }}>
              {heading}° {cardinal}
            </div>
            <div className="text-[11px]" style={{ color: palette.muted }}>
              Field compass · drag slider to preview
            </div>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={359}
          value={heading}
          onChange={(e) => setHeading(Number(e.target.value))}
          aria-label="Compass heading"
          className="shambo-slider max-w-[110px]"
        />
      </div>
    );
  }

  if (spec.kind === 'quiet_meter') {
    const ratio = Math.min(1, unlocksToday / Math.max(1, unlockGoal));
    const calmScore = Math.max(0, Math.round((1 - ratio * 0.8) * 100));
    return (
      <div
        className="flex flex-col gap-2 border p-4"
        style={{
          borderColor: palette.line,
          backgroundColor: `${palette.background}88`,
          borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
        }}
      >
        <div className="flex items-center justify-between font-mono text-xs">
          <span style={{ color: palette.primary }}>QUIET METER</span>
          <span className="font-bold tabular-nums" style={{ color: palette.text }}>
            {calmScore}% calm
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden border" style={{ borderColor: palette.line, backgroundColor: palette.panel }}>
          <div
            className="h-full transition-all"
            style={{ width: `${Math.round(ratio * 100)}%`, backgroundColor: ratio > 0.85 ? '#F7768E' : palette.primary }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] tabular-nums" style={{ color: palette.muted }}>
          <span>{unlocksToday} / {unlockGoal} daily unlocks</span>
          <button
            type="button"
            onClick={() => onCommand('pet')}
            className="cursor-pointer font-mono font-semibold hover:underline"
            style={{ color: palette.secondary }}
          >
            Unlock Pet
          </button>
        </div>
      </div>
    );
  }

  if (
    spec.kind === 'breathe' ||
    spec.kind === 'habit_grid' ||
    spec.kind === 'calc_mini' ||
    spec.kind === 'countdown' ||
    spec.kind === 'water_log' ||
    spec.kind === 'year_progress' ||
    spec.kind === 'money_pulse' ||
    spec.kind === 'ascii_clock' ||
    spec.kind === 'mini_calendar' ||
    spec.kind === 'color_swatch' ||
    spec.kind === 'shortcut_deck' ||
    spec.kind === 'ambient_timer' ||
    spec.kind === 'sun_arc'
  ) {
    return (
      <OwlExtraWidget
        spec={spec}
        appearance={appearance}
        palette={palette}
        gym={gym}
        money={money}
        onCommand={onCommand}
        onLogWater={onLogWater}
      />
    );
  }

  return (
    <div
      className="flex flex-col gap-1 border p-3.5 font-mono text-xs"
      style={{
        borderColor: palette.line,
        backgroundColor: `${palette.background}88`,
        borderRadius: `${Math.round(appearance.glass.corners * 20)}px`,
      }}
    >
      <div className="font-bold" style={{ color: palette.primary }}>
        {spec.name}
      </div>
      {(spec.customLines ?? []).map((line, idx) => (
        <div key={idx} style={{ color: palette.text }}>
          {line}
        </div>
      ))}
      {spec.command && (
        <div className="pt-1.5">
          <TerminalButton palette={palette} onClick={() => onCommand(spec.command!)}>
            Run {spec.command}
          </TerminalButton>
        </div>
      )}
    </div>
  );
};

interface AlternateFaceProps {
  appearance: Appearance;
  palette: TerminalPalette;
  gym: GymData;
  lumen: LumenData;
  workspaces: WorkspaceData;
  batteryText: string;
  networkText: string;
  onCommand: (cmd: string) => void;
  widgets?: HomeWidget[];
  folders?: AppFolder[];
  pins?: SavedItem[];
  money?: MoneyLedger;
  essays?: EssayEntry[];
  unlocksToday?: number;
  unlockGoal?: number;
  petSettings?: PetSettings;
  petState?: PetState;
  onToggleEssayFavorite?: (essayId: string) => void;
  onLogWater?: (delta: number) => void;
  onOpenFolder?: (folderId: string) => void;
  onOpenPet?: () => void;
  onOpenWidgets?: () => void;
}

function useClockNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

const FaceExtrasGrid: React.FC<{
  props: AlternateFaceProps;
  frameStyle: 'terminal' | 'bauhaus' | 'manga';
}> = ({ props, frameStyle }) => {
  const {
    appearance,
    palette,
    gym,
    lumen,
    workspaces,
    batteryText,
    networkText,
    money,
    essays = [],
    unlocksToday = 0,
    unlockGoal = 40,
    widgets = [],
    folders = [],
    pins = [],
    onCommand,
    onToggleEssayFavorite,
    onLogWater,
    onOpenFolder,
    onOpenPet,
    onOpenWidgets,
  } = props;

  const activeWs = workspaces.spaces.find((s) => s.id === workspaces.activeId);
  const borderClass = frameStyle === 'manga' ? 'border-2' : 'border';
  const borderColor = frameStyle === 'manga' ? palette.text : palette.line;

  return (
    <div className="flex flex-col gap-3">
      {/* Active Workspace Focus */}
      {activeWs && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3 ${borderClass}`}
          style={{ borderColor, backgroundColor: `${palette.panel}CC` }}
        >
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: palette.primary }}>
              {frameStyle === 'manga' ? `FOCUS · ${activeWs.name}` : `Active · ${activeWs.name}`}
            </div>
            <div className="truncate text-xs" style={{ color: palette.text }}>
              {activeWs.next || 'No next action set — open Workspaces to plan.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCommand('workspace')}
            className={`cursor-pointer px-2.5 py-1 font-mono text-[11px] font-semibold oma-hover ${borderClass}`}
            style={{ borderColor, color: palette.primary }}
          >
            Open
          </button>
        </div>
      )}

      {/* Pinned Actions */}
      {pins.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {pins.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onCommand(item.body)}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] font-semibold oma-hover ${borderClass}`}
              style={{ borderColor, backgroundColor: `${palette.background}BB`, color: palette.text }}
            >
              <Pin size={11} style={{ color: palette.primary }} />
              <span className="truncate max-w-[140px]">{item.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Folders */}
      {folders.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              onClick={() => onOpenFolder?.(folder.id)}
              className={`flex min-w-0 cursor-pointer items-center gap-2.5 px-3 py-2 text-left oma-hover ${borderClass}`}
              style={{ borderColor, backgroundColor: `${palette.background}AA`, color: palette.text }}
            >
              <Folder size={14} style={{ color: palette.primary }} className="shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">{folder.name}</div>
                <div className="text-[10px]" style={{ color: palette.muted }}>
                  {folder.entries.length} {folder.entries.length === 1 ? 'item' : 'items'}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Live Widgets */}
      <div className="flex items-center justify-between pt-1">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: palette.muted }}>
          {frameStyle === 'manga' ? `PANELS · ${widgets.length}` : `Widgets · ${widgets.length}`}
        </span>
        <button
          type="button"
          onClick={() => (onOpenWidgets ? onOpenWidgets() : onCommand('widgets'))}
          className="cursor-pointer font-mono text-[11px] font-semibold oma-hover"
          style={{ color: palette.primary }}
        >
          + Add widget
        </button>
      </div>

      {widgets.length > 0 ? (
        <div className="grid gap-2.5 md:grid-cols-2">
          {widgets.map((w) => {
            if (w.kind === 'owl') {
              return (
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
              );
            }
            if (w.kind === 'label') {
              return (
                <LabelMusicCard
                  key={w.id}
                  appearance={appearance}
                  palette={palette}
                  styleConfig={w.style}
                  editing={false}
                  onUpdateStyle={() => {}}
                />
              );
            }
            if (w.kind === 'pet') {
              const pSettings = props.petSettings ?? DEFAULT_PET_SETTINGS;
              const pMood = props.petState?.mood ?? PetMood.OKAY;
              const pHealth = props.petState?.health ?? 100;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => (onOpenPet ? onOpenPet() : onCommand('pet'))}
                  className={`flex cursor-pointer items-center justify-between gap-3 p-3 text-left ${borderClass}`}
                  style={{ borderColor, backgroundColor: `${palette.background}AA` }}
                >
                  <div className="flex items-center gap-3">
                    <PixelPetCanvas
                      species={pSettings.pixelSpecies}
                      mood={pMood}
                      colorOption={pSettings.petColor}
                      accessory={pSettings.petAccessory}
                      scene={pSettings.petScene}
                      palette={palette}
                      size={48}
                    />
                    <div>
                      <div className="text-xs font-semibold" style={{ color: palette.primary }}>
                        {pSettings.petName}
                      </div>
                      <div className="text-[11px] tabular-nums" style={{ color: palette.muted }}>
                        HP {pHealth}/100 · {unlocksToday}/{unlockGoal} unlocks
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold" style={{ color: palette.secondary }}>Open</span>
                </button>
              );
            }
            return (
              <div
                key={w.id}
                className={`flex items-center justify-between gap-2 p-3 ${borderClass}`}
                style={{ borderColor, backgroundColor: `${palette.background}AA` }}
              >
                <span className="text-xs font-semibold" style={{ color: palette.text }}>{w.label}</span>
                <button
                  type="button"
                  onClick={() => onCommand('files')}
                  className="cursor-pointer font-mono text-[11px]"
                  style={{ color: palette.primary }}
                >
                  Open
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-3 text-xs ${borderClass}`}
          style={{ borderColor, color: palette.muted, backgroundColor: `${palette.background}66` }}
        >
          No widgets on this page yet. Tap <strong>+ Add widget</strong> to place Outlook, Gemini, Maps, or .owl widgets here.
        </div>
      )}
    </div>
  );
};

export const TerminalFaceView: React.FC<AlternateFaceProps> = (props) => {
  const { appearance, palette, gym, lumen, workspaces, batteryText, networkText, onCommand } = props;
  const now = useClockNow();
  const [cmd, setCmd] = useState('');
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const activeWs = workspaces.spaces.find((s) => s.id === workspaces.activeId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cmd.trim();
    if (!trimmed) return;
    onCommand(trimmed);
    setCmd('');
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        style={glassCss(palette, appearance)}
        className="flex flex-col gap-4 p-4 font-mono sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor: palette.line }}>
          <div>
            <span className="text-xs font-bold" style={{ color: palette.primary }}>
              shambo@omalauncher
            </span>
            <span className="text-xs" style={{ color: palette.muted }}>
              {' '}~/{activeWs?.name.toLowerCase().replace(/\s+/g, '-') ?? 'home'}
            </span>
          </div>
          <div className="text-xs tabular-nums" style={{ color: palette.muted }}>
            {dateStr} · {timeStr}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5 text-xs leading-relaxed">
            <div style={{ color: palette.primary }}>$ neofetch --minimal</div>
            <div><span style={{ color: palette.muted }}>theme    </span>{THEME_PROFILES[appearance.palette]?.title}</div>
            <div><span style={{ color: palette.muted }}>battery  </span>{batteryText}</div>
            <div><span style={{ color: palette.muted }}>network  </span>{networkText}</div>
            <div><span style={{ color: palette.muted }}>gymmane  </span>{workoutsThisWeekCount(gym.workouts)}/{gym.weeklyGoal} this week</div>
            <div><span style={{ color: palette.muted }}>lumen    </span>{lumen.photos.filter((p) => !p.hidden).length} photos</div>
            <div><span style={{ color: palette.muted }}>items    </span>{workspaces.items.length} saved</div>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <div style={{ color: palette.primary }}>$ ls ~/features</div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'gymmane/', cmd: 'gym' },
                { label: 'lumen/', cmd: 'lumen' },
                { label: 'big-brother/', cmd: 'big brother' },
                { label: 'money/', cmd: 'money' },
                { label: 'workspaces/', cmd: 'workspace' },
                { label: 'widgets/', cmd: 'widgets' },
                { label: 'files/', cmd: 'files' },
                { label: 'settings/', cmd: 'settings' },
              ].map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() => onCommand(item.cmd)}
                  className="cursor-pointer border px-2.5 py-2 text-left transition-colors oma-hover hover:border-[var(--shambo-primary)]"
                  style={{ borderColor: palette.line, color: palette.text }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t pt-3"
          style={{ borderColor: palette.line }}
        >
          <span className="font-mono text-xs font-bold" style={{ color: palette.primary }}>$</span>
          <input
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            placeholder="Run command (e.g. gym, note buy milk, focus 25, art next)…"
            className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none"
            style={{ color: palette.text }}
          />
          <button
            type="submit"
            className="cursor-pointer border px-2.5 py-1 font-mono text-[11px] font-semibold oma-hover"
            style={{ borderColor: palette.primary, color: palette.primary }}
          >
            Run
          </button>
        </form>
      </div>

      <FaceExtrasGrid props={props} frameStyle="terminal" />
    </div>
  );
};

export const BauhausFaceView: React.FC<AlternateFaceProps> = (props) => {
  const { palette, gym, lumen, onCommand } = props;
  const now = useClockNow();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const day = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const onPrimary = contrastOn(palette.primary);
  const onSecondary = contrastOn(palette.secondary);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-12">
        <div
          className="flex min-h-[190px] flex-col justify-between p-5 md:col-span-7 sm:p-6"
          style={{ backgroundColor: palette.primary, color: onPrimary }}
        >
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.2em]">
            {day}
          </div>
          <div className="text-6xl font-black leading-none tracking-tighter tabular-nums sm:text-8xl">
            {hh}:{mm}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:col-span-5">
          <button
            type="button"
            onClick={() => onCommand('gym')}
            className="flex cursor-pointer flex-col justify-between p-4 text-left transition-opacity hover:opacity-90"
            style={{ backgroundColor: palette.secondary, color: onSecondary }}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest">01 · Train</span>
            <span className="text-xl font-black leading-tight">
              GymMane
              <span className="block font-mono text-xs font-medium opacity-80">
                {workoutsThisWeekCount(gym.workouts)}/{gym.weeklyGoal} wk
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCommand('lumen')}
            className="flex cursor-pointer flex-col justify-between border p-4 text-left transition-colors hover:border-[var(--shambo-primary)]"
            style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.text }}
          >
            <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: palette.muted }}>02 · Media</span>
            <span className="text-xl font-black leading-tight">
              Lumen
              <span className="block font-mono text-xs font-medium" style={{ color: palette.muted }}>
                {lumen.photos.filter((p) => !p.hidden).length} photos
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCommand('money')}
            className="flex cursor-pointer flex-col justify-between border p-4 text-left transition-colors hover:border-[var(--shambo-primary)]"
            style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.text }}
          >
            <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: palette.muted }}>03 · Cash</span>
            <span className="text-lg font-black">Money</span>
          </button>

          <button
            type="button"
            onClick={() => onCommand('widgets')}
            className="flex cursor-pointer flex-col justify-between border p-4 text-left transition-colors hover:border-[var(--shambo-primary)]"
            style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
          >
            <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: palette.muted }}>04 · .owl</span>
            <span className="text-lg font-black">Widgets</span>
          </button>
        </div>
      </div>

      <FaceExtrasGrid props={props} frameStyle="bauhaus" />
    </div>
  );
};

export const MangaFaceView: React.FC<AlternateFaceProps> = (props) => {
  const { palette, gym, lumen, onCommand } = props;
  const now = useClockNow();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div className="flex flex-col gap-3">
      <div
        className="grid gap-3 border-2 p-3 md:grid-cols-3"
        style={{
          borderColor: palette.text,
          backgroundColor: palette.background,
          color: palette.text,
        }}
      >
        <div
          className="flex flex-col justify-between border-2 p-4 md:col-span-2"
          style={{ borderColor: palette.text, backgroundColor: palette.panel }}
        >
          <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-widest">
            <span>Issue 01 · SHAMBO</span>
            <span>{now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          </div>
          <div className="py-4 text-6xl font-black italic tracking-tight tabular-nums sm:text-8xl">
            {timeStr}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'GYMMANE', cmd: 'gym' },
              { label: 'LUMEN', cmd: 'lumen' },
              { label: 'MONEY', cmd: 'money' },
              { label: 'WORKSPACES', cmd: 'workspace' },
              { label: 'WIDGETS', cmd: 'widgets' },
            ].map((b) => (
              <button
                key={b.cmd}
                type="button"
                onClick={() => onCommand(b.cmd)}
                className="cursor-pointer border-2 px-3 py-1.5 font-mono text-xs font-black tracking-wide transition-colors hover:bg-[var(--shambo-primary)] hover:text-black"
                style={{ borderColor: palette.text }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
          <button
            type="button"
            onClick={() => onCommand('gym')}
            className="flex flex-1 cursor-pointer flex-col justify-between border-2 p-4 text-left"
            style={{ borderColor: palette.text, backgroundColor: palette.panel }}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest">Ch. 02 · Iron</span>
            <span className="text-2xl font-black tabular-nums">
              {workoutsThisWeekCount(gym.workouts)}/{gym.weeklyGoal}
              <span className="block font-mono text-[11px] font-semibold opacity-75">Weekly Sessions</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onCommand('lumen')}
            className="flex flex-1 cursor-pointer flex-col justify-between border-2 p-4 text-left"
            style={{ borderColor: palette.text, backgroundColor: palette.panel }}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest">Ch. 03 · Archive</span>
            <span className="text-2xl font-black tabular-nums">
              {lumen.photos.filter((p) => !p.hidden).length}
              <span className="block font-mono text-[11px] font-semibold opacity-75">Private Frames</span>
            </span>
          </button>
        </div>
      </div>

      <FaceExtrasGrid props={props} frameStyle="manga" />
    </div>
  );
};
