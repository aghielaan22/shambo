import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Droplets,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  Appearance,
  CustomOwlWidgetSpec,
  GymData,
  MoneyLedger,
  TerminalPalette,
} from '../types';
import { tryEvaluateMath } from '../lib/safeCalc';
import { formatRm, summarizeMonth, todayIsoDate } from '../lib/money';
import { computeSunArc, SOLAR_CITIES, wmoWeatherLabel } from '../lib/sunArc';
import { TerminalButton } from './TerminalCard';

interface OwlExtraWidgetProps {
  spec: CustomOwlWidgetSpec;
  appearance: Appearance;
  palette: TerminalPalette;
  gym: GymData;
  money?: MoneyLedger;
  onCommand: (cmd: string) => void;
  onLogWater?: (delta: number) => void;
}

const HABIT_KEY = 'shambo.owl.habits.v1';
const COUNTDOWN_KEY = 'shambo.owl.countdown.v1';

const DEFAULT_HABITS = ['Read 20m', 'Walk 6k', 'Stretch', 'No doomscroll'];

interface HabitStore {
  names: string[];
  checks: Record<string, boolean>; // `${habitIdx}:${isoDate}`
}

function loadHabits(): HabitStore {
  try {
    const raw = localStorage.getItem(HABIT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HabitStore;
      if (Array.isArray(parsed.names) && parsed.checks && typeof parsed.checks === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { names: DEFAULT_HABITS, checks: {} };
}

function loadCountdown(): { label: string; date: string } {
  try {
    const raw = localStorage.getItem(COUNTDOWN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { label: string; date: string };
      if (parsed.label && parsed.date) return parsed;
    }
  } catch {
    // Ignore
  }
  const d = new Date(Date.now() + 30 * 86_400_000);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { label: 'Next milestone', date: iso };
}

function asciiBar(ratio: number, width = 16): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

export const OwlExtraWidget: React.FC<OwlExtraWidgetProps> = ({
  spec,
  appearance,
  palette,
  gym,
  money,
  onCommand,
  onLogWater,
}) => {
  const radius = `${Math.round(appearance.glass.corners * 20)}px`;
  const boxStyle: React.CSSProperties = {
    borderColor: palette.line,
    backgroundColor: `${palette.background}8C`,
    borderRadius: radius,
  };

  // --- Box Breathing (4-4-4-4) ---
  const [breatheOn, setBreatheOn] = useState(false);
  const [breatheTick, setBreatheTick] = useState(0);
  useEffect(() => {
    if (spec.kind !== 'breathe' || !breatheOn) return;
    const id = window.setInterval(() => setBreatheTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [breatheOn, spec.kind]);

  // --- Habit Matrix ---
  const [habits, setHabits] = useState<HabitStore>(() => (spec.kind === 'habit_grid' ? loadHabits() : { names: DEFAULT_HABITS, checks: {} }));
  const toggleHabit = (idx: number, iso: string) => {
    setHabits((curr) => {
      const key = `${idx}:${iso}`;
      const next = { ...curr, checks: { ...curr.checks, [key]: !curr.checks[key] } };
      try {
        localStorage.setItem(HABIT_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  // --- Mini Calculator ---
  const [calcExpr, setCalcExpr] = useState('');
  const [calcCopied, setCalcCopied] = useState(false);

  // --- Countdown ---
  const [countdown, setCountdown] = useState<{ label: string; date: string }>(() =>
    spec.kind === 'countdown' ? loadCountdown() : { label: 'Next milestone', date: todayIsoDate() }
  );
  const [editingCd, setEditingCd] = useState(false);

  // --- CRT Clock ---
  const [clockNow, setClockNow] = useState(() => new Date());
  useEffect(() => {
    if (spec.kind !== 'ascii_clock' && spec.kind !== 'year_progress') return;
    const id = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [spec.kind]);

  // --- Color Swatch copy ---
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // --- Stopwatch ---
  const [swRunning, setSwRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);
  const [swLaps, setSwLaps] = useState<number[]>([]);

  // --- Sun Arc & Optional Live Weather (Open-Meteo, zero API key) ---
  const [sunCityId, setSunCityId] = useState<string>(() => {
    try {
      return localStorage.getItem('shambo.owl.suncity.v1') || 'kl';
    } catch {
      return 'kl';
    }
  });
  const [weatherInfo, setWeatherInfo] = useState<{ tempC: number; label: string } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const selectedCity = SOLAR_CITIES.find((c) => c.id === sunCityId) ?? SOLAR_CITIES[0];

  const fetchLiveWeather = async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${selectedCity.lat}&longitude=${selectedCity.lon}&current=temperature_2m,weather_code`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather unavailable');
      const data = (await res.json()) as {
        current?: { temperature_2m?: number; weather_code?: number };
      };
      if (typeof data.current?.temperature_2m === 'number') {
        setWeatherInfo({
          tempC: Math.round(data.current.temperature_2m),
          label: wmoWeatherLabel(Number(data.current.weather_code ?? 0)),
        });
      } else {
        throw new Error('Unexpected response');
      }
    } catch {
      setWeatherError('Offline — showing solar arc only.');
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    if (spec.kind !== 'ambient_timer' || !swRunning) return;
    const start = Date.now() - swMs;
    const id = window.setInterval(() => setSwMs(Date.now() - start), 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.kind, swRunning]);

  const monthData = useMemo(() => {
    if (spec.kind !== 'money_pulse' || !money) return null;
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return summarizeMonth(money, key);
  }, [money, spec.kind]);

  if (spec.kind === 'breathe') {
    const phases = ['Inhale', 'Hold', 'Exhale', 'Rest'];
    const phaseIdx = Math.floor((breatheTick % 16) / 4);
    const secInPhase = (breatheTick % 4) + 1;
    const rounds = Math.floor(breatheTick / 16);
    const expanded = breatheOn && (phaseIdx === 0 || phaseIdx === 1);
    return (
      <div className="flex items-center justify-between gap-4 border p-4" style={boxStyle}>
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 transition-transform duration-1000"
            style={{
              borderColor: palette.primary,
              backgroundColor: expanded ? `${palette.primary}1F` : 'transparent',
              transform: expanded ? 'scale(1.12)' : 'scale(0.92)',
            }}
          >
            <span className="font-mono text-sm font-bold tabular-nums" style={{ color: palette.primary }}>
              {breatheOn ? secInPhase : '4'}
            </span>
          </div>
          <div>
            <div className="text-sm font-semibold" style={{ color: palette.text }}>
              {breatheOn ? phases[phaseIdx] : 'Box breathing'}
            </div>
            <div className="text-[11px] tabular-nums" style={{ color: palette.muted }}>
              {breatheOn ? `Round ${rounds + 1} · 4-4-4-4` : 'Steady 16-second calm cycle'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <TerminalButton palette={palette} onClick={() => setBreatheOn((v) => !v)}>
            {breatheOn ? <Pause size={13} /> : <Play size={13} />}
            {breatheOn ? 'Pause' : 'Start'}
          </TerminalButton>
          {breatheTick > 0 && (
            <button
              type="button"
              aria-label="Reset breathing timer"
              onClick={() => {
                setBreatheOn(false);
                setBreatheTick(0);
              }}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border oma-hover"
              style={{ borderColor: palette.line, color: palette.muted }}
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (spec.kind === 'habit_grid') {
    const days: { label: string; iso: string }[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(Date.now() - offset * 86_400_000);
      days.push({
        label: d.toLocaleDateString([], { weekday: 'narrow' }),
        iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      });
    }
    return (
      <div className="flex flex-col gap-2 border p-4" style={boxStyle}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold" style={{ color: palette.text }}>Habit matrix</span>
          <span className="text-[11px]" style={{ color: palette.muted }}>Last 7 days</span>
        </div>
        <div className="grid grid-cols-[minmax(88px,1fr)_repeat(7,1fr)] items-center gap-1 text-[11px]">
          <span />
          {days.map((d) => (
            <span key={d.iso} className="text-center text-[10px]" style={{ color: palette.muted }}>
              {d.label}
            </span>
          ))}
          {habits.names.map((name, rIdx) => (
            <React.Fragment key={name}>
              <span className="truncate pr-1 text-xs" style={{ color: palette.text }}>{name}</span>
              {days.map((d) => {
                const done = Boolean(habits.checks[`${rIdx}:${d.iso}`]);
                return (
                  <button
                    key={`${rIdx}-${d.iso}`}
                    type="button"
                    aria-label={`${name} on ${d.iso}: ${done ? 'done' : 'not done'}`}
                    onClick={() => toggleHabit(rIdx, d.iso)}
                    className="mx-auto h-5 w-5 cursor-pointer border transition-colors"
                    style={{
                      borderColor: done ? palette.primary : palette.line,
                      backgroundColor: done ? palette.primary : `${palette.panel}`,
                    }}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  if (spec.kind === 'calc_mini') {
    const result = calcExpr.trim() ? tryEvaluateMath(calcExpr) : null;
    return (
      <div className="flex flex-col gap-2 border p-3.5" style={boxStyle}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold" style={{ color: palette.text }}>Quick calculator</span>
          {result && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(result.replace(/,/g, ''));
                setCalcCopied(true);
                window.setTimeout(() => setCalcCopied(false), 1200);
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] hover:underline"
              style={{ color: palette.primary }}
            >
              {calcCopied ? <Check size={11} /> : <Copy size={11} />}
              {calcCopied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            value={calcExpr}
            onChange={(e) => setCalcExpr(e.target.value)}
            placeholder="e.g. (42 + 18) * 1.06"
            className="min-w-0 flex-1 border px-2.5 py-1.5 font-mono text-xs outline-none"
            style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.text }}
          />
          <span className="shrink-0 font-mono text-sm font-bold tabular-nums" style={{ color: palette.primary }}>
            {result ? `= ${result}` : '—'}
          </span>
        </div>
      </div>
    );
  }

  if (spec.kind === 'countdown') {
    const targetMs = new Date(`${countdown.date}T00:00:00`).getTime();
    const diffDays = Number.isFinite(targetMs)
      ? Math.ceil((targetMs - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
      : 0;
    return (
      <div className="flex flex-col gap-2 border p-4" style={boxStyle}>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-xs" style={{ color: palette.muted }}>
              {countdown.label} · {countdown.date}
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: palette.text }}>
              {diffDays === 0 ? 'Today' : diffDays > 0 ? `${diffDays} days left` : `${Math.abs(diffDays)} days ago`}
            </div>
          </div>
          <TerminalButton palette={palette} onClick={() => setEditingCd((v) => !v)}>
            {editingCd ? 'Done' : 'Edit'}
          </TerminalButton>
        </div>
        {editingCd && (
          <div className="grid gap-2 border-t pt-2 sm:grid-cols-2" style={{ borderColor: palette.line }}>
            <input
              value={countdown.label}
              onChange={(e) => {
                const next = { ...countdown, label: e.target.value };
                setCountdown(next);
                try { localStorage.setItem(COUNTDOWN_KEY, JSON.stringify(next)); } catch { /* ignore */ }
              }}
              placeholder="Milestone name"
              className="border px-2.5 py-1.5 text-xs"
              style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.text }}
            />
            <input
              type="date"
              value={countdown.date}
              onChange={(e) => {
                const next = { ...countdown, date: e.target.value };
                setCountdown(next);
                try { localStorage.setItem(COUNTDOWN_KEY, JSON.stringify(next)); } catch { /* ignore */ }
              }}
              className="border px-2.5 py-1.5 font-mono text-xs"
              style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.text }}
            />
          </div>
        )}
      </div>
    );
  }

  if (spec.kind === 'water_log') {
    const today = todayIsoDate();
    const cups = gym.waterCupsByDate[today] ?? 0;
    const goal = 8;
    const pct = Math.min(1, cups / goal);
    return (
      <div className="flex items-center justify-between gap-3 border p-4" style={boxStyle}>
        <div className="flex items-center gap-3">
          <Droplets size={20} style={{ color: palette.primary }} />
          <div>
            <div className="text-sm font-semibold tabular-nums" style={{ color: palette.text }}>
              {cups} / {goal} cups today
            </div>
            <div className="mt-1 h-1.5 w-32 overflow-hidden border" style={{ borderColor: palette.line }}>
              <div className="h-full transition-all" style={{ width: `${Math.round(pct * 100)}%`, backgroundColor: palette.primary }} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Remove one cup"
            onClick={() => onLogWater?.(-1)}
            disabled={cups <= 0}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border oma-hover disabled:opacity-35"
            style={{ borderColor: palette.line, color: palette.text }}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            aria-label="Add one cup"
            onClick={() => onLogWater?.(1)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border oma-hover"
            style={{ borderColor: palette.primary, color: palette.primary, backgroundColor: `${palette.primary}18` }}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (spec.kind === 'year_progress') {
    const startOfYear = new Date(clockNow.getFullYear(), 0, 1).getTime();
    const endOfYear = new Date(clockNow.getFullYear() + 1, 0, 1).getTime();
    const yearPct = (clockNow.getTime() - startOfYear) / (endOfYear - startOfYear);
    const daysInMonth = new Date(clockNow.getFullYear(), clockNow.getMonth() + 1, 0).getDate();
    const monthPct = (clockNow.getDate() - 1 + clockNow.getHours() / 24) / daysInMonth;
    const dayPct = (clockNow.getHours() * 3600 + clockNow.getMinutes() * 60 + clockNow.getSeconds()) / 86_400;
    const rows = [
      { label: `${clockNow.getFullYear()}`, pct: yearPct },
      { label: clockNow.toLocaleDateString([], { month: 'short' }), pct: monthPct },
      { label: 'Today', pct: dayPct },
    ];
    return (
      <div className="flex flex-col gap-1.5 border p-4 font-mono text-xs" style={boxStyle}>
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[52px_1fr_42px] items-center gap-2 tabular-nums">
            <span style={{ color: palette.muted }}>{r.label}</span>
            <span className="truncate tracking-tighter" style={{ color: palette.primary }}>{asciiBar(r.pct, 16)}</span>
            <span className="text-right font-semibold" style={{ color: palette.text }}>{Math.round(r.pct * 100)}%</span>
          </div>
        ))}
      </div>
    );
  }

  if (spec.kind === 'money_pulse' && monthData) {
    const top = monthData.categories[0];
    return (
      <div className="flex items-center justify-between gap-3 border p-4" style={boxStyle}>
        <div className="min-w-0">
          <div className="text-[11px]" style={{ color: palette.muted }}>
            This month {top ? `· Top: ${top.name}` : ''}
          </div>
          <div className="font-mono text-xl font-bold tabular-nums" style={{ color: palette.text }}>
            {monthData.remaining !== null ? formatRm(monthData.remaining) : formatRm(monthData.expenses)}
          </div>
          <div className="text-[11px]" style={{ color: palette.secondary }}>
            {monthData.remaining !== null ? 'remaining of budget' : 'total spent'}
          </div>
        </div>
        <TerminalButton palette={palette} onClick={() => onCommand('money')}>
          Money
        </TerminalButton>
      </div>
    );
  }

  if (spec.kind === 'ascii_clock') {
    const hh = String(clockNow.getHours()).padStart(2, '0');
    const mm = String(clockNow.getMinutes()).padStart(2, '0');
    const ss = String(clockNow.getSeconds()).padStart(2, '0');
    return (
      <div className="flex flex-wrap items-baseline justify-between gap-2 border p-4 font-mono" style={boxStyle}>
        <div className="text-3xl font-bold tracking-widest tabular-nums sm:text-4xl" style={{ color: palette.primary }}>
          {hh}:{mm}<span className="text-xl opacity-75">:{ss}</span>
        </div>
        <div className="text-[11px] tabular-nums" style={{ color: palette.muted }}>
          {clockNow.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' })}
        </div>
      </div>
    );
  }

  if (spec.kind === 'mini_calendar') {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const workoutDays = new Set(
      gym.workouts.map((w) => {
        const d = new Date(w.startedAt);
        return d.getFullYear() === year && d.getMonth() === month ? d.getDate() : -1;
      })
    );
    const cells: (number | null)[] = [
      ...Array.from({ length: firstDow }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    return (
      <div className="flex flex-col gap-2 border p-4" style={boxStyle}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold" style={{ color: palette.text }}>
            {now.toLocaleDateString([], { month: 'long', year: 'numeric' })}
          </span>
          <span className="text-[11px]" style={{ color: palette.muted }}>
            Underlined = gym day
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] tabular-nums">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className="text-[10px]" style={{ color: palette.muted }}>{d}</span>
          ))}
          {cells.map((day, i) => {
            if (!day) return <span key={i} />;
            const isToday = day === now.getDate();
            const trained = workoutDays.has(day);
            return (
              <span
                key={i}
                className={`py-0.5 ${trained ? 'underline decoration-2 underline-offset-2' : ''}`}
                style={{
                  backgroundColor: isToday ? palette.primary : 'transparent',
                  color: isToday ? palette.background : palette.text,
                  fontWeight: isToday || trained ? 700 : 400,
                }}
              >
                {day}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  if (spec.kind === 'color_swatch') {
    const tokens = [
      { name: 'bg', hex: palette.background },
      { name: 'panel', hex: palette.panel },
      { name: 'primary', hex: palette.primary },
      { name: 'second', hex: palette.secondary },
      { name: 'text', hex: palette.text },
    ];
    return (
      <div className="flex flex-col gap-2 border p-3.5" style={boxStyle}>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold" style={{ color: palette.text }}>Active palette tokens</span>
          <span className="text-[11px]" style={{ color: palette.muted }}>
            {copiedHex ? `Copied ${copiedHex}` : 'Tap swatch to copy'}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {tokens.map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(t.hex);
                setCopiedHex(t.hex);
                window.setTimeout(() => setCopiedHex(null), 1200);
              }}
              className="flex cursor-pointer flex-col gap-1 text-left hover:opacity-85"
            >
              <span className="h-7 w-full border border-black/20" style={{ backgroundColor: t.hex }} />
              <span className="truncate font-mono text-[10px]" style={{ color: palette.muted }}>{t.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (spec.kind === 'shortcut_deck') {
    const items = [
      { label: 'GymMane', cmd: 'gym' },
      { label: 'Lumen', cmd: 'lumen' },
      { label: 'Money', cmd: 'money' },
      { label: 'Files', cmd: 'files' },
      { label: 'E-Ink', cmd: 'eink' },
      { label: 'Settings', cmd: 'settings' },
    ];
    return (
      <div className="grid grid-cols-3 gap-1.5 border p-3" style={boxStyle}>
        {items.map((it) => (
          <button
            key={it.cmd}
            type="button"
            onClick={() => onCommand(it.cmd)}
            className="min-h-[40px] cursor-pointer border px-2 text-xs font-medium transition-colors oma-hover hover:border-[var(--shambo-primary)]"
            style={{ borderColor: palette.line, color: palette.text }}
          >
            {it.label}
          </button>
        ))}
      </div>
    );
  }

  if (spec.kind === 'ambient_timer') {
    const mins = Math.floor(swMs / 60_000);
    const secs = Math.floor((swMs % 60_000) / 1000);
    const tenths = Math.floor((swMs % 1000) / 100);
    const fmt = (ms: number) =>
      `${String(Math.floor(ms / 60_000)).padStart(2, '0')}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`;
    return (
      <div className="flex flex-col gap-2.5 border p-4" style={boxStyle}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: palette.text }}>
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}.{tenths}
          </div>
          <div className="flex items-center gap-1.5">
            <TerminalButton palette={palette} onClick={() => setSwRunning((v) => !v)}>
              {swRunning ? <Pause size={12} /> : <Play size={12} />}
              {swRunning ? 'Pause' : 'Start'}
            </TerminalButton>
            {swRunning && (
              <TerminalButton palette={palette} onClick={() => setSwLaps((l) => [swMs, ...l].slice(0, 3))}>
                Lap
              </TerminalButton>
            )}
            {swMs > 0 && (
              <button
                type="button"
                aria-label="Reset stopwatch"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setSwLaps([]);
                }}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border oma-hover"
                style={{ borderColor: palette.line, color: palette.muted }}
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </div>
        {swLaps.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[11px] tabular-nums" style={{ color: palette.muted }}>
            {swLaps.map((ms, idx) => (
              <span key={idx}>Lap {swLaps.length - idx}: {fmt(ms)}</span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (spec.kind === 'sun_arc') {
    const arc = computeSunArc(selectedCity, clockNow);
    return (
      <div className="flex flex-col gap-2.5 border p-4 font-mono text-xs" style={boxStyle}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <select
              value={sunCityId}
              onChange={(e) => {
                setSunCityId(e.target.value);
                setWeatherInfo(null);
                setWeatherError(null);
                try { localStorage.setItem('shambo.owl.suncity.v1', e.target.value); } catch { /* ignore */ }
              }}
              aria-label="Solar city"
              className="border px-2 py-1 font-mono text-[11px]"
              style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.text }}
            >
              {SOLAR_CITIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            {weatherInfo && (
              <span className="tabular-nums font-semibold" style={{ color: palette.primary }}>
                {weatherInfo.tempC}°C · {weatherInfo.label}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void fetchLiveWeather()}
            disabled={weatherLoading}
            className="inline-flex cursor-pointer items-center gap-1 border px-2 py-1 text-[10px] oma-hover disabled:opacity-50"
            style={{ borderColor: palette.line, color: palette.secondary }}
          >
            <RefreshCw size={11} className={weatherLoading ? 'animate-spin' : ''} />
            {weatherLoading ? 'Loading…' : weatherInfo ? 'Refresh' : 'Live weather'}
          </button>
        </div>

        <pre
          className="overflow-x-auto leading-tight tracking-tight select-none"
          style={{ color: palette.primary }}
          aria-label={`Solar arc from ${arc.sunriseLabel} to ${arc.sunsetLabel}`}
        >
          {arc.arcLines.join('\n')}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums" style={{ color: palette.muted }}>
          <span>Rise {arc.sunriseLabel}</span>
          <span style={{ color: palette.text }}>
            {arc.isDaylight ? `${Math.round(arc.progress * 100)}% day` : 'Night'} · {arc.daylightHoursLabel}
          </span>
          <span>Set {arc.sunsetLabel}</span>
        </div>
        {weatherError && (
          <div className="text-[10px]" style={{ color: palette.muted }}>
            {weatherError}
          </div>
        )}
      </div>
    );
  }

  return null;
};
