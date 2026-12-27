import React, { useEffect, useState } from 'react';
import { Award, Check, Coins, Flame, Home, Moon, Play, ShoppingBag, Sliders, SlidersHorizontal } from 'lucide-react';
import { Appearance, TerminalPalette } from '../../types';
import {
  ACCESSORY_META,
  coinsForFocusMinutes,
  currentStreak,
  DAILY_QUEST_META,
  DailyQuestId,
  isAccessoryOwned,
  isQuestComplete,
  isSceneOwned,
  paddedSevenDayRecords,
  PET_COLOR_META,
  PET_GESTURES,
  PET_MOOD_LABEL,
  PetAccessory,
  PetColorOption,
  PetGesture,
  PetScene,
  PetSettings,
  PetState,
  PixelSpecies,
  RARITY_COLOR,
  SCENE_META,
  SPECIES_META,
} from '../../lib/pet';
import { PixelPetCanvas } from '../PixelPetCanvas';
import { TerminalButton, TerminalCard, TerminalInput } from '../TerminalCard';

interface UnlockPetScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  settings: PetSettings;
  state: PetState;
  onUpdateSettings: (next: PetSettings) => void;
  onUpdateState: (next: PetState) => void;
  onAddWidget?: (target: 'Home' | 'Deck') => void;
  onNotice: (msg: string) => void;
}

