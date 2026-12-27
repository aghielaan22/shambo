// Core TypeScript types for SHAMBO × Omalauncher + GymMane + Lumen

export enum ThemeProfile {
  // Classic SHAMBO palettes
  GREEN = 'GREEN',
  AMBER = 'AMBER',
  CYAN = 'CYAN',
  PURPLE = 'PURPLE',
  // Omarchy / Omalauncher themes (dark)
  TOKYO_NIGHT = 'TOKYO_NIGHT',
  TOKYO_STORM = 'TOKYO_STORM',
  CATPPUCCIN_MOCHA = 'CATPPUCCIN_MOCHA',
  GRUVBOX = 'GRUVBOX',
  NORD = 'NORD',
  ROSE_PINE = 'ROSE_PINE',
  KANAGAWA = 'KANAGAWA',
  EVERFOREST = 'EVERFOREST',
  DRACULA = 'DRACULA',
  ONE_DARK = 'ONE_DARK',
  SOLARIZED_DARK = 'SOLARIZED_DARK',
  MATTE_BLACK = 'MATTE_BLACK',
  OSAKA_JADE = 'OSAKA_JADE',
  RISTRETTO = 'RISTRETTO',
  ETHEREAL = 'ETHEREAL',
  AYU_DARK = 'AYU_DARK',
  MONOCHROME = 'MONOCHROME',
  // Official Omarchy built-ins (themes.omarchy.org)
  LUMON = 'LUMON',
  MIASMA = 'MIASMA',
  HACKERMAN = 'HACKERMAN',
  RETRO_82 = 'RETRO_82',
  VANTABLACK = 'VANTABLACK',
  WHITE = 'WHITE',
  LAST_HORIZON = 'LAST_HORIZON',
  LUPINE = 'LUPINE',
  SOLITUDE = 'SOLITUDE',
  STARSHIP = 'STARSHIP',
  // Omarchy light themes
  CATPPUCCIN_LATTE = 'CATPPUCCIN_LATTE',
  SOLARIZED_LIGHT = 'SOLARIZED_LIGHT',
  FLEXOKI_LIGHT = 'FLEXOKI_LIGHT',
}

export interface TerminalPalette {
  background: string;
  panel: string;
  primary: string;
  secondary: string;
  text: string;
  muted: string;
  line: string;
  isLight?: boolean;
}

export enum HomeFace {
  GRID = 'GRID',
  SEARCH = 'SEARCH',
  TERMINAL = 'TERMINAL',
  BAUHAUS = 'BAUHAUS',
  MANGA = 'MANGA',
}

export enum LauncherPanel {
  HOME = 'HOME',
  APPS = 'APPS',
  FEATURES = 'FEATURES',
  SYSTEM = 'SYSTEM',
}

export enum LauncherOverlay {
  PALETTE = 'PALETTE',
  CONSOLE = 'CONSOLE',
  DECK = 'DECK',
  APPEARANCE = 'APPEARANCE',
}

export enum BackdropStyle {
  PRISM = 'PRISM',
  AURORA = 'AURORA',
  GRID = 'GRID',
  THEME_MATCH = 'THEME_MATCH',
  ART = 'ART',
  SOLID = 'SOLID',
  IMAGE = 'IMAGE',
}

export enum IconTintMode {
  ORIGINAL = 'ORIGINAL',
  MONOCHROME = 'MONOCHROME',
  GLASS = 'GLASS',
  OUTLINE = 'OUTLINE',
}

export enum ClockStyle {
  DISPLAY = 'DISPLAY',
  STACKED = 'STACKED',
  DIAL = 'DIAL',
  SEGMENTS = 'SEGMENTS',
  MINIMAL = 'MINIMAL',
}

export enum TimeFormat {
  SYSTEM = 'SYSTEM',
  TWELVE = 'TWELVE',
  TWENTY_FOUR = 'TWENTY_FOUR',
}

export enum ClockPosition {
  START = 'START',
  CENTER = 'CENTER',
  END = 'END',
}

