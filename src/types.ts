// Core TypeScript types ported from SHAMBO Android Kotlin models

export enum ThemeProfile {
  GREEN = 'GREEN',
  AMBER = 'AMBER',
  CYAN = 'CYAN',
  PURPLE = 'PURPLE',
}

export interface TerminalPalette {
  background: string;
  panel: string;
  primary: string;
  secondary: string;
  text: string;
  muted: string;
  line: string;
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
  SOLID = 'SOLID',
  IMAGE = 'IMAGE',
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
  PRISM = 'PRISM',
  NOCTURNE = 'NOCTURNE',
  EMBER = 'EMBER',
  TERMINAL = 'TERMINAL',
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
  dock: DockStyle;
  dockOnTop: boolean;
  showBrand: boolean;
  appIndex: AppIndexStyle;
  showPackages: boolean;
  order: HomeSection[];
  hidden: HomeSection[];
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

export type WidgetPlacement = 'Home' | 'Deck' | string; // string = workspaceId

export type HomeWidget =
  | { id: string; kind: 'label'; label: string; style?: LabelWidgetStyle }
  | { id: string; kind: 'zarchiver'; label: string }
  | { id: string; kind: 'pet'; label: string }
  | { id: string; kind: 'reminder'; label: string; itemId: string; title: string; dueOn: string }
  | { id: string; kind: 'countdown'; label: string; title: string; targetDate: string }
  | { id: string; kind: 'stack'; label: string; workspaceId: string; cardIds: string[]; activeIndex: number };

export interface WidgetLayoutState {
  widgets: HomeWidget[];
  placements: Record<string, WidgetPlacement>;
}

export type FeaturePage =
  | { type: 'big_brother'; section: '' | 'scan' | 'library'; query: string; scanResults: string[] }
  | { type: 'workspaces'; query: string; resume?: boolean }
  | { type: 'recipes'; query: string; run?: boolean }
  | { type: 'brief' }
  | { type: 'find'; query: string }
  | { type: 'guide'; parent?: string }
  | { type: 'money'; month?: string; receiptId?: string }
  | { type: 'tools' }
  | { type: 'settings' }
  | { type: 'split'; month?: string }
  | { type: 'calc' }
  | { type: 'pet' }
  | { type: 'item'; id: string; back?: FeaturePage };

export interface ConsoleEntry {
  id: string;
  input: string;
  output: string;
  isError?: boolean;
  timestamp: number;
}
