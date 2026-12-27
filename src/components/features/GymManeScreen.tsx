import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Droplets,
  Dumbbell,
  Flame,
  Play,
  Plus,
  RefreshCw,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  Appearance,
  Difficulty,
  Equipment,
  Exercise,
  GymData,
  GymRoutine,
  GymWorkout,
  GymWorkoutExercise,
  MuscleGroup,
  SetType,
  TerminalPalette,
} from '../../types';
import {
  ALL_EQUIPMENT,
  ALL_MUSCLES,
  allExercises,
  calculatePlatesPerSide,
  computeBestPRs,
  computeMuscleHeatmap,
  estimateOneRepMax,
  exportWorkoutsCsv,
  makeEmptySet,
  MUSCLE_LABELS,
  playRestBeep,
  SET_TYPE_META,
  workoutVolume,
  workoutsThisWeekCount,
} from '../../lib/gymData';
import { todayIsoDate } from '../../lib/money';
import { TerminalButton, TerminalCard, TerminalInput } from '../TerminalCard';
import { BodyMapSvg } from './BodyMapSvg';

type GymTab = 'train' | 'bodymap' | 'exercises' | 'routines' | 'progress' | 'nutrition';

interface GymManeScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  data: GymData;
  initialTab?: GymTab;
  onUpdate: (next: GymData) => void;
  onNotice: (msg: string) => void;
}

const SET_TYPES: SetType[] = ['W', 'WU', 'D', 'F', 'RP', 'T'];

