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
  HomeSection,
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

export const THEME_PROFILES: Record<ThemeProfile, { title: string; keyword: string; palette: TerminalPalette }> = {
  [ThemeProfile.GREEN]: {
    title: 'PHOSPHOR GREEN',
    keyword: 'green',
    palette: {
      background: '#080B08',
      panel: '#101710',
      primary: '#AAFA82',
      secondary: '#C3DEB2',
      text: '#E8F4E2',
      muted: '#92A68C',
      line: '#354A32',
    },
  },
  [ThemeProfile.AMBER]: {
    title: 'RETRO AMBER',
    keyword: 'amber',
    palette: {
      background: '#100B05',
      panel: '#1B1208',
      primary: '#FFB84D',
      secondary: '#FFD99A',
      text: '#FFF0D5',
      muted: '#B58B52',
      line: '#69451D',
    },
  },
  [ThemeProfile.CYAN]: {
    title: 'CYBER CYAN',
    keyword: 'cyan',
    palette: {
      background: '#050B12',
      panel: '#0A1522',
      primary: '#39DFFF',
      secondary: '#9AEAFF',
      text: '#E0F8FF',
      muted: '#70AFC4',
      line: '#17516C',
    },
  },
  [ThemeProfile.PURPLE]: {
    title: 'NEON PURPLE',
    keyword: 'purple',
    palette: {
      background: '#0C0612',
      panel: '#180D22',
      primary: '#D68AFF',
      secondary: '#EBC1FF',
      text: '#F7E8FF',
      muted: '#AD80C0',
      line: '#56316C',
    },
  },
};