export enum Typeface {
  SYSTEM = 'SYSTEM',
  MONO = 'MONO',
  SANS = 'SANS',
  SERIF = 'SERIF',
  HAND = 'HAND',
}

export enum HomeSection {
  FOLDERS = 'FOLDERS',
  CLOCK = 'CLOCK',
  WIDGETS = 'WIDGETS',
  READINGS = 'READINGS',
  RESUME = 'RESUME',
  PINS = 'PINS',
  COMMANDS = 'COMMANDS',
}

export enum DockStyle {
  FLOATING = 'FLOATING',
  FULL = 'FULL',
  COMPACT = 'COMPACT',
}

export enum AppIndexStyle {
  LIST = 'LIST',
  GRID = 'GRID',
  LABELS = 'LABELS',
}

export enum AppearancePreset {
  QUIET_PAPER = 'QUIET_PAPER',
  NIGHT_RICE = 'NIGHT_RICE',
  GLASS_ATELIER = 'GLASS_ATELIER',
  RISOGRAPH = 'RISOGRAPH',
  BLUEPRINT = 'BLUEPRINT',
  PHOSPHOR = 'PHOSPHOR',
  STARRY_ATELIER = 'STARRY_ATELIER',
  CROWN_STUDIO = 'CROWN_STUDIO',
  LILY_POND = 'LILY_POND',
}

export interface GlassSettings {
  enabled: boolean;
  opacity: number;
  blur: number;
  refraction: number;
  dispersion: number;
  lensDepth: number;
  reflection: number;
  reflectionWidth: number;
  lightDirection: number;
  rim: number;
  rimWidth: number;
  tint: number;
  shadow: number;
  corners: number;
  preset?: string;
}

export interface ClockSettings {
  style: ClockStyle;
  format: TimeFormat;
  position: ClockPosition;
  face: Typeface;
  size: number;
  weight: number;
  glow: number;
  showDate: boolean;
  showSeconds: boolean;
}

export interface Appearance {
  palette: ThemeProfile;
  accent: string;
  backdrop: BackdropStyle;
  backdropDim: number;
  backdropZoom: number;
  grain: number;
  scanlines: number;
  backdropImage: string;
  glass: GlassSettings;
  clock: ClockSettings;
  font: Typeface;
  textScale: number;
  textWeight: number;
  tracking: number;
  spacing: number;
  iconScale?: number;
  buttonScale?: number;
  highContrast?: boolean;
  boldLabels?: boolean;
  iconPack?: string;
  dock: DockStyle;
  dockOnTop: boolean;
  showBrand: boolean;
  appIndex: AppIndexStyle;
  showPackages: boolean;
  order: HomeSection[];
  hidden: HomeSection[];
  homeFace?: HomeFace;
  pageCount?: number;
  customPalette?: TerminalPalette | null;
  iconTint?: IconTintMode;
  tiltParallax?: boolean;
  artWallpaperId?: string;
  artAutoRotate?: boolean;
  eInkMode?: boolean;
  grayscaleTone?: 'mono' | 'paper';
  grayscaleSchedule?: {
    enabled: boolean;
    startHour: number;
    endHour: number;
  };
}

export enum GestureAction {
  NONE = 'NONE',
  LOCK_SCREEN = 'LOCK_SCREEN',
  SEARCH = 'SEARCH',
  APPS = 'APPS',
  DECK = 'DECK',
  CONSOLE = 'CONSOLE',
  NOTIFICATIONS = 'NOTIFICATIONS',
}

export interface GestureConfig {
  doubleTapHome: GestureAction;
  swipeDownHeader: GestureAction;
  swipeUpDock: GestureAction;
}

export interface LauncherApp {
  label: string;
  packageName: string;
  component: string;
  category: string;
  iconKey: string;
  accent: string;
  description: string;
  command?: string;
  shortcuts: { id: string; label: string; command: string }[];
}

export type FolderEntry =
  | { type: 'app'; key: string; component: string; label: string }
  | { type: 'shortcut'; key: string; packageName: string; id: string; label: string; command: string };

