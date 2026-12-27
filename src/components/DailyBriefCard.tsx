import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, ChevronRight } from 'lucide-react';
import {
  Appearance,
  AutomationRule,
  EssayEntry,
  GymData,
  MoneyLedger,
  SavedItem,
  TerminalPalette,
  Workspace,
} from '../types';
import { workoutsThisWeekCount } from '../lib/gymData';
import { formatRm, summarizeMonth } from '../lib/money';
import { findActiveAutomation } from '../lib/automations';
import { TerminalButton, TerminalCard } from './TerminalCard';

interface DailyBriefCardProps {
  appearance: Appearance;
  palette: TerminalPalette;
  gym: GymData;
  money: MoneyLedger;
  essays: EssayEntry[];
  automations: AutomationRule[];
  activeWorkspace: Workspace | null;
  dueReminders: SavedItem[];
  timerEndsAt: number;
  nowTick: number;
  onOpenGym: () => void;
  onOpenMoney: () => void;
  onOpenWorkspace: () => void;
  onOpenBrief: () => void;
  onOpenItem: (id: string) => void;
  onToggleEssayFavorite: (essayId: string) => void;
  onStartFocus: (minutes: number) => void;
}

function greetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  if (hour >= 18 && hour < 22) return 'Good evening';
  return 'Quiet night';
}

