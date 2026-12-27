import type React from 'react';
import {
  Appearance,
  AppearancePreset,
  AppIndexStyle,
  BackdropStyle,
  ClockPosition,
  ClockSettings,
  ClockStyle,
  DockStyle,
  GestureAction,
  GestureConfig,
  GlassSettings,
  HomeFace,
  HomeSection,
  IconTintMode,
  LabelArtShape,
  LabelBackdrop,
  LabelColors,
  LabelControlsStyle,
  LabelLayout,
  LabelWidgetStyle,
  TerminalPalette,
  ThemeProfile,
  TimeFormat,
  Typeface,
} from '../types';

export interface ThemeDefinition {
  title: string;
  keyword: string;
  group: 'Omarchy Dark' | 'Omarchy Light' | 'SHAMBO Classic';
  palette: TerminalPalette;
}

export const THEME_PROFILES: Record<ThemeProfile, ThemeDefinition> = {
  // === Omarchy Dark (authentic Omalauncher ricing palettes) ===
  [ThemeProfile.TOKYO_NIGHT]: {
    title: 'TOKYO NIGHT',
    keyword: 'tokyo',
    group: 'Omarchy Dark',
    palette: {
      background: '#1A1B26',
      panel: '#24283B',
      primary: '#7AA2F7',
      secondary: '#BB9AF7',
      text: '#C0CAF5',
      muted: '#8993B8',
      line: '#3B4261',
      isLight: false,
    },
  },
  [ThemeProfile.TOKYO_STORM]: {
    title: 'TOKYO STORM',
    keyword: 'storm',
    group: 'Omarchy Dark',
    palette: {
      background: '#1F2335',
      panel: '#292E42',
      primary: '#7DCFFF',
      secondary: '#9ECE6A',
      text: '#DCE1F5',
      muted: '#8F9BBF',
      line: '#3D4463',
      isLight: false,
    },
  },
  [ThemeProfile.CATPPUCCIN_MOCHA]: {
    title: 'CATPPUCCIN MOCHA',
    keyword: 'catppuccin',
    group: 'Omarchy Dark',
    palette: {
      background: '#1E1E2E',
      panel: '#28283D',
      primary: '#CBA6F7',
      secondary: '#F5C2E7',
      text: '#CDD6F4',
      muted: '#9399B2',
      line: '#45475A',
      isLight: false,
    },
  },
  [ThemeProfile.GRUVBOX]: {
    title: 'GRUVBOX DARK',
    keyword: 'gruvbox',
    group: 'Omarchy Dark',
    palette: {
      background: '#282828',
      panel: '#32302F',
      primary: '#FABD2F',
      secondary: '#B8BB26',
      text: '#EBDBB2',
      muted: '#A89984',
      line: '#504945',
      isLight: false,
    },
  },
  [ThemeProfile.NORD]: {
    title: 'NORD',
    keyword: 'nord',
    group: 'Omarchy Dark',
    palette: {
      background: '#2E3440',
      panel: '#3B4252',
      primary: '#88C0D0',
      secondary: '#81A1C1',
      text: '#ECEFF4',
      muted: '#A5B1C2',
      line: '#4C566A',
      isLight: false,
    },
  },
  [ThemeProfile.ROSE_PINE]: {
    title: 'ROSÉ PINE',
    keyword: 'rose',
    group: 'Omarchy Dark',
    palette: {
      background: '#191724',
      panel: '#232136',
      primary: '#EBBCBA',
      secondary: '#C4A7E7',
      text: '#E0DEF4',
      muted: '#908CAA',
      line: '#393552',
      isLight: false,
    },
  },
  [ThemeProfile.KANAGAWA]: {
    title: 'KANAGAWA',
    keyword: 'kanagawa',
    group: 'Omarchy Dark',
    palette: {
      background: '#1F1F28',
      panel: '#2A2A37',
      primary: '#7E9CD8',
      secondary: '#E6C384',
      text: '#DCD7BA',
      muted: '#9A9682',
      line: '#424256',
      isLight: false,
    },
  },
  [ThemeProfile.EVERFOREST]: {
    title: 'EVERFOREST',
    keyword: 'everforest',
    group: 'Omarchy Dark',
    palette: {
      background: '#232A2E',
      panel: '#2D353B',
      primary: '#A7C080',
      secondary: '#DBBC7F',
      text: '#D3C6AA',
      muted: '#9DA9A0',
      line: '#475258',
      isLight: false,
    },
  },
  [ThemeProfile.DRACULA]: {
    title: 'DRACULA',
    keyword: 'dracula',
    group: 'Omarchy Dark',
    palette: {
      background: '#282A36',
      panel: '#313444',
      primary: '#BD93F9',
      secondary: '#FF79C6',
      text: '#F8F8F2',
      muted: '#9EA7C9',
      line: '#44475A',
      isLight: false,
    },
  },
  [ThemeProfile.ONE_DARK]: {
    title: 'ONE DARK',
    keyword: 'onedark',
    group: 'Omarchy Dark',
    palette: {
      background: '#21252B',
      panel: '#282C34',
      primary: '#61AFEF',
      secondary: '#98C379',
      text: '#E6EDF3',
      muted: '#939BAE',
      line: '#3E4451',
      isLight: false,
    },
  },
  [ThemeProfile.SOLARIZED_DARK]: {
    title: 'SOLARIZED DARK',
    keyword: 'solarized',
    group: 'Omarchy Dark',
    palette: {
      background: '#002B36',
      panel: '#073642',
      primary: '#2AA198',
      secondary: '#B58900',
      text: '#EEE8D5',
      muted: '#93A1A1',
      line: '#1B4B57',
      isLight: false,
    },
  },
  [ThemeProfile.MATTE_BLACK]: {
    title: 'MATTE BLACK',
    keyword: 'matte',
    group: 'Omarchy Dark',
    palette: {
      background: '#121212',
      panel: '#1B1B1B',
      primary: '#E68E0D',
      secondary: '#EAEAEA',
      text: '#F2F2F2',
      muted: '#969696',
      line: '#333333',
      isLight: false,
    },
  },
  [ThemeProfile.OSAKA_JADE]: {
    title: 'OSAKA JADE',
    keyword: 'jade',
    group: 'Omarchy Dark',
    palette: {
      background: '#111C18',
      panel: '#1A2923',
      primary: '#509475',
      secondary: '#9FE6C3',
      text: '#C1C497',
      muted: '#819A8D',
      line: '#2D443B',
      isLight: false,
    },
  },
  [ThemeProfile.RISTRETTO]: {
    title: 'RISTRETTO',
    keyword: 'ristretto',
    group: 'Omarchy Dark',
    palette: {
      background: '#2C2525',
      panel: '#382F2F',
      primary: '#F38D70',
      secondary: '#F9CC6C',
      text: '#E6D9DB',
      muted: '#A89496',
      line: '#524444',
      isLight: false,
    },
  },
  [ThemeProfile.ETHEREAL]: {
    title: 'ETHEREAL',
    keyword: 'ethereal',
    group: 'Omarchy Dark',
    palette: {
      background: '#060B1E',
      panel: '#111833',
      primary: '#7D82D9',
      secondary: '#C89DC1',
      text: '#FFCEAD',
      muted: '#9E93A6',
      line: '#2B3159',
      isLight: false,
    },
  },
  [ThemeProfile.AYU_DARK]: {
    title: 'AYU DARK',
    keyword: 'ayu',
    group: 'Omarchy Dark',
    palette: {
      background: '#0D1017',
      panel: '#151A24',
      primary: '#FFB454',
      secondary: '#39BAE6',
      text: '#BFBDB6',
      muted: '#7B8290',
      line: '#2A3140',
      isLight: false,
    },
  },
  [ThemeProfile.MONOCHROME]: {
    title: 'MONOCHROME',
    keyword: 'mono',
    group: 'Omarchy Dark',
    palette: {
      background: '#0A0A0A',
      panel: '#141414',
      primary: '#FFFFFF',
      secondary: '#D4D4D4',
      text: '#F5F5F5',
      muted: '#8F8F8F',
      line: '#303030',
      isLight: false,
    },
  },
  // === Official Omarchy Built-ins (themes.omarchy.org) ===
  [ThemeProfile.LUMON]: {
    title: 'LUMON',
    keyword: 'lumon',
    group: 'Omarchy Dark',
    palette: {
      background: '#16242D',
      panel: '#1D2F3B',
      primary: '#8BC9EB',
      secondary: '#B8E0F4',
      text: '#E4F1F8',
      muted: '#83A3B5',
      line: '#2D4858',
      isLight: false,
    },
  },
  [ThemeProfile.MIASMA]: {
    title: 'MIASMA',
    keyword: 'miasma',
    group: 'Omarchy Dark',
    palette: {
      background: '#222222',
      panel: '#2C2C2C',
      primary: '#78824B',
      secondary: '#C9A554',
      text: '#C2C2B0',
      muted: '#8C8C7A',
      line: '#44443B',
      isLight: false,
    },
  },
  [ThemeProfile.HACKERMAN]: {
    title: 'HACKERMAN',
    keyword: 'hackerman',
    group: 'Omarchy Dark',
    palette: {
      background: '#0B0E11',
      panel: '#12181E',
      primary: '#82FB9C',
      secondary: '#50FA7B',
      text: '#D8FBE2',
      muted: '#6E9A7A',
      line: '#1F3B28',
      isLight: false,
    },
  },
  [ThemeProfile.RETRO_82]: {
    title: 'RETRO 82',
    keyword: 'retro82',
    group: 'Omarchy Dark',
    palette: {
      background: '#05182E',
      panel: '#0A2544',
      primary: '#FAA968',
      secondary: '#56C6D0',
      text: '#F2E7D5',
      muted: '#7B9AB8',
      line: '#1A3E66',
      isLight: false,
    },
  },
  [ThemeProfile.VANTABLACK]: {
    title: 'VANTABLACK',
    keyword: 'vanta',
    group: 'Omarchy Dark',
    palette: {
      background: '#000000',
      panel: '#0A0A0A',
      primary: '#8D8D8D',
      secondary: '#D1D1D1',
      text: '#EAEAEA',
      muted: '#707070',
      line: '#242424',
      isLight: false,
    },
  },
  [ThemeProfile.LAST_HORIZON]: {
    title: 'LAST HORIZON',
    keyword: 'horizon',
    group: 'Omarchy Dark',
    palette: {
      background: '#13131A',
      panel: '#1C1C26',
      primary: '#E07A5F',
      secondary: '#F2CC8F',
      text: '#EAE6DF',
      muted: '#8F8A96',
      line: '#323040',
      isLight: false,
    },
  },
  [ThemeProfile.LUPINE]: {
    title: 'LUPINE',
    keyword: 'lupine',
    group: 'Omarchy Dark',
    palette: {
      background: '#181425',
      panel: '#221C35',
      primary: '#B491F2',
      secondary: '#F29CC8',
      text: '#EEE9F8',
      muted: '#9588B0',
      line: '#382F54',
      isLight: false,
    },
  },
  [ThemeProfile.SOLITUDE]: {
    title: 'SOLITUDE',
    keyword: 'solitude',
    group: 'Omarchy Dark',
    palette: {
      background: '#181B20',
      panel: '#21252C',
      primary: '#93B1C6',
      secondary: '#B8CBD9',
      text: '#DFE6EC',
      muted: '#7F8D99',
      line: '#343B45',
      isLight: false,
    },
  },
  [ThemeProfile.STARSHIP]: {
    title: 'STARSHIP',
    keyword: 'starship',
    group: 'Omarchy Dark',
    palette: {
      background: '#14171F',
      panel: '#1D222D',
      primary: '#F4B860',
      secondary: '#76C7F0',
      text: '#E6ECF5',
      muted: '#8692A8',
      line: '#31394A',
      isLight: false,
    },
  },
  // === Omarchy Light ===
  [ThemeProfile.WHITE]: {
    title: 'WHITE',
    keyword: 'white',
    group: 'Omarchy Light',
    palette: {
      background: '#FFFFFF',
      panel: '#F5F5F5',
      primary: '#111111',
      secondary: '#4A4A4A',
      text: '#111111',
      muted: '#6B6B6B',
      line: '#DEDEDE',
      isLight: true,
    },
  },
  [ThemeProfile.CATPPUCCIN_LATTE]: {
    title: 'CATPPUCCIN LATTE',
    keyword: 'latte',
    group: 'Omarchy Light',
    palette: {
      background: '#EFF1F5',
      panel: '#FFFFFF',
      primary: '#8839EF',
      secondary: '#1E66F5',
      text: '#4C4F69',
      muted: '#6C6F85',
      line: '#CCD0DA',
      isLight: true,
    },
  },
  [ThemeProfile.SOLARIZED_LIGHT]: {
    title: 'SOLARIZED LIGHT',
    keyword: 'daylight',
    group: 'Omarchy Light',
    palette: {
      background: '#FDF6E3',
      panel: '#F5EED6',
      primary: '#268BD2',
      secondary: '#2AA198',
      text: '#33484E',
      muted: '#657B83',
      line: '#D6CEB6',
      isLight: true,
    },
  },
  [ThemeProfile.FLEXOKI_LIGHT]: {
    title: 'FLEXOKI LIGHT',
    keyword: 'flexoki',
    group: 'Omarchy Light',
    palette: {
      background: '#FFFCF0',
      panel: '#F2F0E5',
      primary: '#205EA6',
      secondary: '#66800B',
      text: '#100F0F',
      muted: '#6F6E69',
      line: '#CECDC3',
      isLight: true,
    },
  },
  // === Classic SHAMBO ===
  [ThemeProfile.GREEN]: {
    title: 'PHOSPHOR GREEN',
    keyword: 'green',
    group: 'SHAMBO Classic',
    palette: {
      background: '#080B08',
      panel: '#101710',
      primary: '#AAFA82',
      secondary: '#C3DEB2',
      text: '#E8F4E2',
      muted: '#92A68C',
      line: '#354A32',
      isLight: false,
    },
  },
  [ThemeProfile.AMBER]: {
    title: 'RETRO AMBER',
    keyword: 'amber',
    group: 'SHAMBO Classic',
    palette: {
      background: '#100B05',
      panel: '#1B1208',
      primary: '#FFB84D',
      secondary: '#FFD99A',
      text: '#FFF0D5',
      muted: '#B58B52',
      line: '#69451D',
      isLight: false,
    },
  },
  [ThemeProfile.CYAN]: {
    title: 'CYBER CYAN',
    keyword: 'cyan',
    group: 'SHAMBO Classic',
    palette: {
      background: '#050B12',
      panel: '#0A1522',
      primary: '#39DFFF',
      secondary: '#9AEAFF',
      text: '#E0F8FF',
      muted: '#70AFC4',
      line: '#17516C',
      isLight: false,
    },
  },
  [ThemeProfile.PURPLE]: {
    title: 'NEON PURPLE',
    keyword: 'purple',
    group: 'SHAMBO Classic',
    palette: {
      background: '#0C0612',
      panel: '#180D22',
      primary: '#D68AFF',
      secondary: '#EBC1FF',
      text: '#F7E8FF',
      muted: '#AD80C0',
      line: '#56316C',
      isLight: false,
    },
  },
};