export interface AppFolder {
  id: string;
  name: string;
  entries: FolderEntry[];
}

export enum ItemKind {
  PHOTO = 'PHOTO',
  SCAN = 'SCAN',
  LINK = 'LINK',
  NOTE = 'NOTE',
  ACTION = 'ACTION',
}

export interface WorkspaceHomeProfile {
  useWorkspaceDock: boolean;
  dockFavorites: string[] | null;
  includeSharedPins: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  next: string;
  nextItemId: string;
  home: WorkspaceHomeProfile;
}

export interface SavedItem {
  id: string;
  kind: ItemKind;
  title: string;
  body: string;
  category: string;
  workspaceId: string;
  suggestion: string;
  dueOn: string;
  createdAt: number;
  tags: string[];
  suggestedTags: string[];
  sourceItemId: string;
  imageDataUrl?: string;
}

export interface Recipe {
  id: string;
  name: string;
  workspaceId: string;
  minutes: number;
  next: string;
}

export interface WorkspaceData {
  spaces: Workspace[];
  items: SavedItem[];
  recipes: Recipe[];
  activeId: string;
  timerEndsAt: number;
  notificationApps: string[];
  later: string[];
}

export enum MoneyKind {
  EXPENSE = 'EXPENSE',
  INCOME = 'INCOME',
}

export interface Transaction {
  id: string;
  kind: MoneyKind;
  sen: number;
  title: string;
  category: string;
  date: string; // YYYY-MM-DD
  receiptId: string;
}

export interface CategoryBudget {
  name: string;
  sen: number;
}

export interface MoneyLedger {
  entries: Transaction[];
  budgets: Record<string, number>; // key: YYYY-MM
  categoryBudgets: Record<string, CategoryBudget[]>;
}

export enum LabelLayout {
  CARD = 'CARD',
  POSTER = 'POSTER',
  VINYL = 'VINYL',
  MINI = 'MINI',
}

export enum LabelBackdrop {
  ART = 'ART',
  GRADIENT = 'GRADIENT',
  GLASS = 'GLASS',
  SOLID = 'SOLID',
}

export enum LabelColors {
  ART = 'ART',
  THEME = 'THEME',
  CUSTOM = 'CUSTOM',
}

export enum LabelArtShape {
  ROUNDED = 'ROUNDED',
  CIRCLE = 'CIRCLE',
  SHARP = 'SHARP',
}

export enum LabelControlsStyle {
  ROUND = 'ROUND',
  PILL = 'PILL',
  MINIMAL = 'MINIMAL',
}

export interface LabelWidgetStyle {
  layout: LabelLayout;
  backdrop: LabelBackdrop;
  colors: LabelColors;
  artShape: LabelArtShape;
  controls: LabelControlsStyle;
  customHue: number;
  cornerDp: number;
  blur: number;
  darkness: number;
  textScale: number;
  showProgress: boolean;
  showTimes: boolean;
  showAlbum: boolean;
  spinVinyl: boolean;
}

export interface CustomOwlWidgetSpec {
  id: string;
  name: string;
  description: string;
  author: string;
  category: 'System' | 'Productivity' | 'Media' | 'Fitness' | 'Photos' | 'Utility';
  kind:
    | 'fetch'
    | 'worldclock'
    | 'notes'
    | 'pomodoro'
    | 'gym_ring'
    | 'lumen_latest'
    | 'quote'
    | 'essay'
    | 'compass'
    | 'quiet_meter'
    | 'breathe'
    | 'habit_grid'
    | 'calc_mini'
    | 'countdown'
    | 'water_log'
    | 'year_progress'
    | 'money_pulse'
    | 'ascii_clock'
    | 'mini_calendar'
    | 'color_swatch'
    | 'shortcut_deck'
    | 'ambient_timer'
    | 'sun_arc'
    | 'app_card'
    | 'custom_text';
  customLines?: string[];
  command?: string;
  launchPackage?: string;
  webUrl?: string;
  subtitle?: string;
  accent?: string;
}

