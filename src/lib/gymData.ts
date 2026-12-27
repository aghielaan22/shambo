import {
  Equipment,
  Exercise,
  GymData,
  GymPlace,
  GymRoutine,
  GymSet,
  GymWorkout,
  MuscleGroup,
  SetType,
} from '../types';
import { todayIsoDate } from './money';

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  forearms: 'Forearms',
  abs: 'Abs / Core',
  quads: 'Quads',
  adductors: 'Adductors',
  upper_back: 'Upper Back',
  lats: 'Lats',
  lower_back: 'Lower Back',
  triceps: 'Triceps',
  glutes: 'Glutes',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

export const ALL_MUSCLES: MuscleGroup[] = [
  'chest',
  'shoulders',
  'biceps',
  'forearms',
  'abs',
  'quads',
  'adductors',
  'upper_back',
  'lats',
  'lower_back',
  'triceps',
  'glutes',
  'hamstrings',
  'calves',
];

export const ALL_EQUIPMENT: Equipment[] = [
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Bodyweight',
  'Kettlebell',
  'Band',
];

export const SET_TYPE_META: Record<SetType, { label: string; short: string; color: string }> = {
  WU: { label: 'Warm-up', short: 'WU', color: '#88C0D0' },
  W: { label: 'Working', short: 'W', color: '#A3BE8C' },
  D: { label: 'Drop set', short: 'D', color: '#EBCB8B' },
  F: { label: 'Failure', short: 'F', color: '#BF616A' },
  RP: { label: 'Rest-pause', short: 'RP', color: '#B48EAD' },
  T: { label: 'Top set', short: 'T', color: '#D08770' },
};