export const THEME_ORDER: ThemeProfile[] = [
  ThemeProfile.TOKYO_NIGHT,
  ThemeProfile.TOKYO_STORM,
  ThemeProfile.CATPPUCCIN_MOCHA,
  ThemeProfile.GRUVBOX,
  ThemeProfile.NORD,
  ThemeProfile.ROSE_PINE,
  ThemeProfile.KANAGAWA,
  ThemeProfile.EVERFOREST,
  ThemeProfile.DRACULA,
  ThemeProfile.ONE_DARK,
  ThemeProfile.SOLARIZED_DARK,
  ThemeProfile.MATTE_BLACK,
  ThemeProfile.OSAKA_JADE,
  ThemeProfile.RISTRETTO,
  ThemeProfile.ETHEREAL,
  ThemeProfile.AYU_DARK,
  ThemeProfile.MONOCHROME,
  ThemeProfile.LUMON,
  ThemeProfile.MIASMA,
  ThemeProfile.HACKERMAN,
  ThemeProfile.RETRO_82,
  ThemeProfile.VANTABLACK,
  ThemeProfile.LAST_HORIZON,
  ThemeProfile.LUPINE,
  ThemeProfile.SOLITUDE,
  ThemeProfile.STARSHIP,
  ThemeProfile.WHITE,
  ThemeProfile.CATPPUCCIN_LATTE,
  ThemeProfile.SOLARIZED_LIGHT,
  ThemeProfile.FLEXOKI_LIGHT,
  ThemeProfile.GREEN,
  ThemeProfile.AMBER,
  ThemeProfile.CYAN,
  ThemeProfile.PURPLE,
];