export type WidgetPlacement = 'Home' | 'Deck' | string; // string = workspaceId

export type HomeWidget =
  | { id: string; kind: 'label'; label: string; style?: LabelWidgetStyle; page?: number }
  | { id: string; kind: 'pet'; label: string; page?: number }
  | { id: string; kind: 'reminder'; label: string; itemId: string; title: string; dueOn: string; page?: number }
  | { id: string; kind: 'countdown'; label: string; title: string; targetDate: string; page?: number }
  | { id: string; kind: 'stack'; label: string; workspaceId: string; cardIds: string[]; activeIndex: number; page?: number }
  | { id: string; kind: 'owl'; label: string; owlSpec: CustomOwlWidgetSpec; page?: number };

export interface WidgetLayoutState {
  widgets: HomeWidget[];
  placements: Record<string, WidgetPlacement>;
}

// ==========================================
// GymMane (Offline-first Workout Tracker)
// ==========================================

export type MuscleGroup =
  | 'chest'
  | 'shoulders'
  | 'biceps'
  | 'forearms'
  | 'abs'
  | 'quads'
  | 'adductors'
  | 'upper_back'
  | 'lats'
  | 'lower_back'
  | 'triceps'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export type Equipment =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight'
  | 'Kettlebell'
  | 'Band';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type SetType = 'WU' | 'W' | 'D' | 'F' | 'RP' | 'T';

export interface Exercise {
  id: string;
  name: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  difficulty: Difficulty;
  instructions: string;
  unilateral?: boolean;
  isCustom?: boolean;
}

export interface GymPlace {
  id: string;
  name: string;
  equipment: Equipment[];
}

export interface GymSet {
  id: string;
  type: SetType;
  weight: number;
  reps: number;
  rpe?: number;
  completed: boolean;
  eachSide?: boolean;
}

export interface GymWorkoutExercise {
  id: string;
  exerciseId: string;
  notes: string;
  supersetGroup?: number;
  sets: GymSet[];
}

export interface GymWorkout {
  id: string;
  name: string;
  startedAt: number;
  endedAt: number;
  date: string; // YYYY-MM-DD
  placeId?: string;
  exercises: GymWorkoutExercise[];
  notes: string;
}

export interface GymRoutineExercise {
  exerciseId: string;
  targetSets: number;
  targetReps: string;
  restSec: number;
  notes: string;
  supersetGroup?: number;
}

export interface GymRoutine {
  id: string;
  name: string;
  description: string;
  exercises: GymRoutineExercise[];
}

export interface BodyMeasurement {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  armsCm?: number;
  thighsCm?: number;
}

export interface GymJournalEntry {
  date: string; // YYYY-MM-DD
  mood: 'great' | 'good' | 'okay' | 'tired';
  sleepHours: number;
  steps: number;
  note: string;
}