export const BUILTIN_EXERCISES: Exercise[] = [
  // Chest
  { id: 'ex-bench-bb', name: 'Barbell Bench Press', primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'shoulders'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Retract shoulder blades, lower bar to mid-chest with control, drive up while keeping feet planted.' },
  { id: 'ex-incline-db', name: 'Incline Dumbbell Press', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'triceps'], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Set bench to 30°. Press dumbbells slightly inward at the top without clanging.' },
  { id: 'ex-cable-fly', name: 'Cable Chest Fly', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders'], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Keep a soft bend in the elbows and hug forward to squeeze inner chest.' },
  { id: 'ex-chest-dip', name: 'Weighted Dip', primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'shoulders'], equipment: 'Bodyweight', difficulty: 'Intermediate', instructions: 'Lean torso slightly forward, descend until shoulders reach elbow level, press tall.' },
  { id: 'ex-pushup', name: 'Push-Up', primaryMuscles: ['chest'], secondaryMuscles: ['triceps', 'abs', 'shoulders'], equipment: 'Bodyweight', difficulty: 'Beginner', instructions: 'Maintain a rigid plank line from head to heel; chest grazes the floor each rep.' },
  { id: 'ex-pec-deck', name: 'Pec Deck Machine', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders'], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Keep upper back pressed against the pad and pause briefly at peak contraction.' },
  { id: 'ex-decline-bb', name: 'Decline Barbell Press', primaryMuscles: ['chest'], secondaryMuscles: ['triceps'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Lower bar to lower sternum and press smoothly to lockout.' },
  { id: 'ex-db-fly', name: 'Flat Dumbbell Fly', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders'], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Lower wide until you feel a chest stretch, keeping elbows softly bent.' },

  // Shoulders
  { id: 'ex-ohp-bb', name: 'Overhead Barbell Press', primaryMuscles: ['shoulders'], secondaryMuscles: ['triceps', 'upper_back', 'abs'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Brace glutes and core, press bar vertically overhead past your forehead.' },
  { id: 'ex-lat-raise', name: 'Dumbbell Lateral Raise', primaryMuscles: ['shoulders'], secondaryMuscles: ['upper_back'], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Raise arms in a slight scapular plane up to shoulder height with zero momentum.' },
  { id: 'ex-cable-lat', name: 'Cable Lateral Raise', primaryMuscles: ['shoulders'], secondaryMuscles: ['upper_back'], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Constant tension from bottom to top; lead with the elbows.' },
  { id: 'ex-face-pull', name: 'Cable Face Pull', primaryMuscles: ['shoulders', 'upper_back'], secondaryMuscles: ['biceps'], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Pull rope toward forehead while externally rotating hands.' },
  { id: 'ex-db-shoulder', name: 'Seated Dumbbell Press', primaryMuscles: ['shoulders'], secondaryMuscles: ['triceps'], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Keep lower back neutral and press straight up to near lockout.' },
  { id: 'ex-rear-delt-fly', name: 'Rear Delt Machine Fly', primaryMuscles: ['shoulders', 'upper_back'], secondaryMuscles: [], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Sweep arms back wide without shrugging traps.' },
  { id: 'ex-kb-press', name: 'Kettlebell Overhead Press', primaryMuscles: ['shoulders'], secondaryMuscles: ['triceps', 'abs'], equipment: 'Kettlebell', difficulty: 'Intermediate', instructions: 'Press cleanly from rack position keeping ribs stacked down.', unilateral: true },

  // Back & Lats
  { id: 'ex-pullup', name: 'Pull-Up', primaryMuscles: ['lats'], secondaryMuscles: ['biceps', 'upper_back', 'forearms'], equipment: 'Bodyweight', difficulty: 'Intermediate', instructions: 'Initiate by depressing shoulder blades, pull chest toward the bar.' },
  { id: 'ex-chinup', name: 'Chin-Up', primaryMuscles: ['lats', 'biceps'], secondaryMuscles: ['upper_back', 'forearms'], equipment: 'Bodyweight', difficulty: 'Intermediate', instructions: 'Supinated grip slightly narrower than shoulders; full dead hang bottom.' },
  { id: 'ex-lat-pulldown', name: 'Lat Pulldown', primaryMuscles: ['lats'], secondaryMuscles: ['biceps', 'upper_back'], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Pull bar to upper collarbone while driving elbows down toward pockets.' },
  { id: 'ex-bb-row', name: 'Barbell Bent-Over Row', primaryMuscles: ['upper_back', 'lats'], secondaryMuscles: ['lower_back', 'biceps', 'forearms'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Hinge to ~45°, keep spine flat, row bar into lower ribs.' },
  { id: 'ex-cable-row', name: 'Seated Cable Row', primaryMuscles: ['upper_back', 'lats'], secondaryMuscles: ['biceps'], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Allow slight scapular reach, then drive elbows back and squeeze.' },
  { id: 'ex-db-row', name: 'Single-Arm Dumbbell Row', primaryMuscles: ['lats', 'upper_back'], secondaryMuscles: ['biceps', 'forearms'], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Pull dumbbell back toward hip rather than straight up to shoulder.', unilateral: true },
  { id: 'ex-chest-sup-row', name: 'Chest-Supported Row', primaryMuscles: ['upper_back'], secondaryMuscles: ['lats', 'biceps'], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Eliminate momentum and focus on full upper back protraction and retraction.' },
  { id: 'ex-deadlift', name: 'Conventional Deadlift', primaryMuscles: ['lower_back', 'glutes', 'hamstrings'], secondaryMuscles: ['upper_back', 'quads', 'forearms'], equipment: 'Barbell', difficulty: 'Advanced', instructions: 'Bar over midfoot, pull slack out, brace core, push the floor away.' },
  { id: 'ex-band-pullapart', name: 'Band Pull-Apart', primaryMuscles: ['upper_back'], secondaryMuscles: ['shoulders'], equipment: 'Band', difficulty: 'Beginner', instructions: 'Hold band at chest height and pull apart until it taps sternum.' },
  { id: 'ex-back-ext', name: '45° Back Extension', primaryMuscles: ['lower_back', 'glutes'], secondaryMuscles: ['hamstrings'], equipment: 'Bodyweight', difficulty: 'Beginner', instructions: 'Hinge at the hips cleanly and squeeze glutes at the top without hyperextending.' },

  // Arms (Biceps, Triceps, Forearms)
  { id: 'ex-bb-curl', name: 'Barbell Curl', primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], equipment: 'Barbell', difficulty: 'Beginner', instructions: 'Keep elbows pinned at your sides and control the eccentric.' },
  { id: 'ex-incline-curl', name: 'Incline Dumbbell Curl', primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Bench at 45° for deep long-head stretch; keep shoulders back.' },
  { id: 'ex-hammer-curl', name: 'Hammer Curl', primaryMuscles: ['biceps', 'forearms'], secondaryMuscles: [], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Neutral grip throughout to emphasize brachialis and brachioradialis.' },
  { id: 'ex-cable-curl', name: 'Cable Rope Curl', primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Maintain steady shoulder position and squeeze at the top.' },
  { id: 'ex-tricep-pushdown', name: 'Cable Tricep Pushdown', primaryMuscles: ['triceps'], secondaryMuscles: [], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Keep elbows tucked and extend fully down to lockout.' },
  { id: 'ex-oh-tricep', name: 'Overhead Cable Extension', primaryMuscles: ['triceps'], secondaryMuscles: [], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Step forward into split stance, flare elbows slightly, stretch behind head.' },
  { id: 'ex-skullcrusher', name: 'EZ-Bar Skullcrusher', primaryMuscles: ['triceps'], secondaryMuscles: [], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Lower bar just past the hairline for long-head stretch, then extend smoothly.' },
  { id: 'ex-close-grip-bench', name: 'Close-Grip Bench Press', primaryMuscles: ['triceps'], secondaryMuscles: ['chest', 'shoulders'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Hands shoulder-width apart, keep elbows tucked close to torso.' },
  { id: 'ex-wrist-curl', name: 'Wrist Curl', primaryMuscles: ['forearms'], secondaryMuscles: [], equipment: 'Dumbbell', difficulty: 'Beginner', instructions: 'Rest forearms on bench and curl through full wrist flexion.' },
  { id: 'ex-farmers-walk', name: 'Farmer’s Carry', primaryMuscles: ['forearms'], secondaryMuscles: ['upper_back', 'abs'], equipment: 'Kettlebell', difficulty: 'Beginner', instructions: 'Tall posture, packed shoulders, brisk controlled steps.' },

  // Legs (Quads, Hamstrings, Glutes, Adductors, Calves)
  { id: 'ex-squat-bb', name: 'Barbell Back Squat', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'lower_back', 'adductors', 'abs'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Brace 360°, sit down between hips keeping knees tracking toes.' },
  { id: 'ex-front-squat', name: 'Front Squat', primaryMuscles: ['quads'], secondaryMuscles: ['glutes', 'abs', 'upper_back'], equipment: 'Barbell', difficulty: 'Advanced', instructions: 'High elbows, upright torso, descend deep and drive vertically.' },
  { id: 'ex-leg-press', name: 'Leg Press', primaryMuscles: ['quads'], secondaryMuscles: ['glutes', 'adductors'], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Lower sled until knees reach ~90° without lifting tailbone off the pad.' },
  { id: 'ex-leg-ext', name: 'Leg Extension', primaryMuscles: ['quads'], secondaryMuscles: [], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Pause 1 second at full knee extension and lower over 2 seconds.' },
  { id: 'ex-bss', name: 'Bulgarian Split Squat', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['adductors', 'hamstrings'], equipment: 'Dumbbell', difficulty: 'Intermediate', instructions: 'Back foot elevated lightly; drop rear knee down and drive through front heel.', unilateral: true },
  { id: 'ex-rdl', name: 'Romanian Deadlift (RDL)', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['lower_back', 'forearms'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Push hips back while keeping bar glued to thighs until deep hamstring stretch.' },
  { id: 'ex-leg-curl-lying', name: 'Lying Leg Curl', primaryMuscles: ['hamstrings'], secondaryMuscles: ['calves'], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Keep hips pinned to pad throughout every rep.' },
  { id: 'ex-leg-curl-seat', name: 'Seated Leg Curl', primaryMuscles: ['hamstrings'], secondaryMuscles: [], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Lock thigh pad snugly for maximum hip flexion stretch.' },
  { id: 'ex-hip-thrust', name: 'Barbell Hip Thrust', primaryMuscles: ['glutes'], secondaryMuscles: ['hamstrings'], equipment: 'Barbell', difficulty: 'Intermediate', instructions: 'Chin tucked, posterior pelvic tilt at lockout, pause at the top.' },
  { id: 'ex-kb-swing', name: 'Kettlebell Swing', primaryMuscles: ['glutes', 'hamstrings'], secondaryMuscles: ['lower_back', 'abs', 'shoulders'], equipment: 'Kettlebell', difficulty: 'Intermediate', instructions: 'Explosive hip hinge, float the bell to chest height with loose arms.' },
  { id: 'ex-adductor', name: 'Hip Adduction Machine', primaryMuscles: ['adductors'], secondaryMuscles: [], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Control the stretch wide and pause briefly in the center.' },
  { id: 'ex-calf-stand', name: 'Standing Calf Raise', primaryMuscles: ['calves'], secondaryMuscles: [], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Pause 2 seconds at the deep bottom stretch, drive high onto big toes.' },
  { id: 'ex-calf-seat', name: 'Seated Calf Raise', primaryMuscles: ['calves'], secondaryMuscles: [], equipment: 'Machine', difficulty: 'Beginner', instructions: 'Targets soleus cleanly with full ankle dorsiflexion.' },
  { id: 'ex-lunges', name: 'Walking Lunges', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'adductors'], equipment: 'Bodyweight', difficulty: 'Beginner', instructions: 'Smooth stride keeping front shin vertical and torso tall.', unilateral: true },

  // Core / Abs
  { id: 'ex-hang-leg', name: 'Hanging Leg Raise', primaryMuscles: ['abs'], secondaryMuscles: ['forearms'], equipment: 'Bodyweight', difficulty: 'Intermediate', instructions: 'Curl pelvis up toward ribs rather than just swinging legs.' },
  { id: 'ex-cable-crunch', name: 'Cable Kneeling Crunch', primaryMuscles: ['abs'], secondaryMuscles: [], equipment: 'Cable', difficulty: 'Beginner', instructions: 'Flex spine downward smoothly keeping hips completely stationary.' },
  { id: 'ex-plank', name: 'Weighted Forearm Plank', primaryMuscles: ['abs'], secondaryMuscles: ['shoulders', 'lower_back'], equipment: 'Bodyweight', difficulty: 'Beginner', instructions: 'Tuck pelvis, squeeze glutes, breathe steadily into your ribs.' },
  { id: 'ex-ab-wheel', name: 'Ab Wheel Rollout', primaryMuscles: ['abs'], secondaryMuscles: ['lats', 'shoulders'], equipment: 'Bodyweight', difficulty: 'Advanced', instructions: 'Maintain posterior pelvic tilt and stop before lower back sags.' },
  { id: 'ex-pallof', name: 'Band Pallof Press', primaryMuscles: ['abs'], secondaryMuscles: ['shoulders'], equipment: 'Band', difficulty: 'Beginner', instructions: 'Resist rotational pull while pressing straight ahead.', unilateral: true },
];

export const DEFAULT_GYM_PLACES: GymPlace[] = [
  {
    id: 'place-commercial',
    name: 'Commercial Gym',
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Band'],
  },
  {
    id: 'place-home-db',
    name: 'Home Dumbbells',
    equipment: ['Dumbbell', 'Bodyweight', 'Band'],
  },
  {
    id: 'place-park',
    name: 'Calisthenics Park',
    equipment: ['Bodyweight', 'Band'],
  },
];

export const DEFAULT_GYM_ROUTINES: GymRoutine[] = [
  {
    id: 'rt-push',
    name: 'Push A',
    description: 'Chest, shoulders & triceps strength focus',
    exercises: [
      { exerciseId: 'ex-bench-bb', targetSets: 4, targetReps: '6-8', restSec: 150, notes: 'Pause 1s on chest' },
      { exerciseId: 'ex-incline-db', targetSets: 3, targetReps: '8-12', restSec: 120, notes: '' },
      { exerciseId: 'ex-lat-raise', targetSets: 4, targetReps: '12-15', restSec: 60, notes: '' },
      { exerciseId: 'ex-tricep-pushdown', targetSets: 3, targetReps: '10-12', restSec: 90, notes: '' },
    ],
  },
  {
    id: 'rt-pull',
    name: 'Pull A',
    description: 'Lats, upper back & biceps',
    exercises: [
      { exerciseId: 'ex-pullup', targetSets: 4, targetReps: '6-10', restSec: 120, notes: 'Full dead hang' },
      { exerciseId: 'ex-cable-row', targetSets: 3, targetReps: '10-12', restSec: 90, notes: '' },
      { exerciseId: 'ex-face-pull', targetSets: 3, targetReps: '15', restSec: 60, notes: '' },
      { exerciseId: 'ex-incline-curl', targetSets: 3, targetReps: '10-12', restSec: 75, notes: '' },
    ],
  },
  {
    id: 'rt-legs',
    name: 'Legs A',
    description: 'Quads, hamstrings, glutes & calves',
    exercises: [
      { exerciseId: 'ex-squat-bb', targetSets: 4, targetReps: '5-8', restSec: 180, notes: '' },
      { exerciseId: 'ex-rdl', targetSets: 3, targetReps: '8-10', restSec: 120, notes: '' },
      { exerciseId: 'ex-leg-curl-seat', targetSets: 3, targetReps: '10-15', restSec: 90, notes: '' },
      { exerciseId: 'ex-calf-stand', targetSets: 4, targetReps: '12-15', restSec: 60, notes: '' },
    ],
  },
];

export function createDefaultGymData(): GymData {
  return {
    unit: 'kg',
    weeklyGoal: 4,
    activePlaceId: 'place-commercial',
    places: [...DEFAULT_GYM_PLACES],
    customExercises: [],
    routines: [...DEFAULT_GYM_ROUTINES],
    workouts: [],
    activeWorkout: null,
    measurements: [],
    journal: [],
    nutrition: [],
    waterCupsByDate: {},
    calorieGoal: 2400,
    proteinGoal: 160,
    carbsGoal: 260,
    fatGoal: 70,
    supplements: [
      { id: 'sup-creatine', name: 'Creatine Monohydrate', dose: '5g', stock: 45, takenDates: [] },
      { id: 'sup-omega', name: 'Omega-3', dose: '2 softgels', stock: 30, takenDates: [] },
    ],
    restTimerSec: 90,
  };
}

export function allExercises(data: GymData): Exercise[] {
  return [...BUILTIN_EXERCISES, ...data.customExercises];
}

export function estimateOneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function workoutVolume(workout: GymWorkout): number {
  let total = 0;
  for (const ex of workout.exercises) {
    for (const s of ex.sets) {
      if (!s.completed || s.type === 'WU') continue;
      const mult = s.eachSide ? 2 : 1;
      total += s.weight * s.reps * mult;
    }
  }
  return Math.round(total);
}

export function computeBestPRs(workouts: GymWorkout[], catalog: Exercise[]) {
  const byEx = new Map<string, { weight: number; reps: number; e1rm: number; date: string }>();
  for (const w of workouts) {
    for (const ex of w.exercises) {
      for (const s of ex.sets) {
        if (!s.completed || s.type === 'WU' || s.weight <= 0 || s.reps <= 0) continue;
        const e1rm = estimateOneRepMax(s.weight, s.reps);
        const prev = byEx.get(ex.exerciseId);
        if (!prev || e1rm > prev.e1rm) {
          byEx.set(ex.exerciseId, { weight: s.weight, reps: s.reps, e1rm, date: w.date });
        }
      }
    }
  }
  return Array.from(byEx.entries())
    .map(([exerciseId, stat]) => ({
      exerciseId,
      name: catalog.find((e) => e.id === exerciseId)?.name ?? exerciseId,
      ...stat,
    }))
    .sort((a, b) => b.e1rm - a.e1rm);
}

export function computeMuscleHeatmap(workouts: GymWorkout[], catalog: Exercise[], days = 30): Record<MuscleGroup, number> {
  const counts: Record<MuscleGroup, number> = {
    chest: 0, shoulders: 0, biceps: 0, forearms: 0, abs: 0, quads: 0, adductors: 0,
    upper_back: 0, lats: 0, lower_back: 0, triceps: 0, glutes: 0, hamstrings: 0, calves: 0,
  };
  const cutoff = Date.now() - days * 86_400_000;
  for (const w of workouts) {
    if (w.endedAt < cutoff) continue;
    for (const ex of w.exercises) {
      const def = catalog.find((c) => c.id === ex.exerciseId);
      if (!def) continue;
      const doneSets = ex.sets.filter((s) => s.completed && s.type !== 'WU').length;
      if (!doneSets) continue;
      for (const m of def.primaryMuscles) counts[m] += doneSets;
      for (const m of def.secondaryMuscles) counts[m] += Math.max(1, Math.round(doneSets * 0.4));
    }
  }
  return counts;
}

export function calculatePlatesPerSide(targetWeight: number, barWeight: number, unit: 'kg' | 'lb') {
  const plates = unit === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];
  let rem = Math.max(0, (targetWeight - barWeight) / 2);
  const result: { weight: number; count: number }[] = [];
  for (const p of plates) {
    const count = Math.floor((rem + 0.0001) / p);
    if (count > 0) {
      result.push({ weight: p, count });
      rem = Math.round((rem - count * p) * 100) / 100;
    }
  }
  return { plates: result, remainder: Math.round(rem * 2 * 100) / 100 };
}

export function workoutsThisWeekCount(workouts: GymWorkout[]): number {
  const now = new Date();
  const day = (now.getDay() + 6) % 7; // Monday start
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  monday.setHours(0, 0, 0, 0);
  const startMs = monday.getTime();
  return workouts.filter((w) => w.endedAt >= startMs).length;
}

export function makeEmptySet(weight = 0, reps = 8, type: SetType = 'W'): GymSet {
  return {
    id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    weight,
    reps,
    completed: false,
  };
}

export function exportWorkoutsCsv(workouts: GymWorkout[], catalog: Exercise[], unit: 'kg' | 'lb'): void {
  const header = ['Date', 'Workout', 'Exercise', 'Set Type', `Weight (${unit})`, 'Reps', 'RPE', 'Completed'].join(',');
  const rows: string[] = [header];
  for (const w of workouts) {
    for (const ex of w.exercises) {
      const name = (catalog.find((c) => c.id === ex.exerciseId)?.name ?? ex.exerciseId).replace(/,/g, ' ');
      for (const s of ex.sets) {
        rows.push([
          w.date,
          w.name.replace(/,/g, ' '),
          name,
          s.type,
          s.weight,
          s.reps,
          s.rpe ?? '',
          s.completed ? 'yes' : 'no',
        ].join(','));
      }
    }
  }
  const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gymmane-workouts-${todayIsoDate()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function playRestBeep(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.38);
  } catch {
    // Audio unavailable
  }
}