export function nextThemeProfile(current: ThemeProfile): ThemeProfile {
  const idx = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
}

export function validAccent(value: string): string | null {
  const digits = value.trim().replace(/^#/, '');
  if (digits.length === 6 && /^[0-9a-fA-F]{6}$/.test(digits)) {
    return `#${digits.toUpperCase()}`;
  }
  return null;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55;
}

/** Parses Omarchy `colors.toml` (from themes.omarchy.org / ~/.config/omarchy/themes/) */
export function parseOmarchyColorsToml(raw: string): { palette: TerminalPalette | null; error?: string } {
  const kv: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const clean = line.replace(/#(?![0-9a-fA-F]{6}\b).*$/, '').trim();
    const m = clean.match(/^([a-zA-Z0-9_.-]+)\s*=\s*["']?(#[0-9a-fA-F]{6})["']?$/);
    if (m) kv[m[1].toLowerCase()] = m[2].toUpperCase();
  }
  const background = kv.background ?? kv.bg ?? kv.color0;
  const primary = kv.accent ?? kv.primary ?? kv.color4 ?? kv.color12 ?? kv.color2;
  const text = kv.foreground ?? kv.fg ?? kv.text ?? kv.color7 ?? kv.color15;
  if (!background || !primary || !text) {
    return { palette: null, error: 'TOML needs at least background, foreground, and accent hex values.' };
  }
  const light = isLightHex(background);
  return {
    palette: {
      background,
      panel: kv.panel ?? kv.surface ?? kv.selection_background ?? kv.color0 ?? (light ? '#F2F2F2' : '#1E2028'),
      primary,
      secondary: kv.secondary ?? kv.color6 ?? kv.color5 ?? kv.color14 ?? primary,
      text,
      muted: kv.muted ?? kv.color8 ?? (light ? '#6B7280' : '#8E95A6'),
      line: kv.border ?? kv.line ?? kv.color8 ?? (light ? '#D1D5DB' : '#353A4A'),
      isLight: light,
    },
  };
}

export function exportOmarchyColorsToml(p: TerminalPalette, name = 'shambo-custom'): string {
  return [
    `# Omarchy theme: ${name}`,
    `accent = "${p.primary}"`,
    `foreground = "${p.text}"`,
    `background = "${p.background}"`,
    `panel = "${p.panel}"`,
    `secondary = "${p.secondary}"`,
    `muted = "${p.muted}"`,
    `border = "${p.line}"`,
  ].join('\n');
}

export function resolvePalette(appearance: Appearance): TerminalPalette {
  const base =
    appearance.customPalette ??
    THEME_PROFILES[appearance.palette]?.palette ??
    THEME_PROFILES[ThemeProfile.TOKYO_NIGHT].palette;
  const custom = validAccent(appearance.accent);
  if (!custom) return base;
  return { ...base, primary: custom };
}

export function contrastOn(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0A0A0A';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.56 ? '#0E1015' : '#F6F7FA';
}

export function hoverSurface(palette: TerminalPalette): string {
  return palette.isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.08)';
}

export function resolveFontFamily(face: Typeface): string {
  switch (face) {
    case Typeface.MONO:
      return "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
    case Typeface.SERIF:
      return "'Lora', Georgia, serif";
    case Typeface.HAND:
      return "'Caveat', cursive";
    case Typeface.SYSTEM:
      return "system-ui, -apple-system, 'Segoe UI', sans-serif";
    case Typeface.SANS:
    default:
      return "'DM Sans', system-ui, -apple-system, sans-serif";
  }
}

export const ALL_HOME_SECTIONS: HomeSection[] = [
  HomeSection.CLOCK,
  HomeSection.RESUME,
  HomeSection.WIDGETS,
  HomeSection.FOLDERS,
  HomeSection.PINS,
  HomeSection.READINGS,
  HomeSection.COMMANDS,
];

export const HOME_SECTION_LABELS: Record<HomeSection, string> = {
  [HomeSection.FOLDERS]: 'Folders',
  [HomeSection.CLOCK]: 'Clock',
  [HomeSection.WIDGETS]: 'Widgets',
  [HomeSection.READINGS]: 'System fetch',
  [HomeSection.RESUME]: 'Today & focus',
  [HomeSection.PINS]: 'Pinned actions',
  [HomeSection.COMMANDS]: 'Quick commands',
};

export const HOME_FACE_META: Record<HomeFace, { label: string; description: string }> = {
  [HomeFace.GRID]: { label: 'Grid', description: 'Omalauncher tiled paged grid' },
  [HomeFace.SEARCH]: { label: 'Search', description: 'Instant omnibox across everything (KISS)' },
  [HomeFace.TERMINAL]: { label: 'Terminal', description: 'Fetch readout & embedded prompt' },
  [HomeFace.BAUHAUS]: { label: 'Bauhaus', description: 'Geometric poster clock & blocks' },
  [HomeFace.MANGA]: { label: 'Manga', description: 'Bold monochrome editorial panels' },
};

export const DEFAULT_GLASS: GlassSettings = {
  enabled: false,
  opacity: 0.86,
  blur: 0.2,
  refraction: 0.25,
  dispersion: 0.12,
  lensDepth: 0.15,
  reflection: 0.25,
  reflectionWidth: 0.25,
  lightDirection: 0.13,
  rim: 0.45,
  rimWidth: 0.28,
  tint: 0.08,
  shadow: 0.22,
  corners: 0.16,
};

export const DEFAULT_CLOCK: ClockSettings = {
  style: ClockStyle.DISPLAY,
  format: TimeFormat.TWENTY_FOUR,
  position: ClockPosition.START,
  face: Typeface.MONO,
  size: 0.68,
  weight: 0.72,
  glow: 0,
  showDate: true,
  showSeconds: true,
};

export const DEFAULT_APPEARANCE: Appearance = {
  palette: ThemeProfile.TOKYO_NIGHT,
  accent: '',
  backdrop: BackdropStyle.GRID,
  backdropDim: 0.22,
  backdropZoom: 0,
  grain: 0.08,
  scanlines: 0,
  backdropImage: '',
  glass: { ...DEFAULT_GLASS },
  clock: { ...DEFAULT_CLOCK },
  font: Typeface.MONO,
  textScale: 0.42,
  textWeight: 0.45,
  tracking: 0.18,
  spacing: 0.34,
  iconScale: 1,
  buttonScale: 1,
  highContrast: false,
  boldLabels: false,
  iconPack: '',
  dock: DockStyle.FULL,
  dockOnTop: false,
  showBrand: true,
  appIndex: AppIndexStyle.GRID,
  showPackages: false,
  order: [...ALL_HOME_SECTIONS],
  hidden: [],
  homeFace: HomeFace.GRID,
  pageCount: 3,
  iconTint: IconTintMode.ORIGINAL,
  tiltParallax: false,
};

export interface PresetDefinition {
  id: AppearancePreset;
  label: string;
  subtitle: string;
  swatches: [string, string, string];
  gallery?: boolean;
  artWallpaperId?: string;
}

export const PRESET_ORDER: PresetDefinition[] = [
  {
    id: AppearancePreset.QUIET_PAPER,
    label: 'Quiet Paper',
    subtitle: 'Warm matte reading desk',
    swatches: ['#FFFCF0', '#205EA6', '#66800B'],
  },
  {
    id: AppearancePreset.NIGHT_RICE,
    label: 'Night Rice',
    subtitle: 'Sharp Omarchy tiling',
    swatches: ['#1A1B26', '#7AA2F7', '#BB9AF7'],
  },
  {
    id: AppearancePreset.GLASS_ATELIER,
    label: 'Glass Atelier',
    subtitle: 'Soft frosted liquid depth',
    swatches: ['#1E1E2E', '#CBA6F7', '#F5C2E7'],
  },
  {
    id: AppearancePreset.RISOGRAPH,
    label: 'Risograph Ink',
    subtitle: 'Bold monochrome print',
    swatches: ['#FFFFFF', '#111111', '#4A4A4A'],
  },
  {
    id: AppearancePreset.BLUEPRINT,
    label: 'Midnight Blueprint',
    subtitle: 'Drafted precision grid',
    swatches: ['#16242D', '#8BC9EB', '#B8E0F4'],
  },
  {
    id: AppearancePreset.PHOSPHOR,
    label: 'Phosphor CRT',
    subtitle: 'Calm classic terminal',
    swatches: ['#080B08', '#AAFA82', '#C3DEB2'],
  },
  {
    id: AppearancePreset.STARRY_ATELIER,
    label: 'Starry Atelier',
    subtitle: 'Van Gogh impasto & frosted glass',
    swatches: ['#153263', '#E8C55A', '#7AA2F7'],
    gallery: true,
    artWallpaperId: 'starry-swirl',
  },
  {
    id: AppearancePreset.CROWN_STUDIO,
    label: 'Crown Studio',
    subtitle: 'Basquiat raw chalk & warm ochre',
    swatches: ['#1D1E20', '#C99B42', '#B5472E'],
    gallery: true,
    artWallpaperId: 'crown-graffiti',
  },
  {
    id: AppearancePreset.LILY_POND,
    label: 'Lily Pond',
    subtitle: 'Monet dusk calm & soft mist',
    swatches: ['#3A5564', '#9EB6B8', '#C6A6B5'],
    gallery: true,
    artWallpaperId: 'water-lilies',
  },
];

export function presetSettings(preset: AppearancePreset): Appearance {
  switch (preset) {
    case AppearancePreset.QUIET_PAPER:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.FLEXOKI_LIGHT,
        customPalette: null,
        accent: '',
        backdrop: BackdropStyle.SOLID,
        backdropDim: 0,
        grain: 0.06,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: false, corners: 0.14, shadow: 0.06 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.STACKED,
          face: Typeface.SERIF,
          position: ClockPosition.CENTER,
          size: 0.64,
          weight: 0.6,
          glow: 0,
          showSeconds: false,
        },
        font: Typeface.SERIF,
        spacing: 0.56,
        tracking: 0.12,
        dock: DockStyle.FLOATING,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.OUTLINE,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.GLASS_ATELIER:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.CATPPUCCIN_MOCHA,
        customPalette: null,
        accent: '',
        backdrop: BackdropStyle.AURORA,
        backdropDim: 0.28,
        grain: 0.05,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: true, opacity: 0.68, blur: 0.42, rim: 0.65, corners: 0.56, shadow: 0.34 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.STACKED,
          face: Typeface.SANS,
          position: ClockPosition.CENTER,
          size: 0.66,
          weight: 0.65,
          glow: 0.2,
          showSeconds: false,
        },
        font: Typeface.SANS,
        spacing: 0.46,
        tracking: 0.1,
        dock: DockStyle.FLOATING,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.GLASS,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.RISOGRAPH:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.WHITE,
        customPalette: null,
        accent: '',
        backdrop: BackdropStyle.SOLID,
        backdropDim: 0,
        grain: 0.1,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: false, corners: 0, shadow: 0 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.MINIMAL,
          face: Typeface.MONO,
          position: ClockPosition.START,
          size: 0.72,
          weight: 0.85,
          glow: 0,
          showSeconds: false,
        },
        font: Typeface.MONO,
        spacing: 0.36,
        tracking: 0.22,
        dock: DockStyle.FULL,
        homeFace: HomeFace.MANGA,
        iconTint: IconTintMode.OUTLINE,
        tiltParallax: false,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.BLUEPRINT:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.LUMON,
        customPalette: null,
        accent: '',
        backdrop: BackdropStyle.GRID,
        backdropDim: 0.16,
        grain: 0.04,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: true, opacity: 0.88, blur: 0.12, rim: 0.5, corners: 0.08, shadow: 0.1 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.SEGMENTS,
          face: Typeface.MONO,
          position: ClockPosition.START,
          size: 0.68,
          weight: 0.72,
          glow: 0.12,
          showSeconds: true,
        },
        font: Typeface.MONO,
        spacing: 0.3,
        tracking: 0.24,
        dock: DockStyle.FULL,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.MONOCHROME,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.PHOSPHOR:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.GREEN,
        customPalette: null,
        accent: '',
        backdrop: BackdropStyle.GRID,
        backdropDim: 0.44,
        scanlines: 0.18,
        grain: 0.14,
        glass: { ...DEFAULT_GLASS, enabled: false, corners: 0.04, shadow: 0 },
        clock: { ...DEFAULT_CLOCK, style: ClockStyle.SEGMENTS, size: 0.7, glow: 0.25 },
        font: Typeface.MONO,
        tracking: 0.28,
        spacing: 0.24,
        dock: DockStyle.FULL,
        homeFace: HomeFace.TERMINAL,
        iconTint: IconTintMode.MONOCHROME,
        tiltParallax: false,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.STARRY_ATELIER:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.TOKYO_NIGHT,
        customPalette: null,
        accent: '#E8C55A',
        backdrop: BackdropStyle.ART,
        artWallpaperId: 'starry-swirl',
        backdropDim: 0.38,
        grain: 0.05,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: true, opacity: 0.72, blur: 0.46, rim: 0.58, corners: 0.38, shadow: 0.34 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.STACKED,
          face: Typeface.SERIF,
          position: ClockPosition.CENTER,
          size: 0.66,
          weight: 0.62,
          glow: 0.18,
          showSeconds: false,
        },
        font: Typeface.SERIF,
        spacing: 0.5,
        tracking: 0.11,
        dock: DockStyle.FLOATING,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.GLASS,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.CROWN_STUDIO:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.GRUVBOX,
        customPalette: null,
        accent: '#D8A44C',
        backdrop: BackdropStyle.ART,
        artWallpaperId: 'crown-graffiti',
        backdropDim: 0.34,
        grain: 0.09,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: true, opacity: 0.78, blur: 0.32, rim: 0.42, corners: 0.12, shadow: 0.28 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.DISPLAY,
          face: Typeface.HAND,
          position: ClockPosition.START,
          size: 0.68,
          weight: 0.7,
          glow: 0.08,
          showSeconds: false,
        },
        font: Typeface.SANS,
        spacing: 0.46,
        tracking: 0.12,
        dock: DockStyle.FLOATING,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.MONOCHROME,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.LILY_POND:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.NORD,
        customPalette: null,
        accent: '#C6A6B5',
        backdrop: BackdropStyle.ART,
        artWallpaperId: 'water-lilies',
        backdropDim: 0.42,
        grain: 0.04,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: true, opacity: 0.7, blur: 0.5, rim: 0.5, corners: 0.48, shadow: 0.26 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.MINIMAL,
          face: Typeface.SERIF,
          position: ClockPosition.CENTER,
          size: 0.62,
          weight: 0.52,
          glow: 0.1,
          showSeconds: false,
        },
        font: Typeface.SERIF,
        spacing: 0.54,
        tracking: 0.1,
        dock: DockStyle.FLOATING,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.GLASS,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.NIGHT_RICE:
    default:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.TOKYO_NIGHT,
        customPalette: null,
        accent: '',
        backdrop: BackdropStyle.THEME_MATCH,
        backdropDim: 0.18,
        grain: 0.05,
        scanlines: 0,
        glass: { ...DEFAULT_GLASS, enabled: true, opacity: 0.84, blur: 0.18, corners: 0.14, rim: 0.45 },
        clock: { ...DEFAULT_CLOCK, showSeconds: false },
        font: Typeface.MONO,
        homeFace: HomeFace.GRID,
        iconTint: IconTintMode.MONOCHROME,
        tiltParallax: true,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
  }
}