export const GymManeScreen: React.FC<GymManeScreenProps> = ({
  appearance,
  palette,
  data,
  initialTab,
  onUpdate,
  onNotice,
}) => {
  const [tab, setTab] = useState<GymTab>(initialTab ?? (data.activeWorkout ? 'train' : 'bodymap'));
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>([]);
  const [mapMode, setMapMode] = useState<'select' | 'heatmap'>('select');
  const [exQuery, setExQuery] = useState('');
  const [exMuscleFilter, setExMuscleFilter] = useState<MuscleGroup | ''>('');
  const [exEquipFilter, setExEquipFilter] = useState<Equipment | ''>('');
  const [exDiffFilter, setExDiffFilter] = useState<Difficulty | ''>('');
  const [usePlaceFilter, setUsePlaceFilter] = useState(false);

  // Plate calculator modal
  const [plateCalcOpen, setPlateCalcOpen] = useState(false);
  const [plateTarget, setPlateTarget] = useState('100');
  const [plateBar, setPlateBar] = useState(data.unit === 'kg' ? '20' : '45');

  // Rest timer
  const [restLeft, setRestLeft] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Add exercise modal inside active workout
  const [addExOpen, setAddExOpen] = useState(false);
  const [swapExIdx, setSwapExIdx] = useState<number | null>(null);

  // Custom exercise form
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('chest');
  const [newExEquip, setNewExEquip] = useState<Equipment>('Dumbbell');

  // Routine builder
  const [rtName, setRtName] = useState('');
  const [rtDesc, setRtDesc] = useState('');

  // Measurements & Journal & Nutrition forms
  const [bwDraft, setBwDraft] = useState('');
  const [bfDraft, setBfDraft] = useState('');
  const [waistDraft, setWaistDraft] = useState('');
  const [journalMood, setJournalMood] = useState<'great' | 'good' | 'okay' | 'tired'>('good');
  const [journalSleep, setJournalSleep] = useState('7.5');
  const [journalSteps, setJournalSteps] = useState('8000');
  const [journalNote, setJournalNote] = useState('');
  const [mealName, setMealName] = useState('');
  const [mealCal, setMealCal] = useState('');
  const [mealPro, setMealPro] = useState('');
  const [mealCarb, setMealCarb] = useState('');
  const [mealFat, setMealFat] = useState('');

  const catalog = useMemo(() => allExercises(data), [data]);
  const activePlace = useMemo(
    () => data.places.find((p) => p.id === data.activePlaceId) ?? data.places[0],
    [data.activePlaceId, data.places]
  );
  const heatmap = useMemo(() => computeMuscleHeatmap(data.workouts, catalog, 30), [catalog, data.workouts]);
  const prs = useMemo(() => computeBestPRs(data.workouts, catalog), [catalog, data.workouts]);
  const today = todayIsoDate();

  useEffect(() => {
    if (!restRunning) return;
    if (restLeft <= 0) {
      setRestRunning(false);
      playRestBeep();
      onNotice('Rest timer finished.');
      return;
    }
    const id = window.setInterval(() => setRestLeft((s) => s - 1), 1000);
    return () => window.clearInterval(id);
  }, [onNotice, restLeft, restRunning]);

  const startRest = (seconds?: number) => {
    setRestLeft(seconds ?? data.restTimerSec);
    setRestRunning(true);
  };

  const toggleMuscle = (m: MuscleGroup) => {
    setSelectedMuscles((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const startEmptyWorkout = (name = 'Quick Workout', exerciseIds: string[] = []) => {
    const workout: GymWorkout = {
      id: `wk-${Date.now()}`,
      name,
      startedAt: Date.now(),
      endedAt: Date.now(),
      date: today,
      placeId: activePlace?.id,
      notes: '',
      exercises: exerciseIds.map((exerciseId) => ({
        id: `wex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        exerciseId,
        notes: '',
        sets: [makeEmptySet(0, 10, 'W'), makeEmptySet(0, 10, 'W'), makeEmptySet(0, 10, 'W')],
      })),
    };
    onUpdate({ ...data, activeWorkout: workout });
    setTab('train');
  };

  const startRoutine = (routine: GymRoutine) => {
    const workout: GymWorkout = {
      id: `wk-${Date.now()}`,
      name: routine.name,
      startedAt: Date.now(),
      endedAt: Date.now(),
      date: today,
      placeId: activePlace?.id,
      notes: routine.description,
      exercises: routine.exercises.map((re) => ({
        id: `wex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        exerciseId: re.exerciseId,
        notes: re.notes,
        supersetGroup: re.supersetGroup,
        sets: Array.from({ length: Math.max(1, re.targetSets) }, () => makeEmptySet(0, 8, 'W')),
      })),
    };
    onUpdate({ ...data, activeWorkout: workout });
    setTab('train');
    onNotice(`Started routine “${routine.name}”.`);
  };

  const startTargetedFromMap = () => {
    if (selectedMuscles.length === 0) return;
    const allowedEquip = activePlace ? new Set(activePlace.equipment) : null;
    const picks = catalog
      .filter(
        (ex) =>
          ex.primaryMuscles.some((m) => selectedMuscles.includes(m)) &&
          (!allowedEquip || allowedEquip.has(ex.equipment))
      )
      .slice(0, 5)
      .map((ex) => ex.id);
    const label = selectedMuscles.slice(0, 2).map((m) => MUSCLE_LABELS[m]).join(' & ');
    startEmptyWorkout(label || 'Targeted Session', picks);
  };

  const updateActiveWorkout = (fn: (w: GymWorkout) => GymWorkout) => {
    if (!data.activeWorkout) return;
    onUpdate({ ...data, activeWorkout: fn(data.activeWorkout) });
  };

  const finishWorkout = () => {
    if (!data.activeWorkout) return;
    const done: GymWorkout = { ...data.activeWorkout, endedAt: Date.now(), date: today };
    const vol = workoutVolume(done);
    onUpdate({
      ...data,
      workouts: [done, ...data.workouts],
      activeWorkout: null,
    });
    setRestRunning(false);
    onNotice(`Saved “${done.name}” · ${vol.toLocaleString()} ${data.unit} volume.`);
    setTab('progress');
  };

  const filteredExercises = useMemo(() => {
    const q = exQuery.trim().toLowerCase();
    const allowed = usePlaceFilter && activePlace ? new Set(activePlace.equipment) : null;
    return catalog.filter((ex) => {
      if (allowed && !allowed.has(ex.equipment)) return false;
      if (exMuscleFilter && !ex.primaryMuscles.includes(exMuscleFilter) && !ex.secondaryMuscles.includes(exMuscleFilter)) return false;
      if (exEquipFilter && ex.equipment !== exEquipFilter) return false;
      if (exDiffFilter && ex.difficulty !== exDiffFilter) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.primaryMuscles.some((m) => MUSCLE_LABELS[m].toLowerCase().includes(q))) return false;
      return true;
    });
  }, [activePlace, catalog, exDiffFilter, exEquipFilter, exMuscleFilter, exQuery, usePlaceFilter]);

  // 12-week GitHub-style activity heatmap
  const calendarDays = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const w of data.workouts) {
      byDate.set(w.date, (byDate.get(w.date) ?? 0) + 1);
    }
    const days: { date: string; count: number }[] = [];
    const now = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({ date: iso, count: byDate.get(iso) ?? 0 });
    }
    return days;
  }, [data.workouts]);

  const weeklyDone = workoutsThisWeekCount(data.workouts);
  const weeklyGoal = Math.max(1, data.weeklyGoal);
  const ringR = 28;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDash = ringCirc * (1 - Math.min(1, weeklyDone / weeklyGoal));

  const todayMeals = data.nutrition.filter((n) => n.date === today);
  const totals = todayMeals.reduce(
    (acc, m) => ({
      cal: acc.cal + m.calories,
      pro: acc.pro + m.protein,
      carb: acc.carb + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { cal: 0, pro: 0, carb: 0, fat: 0 }
  );
  const waterCups = data.waterCupsByDate[today] ?? 0;

  const plateMath = calculatePlatesPerSide(Number(plateTarget) || 0, Number(plateBar) || 0, data.unit);

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'train', label: data.activeWorkout ? 'Train •' : 'Train' },
              { id: 'bodymap', label: 'Body Map' },
              { id: 'exercises', label: 'Exercises' },
              { id: 'routines', label: 'Routines' },
              { id: 'progress', label: 'Progress' },
              { id: 'nutrition', label: 'Nutrition' },
            ] as { id: GymTab; label: string }[]
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="cursor-pointer whitespace-nowrap border px-3 py-1.5 font-mono text-xs font-semibold transition-colors"
                style={{
                  borderColor: active ? palette.primary : palette.line,
                  backgroundColor: active ? `${palette.primary}20` : palette.panel,
                  color: active ? palette.primary : palette.text,
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdate({ ...data, unit: data.unit === 'kg' ? 'lb' : 'kg' })}
            className="cursor-pointer border px-2.5 py-1.5 font-mono text-xs font-bold uppercase"
            style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.secondary }}
          >
            {data.unit}
          </button>
          <TerminalButton palette={palette} onClick={() => setPlateCalcOpen((v) => !v)}>
            Plates
          </TerminalButton>
        </div>
      </div>

      {/* Live Rest Timer Banner */}
      {(restRunning || restLeft > 0) && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border px-4 py-2 font-mono text-xs"
          style={{ borderColor: palette.primary, backgroundColor: `${palette.primary}18`, color: palette.text }}
        >
          <span className="flex items-center gap-2 font-bold tabular-nums" style={{ color: palette.primary }}>
            <Timer size={15} />
            Rest {Math.floor(restLeft / 60)}:{String(restLeft % 60).padStart(2, '0')}
          </span>
          <div className="flex items-center gap-1.5">
            <TerminalButton palette={palette} onClick={() => setRestLeft((s) => Math.max(0, s - 15))}>-15s</TerminalButton>
            <TerminalButton palette={palette} onClick={() => setRestLeft((s) => s + 15)}>+15s</TerminalButton>
            <TerminalButton palette={palette} onClick={() => { setRestRunning(false); setRestLeft(0); }}>Skip</TerminalButton>
          </div>
        </div>
      )}

      {/* Plate Calculator Drawer */}
      {plateCalcOpen && (
        <TerminalCard
          title={`Barbell Plate Calculator (${data.unit})`}
          appearance={appearance}
          palette={palette}
          action={
            <button type="button" onClick={() => setPlateCalcOpen(false)} className="cursor-pointer" style={{ color: palette.muted }}>
              <X size={16} />
            </button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: palette.muted }}>Target weight ({data.unit})</span>
              <TerminalInput palette={palette} type="number" value={plateTarget} onChange={(e) => setPlateTarget(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span style={{ color: palette.muted }}>Barbell weight ({data.unit})</span>
              <TerminalInput palette={palette} type="number" value={plateBar} onChange={(e) => setPlateBar(e.target.value)} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-xs">
            <span style={{ color: palette.muted }}>Per side:</span>
            {plateMath.plates.length === 0 ? (
              <span style={{ color: palette.text }}>Empty bar</span>
            ) : (
              plateMath.plates.map((p) => (
                <span
                  key={p.weight}
                  className="border px-2.5 py-1 font-bold tabular-nums"
                  style={{ borderColor: palette.primary, color: palette.primary }}
                >
                  {p.count}× {p.weight}{data.unit}
                </span>
              ))
            )}
            {plateMath.remainder > 0 && (
              <span style={{ color: palette.muted }}>({plateMath.remainder}{data.unit} remainder)</span>
            )}
          </div>
        </TerminalCard>
      )}

      {/* ===== BODY MAP TAB ===== */}
      {tab === 'bodymap' && (
        <TerminalCard
          title={mapMode === 'select' ? 'Interactive Muscle Map' : '30-Day Training Heatmap'}
          appearance={appearance}
          palette={palette}
          action={
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMapMode('select')}
                className="cursor-pointer border px-2 py-1 font-mono text-[11px]"
                style={{
                  borderColor: mapMode === 'select' ? palette.primary : palette.line,
                  color: mapMode === 'select' ? palette.primary : palette.muted,
                }}
              >
                Select
              </button>
              <button
                type="button"
                onClick={() => setMapMode('heatmap')}
                className="cursor-pointer border px-2 py-1 font-mono text-[11px]"
                style={{
                  borderColor: mapMode === 'heatmap' ? palette.primary : palette.line,
                  color: mapMode === 'heatmap' ? palette.primary : palette.muted,
                }}
              >
                Heatmap
              </button>
            </div>
          }
        >
          <BodyMapSvg
            palette={palette}
            mode={mapMode}
            selected={selectedMuscles}
            heatmap={heatmap}
            onToggleMuscle={toggleMuscle}
          />
          {mapMode === 'select' ? (
            <div className="flex flex-col gap-3 border-t pt-3" style={{ borderColor: palette.line }}>
              <div className="flex flex-wrap gap-1.5">
                {ALL_MUSCLES.map((m) => {
                  const active = selectedMuscles.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMuscle(m)}
                      className="cursor-pointer border px-2 py-1 font-mono text-[11px]"
                      style={{
                        borderColor: active ? palette.primary : palette.line,
                        backgroundColor: active ? `${palette.primary}20` : 'transparent',
                        color: active ? palette.primary : palette.muted,
                      }}
                    >
                      {MUSCLE_LABELS[m]}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={activePlace?.id ?? ''}
                  onChange={(e) => onUpdate({ ...data, activePlaceId: e.target.value })}
                  className="border px-2.5 py-2 font-mono text-xs"
                  style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                >
                  {data.places.map((p) => (
                    <option key={p.id} value={p.id}>
                      Place: {p.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  {selectedMuscles.length > 0 && (
                    <TerminalButton palette={palette} onClick={() => setSelectedMuscles([])}>
                      Clear
                    </TerminalButton>
                  )}
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    disabled={selectedMuscles.length === 0}
                    onClick={startTargetedFromMap}
                  >
                    <Play size={13} />
                    Start targeted workout
                  </TerminalButton>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t pt-3 font-mono text-xs sm:grid-cols-3" style={{ borderColor: palette.line }}>
              {ALL_MUSCLES.map((m) => (
                <div key={m} className="flex justify-between">
                  <span style={{ color: palette.muted }}>{MUSCLE_LABELS[m]}</span>
                  <span className="tabular-nums font-semibold" style={{ color: heatmap[m] > 0 ? palette.primary : palette.muted }}>
                    {heatmap[m]} sets
                  </span>
                </div>
              ))}
            </div>
          )}
        </TerminalCard>
      )}

      {/* ===== TRAIN TAB ===== */}
      {tab === 'train' && (
        <div className="flex flex-col gap-4">
          {!data.activeWorkout ? (
            <TerminalCard title="Ready to train" appearance={appearance} palette={palette}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold" style={{ color: palette.text }}>
                    Start an offline workout session
                  </div>
                  <div className="text-xs" style={{ color: palette.muted }}>
                    Place: {activePlace?.name} · {data.workouts.length} logged sessions
                  </div>
                </div>
                <TerminalButton palette={palette} variant="primary" onClick={() => startEmptyWorkout()}>
                  <Plus size={14} />
                  Empty workout
                </TerminalButton>
              </div>
              <div className="grid gap-2 pt-2 sm:grid-cols-3">
                {data.routines.map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => startRoutine(rt)}
                    className="flex cursor-pointer flex-col gap-1 border p-3 text-left transition-colors oma-hover hover:border-[var(--shambo-primary)]"
                    style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                  >
                    <span className="text-xs font-bold" style={{ color: palette.primary }}>{rt.name}</span>
                    <span className="text-[11px]" style={{ color: palette.muted }}>{rt.exercises.length} exercises</span>
                  </button>
                ))}
              </div>
            </TerminalCard>
          ) : (
            <>
              <TerminalCard
                title={data.activeWorkout.name}
                appearance={appearance}
                palette={palette}
                action={
                  <div className="flex gap-1.5">
                    <TerminalButton
                      palette={palette}
                      variant="danger"
                      onClick={() => onUpdate({ ...data, activeWorkout: null })}
                    >
                      Discard
                    </TerminalButton>
                    <TerminalButton palette={palette} variant="primary" onClick={finishWorkout}>
                      <Check size={14} />
                      Finish
                    </TerminalButton>
                  </div>
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <input
                    value={data.activeWorkout.name}
                    onChange={(e) => updateActiveWorkout((w) => ({ ...w, name: e.target.value }))}
                    className="border px-2.5 py-1.5 font-mono text-xs font-bold"
                    style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                  />
                  <span className="font-mono tabular-nums" style={{ color: palette.muted }}>
                    Vol: {workoutVolume(data.activeWorkout).toLocaleString()} {data.unit}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <TerminalButton palette={palette} onClick={() => setAddExOpen((v) => !v)}>
                    <Plus size={13} />
                    Add exercise
                  </TerminalButton>
                  <TerminalButton palette={palette} onClick={() => startRest()}>
                    <Timer size={13} />
                    Start rest ({data.restTimerSec}s)
                  </TerminalButton>
                </div>

                {(addExOpen || swapExIdx !== null) && (
                  <div className="flex flex-col gap-2 border-t pt-3" style={{ borderColor: palette.line }}>
                    <div className="flex items-center justify-between text-xs font-semibold" style={{ color: palette.secondary }}>
                      <span>{swapExIdx !== null ? 'Swap exercise' : 'Pick an exercise'}</span>
                      <button type="button" onClick={() => { setAddExOpen(false); setSwapExIdx(null); }} className="cursor-pointer">
                        <X size={14} />
                      </button>
                    </div>
                    <TerminalInput palette={palette} value={exQuery} onChange={(e) => setExQuery(e.target.value)} placeholder="Search exercises..." />
                    <div className="grid max-h-56 gap-1.5 overflow-y-auto sm:grid-cols-2">
                      {catalog
                        .filter((e) => !exQuery || e.name.toLowerCase().includes(exQuery.toLowerCase()))
                        .slice(0, 16)
                        .map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => {
                              if (swapExIdx !== null) {
                                updateActiveWorkout((w) => ({
                                  ...w,
                                  exercises: w.exercises.map((item, idx) =>
                                    idx === swapExIdx ? { ...item, exerciseId: ex.id } : item
                                  ),
                                }));
                                setSwapExIdx(null);
                              } else {
                                const next: GymWorkoutExercise = {
                                  id: `wex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                  exerciseId: ex.id,
                                  notes: '',
                                  sets: [makeEmptySet(0, 10, 'W'), makeEmptySet(0, 10, 'W')],
                                };
                                updateActiveWorkout((w) => ({ ...w, exercises: [...w.exercises, next] }));
                                setAddExOpen(false);
                              }
                            }}
                            className="cursor-pointer border px-3 py-2 text-left text-xs oma-hover"
                            style={{ borderColor: palette.line, color: palette.text }}
                          >
                            <div className="font-semibold">{ex.name}</div>
                            <div className="font-mono text-[10px]" style={{ color: palette.muted }}>
                              {ex.equipment} · {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </TerminalCard>

              {data.activeWorkout.exercises.map((wex, exIdx) => {
                const def = catalog.find((e) => e.id === wex.exerciseId);
                return (
                  <TerminalCard
                    key={wex.id}
                    title={def?.name ?? 'Exercise'}
                    appearance={appearance}
                    palette={palette}
                    action={
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSwapExIdx(exIdx)}
                          title="Swap exercise"
                          className="cursor-pointer p-1.5 oma-hover"
                          style={{ color: palette.secondary }}
                        >
                          <RefreshCw size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveWorkout((w) => ({
                              ...w,
                              exercises: w.exercises.filter((_, i) => i !== exIdx),
                            }))
                          }
                          title="Remove exercise"
                          className="cursor-pointer p-1.5 oma-hover"
                          style={{ color: palette.muted }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    }
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[420px] font-mono text-xs">
                        <thead>
                          <tr style={{ color: palette.muted }} className="text-[10px] uppercase">
                            <th className="py-1 text-left">Set</th>
                            <th className="py-1 text-left">Type</th>
                            <th className="py-1 text-left">{data.unit}</th>
                            <th className="py-1 text-left">Reps</th>
                            <th className="py-1 text-left">RPE</th>
                            <th className="py-1 text-right">Done</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wex.sets.map((s, sIdx) => (
                            <tr key={s.id} className="border-t" style={{ borderColor: `${palette.line}80` }}>
                              <td className="py-1.5 tabular-nums">{sIdx + 1}</td>
                              <td className="py-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextType = SET_TYPES[(SET_TYPES.indexOf(s.type) + 1) % SET_TYPES.length];
                                    updateActiveWorkout((w) => ({
                                      ...w,
                                      exercises: w.exercises.map((it, i) =>
                                        i === exIdx
                                          ? { ...it, sets: it.sets.map((st, j) => (j === sIdx ? { ...st, type: nextType } : st)) }
                                          : it
                                      ),
                                    }));
                                  }}
                                  className="cursor-pointer border px-1.5 py-0.5 text-[10px] font-bold"
                                  style={{ borderColor: SET_TYPE_META[s.type].color, color: SET_TYPE_META[s.type].color }}
                                >
                                  {SET_TYPE_META[s.type].short}
                                </button>
                              </td>
                              <td className="py-1.5">
                                <input
                                  type="number"
                                  value={s.weight || ''}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateActiveWorkout((w) => ({
                                      ...w,
                                      exercises: w.exercises.map((it, i) =>
                                        i === exIdx
                                          ? { ...it, sets: it.sets.map((st, j) => (j === sIdx ? { ...st, weight: Number(e.target.value) || 0 } : st)) }
                                          : it
                                      ),
                                    }))
                                  }
                                  className="w-16 border px-1.5 py-1 tabular-nums"
                                  style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                                />
                              </td>
                              <td className="py-1.5">
                                <input
                                  type="number"
                                  value={s.reps || ''}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateActiveWorkout((w) => ({
                                      ...w,
                                      exercises: w.exercises.map((it, i) =>
                                        i === exIdx
                                          ? { ...it, sets: it.sets.map((st, j) => (j === sIdx ? { ...st, reps: Number(e.target.value) || 0 } : st)) }
                                          : it
                                      ),
                                    }))
                                  }
                                  className="w-14 border px-1.5 py-1 tabular-nums"
                                  style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                                />
                              </td>
                              <td className="py-1.5">
                                <input
                                  type="number"
                                  step="0.5"
                                  min="1"
                                  max="10"
                                  value={s.rpe ?? ''}
                                  placeholder="-"
                                  onChange={(e) =>
                                    updateActiveWorkout((w) => ({
                                      ...w,
                                      exercises: w.exercises.map((it, i) =>
                                        i === exIdx
                                          ? {
                                              ...it,
                                              sets: it.sets.map((st, j) =>
                                                j === sIdx
                                                  ? { ...st, rpe: e.target.value ? Number(e.target.value) : undefined }
                                                  : st
                                              ),
                                            }
                                          : it
                                      ),
                                    }))
                                  }
                                  className="w-12 border px-1.5 py-1 tabular-nums"
                                  style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                                />
                              </td>
                              <td className="py-1.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextDone = !s.completed;
                                    updateActiveWorkout((w) => ({
                                      ...w,
                                      exercises: w.exercises.map((it, i) =>
                                        i === exIdx
                                          ? { ...it, sets: it.sets.map((st, j) => (j === sIdx ? { ...st, completed: nextDone } : st)) }
                                          : it
                                      ),
                                    }));
                                    if (nextDone) startRest();
                                  }}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border"
                                  style={{
                                    borderColor: s.completed ? palette.primary : palette.line,
                                    backgroundColor: s.completed ? palette.primary : 'transparent',
                                    color: s.completed ? palette.background : palette.muted,
                                  }}
                                >
                                  <Check size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <TerminalButton
                        palette={palette}
                        onClick={() => {
                          const last = wex.sets[wex.sets.length - 1];
                          updateActiveWorkout((w) => ({
                            ...w,
                            exercises: w.exercises.map((it, i) =>
                              i === exIdx
                                ? { ...it, sets: [...it.sets, makeEmptySet(last?.weight ?? 0, last?.reps ?? 10, 'W')] }
                                : it
                            ),
                          }));
                        }}
                      >
                        <Plus size={12} />
                        Add set
                      </TerminalButton>
                      <span className="font-mono text-[10px]" style={{ color: palette.muted }}>
                        {def?.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                      </span>
                    </div>
                  </TerminalCard>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ===== EXERCISES TAB ===== */}
      {tab === 'exercises' && (
        <div className="flex flex-col gap-4">
          <TerminalCard title={`Exercise Library (${filteredExercises.length})`} appearance={appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
              <TerminalInput palette={palette} value={exQuery} onChange={(e) => setExQuery(e.target.value)} placeholder="Search..." />
              <select
                value={exMuscleFilter}
                onChange={(e) => setExMuscleFilter(e.target.value as MuscleGroup | '')}
                className="border px-2.5 py-2 text-xs"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                <option value="">All muscles</option>
                {ALL_MUSCLES.map((m) => <option key={m} value={m}>{MUSCLE_LABELS[m]}</option>)}
              </select>
              <select
                value={exEquipFilter}
                onChange={(e) => setExEquipFilter(e.target.value as Equipment | '')}
                className="border px-2.5 py-2 text-xs"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                <option value="">All equipment</option>
                {ALL_EQUIPMENT.map((eq) => <option key={eq} value={eq}>{eq}</option>)}
              </select>
              <select
                value={exDiffFilter}
                onChange={(e) => setExDiffFilter(e.target.value as Difficulty | '')}
                className="border px-2.5 py-2 text-xs"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                <option value="">All levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs" style={{ color: palette.muted }}>
              <input type="checkbox" checked={usePlaceFilter} onChange={(e) => setUsePlaceFilter(e.target.checked)} />
              Filter to active Place equipment ({activePlace?.name})
            </label>
          </TerminalCard>

          <TerminalCard title="Add Custom Exercise" appearance={appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-4">
              <TerminalInput palette={palette} value={newExName} onChange={(e) => setNewExName(e.target.value)} placeholder="Exercise name" />
              <select
                value={newExMuscle}
                onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                className="border px-2 py-2 text-xs"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                {ALL_MUSCLES.map((m) => <option key={m} value={m}>{MUSCLE_LABELS[m]}</option>)}
              </select>
              <select
                value={newExEquip}
                onChange={(e) => setNewExEquip(e.target.value as Equipment)}
                className="border px-2 py-2 text-xs"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                {ALL_EQUIPMENT.map((eq) => <option key={eq} value={eq}>{eq}</option>)}
              </select>
              <TerminalButton
                palette={palette}
                variant="primary"
                onClick={() => {
                  const name = newExName.trim();
                  if (!name) return;
                  const ex: Exercise = {
                    id: `ex-cust-${Date.now()}`,
                    name,
                    primaryMuscles: [newExMuscle],
                    secondaryMuscles: [],
                    equipment: newExEquip,
                    difficulty: 'Intermediate',
                    instructions: 'Custom user exercise.',
                    isCustom: true,
                  };
                  onUpdate({ ...data, customExercises: [ex, ...data.customExercises] });
                  setNewExName('');
                  onNotice(`Added “${name}”.`);
                }}
              >
                <Plus size={13} />
                Add
              </TerminalButton>
            </div>
          </TerminalCard>

          <div className="grid gap-2.5 md:grid-cols-2">
            {filteredExercises.map((ex) => (
              <TerminalCard key={ex.id} title={ex.name} appearance={appearance} palette={palette}>
                <div className="font-mono text-[11px]" style={{ color: palette.secondary }}>
                  {ex.equipment} · {ex.difficulty} · {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                </div>
                <div className="text-xs leading-relaxed" style={{ color: palette.muted }}>
                  {ex.instructions}
                </div>
                <div className="pt-1">
                  <TerminalButton
                    palette={palette}
                    onClick={() => startEmptyWorkout(ex.name, [ex.id])}
                  >
                    <Dumbbell size={13} />
                    Train now
                  </TerminalButton>
                </div>
              </TerminalCard>
            ))}
          </div>
        </div>
      )}

      {/* ===== ROUTINES TAB ===== */}
      {tab === 'routines' && (
        <div className="flex flex-col gap-4">
          <TerminalCard title="Create Routine" appearance={appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-3">
              <TerminalInput palette={palette} value={rtName} onChange={(e) => setRtName(e.target.value)} placeholder="Routine name (e.g. Upper B)" />
              <TerminalInput palette={palette} value={rtDesc} onChange={(e) => setRtDesc(e.target.value)} placeholder="Short focus note" />
              <TerminalButton
                palette={palette}
                variant="primary"
                onClick={() => {
                  const name = rtName.trim();
                  if (!name) return;
                  const next: GymRoutine = {
                    id: `rt-${Date.now()}`,
                    name,
                    description: rtDesc.trim(),
                    exercises: [
                      { exerciseId: 'ex-bench-bb', targetSets: 3, targetReps: '8-10', restSec: 120, notes: '' },
                      { exerciseId: 'ex-cable-row', targetSets: 3, targetReps: '10-12', restSec: 90, notes: '' },
                    ],
                  };
                  onUpdate({ ...data, routines: [...data.routines, next] });
                  setRtName('');
                  setRtDesc('');
                  onNotice(`Created routine “${name}”.`);
                }}
              >
                <Plus size={13} />
                Create
              </TerminalButton>
            </div>
          </TerminalCard>

          <div className="grid gap-3 md:grid-cols-3">
            {data.routines.map((rt) => (
              <TerminalCard key={rt.id} title={rt.name} appearance={appearance} palette={palette}>
                <div className="text-xs" style={{ color: palette.muted }}>
                  {rt.description || 'Saved workout split'}
                </div>
                <div className="flex flex-col gap-1 font-mono text-[11px]" style={{ color: palette.text }}>
                  {rt.exercises.map((re, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="truncate">{catalog.find((e) => e.id === re.exerciseId)?.name ?? re.exerciseId}</span>
                      <span style={{ color: palette.muted }}>{re.targetSets}×{re.targetReps}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <TerminalButton palette={palette} variant="primary" onClick={() => startRoutine(rt)}>
                    <Play size={13} />
                    Start
                  </TerminalButton>
                  <TerminalButton
                    palette={palette}
                    variant="danger"
                    onClick={() => onUpdate({ ...data, routines: data.routines.filter((r) => r.id !== rt.id) })}
                  >
                    <Trash2 size={13} />
                  </TerminalButton>
                </div>
              </TerminalCard>
            ))}
          </div>
        </div>
      )}

      {/* ===== PROGRESS TAB ===== */}
      {tab === 'progress' && (
        <div className="flex flex-col gap-4">
          <TerminalCard
            title="Weekly Goal & Activity (12 weeks)"
            appearance={appearance}
            palette={palette}
            action={
              <TerminalButton palette={palette} onClick={() => exportWorkoutsCsv(data.workouts, catalog, data.unit)}>
                <Download size={13} />
                Export CSV
              </TerminalButton>
            }
          >
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-4">
                <svg width={72} height={72} viewBox="0 0 72 72">
                  <circle cx={36} cy={36} r={ringR} fill="none" stroke={palette.line} strokeWidth={6} />
                  <circle
                    cx={36}
                    cy={36}
                    r={ringR}
                    fill="none"
                    stroke={palette.primary}
                    strokeWidth={6}
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringDash}
                    transform="rotate(-90 36 36)"
                  />
                  <text x={36} y={40} textAnchor="middle" fill={palette.text} fontSize={14} fontWeight={700} className="font-mono tabular-nums">
                    {weeklyDone}/{weeklyGoal}
                  </text>
                </svg>
                <div className="text-xs">
                  <div className="font-semibold" style={{ color: palette.text }}>This week</div>
                  <div className="tabular-nums" style={{ color: palette.muted }}>
                    {data.workouts.length} total workouts
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-12 gap-1">
                {calendarDays.map((d) => (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.count} workout(s)`}
                    className="h-3.5 w-3.5"
                    style={{
                      backgroundColor:
                        d.count === 0 ? `${palette.line}66` : d.count === 1 ? `${palette.primary}99` : palette.primary,
                    }}
                  />
                ))}
              </div>
            </div>
          </TerminalCard>

          <div className="grid gap-4 md:grid-cols-2">
            <TerminalCard title="Personal Records & Est. 1RM" appearance={appearance} palette={palette}>
              {prs.length === 0 ? (
                <div className="text-xs" style={{ color: palette.muted }}>
                  Complete a workout with weight and reps to compute PRs and Epley 1RM.
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 font-mono text-xs">
                  {prs.slice(0, 8).map((pr) => (
                    <div key={pr.exerciseId} className="flex items-center justify-between border-b pb-1" style={{ borderColor: `${palette.line}77` }}>
                      <span className="truncate">{pr.name}</span>
                      <span className="shrink-0 tabular-nums" style={{ color: palette.primary }}>
                        {pr.weight}{data.unit}×{pr.reps} · 1RM {estimateOneRepMax(pr.weight, pr.reps)}{data.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </TerminalCard>

            <TerminalCard title="Bodyweight & Measurements" appearance={appearance} palette={palette}>
              <div className="grid grid-cols-3 gap-2">
                <TerminalInput palette={palette} type="number" value={bwDraft} onChange={(e) => setBwDraft(e.target.value)} placeholder="kg" />
                <TerminalInput palette={palette} type="number" value={bfDraft} onChange={(e) => setBfDraft(e.target.value)} placeholder="BF %" />
                <TerminalInput palette={palette} type="number" value={waistDraft} onChange={(e) => setWaistDraft(e.target.value)} placeholder="Waist cm" />
              </div>
              <TerminalButton
                palette={palette}
                variant="primary"
                onClick={() => {
                  const w = Number(bwDraft);
                  if (!w) return;
                  onUpdate({
                    ...data,
                    measurements: [
                      {
                        id: `bm-${Date.now()}`,
                        date: today,
                        weightKg: w,
                        bodyFatPct: bfDraft ? Number(bfDraft) : undefined,
                        waistCm: waistDraft ? Number(waistDraft) : undefined,
                      },
                      ...data.measurements,
                    ],
                  });
                  setBwDraft(''); setBfDraft(''); setWaistDraft('');
                  onNotice('Logged body measurement.');
                }}
              >
                Log measurement
              </TerminalButton>
              {data.measurements.slice(0, 5).map((m) => (
                <div key={m.id} className="flex justify-between font-mono text-xs tabular-nums">
                  <span style={{ color: palette.muted }}>{m.date}</span>
                  <span style={{ color: palette.text }}>
                    {m.weightKg}kg{m.bodyFatPct ? ` · ${m.bodyFatPct}%` : ''}{m.waistCm ? ` · ${m.waistCm}cm` : ''}
                  </span>
                </div>
              ))}
            </TerminalCard>
          </div>

          <TerminalCard title="Daily Training Journal" appearance={appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-3">
              <select
                value={journalMood}
                onChange={(e) => setJournalMood(e.target.value as 'great' | 'good' | 'okay' | 'tired')}
                className="border px-2.5 py-2 text-xs"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                <option value="great">Mood: Great</option>
                <option value="good">Mood: Good</option>
                <option value="okay">Mood: Okay</option>
                <option value="tired">Mood: Tired</option>
              </select>
              <TerminalInput palette={palette} type="number" step="0.5" value={journalSleep} onChange={(e) => setJournalSleep(e.target.value)} placeholder="Sleep hrs" />
              <TerminalInput palette={palette} type="number" value={journalSteps} onChange={(e) => setJournalSteps(e.target.value)} placeholder="Steps" />
            </div>
            <TerminalInput palette={palette} value={journalNote} onChange={(e) => setJournalNote(e.target.value)} placeholder="Recovery, soreness, or session note..." />
            <TerminalButton
              palette={palette}
              onClick={() => {
                onUpdate({
                  ...data,
                  journal: [
                    { date: today, mood: journalMood, sleepHours: Number(journalSleep) || 0, steps: Number(journalSteps) || 0, note: journalNote.trim() },
                    ...data.journal.filter((j) => j.date !== today),
                  ],
                });
                setJournalNote('');
                onNotice('Saved journal entry.');
              }}
            >
              Save today’s journal
            </TerminalButton>
          </TerminalCard>
        </div>
      )}

      {/* ===== NUTRITION TAB ===== */}
      {tab === 'nutrition' && (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <TerminalCard title={`Macros · ${today}`} appearance={appearance} palette={palette}>
              {[
                { label: 'Calories', value: totals.cal, goal: data.calorieGoal, unit: 'kcal' },
                { label: 'Protein', value: totals.pro, goal: data.proteinGoal, unit: 'g' },
                { label: 'Carbs', value: totals.carb, goal: data.carbsGoal, unit: 'g' },
                { label: 'Fat', value: totals.fat, goal: data.fatGoal, unit: 'g' },
              ].map((row) => (
                <div key={row.label} className="flex flex-col gap-1">
                  <div className="flex justify-between font-mono text-xs tabular-nums">
                    <span style={{ color: palette.text }}>{row.label}</span>
                    <span style={{ color: palette.muted }}>{row.value}/{row.goal} {row.unit}</span>
                  </div>
                  <div className="h-2 w-full" style={{ backgroundColor: `${palette.line}80` }}>
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${Math.min(100, (row.value / Math.max(1, row.goal)) * 100)}%`,
                        backgroundColor: palette.primary,
                      }}
                    />
                  </div>
                </div>
              ))}
            </TerminalCard>

            <TerminalCard title="Water & Supplements" appearance={appearance} palette={palette}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-mono text-sm font-bold tabular-nums" style={{ color: palette.text }}>
                  <Droplets size={16} style={{ color: palette.primary }} />
                  {waterCups} cups today
                </span>
                <div className="flex gap-1.5">
                  <TerminalButton
                    palette={palette}
                    onClick={() => onUpdate({ ...data, waterCupsByDate: { ...data.waterCupsByDate, [today]: Math.max(0, waterCups - 1) } })}
                  >
                    -1
                  </TerminalButton>
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    onClick={() => onUpdate({ ...data, waterCupsByDate: { ...data.waterCupsByDate, [today]: waterCups + 1 } })}
                  >
                    +1 cup
                  </TerminalButton>
                </div>
              </div>
              <div className="flex flex-col gap-2 border-t pt-2.5" style={{ borderColor: palette.line }}>
                {data.supplements.map((sup) => {
                  const taken = sup.takenDates.includes(today);
                  return (
                    <div key={sup.id} className="flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold" style={{ color: palette.text }}>{sup.name}</div>
                        <div className="font-mono text-[10px] tabular-nums" style={{ color: palette.muted }}>
                          {sup.dose} · {sup.stock} left
                        </div>
                      </div>
                      <TerminalButton
                        palette={palette}
                        variant={taken ? 'primary' : 'outline'}
                        onClick={() => {
                          onUpdate({
                            ...data,
                            supplements: data.supplements.map((s) =>
                              s.id !== sup.id
                                ? s
                                : taken
                                ? { ...s, stock: s.stock + 1, takenDates: s.takenDates.filter((d) => d !== today) }
                                : { ...s, stock: Math.max(0, s.stock - 1), takenDates: [...s.takenDates, today] }
                            ),
                          });
                        }}
                      >
                        {taken ? 'Taken' : 'Mark'}
                      </TerminalButton>
                    </div>
                  );
                })}
              </div>
            </TerminalCard>
          </div>

          <TerminalCard title="Log Meal" appearance={appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-6">
              <TerminalInput palette={palette} className="sm:col-span-2" value={mealName} onChange={(e) => setMealName(e.target.value)} placeholder="Meal name" />
              <TerminalInput palette={palette} type="number" value={mealCal} onChange={(e) => setMealCal(e.target.value)} placeholder="kcal" />
              <TerminalInput palette={palette} type="number" value={mealPro} onChange={(e) => setMealPro(e.target.value)} placeholder="P (g)" />
              <TerminalInput palette={palette} type="number" value={mealCarb} onChange={(e) => setMealCarb(e.target.value)} placeholder="C (g)" />
              <TerminalInput palette={palette} type="number" value={mealFat} onChange={(e) => setMealFat(e.target.value)} placeholder="F (g)" />
            </div>
            <TerminalButton
              palette={palette}
              variant="primary"
              onClick={() => {
                if (!mealName.trim()) return;
                onUpdate({
                  ...data,
                  nutrition: [
                    {
                      id: `meal-${Date.now()}`,
                      date: today,
                      name: mealName.trim(),
                      calories: Number(mealCal) || 0,
                      protein: Number(mealPro) || 0,
                      carbs: Number(mealCarb) || 0,
                      fat: Number(mealFat) || 0,
                    },
                    ...data.nutrition,
                  ],
                });
                setMealName(''); setMealCal(''); setMealPro(''); setMealCarb(''); setMealFat('');
              }}
            >
              <Flame size={13} />
              Add meal
            </TerminalButton>
          </TerminalCard>
        </div>
      )}
    </div>
  );
};