export const UnlockPetScreen: React.FC<UnlockPetScreenProps> = ({
  appearance,
  palette,
  settings,
  state,
  onUpdateSettings,
  onUpdateState,
  onAddWidget,
  onNotice,
}) => {
  const [tab, setTab] = useState<'pet' | 'shop' | 'settings'>('pet');
  const [hopping, setHopping] = useState(false);
  const [happyFlash, setHappyFlash] = useState(false);
  const [particles, setParticles] = useState<{ id: number; glyph: string; x: number }[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!state.focusEndMs) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [state.focusEndMs]);

  const spawnParticle = (glyph: string) => {
    const id = Date.now() + Math.random();
    const x = 30 + Math.random() * 40;
    setParticles((p) => [...p.slice(-5), { id, glyph, x }]);
    window.setTimeout(() => setParticles((p) => p.filter((item) => item.id !== id)), 1000);
  };

  const interact = (gesture: PetGesture) => {
    const isFav = SPECIES_META[settings.pixelSpecies].favorite === gesture;
    if (gesture === PetGesture.JUMP) {
      setHopping(true);
      window.setTimeout(() => setHopping(false), 480);
    }
    setHappyFlash(true);
    window.setTimeout(() => setHappyFlash(false), 700);
    spawnParticle(isFav ? '♥' : '✦');
    if (isFav) onNotice(`${settings.petName} loves ${gesture.toLowerCase().replace('_', ' ')}!`);
  };

  const startFocus = (minutes: number) => {
    const start = Date.now();
    onUpdateState({
      ...state,
      focusStartMs: start,
      focusEndMs: start + minutes * 60_000,
      focusDurationMin: minutes,
      lastFocusOutcome: '',
    });
  };

  const completeFocusEarly = () => {
    const reward = coinsForFocusMinutes(state.focusDurationMin || 25);
    onUpdateState({
      ...state,
      coins: state.coins + reward,
      totalFocusSessions: state.totalFocusSessions + 1,
      focusCompletedToday: true,
      focusStartMs: null,
      focusEndMs: null,
      focusDurationMin: 0,
      lastFocusOutcome: `Completed focus (+${reward} coins)`,
    });
    spawnParticle(`+${reward}`);
  };

  const cancelFocus = () => {
    onUpdateState({
      ...state,
      focusStartMs: null,
      focusEndMs: null,
      focusDurationMin: 0,
      lastFocusOutcome: 'Focus session cancelled',
    });
  };

  const simulateUnlock = () => {
    const nextUnlocks = state.unlocksToday + 1;
    const over = nextUnlocks > settings.dailyUnlockGoal;
    const nextHealth = over ? Math.max(0, state.health - 2) : state.health;
    onUpdateState({
      ...state,
      unlocksToday: nextUnlocks,
      health: nextHealth,
      focusStartMs: null,
      focusEndMs: null,
      focusDurationMin: 0,
    });
  };

  const simulateBreak = () => {
    const gain = Math.min(3, 30 - state.screenOffGainToday);
    onUpdateState({
      ...state,
      screenOffMsToday: state.screenOffMsToday + 30 * 60_000,
      screenOffGainToday: state.screenOffGainToday + Math.max(0, gain),
      health: Math.min(100, state.health + Math.max(0, gain)),
    });
    spawnParticle('+3');
  };

  const claimQuest = (q: DailyQuestId) => {
    if (state.claimedQuestsToday.includes(q) || !isQuestComplete(state, settings, q)) return;
    const reward = DAILY_QUEST_META[q].rewardCoins;
    onUpdateState({
      ...state,
      coins: state.coins + reward,
      claimedQuestsToday: [...state.claimedQuestsToday, q],
    });
    onNotice(`Claimed +${reward} coins.`);
  };

  const buyOrEquipAcc = (acc: PetAccessory) => {
    if (isAccessoryOwned(state, acc)) {
      onUpdateSettings({ ...settings, petAccessory: acc });
      return;
    }
    const meta = ACCESSORY_META[acc];
    if (meta.streakRequirement || meta.focusRequirement || state.coins < meta.priceCoins) return;
    onUpdateState({
      ...state,
      coins: state.coins - meta.priceCoins,
      ownedAccessories: [...state.ownedAccessories, acc],
    });
    onUpdateSettings({ ...settings, petAccessory: acc });
  };

  const buyOrEquipScene = (scene: PetScene) => {
    if (isSceneOwned(state, scene)) {
      onUpdateSettings({ ...settings, petScene: scene });
      return;
    }
    const meta = SCENE_META[scene];
    if (meta.streakRequirement || meta.focusRequirement || state.coins < meta.priceCoins) return;
    onUpdateState({
      ...state,
      coins: state.coins - meta.priceCoins,
      ownedScenes: [...state.ownedScenes, scene],
    });
    onUpdateSettings({ ...settings, petScene: scene });
  };

  const streak = currentStreak(state.history);
  const sevenDays = paddedSevenDayRecords(state.history, state.dayKey);
  const focusSec = state.focusEndMs ? Math.max(0, Math.ceil((state.focusEndMs - now) / 1000)) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <TerminalButton palette={palette} variant={tab === 'pet' ? 'primary' : 'outline'} onClick={() => setTab('pet')}>
            Pet
          </TerminalButton>
          <TerminalButton palette={palette} variant={tab === 'shop' ? 'primary' : 'outline'} onClick={() => setTab('shop')}>
            <ShoppingBag size={14} />
            Shop
          </TerminalButton>
          <TerminalButton palette={palette} variant={tab === 'settings' ? 'primary' : 'outline'} onClick={() => setTab('settings')}>
            <Sliders size={14} />
            Settings
          </TerminalButton>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold tabular-nums" style={{ color: palette.primary }}>
          <span className="inline-flex items-center gap-1">
            <Coins size={14} /> {state.coins}
          </span>
          <span className="inline-flex items-center gap-1" style={{ color: palette.secondary }}>
            <Flame size={14} /> {streak}d streak
          </span>
        </div>
      </div>

      {tab === 'pet' && (
        <div className="grid gap-4 md:grid-cols-2">
          <TerminalCard title={`${settings.petName} · ${PET_MOOD_LABEL[state.mood]}`} appearance={appearance} palette={palette}>
            <div className="flex flex-col items-center gap-3">
              <PixelPetCanvas
                species={settings.pixelSpecies}
                mood={state.mood}
                colorOption={settings.petColor}
                accessory={settings.petAccessory}
                scene={settings.petScene}
                palette={palette}
                size={168}
                hopping={hopping}
                happyFlash={happyFlash}
                particles={particles}
                onClick={() => interact(PetGesture.PAT)}
              />
              <div className="w-full space-y-1 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span style={{ color: palette.muted }}>Health</span>
                  <span className="font-semibold" style={{ color: palette.primary }}>{state.health}/100</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${state.health}%`, backgroundColor: palette.primary }}
                  />
                </div>
                <div className="flex justify-between pt-1">
                  <span style={{ color: palette.muted }}>Unlocks today</span>
                  <span style={{ color: palette.text }}>
                    {state.unlocksToday} / {settings.dailyUnlockGoal}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {PET_GESTURES.map((g) => (
                  <TerminalButton key={g.id} palette={palette} onClick={() => interact(g.id)}>
                    {g.label}
                  </TerminalButton>
                ))}
              </div>
              <div
                className="w-full rounded-lg border px-3 py-2 text-[11px] leading-relaxed"
                style={{ borderColor: palette.line, backgroundColor: `${palette.background}55`, color: palette.muted }}
              >
                <strong style={{ color: palette.text }}>{PET_MOOD_LABEL[state.mood]}</strong> · Favorite move:{' '}
                <span className="capitalize" style={{ color: palette.secondary }}>
                  {SPECIES_META[settings.pixelSpecies].favorite.toLowerCase().replace('_', ' ')}
                </span>
                . Staying under {settings.dailyUnlockGoal} unlocks keeps HP high; 30m breaks restore +3 HP (max +30/day).
              </div>
            </div>
          </TerminalCard>

          <div className="flex flex-col gap-4">
            <TerminalCard title="Focus mode" appearance={appearance} palette={palette}>
              {state.focusEndMs ? (
                <div className="flex flex-col gap-3">
                  <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: palette.primary }}>
                    {Math.floor(focusSec / 60)}:{String(focusSec % 60).padStart(2, '0')}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <TerminalButton palette={palette} variant="primary" onClick={completeFocusEarly}>
                      Finish & earn coins
                    </TerminalButton>
                    <TerminalButton palette={palette} variant="danger" onClick={cancelFocus}>
                      Cancel
                    </TerminalButton>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {[25, 45, 60].map((min) => (
                    <TerminalButton key={min} palette={palette} variant={min === 25 ? 'primary' : 'outline'} onClick={() => startFocus(min)}>
                      <Play size={13} />
                      {min}m (+{coinsForFocusMinutes(min)})
                    </TerminalButton>
                  ))}
                </div>
              )}
              {state.lastFocusOutcome && (
                <div className="text-xs" style={{ color: palette.secondary }}>
                  {state.lastFocusOutcome}
                </div>
              )}
              <div className="flex flex-wrap gap-2 border-t pt-2.5" style={{ borderColor: palette.line }}>
                <TerminalButton palette={palette} variant="ghost" onClick={simulateBreak}>
                  Log 30m break (+3 HP)
                </TerminalButton>
                <TerminalButton palette={palette} variant="ghost" onClick={simulateUnlock}>
                  Log unlock
                </TerminalButton>
              </div>
            </TerminalCard>

            <TerminalCard title="Daily quests" appearance={appearance} palette={palette}>
              <div className="flex flex-col gap-2">
                {Object.values(DailyQuestId).map((q) => {
                  const meta = DAILY_QUEST_META[q];
                  const claimed = state.claimedQuestsToday.includes(q);
                  const complete = isQuestComplete(state, settings, q);
                  return (
                    <div
                      key={q}
                      style={{ borderColor: palette.line, backgroundColor: `${palette.background}55` }}
                      className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium" style={{ color: palette.text }}>
                          {meta.title}
                        </div>
                        <div style={{ color: palette.muted }}>+{meta.rewardCoins} coins</div>
                      </div>
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 font-semibold" style={{ color: palette.primary }}>
                          <Check size={13} /> Claimed
                        </span>
                      ) : (
                        <TerminalButton
                          palette={palette}
                          variant={complete ? 'primary' : 'outline'}
                          disabled={!complete}
                          onClick={() => claimQuest(q)}
                        >
                          Claim
                        </TerminalButton>
                      )}
                    </div>
                  );
                })}
              </div>
            </TerminalCard>
          </div>

          <TerminalCard title="7-day unlocks" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="grid grid-cols-7 items-end gap-2 pt-2" style={{ height: 112 }}>
              {sevenDays.map((rec, i) => {
                const max = Math.max(settings.dailyUnlockGoal, ...sevenDays.map((r) => r?.unlocks ?? 0), 10);
                const pct = rec ? Math.max(8, Math.round((rec.unlocks / max) * 100)) : 4;
                const ok = !rec || rec.unlocks <= rec.goal;
                return (
                  <div key={i} className="flex h-full flex-col items-center justify-end gap-1">
                    <div
                      className="w-full max-w-[36px] rounded-t-md transition-all"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: rec ? (ok ? palette.primary : '#f87171') : `${palette.line}66`,
                      }}
                    />
                    <span className="text-[10px] tabular-nums" style={{ color: palette.muted }}>
                      {rec ? rec.unlocks : '–'}
                    </span>
                  </div>
                );
              })}
            </div>
          </TerminalCard>

          <TerminalCard title="Milestones & unlockables" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Royal Crown (accessory)', current: Math.min(streak, 7), target: 7, unit: 'd streak' },
                { label: 'Deep Space (scene)', current: Math.min(state.totalFocusSessions, 5), target: 5, unit: 'focus' },
                { label: 'Snowfield (scene)', current: Math.min(streak, 14), target: 14, unit: 'd streak' },
              ].map((m) => {
                const pct = Math.min(100, Math.round((m.current / m.target) * 100));
                const done = m.current >= m.target;
                return (
                  <div
                    key={m.label}
                    className="flex flex-col gap-1.5 rounded-lg border p-3 text-xs"
                    style={{ borderColor: done ? palette.primary : palette.line, backgroundColor: `${palette.background}55` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold" style={{ color: palette.text }}>
                        {m.label}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums" style={{ color: done ? palette.primary : palette.muted }}>
                        {m.current}/{m.target}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: palette.primary }} />
                    </div>
                    <span className="text-[10px]" style={{ color: done ? palette.primary : palette.muted }}>
                      {done ? 'Unlocked in Shop' : `${m.target - m.current} more ${m.unit}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </TerminalCard>
        </div>
      )}

      {tab === 'shop' && (
        <div className="grid gap-4 md:grid-cols-2">
          <TerminalCard title="Accessories" appearance={appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(PetAccessory).map((acc) => {
                const meta = ACCESSORY_META[acc];
                const owned = isAccessoryOwned(state, acc);
                const equipped = settings.petAccessory === acc;
                const milestone = meta.streakRequirement
                  ? `${meta.streakRequirement}d streak`
                  : meta.focusRequirement
                  ? `${meta.focusRequirement} focus`
                  : null;
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => buyOrEquipAcc(acc)}
                    disabled={!owned && (!!milestone || state.coins < meta.priceCoins)}
                    style={{
                      borderColor: equipped ? palette.primary : palette.line,
                      backgroundColor: equipped ? `${palette.primary}1F` : `${palette.background}66`,
                    }}
                    className="flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3 text-left text-xs disabled:opacity-45"
                  >
                    <span className="font-semibold" style={{ color: palette.text }}>
                      {meta.label}
                    </span>
                    <span style={{ color: RARITY_COLOR[meta.rarity] }}>
                      {equipped
                        ? 'Equipped'
                        : owned
                        ? 'Equip'
                        : milestone
                        ? milestone
                        : `${meta.priceCoins} coins`}
                    </span>
                  </button>
                );
              })}
            </div>
          </TerminalCard>

          <TerminalCard title="Scenes" appearance={appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(PetScene).map((sc) => {
                const meta = SCENE_META[sc];
                const owned = isSceneOwned(state, sc);
                const equipped = settings.petScene === sc;
                const milestone = meta.streakRequirement
                  ? `${meta.streakRequirement}d streak`
                  : meta.focusRequirement
                  ? `${meta.focusRequirement} focus`
                  : null;
                return (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => buyOrEquipScene(sc)}
                    disabled={!owned && (!!milestone || state.coins < meta.priceCoins)}
                    style={{
                      borderColor: equipped ? palette.primary : palette.line,
                      backgroundColor: equipped ? `${palette.primary}1F` : `${palette.background}66`,
                    }}
                    className="flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3 text-left text-xs disabled:opacity-45"
                  >
                    <span className="font-semibold" style={{ color: palette.text }}>
                      {meta.label}
                    </span>
                    <span style={{ color: RARITY_COLOR[meta.rarity] }}>
                      {equipped
                        ? 'Active'
                        : owned
                        ? 'Apply'
                        : milestone
                        ? milestone
                        : `${meta.priceCoins} coins`}
                    </span>
                  </button>
                );
              })}
            </div>
          </TerminalCard>
        </div>
      )}

      {tab === 'settings' && (
        <TerminalCard title="Companion settings" appearance={appearance} palette={palette}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: palette.muted }}>Pet name</span>
              <TerminalInput
                palette={palette}
                value={settings.petName}
                onChange={(e) => onUpdateSettings({ ...settings, petName: e.target.value.slice(0, 24) })}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: palette.muted }}>Daily unlock goal</span>
              <TerminalInput
                palette={palette}
                type="number"
                min={1}
                max={500}
                value={settings.dailyUnlockGoal}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    dailyUnlockGoal: Math.max(1, Math.min(500, Number(e.target.value) || 40)),
                  })
                }
              />
            </label>
          </div>

          <div className="flex flex-col gap-1.5 text-xs">
            <span style={{ color: palette.muted }}>Species</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(PixelSpecies).map((sp) => (
                <TerminalButton
                  key={sp}
                  palette={palette}
                  variant={settings.pixelSpecies === sp ? 'primary' : 'outline'}
                  onClick={() => onUpdateSettings({ ...settings, pixelSpecies: sp })}
                >
                  {SPECIES_META[sp].label}
                </TerminalButton>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-xs">
            <span style={{ color: palette.muted }}>Color tone</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(PetColorOption).map((col) => (
                <TerminalButton
                  key={col}
                  palette={palette}
                  variant={settings.petColor === col ? 'primary' : 'outline'}
                  onClick={() => onUpdateSettings({ ...settings, petColor: col })}
                >
                  {PET_COLOR_META[col].label}
                </TerminalButton>
              ))}
            </div>
          </div>

          <div className="grid gap-4 border-t pt-3 md:grid-cols-2" style={{ borderColor: palette.line }}>
            <label className="flex flex-col gap-1 text-xs">
              <span className="inline-flex items-center gap-1.5" style={{ color: palette.muted }}>
                <Moon size={12} style={{ color: palette.secondary }} /> Sleep starts (24h)
              </span>
              <select
                value={settings.sleepStartHour}
                onChange={(e) => onUpdateSettings({ ...settings, sleepStartHour: Number(e.target.value) })}
                className="min-h-[42px] rounded-lg border px-3 font-mono text-xs"
                style={{ borderColor: palette.line, backgroundColor: `${palette.background}B0`, color: palette.text }}
              >
                {Array.from({ length: 24 }).map((_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="inline-flex items-center gap-1.5" style={{ color: palette.muted }}>
                <Moon size={12} style={{ color: palette.secondary }} /> Wakes up (24h)
              </span>
              <select
                value={settings.sleepEndHour}
                onChange={(e) => onUpdateSettings({ ...settings, sleepEndHour: Number(e.target.value) })}
                className="min-h-[42px] rounded-lg border px-3 font-mono text-xs"
                style={{ borderColor: palette.line, backgroundColor: `${palette.background}B0`, color: palette.text }}
              >
                {Array.from({ length: 24 }).map((_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </label>
          </div>

          {onAddWidget && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: palette.line }}>
              <span className="mr-auto text-xs" style={{ color: palette.muted }}>
                Pin live Pet widget:
              </span>
              <TerminalButton palette={palette} variant="primary" onClick={() => onAddWidget('Home')}>
                <Home size={13} />+ Home
              </TerminalButton>
              <TerminalButton palette={palette} onClick={() => onAddWidget('Deck')}>
                <SlidersHorizontal size={13} />+ Deck
              </TerminalButton>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs" style={{ color: palette.muted }}>
            <Award size={14} style={{ color: palette.primary }} />
            <span>
              Best streak: {state.bestStreak}d · Total focus sessions: {state.totalFocusSessions}
            </span>
          </div>
        </TerminalCard>
      )}
    </div>
  );
};