export const DEFAULT_GESTURES: GestureConfig = {
  doubleTapHome: GestureAction.LOCK_SCREEN,
  swipeDownHeader: GestureAction.DECK,
  swipeUpDock: GestureAction.APPS,
};

export const GESTURE_ACTION_LABELS: Record<GestureAction, string> = {
  [GestureAction.NONE]: 'Do nothing',
  [GestureAction.LOCK_SCREEN]: 'Lock screen',
  [GestureAction.SEARCH]: 'Open search',
  [GestureAction.APPS]: 'Open apps',
  [GestureAction.DECK]: 'Open Deck',
  [GestureAction.CONSOLE]: 'Open console',
  [GestureAction.NOTIFICATIONS]: 'Notifications',
};

export const DEFAULT_LABEL_STYLE: LabelWidgetStyle = {
  layout: LabelLayout.CARD,
  backdrop: LabelBackdrop.ART,
  colors: LabelColors.THEME,
  artShape: LabelArtShape.SHARP,
  controls: LabelControlsStyle.MINIMAL,
  customHue: 225,
  cornerDp: 8,
  blur: 0.5,
  darkness: 0.45,
  textScale: 1,
  showProgress: true,
  showTimes: true,
  showAlbum: true,
  spinVinyl: true,
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(122, 162, 247, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export interface LiquidGlassPreset {
  id: string;
  label: string;
  subtitle: string;
  settings: GlassSettings;
}

export const LIQUID_GLASS_PRESETS: LiquidGlassPreset[] = [
  {
    id: 'optical-clear',
    label: 'Optical Clear',
    subtitle: 'Crisp low-haze lens clarity',
    settings: {
      enabled: true,
      preset: 'optical-clear',
      opacity: 0.28,
      blur: 0.42,
      refraction: 0.72,
      dispersion: 0.26,
      lensDepth: 0.55,
      reflection: 0.72,
      reflectionWidth: 0.32,
      lightDirection: 0.14,
      rim: 0.82,
      rimWidth: 0.34,
      tint: 0.08,
      shadow: 0.38,
      corners: 0.78,
    },
  },
  {
    id: 'liquid-prism',
    label: 'Liquid Prism',
    subtitle: 'Refractive rainbow edge dispersion',
    settings: {
      enabled: true,
      preset: 'liquid-prism',
      opacity: 0.34,
      blur: 0.56,
      refraction: 0.92,
      dispersion: 0.78,
      lensDepth: 0.82,
      reflection: 0.84,
      reflectionWidth: 0.44,
      lightDirection: 0.19,
      rim: 0.92,
      rimWidth: 0.42,
      tint: 0.22,
      shadow: 0.48,
      corners: 0.88,
    },
  },
  {
    id: 'frosted-crystal',
    label: 'Frosted Crystal',
    subtitle: 'High blur milky satin diffusion',
    settings: {
      enabled: true,
      preset: 'frosted-crystal',
      opacity: 0.62,
      blur: 0.88,
      refraction: 0.42,
      dispersion: 0.18,
      lensDepth: 0.36,
      reflection: 0.48,
      reflectionWidth: 0.62,
      lightDirection: 0.11,
      rim: 0.64,
      rimWidth: 0.28,
      tint: 0.16,
      shadow: 0.32,
      corners: 0.64,
    },
  },
  {
    id: 'smoked-obsidian',
    label: 'Smoked Obsidian',
    subtitle: 'Deep dark architectural glass',
    settings: {
      enabled: true,
      preset: 'smoked-obsidian',
      opacity: 0.78,
      blur: 0.68,
      refraction: 0.48,
      dispersion: 0.12,
      lensDepth: 0.44,
      reflection: 0.42,
      reflectionWidth: 0.28,
      lightDirection: 0.08,
      rim: 0.55,
      rimWidth: 0.24,
      tint: 0.1,
      shadow: 0.72,
      corners: 0.52,
    },
  },
  {
    id: 'amber-apothecary',
    label: 'Amber Apothecary',
    subtitle: 'Warm tinted blown-glass sheen',
    settings: {
      enabled: true,
      preset: 'amber-apothecary',
      opacity: 0.5,
      blur: 0.52,
      refraction: 0.64,
      dispersion: 0.42,
      lensDepth: 0.62,
      reflection: 0.66,
      reflectionWidth: 0.5,
      lightDirection: 0.24,
      rim: 0.76,
      rimWidth: 0.36,
      tint: 0.58,
      shadow: 0.44,
      corners: 0.72,
    },
  },
  {
    id: 'ultra-thin',
    label: 'Ultra Thin',
    subtitle: 'Hairline rim · near-invisible sheet',
    settings: {
      enabled: true,
      preset: 'ultra-thin',
      opacity: 0.16,
      blur: 0.24,
      refraction: 0.38,
      dispersion: 0.14,
      lensDepth: 0.22,
      reflection: 0.52,
      reflectionWidth: 0.22,
      lightDirection: 0.12,
      rim: 0.68,
      rimWidth: 0.18,
      tint: 0.04,
      shadow: 0.2,
      corners: 0.6,
    },
  },
];

export function glassCss(
  palette: TerminalPalette,
  appearance: Appearance,
  opts?: { minimumOpacity?: number; elevationMultiplier?: number }
): React.CSSProperties {
  const g = appearance.glass;
  const radius = Math.round(g.corners * 26);
  if (!g.enabled) {
    return {
      backgroundColor: palette.isLight ? hexToRgba(palette.panel, 0.96) : hexToRgba(palette.panel, 0.94),
      border: `1px solid ${palette.line}`,
      borderRadius: `${radius}px`,
      boxShadow: palette.isLight ? '0 1px 2px rgba(15, 23, 42, 0.05)' : 'none',
    };
  }
  const opacity = Math.max(g.opacity, opts?.minimumOpacity ?? 0);
  const blurPx = Math.min(18, Math.round(g.blur * 20));
  const satPct = 105 + Math.round(g.refraction * 38 + g.dispersion * 42);
  const brightnessPct = palette.isLight ? 100 + Math.round(g.reflection * 6) : 100 + Math.round(g.lensDepth * 8);
  const shadowStrength = g.shadow * (opts?.elevationMultiplier ?? 1);
  const rimWidthPx = Math.max(1, Number((0.75 + g.rimWidth * 1.4).toFixed(2)));
  const rimAlpha = Math.max(0.16, g.rim * 0.55);
  const angleDeg = Math.round((g.lightDirection ?? 0.13) * 360);
  const reflWidthPct = Math.round(14 + g.reflectionWidth * 44);
  const tintBg = `color-mix(in srgb, ${palette.panel} ${Math.round(opacity * 100)}%, ${hexToRgba(
    palette.primary,
    g.tint * 0.24
  )})`;

  // Optical specular reflection sheen + chromatic edge dispersion gradient
  const sheenAlpha = Math.min(0.42, g.reflection * (palette.isLight ? 0.38 : 0.2));
  const prismAlpha = Math.min(0.24, g.dispersion * 0.22);
  const backgroundImage = [
    sheenAlpha > 0.01
      ? `linear-gradient(${angleDeg}deg, rgba(255,255,255,${sheenAlpha.toFixed(3)}) 0%, rgba(255,255,255,0) ${reflWidthPct}%)`
      : null,
    prismAlpha > 0.01
      ? `linear-gradient(${(angleDeg + 125) % 360}deg, rgba(125,211,252,${prismAlpha.toFixed(3)}) 0%, rgba(244,114,182,${(prismAlpha * 0.65).toFixed(3)}) 50%, rgba(167,139,250,0) 100%)`
      : null,
  ]
    .filter(Boolean)
    .join(', ');

  const depthInset = g.lensDepth > 0.04 ? Math.round(g.lensDepth * 14) : 0;
  const shadows: string[] = [];
  if (shadowStrength > 0.02) {
    shadows.push(
      palette.isLight
        ? `0 ${Math.round(10 * shadowStrength)}px ${Math.round(28 * shadowStrength)}px rgba(15, 23, 42, ${(0.14 * shadowStrength).toFixed(3)})`
        : `0 ${Math.round(12 * shadowStrength)}px ${Math.round(32 * shadowStrength)}px rgba(0, 0, 0, ${(0.44 * shadowStrength).toFixed(3)})`
    );
  }
  if (g.reflection > 0.02) {
    shadows.push(`inset 0 1px 0 rgba(255, 255, 255, ${(g.reflection * 0.28).toFixed(3)})`);
  }
  if (depthInset > 0) {
    shadows.push(`inset 0 -${Math.round(depthInset * 0.4)}px ${depthInset}px ${hexToRgba(palette.secondary, g.refraction * 0.14)}`);
  }
  if (g.dispersion > 0.15) {
    shadows.push(`inset 1px 0 0 rgba(125, 211, 252, ${(g.dispersion * 0.22).toFixed(3)})`);
    shadows.push(`inset -1px 0 0 rgba(244, 114, 182, ${(g.dispersion * 0.18).toFixed(3)})`);
  }

  return {
    backgroundColor: tintBg,
    backgroundImage: backgroundImage || undefined,
    backdropFilter: blurPx > 0 ? `blur(${blurPx}px) saturate(${satPct}%) brightness(${brightnessPct}%)` : undefined,
    WebkitBackdropFilter: blurPx > 0 ? `blur(${blurPx}px) saturate(${satPct}%) brightness(${brightnessPct}%)` : undefined,
    border: `${rimWidthPx}px solid color-mix(in srgb, ${palette.line} ${Math.round((1 - g.rim * 0.45) * 100)}%, ${hexToRgba(
      palette.text,
      rimAlpha * 0.55
    )})`,
    borderRadius: `${radius}px`,
    boxShadow: shadows.length > 0 ? shadows.join(', ') : undefined,
  };
}