export const DailyBriefCard: React.FC<DailyBriefCardProps> = ({
  appearance,
  palette,
  gym,
  money,
  essays,
  automations,
  activeWorkspace,
  dueReminders,
  timerEndsAt,
  nowTick,
  onOpenGym,
  onOpenMoney,
  onOpenWorkspace,
  onOpenBrief,
  onOpenItem,
  onToggleEssayFavorite,
  onStartFocus,
}) => {
  const [essayExpanded, setEssayExpanded] = useState(false);

  const now = useMemo(() => new Date(nowTick), [nowTick]);
  const greeting = greetingForHour(now.getHours());
  const dateLabel = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  const activeMode = useMemo(() => findActiveAutomation(automations, now), [automations, now]);

  const weeklyDone = workoutsThisWeekCount(gym.workouts);
  const weeklyGoal = Math.max(1, gym.weeklyGoal);

  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthSummary = useMemo(() => summarizeMonth(money, monthKey), [money, monthKey]);

  const remainingSec = timerEndsAt > 0 ? Math.max(0, Math.ceil((timerEndsAt - nowTick) / 1000)) : 0;

  // Pick a calm daily essay deterministically by day of year (preferring bookmarked? No — fresh daily rotation)
  const dailyEssay = useMemo(() => {
    if (essays.length === 0) return null;
    const start = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
    return essays[dayOfYear % essays.length];
  }, [essays, now]);

  const moneyPrimary =
    monthSummary.remaining !== null ? formatRm(monthSummary.remaining) : formatRm(monthSummary.expenses);
  const moneyDetail =
    monthSummary.remaining !== null ? 'left this month' : 'spent this month';

  return (
    <TerminalCard
      title="Daily brief"
      appearance={appearance}
      palette={palette}
      action={
        <button
          type="button"
          onClick={onOpenBrief}
          className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium hover:underline"
          style={{ color: palette.primary }}
        >
          Full brief
          <ChevronRight size={13} />
        </button>
      }
    >
      {/* Greeting header line (zero-pill metadata with · separators) */}
      <div className="flex flex-col gap-0.5">
        <div
          className="text-lg font-semibold leading-snug tracking-tight"
          style={{ color: palette.text, textWrap: 'balance' }}
        >
          {greeting}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs" style={{ color: palette.muted }}>
          <span>{dateLabel}</span>
          {activeMode && (
            <>
              <span aria-hidden="true">·</span>
              <span style={{ color: palette.secondary }}>{activeMode.name}</span>
            </>
          )}
          {dueReminders.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {dueReminders.length} {dueReminders.length === 1 ? 'reminder due' : 'reminders due'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Quiet 3-column pulse strip separated by hairlines (no nested bordered boxes) */}
      <div
        className="grid gap-3 border-y py-3 sm:grid-cols-3"
        style={{ borderColor: palette.line }}
      >
        <button
          type="button"
          onClick={onOpenGym}
          className="group flex cursor-pointer flex-col items-start gap-0.5 text-left transition-opacity hover:opacity-85"
        >
          <span className="text-[11px] font-medium" style={{ color: palette.muted }}>
            GymMane this week
          </span>
          <span className="text-base font-semibold tabular-nums" style={{ color: palette.text }}>
            {weeklyDone} / {weeklyGoal} sessions
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px]" style={{ color: palette.primary }}>
            {gym.activeWorkout ? `Resume ${gym.activeWorkout.name}` : 'Open training'}
            <ArrowUpRight size={11} />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenMoney}
          className="group flex cursor-pointer flex-col items-start gap-0.5 text-left transition-opacity hover:opacity-85 sm:border-l sm:pl-3"
          style={{ borderColor: palette.line }}
        >
          <span className="text-[11px] font-medium" style={{ color: palette.muted }}>
            Money pulse
          </span>
          <span className="text-base font-semibold tabular-nums" style={{ color: palette.text }}>
            {moneyPrimary}
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px]" style={{ color: palette.primary }}>
            {moneyDetail}
            <ArrowUpRight size={11} />
          </span>
        </button>

        <div
          className="flex flex-col items-start gap-0.5 sm:border-l sm:pl-3"
          style={{ borderColor: palette.line }}
        >
          <span className="text-[11px] font-medium" style={{ color: palette.muted }}>
            Focus session
          </span>
          {timerEndsAt > 0 ? (
            <button
              type="button"
              onClick={onOpenBrief}
              className="cursor-pointer text-base font-semibold tabular-nums hover:underline"
              style={{ color: palette.primary }}
            >
              {remainingSec > 0
                ? `${Math.floor(remainingSec / 60)}:${String(remainingSec % 60).padStart(2, '0')} left`
                : 'Timer finished'}
            </button>
          ) : (
            <div className="flex items-center gap-2 pt-0.5">
              {[15, 25, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onStartFocus(m)}
                  className="cursor-pointer text-sm font-semibold tabular-nums transition-colors hover:underline"
                  style={{ color: palette.primary }}
                >
                  {m}m
                </button>
              ))}
            </div>
          )}
          <span className="text-[11px]" style={{ color: palette.muted }}>
            {timerEndsAt > 0 ? 'Tap to open brief' : 'Start calm sprint'}
          </span>
        </div>
      </div>

      {/* Active workspace & reminders */}
      {(activeWorkspace || dueReminders.length > 0) && (
        <div className="flex flex-col gap-2">
          {activeWorkspace && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                  {activeWorkspace.name}
                </div>
                {activeWorkspace.next && (
                  <div className="truncate text-xs" style={{ color: palette.muted }}>
                    Next: {activeWorkspace.next}
                  </div>
                )}
              </div>
              <TerminalButton
                palette={palette}
                onClick={() => {
                  if (activeWorkspace.nextItemId) onOpenItem(activeWorkspace.nextItemId);
                  else onOpenWorkspace();
                }}
              >
                {activeWorkspace.nextItemId ? 'Open next' : 'Resume'}
              </TerminalButton>
            </div>
          )}

          {dueReminders.length > 0 && (
            <div className="flex flex-col gap-1">
              {dueReminders.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenItem(item.id)}
                  className="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 border-b py-1 text-left text-xs transition-colors hover:opacity-80"
                  style={{ borderColor: `${palette.line}99`, color: palette.text }}
                >
                  <span className="truncate">{item.title}</span>
                  <span className="shrink-0 text-[11px]" style={{ color: palette.muted }}>
                    {item.dueOn || 'Due'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Calm daily reading pick */}
      {dailyEssay && (
        <div
          className="flex flex-col gap-1.5 border-t pt-3"
          style={{ borderColor: palette.line }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px]" style={{ color: palette.muted }}>
              <span>Today&apos;s reading</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize" style={{ color: palette.secondary }}>
                {dailyEssay.topic ?? 'note'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{dailyEssay.readMinutes} min</span>
            </div>
            <button
              type="button"
              aria-label={dailyEssay.favorite ? 'Remove bookmark' : 'Bookmark essay'}
              onClick={() => onToggleEssayFavorite(dailyEssay.id)}
              className="cursor-pointer p-1 oma-hover"
              style={{ color: dailyEssay.favorite ? palette.primary : palette.muted }}
            >
              <Bookmark size={13} fill={dailyEssay.favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div
            className="text-sm font-semibold leading-snug"
            style={{ color: palette.text, fontFamily: "'Lora', Georgia, serif" }}
          >
            {dailyEssay.title}
          </div>
          <p className="max-w-prose text-xs leading-relaxed" style={{ color: essayExpanded ? palette.text : palette.muted }}>
            {essayExpanded ? dailyEssay.body : dailyEssay.excerpt}
          </p>
          <button
            type="button"
            onClick={() => setEssayExpanded((v) => !v)}
            className="w-fit cursor-pointer text-xs font-medium hover:underline"
            style={{ color: palette.primary }}
          >
            {essayExpanded ? 'Show less' : 'Read essay'}
          </button>
        </div>
      )}
    </TerminalCard>
  );
};