export interface NutritionEntry {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface Supplement {
  id: string;
  name: string;
  dose: string;
  stock: number;
  takenDates: string[]; // YYYY-MM-DD
}

export interface GymData {
  unit: 'kg' | 'lb';
  weeklyGoal: number;
  activePlaceId: string;
  places: GymPlace[];
  customExercises: Exercise[];
  routines: GymRoutine[];
  workouts: GymWorkout[];
  activeWorkout: GymWorkout | null;
  measurements: BodyMeasurement[];
  journal: GymJournalEntry[];
  nutrition: NutritionEntry[];
  waterCupsByDate: Record<string, number>;
  calorieGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  supplements: Supplement[];
  restTimerSec: number;
}

// ==========================================
// Lumen (Local-first Privacy Photo Gallery)
// ==========================================

export interface LumenFaceTag {
  id: string;
  person: string;
  xPct: number; // 0-100
  yPct: number; // 0-100
}

export interface LumenEditState {
  brightness: number; // 50-150
  contrast: number; // 50-150
  saturation: number; // 0-200
  warmth: number; // -50 to 50
  vignette: number; // 0-100
  rotation: number; // 0, 90, 180, 270
  flipH: boolean;
  flipV: boolean;
  preset: 'original' | 'vivid' | 'mono' | 'film' | 'warm' | 'cool';
  cropRatio: 'free' | '1:1' | '4:3' | '16:9';
}

export interface LumenPhotoMeta {
  id: string;
  title: string;
  caption: string;
  ocrText: string;
  tags: string[];
  albumIds: string[];
  people: LumenFaceTag[];
  favorite: boolean;
  hidden: boolean;
  width: number;
  height: number;
  sizeBytes: number;
  dominantTone: string; // e.g. "emerald", "amber", "cool", "dark", "bright"
  createdAt: number;
  date: string; // YYYY-MM-DD
  mediaType: 'image' | 'cutout' | 'screenshot' | 'receipt';
  edit?: LumenEditState;
  thumbDataUrl?: string; // small compressed preview fallback
}

export interface LumenAlbum {
  id: string;
  name: string;
  createdAt: number;
}

export interface LumenData {
  photos: LumenPhotoMeta[];
  albums: LumenAlbum[];
  vaultPinHash: string | null; // SHA-256 hex hash — never plaintext
  seeded: boolean;
}

// ==========================================
// Notification Inbox & Smart Digest
// ==========================================

export type NotificationPriority = 'urgent' | 'normal' | 'digest';

export interface NotificationItem {
  id: string;
  source: string;
  title: string;
  body: string;
  priority: NotificationPriority;
  createdAt: number;
  read: boolean;
  pinned?: boolean;
  snoozedUntil?: number;
  actionCommand?: string;
}

export interface RadialSlot {
  id: string;
  label: string;
  command: string;
  iconKey: string;
}

// ==========================================
// Smart Automations & Mode Rules
// ==========================================

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  startHour: number; // 0-23
  endHour: number; // 0-23
  preset: AppearancePreset;
  quietDigest: boolean;
  focusMinutes?: number;
  workspaceId?: string;
}

// ==========================================
// Selective Cross-Device Sync (Omalauncher-style)
// ==========================================

export interface DeviceSyncFlags {
  theme: boolean;
  widgets: boolean;
  workspaces: boolean;
  gym: boolean;
  lumenMeta: boolean;
  automations: boolean;
}

export interface SyncedDevice {
  id: string;
  name: string;
  platform: 'Android' | 'Omarchy Linux' | 'Web PWA';
  lastSyncedAt: number;
  connected: boolean;
  flags: DeviceSyncFlags;
}

// ==========================================
// ZaLauncher Essay Reader
// ==========================================

export interface EssayEntry {
  id: string;
  title: string;
  source: string;
  topic?: 'art' | 'music' | 'tech' | 'design';
  excerpt: string;
  body: string;
  readMinutes: number;
  savedAt: number;
  favorite?: boolean;
}

export type FeaturePage =
  | { type: 'big_brother'; section: '' | 'scan' | 'library'; query: string; scanResults: string[] }
  | { type: 'workspaces'; query: string; resume?: boolean }
  | { type: 'recipes'; query: string; run?: boolean }
  | { type: 'brief' }
  | { type: 'inbox' }
  | { type: 'find'; query: string }
  | { type: 'guide'; parent?: string }
  | { type: 'money'; month?: string; receiptId?: string }
  | { type: 'tools' }
  | { type: 'settings' }
  | { type: 'split'; month?: string }
  | { type: 'calc' }
  | { type: 'pet' }
  | { type: 'gym'; tab?: 'train' | 'bodymap' | 'exercises' | 'routines' | 'progress' | 'nutrition' }
  | { type: 'lumen'; tab?: 'photos' | 'capture' | 'scan' | 'search' | 'people' | 'albums' | 'library' | 'vault'; photoId?: string }
  | { type: 'widgets_store' }
  | { type: 'files' }
  | { type: 'item'; id: string; back?: FeaturePage };

export interface ConsoleEntry {
  id: string;
  input: string;
  output: string;
  isError?: boolean;
  timestamp: number;
}