export const THEME_ORDER: ThemeProfile[] = [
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

export function resolvePalette(appearance: Appearance): TerminalPalette {
  const base = THEME_PROFILES[appearance.palette]?.palette ?? THEME_PROFILES[ThemeProfile.GREEN].palette;
  const custom = validAccent(appearance.accent);
  if (!custom) return base;
  return { ...base, primary: custom };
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
  HomeSection.FOLDERS,
  HomeSection.CLOCK,
  HomeSection.WIDGETS,
  HomeSection.READINGS,
  HomeSection.RESUME,
  HomeSection.PINS,
  HomeSection.COMMANDS,
];

export const HOME_SECTION_LABELS: Record<HomeSection, string> = {
  [HomeSection.FOLDERS]: 'Folders',
  [HomeSection.CLOCK]: 'Clock',
  [HomeSection.WIDGETS]: 'Widgets',
  [HomeSection.READINGS]: 'System readings',
  [HomeSection.RESUME]: 'Today',
  [HomeSection.PINS]: 'Pinned actions',
  [HomeSection.COMMANDS]: 'Quick commands',
};

export const DEFAULT_GLASS: GlassSettings = {
  enabled: true,
  opacity: 0.56,
  blur: 0.31,
  refraction: 0.6,
  dispersion: 0.3,
  lensDepth: 0.46,
  reflection: 0.65,
  reflectionWidth: 0.37,
  lightDirection: 0.13,
  rim: 0.72,
  rimWidth: 0.33,
  tint: 0.2,
  shadow: 0.48,
  corners: 0.62,
};

export const DEFAULT_CLOCK: ClockSettings = {
  style: ClockStyle.DISPLAY,
  format: TimeFormat.SYSTEM,
  position: ClockPosition.START,
  face: Typeface.MONO,
  size: 0.68,
  weight: 0.76,
  glow: 0.24,
  showDate: true,
  showSeconds: true,
};

export const DEFAULT_APPEARANCE: Appearance = {
  palette: ThemeProfile.GREEN,
  accent: '',
  backdrop: BackdropStyle.PRISM,
  backdropDim: 0.29,
  backdropZoom: 0,
  grain: 0.17,
  scanlines: 0,
  backdropImage: '',
  glass: { ...DEFAULT_GLASS },
  clock: { ...DEFAULT_CLOCK },
  font: Typeface.SANS,
  textScale: 0.41,
  textWeight: 0.45,
  tracking: 0.22,
  spacing: 0.46,
  dock: DockStyle.FLOATING,
  dockOnTop: true,
  showBrand: true,
  appIndex: AppIndexStyle.LIST,
  showPackages: false,
  order: [...ALL_HOME_SECTIONS],
  hidden: [],
};

export function presetSettings(preset: AppearancePreset): Appearance {
  switch (preset) {
    case AppearancePreset.NOCTURNE:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.PURPLE,
        backdrop: BackdropStyle.AURORA,
        backdropDim: 0.42,
        glass: { ...DEFAULT_GLASS, opacity: 0.69, dispersion: 0.46, corners: 0.82 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.STACKED,
          face: Typeface.SERIF,
          position: ClockPosition.CENTER,
          size: 0.62,
          showSeconds: false,
        },
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.EMBER:
      return {
        ...DEFAULT_APPEARANCE,
        palette: ThemeProfile.AMBER,
        backdrop: BackdropStyle.AURORA,
        backdropDim: 0.33,
        glass: { ...DEFAULT_GLASS, opacity: 0.7, dispersion: 0.15, reflection: 0.37, corners: 0.55 },
        clock: {
          ...DEFAULT_CLOCK,
          style: ClockStyle.DIAL,
          position: ClockPosition.CENTER,
          showSeconds: false,
        },
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.TERMINAL:
      return {
        ...DEFAULT_APPEARANCE,
        backdrop: BackdropStyle.GRID,
        backdropDim: 0.55,
        scanlines: 0.27,
        grain: 0.25,
        glass: { ...DEFAULT_GLASS, enabled: false, corners: 0.08, shadow: 0 },
        clock: { ...DEFAULT_CLOCK, style: ClockStyle.SEGMENTS, size: 0.72 },
        font: Typeface.MONO,
        tracking: 0.34,
        spacing: 0.22,
        dock: DockStyle.FULL,
        order: [...ALL_HOME_SECTIONS],
        hidden: [],
      };
    case AppearancePreset.PRISM:
    default:
      return {
        ...DEFAULT_APPEARANCE,
        glass: { ...DEFAULT_GLASS },
        clock: { ...DEFAULT_CLOCK },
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
  colors: LabelColors.ART,
  artShape: LabelArtShape.ROUNDED,
  controls: LabelControlsStyle.ROUND,
  customHue: 265,
  cornerDp: 24,
  blur: 0.6,
  darkness: 0.45,
  textScale: 1,
  showProgress: true,
  showTimes: true,
  showAlbum: true,
  spinVinyl: true,
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(170, 250, 130, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function glassCss(
  palette: TerminalPalette,
  appearance: Appearance,
  opts?: { minimumOpacity?: number; elevationMultiplier?: number }
): React.CSSProperties {
  const g = appearance.glass;
  const radius = Math.round(g.corners * 30);
  if (!g.enabled) {
    return {
      backgroundColor: palette.panel,
      border: `1px solid ${palette.line}`,
      borderRadius: `${radius}px`,
      boxShadow: 'none',
    };
  }
  const opacity = Math.max(g.opacity, opts?.minimumOpacity ?? 0);
  const blurPx = Math.round(g.blur * 28);
  const shadowStrength = g.shadow * (opts?.elevationMultiplier ?? 1);
  const rimAlpha = Math.max(0.18, g.rim * 0.55);
  const tintBg = `color-mix(in srgb, ${palette.panel} ${Math.round(opacity * 100)}%, ${hexToRgba(
    palette.primary,
    g.tint * 0.14
  )})`;

  return {
    backgroundColor: tintBg,
    backdropFilter: blurPx > 0 ? `blur(${blurPx}px) saturate(${115 + Math.round(g.dispersion * 45)}%)` : undefined,
    WebkitBackdropFilter: blurPx > 0 ? `blur(${blurPx}px) saturate(${115 + Math.round(g.dispersion * 45)}%)` : undefined,
    border: `1px solid color-mix(in srgb, ${palette.line} ${Math.round((1 - g.rim * 0.3) * 100)}%, ${hexToRgba(
      palette.secondary,
      rimAlpha * 0.55
    )})`,
    borderRadius: `${radius}px`,
    boxShadow:
      shadowStrength > 0.02
        ? `0 ${Math.round(10 * shadowStrength)}px ${Math.round(28 * shadowStrength)}px rgba(0, 0, 0, ${
            0.42 * shadowStrength
          }), inset 0 1px 0 ${hexToRgba(palette.text, g.reflection * 0.18)}`
        : `inset 0 1px 0 ${hexToRgba(palette.text, g.reflection * 0.15)}`,
  };
}

import type React from 'react';
