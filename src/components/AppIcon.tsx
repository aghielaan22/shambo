import React from 'react';
import {
  Activity,
  Archive,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  Camera,
  Disc3,
  Dumbbell,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  ListChecks,
  MapPin,
  Mic,
  Palette,
  PawPrint,
  Settings,
  SlidersHorizontal,
  Split,
  Sun,
  Terminal,
  Wallet,
  Wrench,
} from 'lucide-react';
import { IconTintMode, TerminalPalette } from '../types';

interface AppIconProps {
  iconKey: string;
  accent?: string;
  size?: number;
  className?: string;
  tintMode?: IconTintMode;
  palette?: TerminalPalette;
}

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  camera: Camera,
  wallet: Wallet,
  split: Split,
  calculator: Calculator,
  layers: Layers,
  'list-checks': ListChecks,
  sun: Sun,
  'paw-print': PawPrint,
  disc: Disc3,
  archive: Archive,
  sliders: SlidersHorizontal,
  palette: Palette,
  activity: Activity,
  settings: Settings,
  'book-open': BookOpen,
  calendar: Calendar,
  'file-text': FileText,
  'map-pin': MapPin,
  terminal: Terminal,
  wrench: Wrench,
  dumbbell: Dumbbell,
  image: ImageIcon,
  'layout-grid': LayoutGrid,
  'folder-open': FolderOpen,
  bell: Bell,
  mic: Mic,
};

export const AppIcon: React.FC<AppIconProps> = ({
  iconKey,
  accent = '#aafa82',
  size = 20,
  className = '',
  tintMode,
  palette,
}) => {
  const Icon = ICON_MAP[iconKey] ?? Layers;
  const effectiveMode =
    tintMode ??
    ((typeof document !== 'undefined'
      ? (document.documentElement.dataset.iconTint as IconTintMode | undefined)
      : undefined) || IconTintMode.ORIGINAL);

  const primary = palette?.primary ?? 'var(--shambo-primary, #7AA2F7)';
  const line = palette?.line ?? 'var(--shambo-line, #3B4261)';
  const panel = palette?.panel ?? 'var(--shambo-panel, #24283B)';

  let style: React.CSSProperties;
  if (effectiveMode === IconTintMode.MONOCHROME) {
    style = {
      width: size + 16,
      height: size + 16,
      backgroundColor: `color-mix(in srgb, ${primary} 16%, ${panel})`,
      borderColor: `color-mix(in srgb, ${primary} 48%, transparent)`,
      color: primary,
    };
  } else if (effectiveMode === IconTintMode.GLASS) {
    style = {
      width: size + 16,
      height: size + 16,
      backgroundColor: `color-mix(in srgb, ${panel} 62%, ${accent} 18%)`,
      borderColor: `color-mix(in srgb, ${primary} 30%, ${line})`,
      color: palette?.text ?? 'var(--shambo-text, #C0CAF5)',
      backdropFilter: 'blur(8px)',
    };
  } else if (effectiveMode === IconTintMode.OUTLINE) {
    style = {
      width: size + 16,
      height: size + 16,
      backgroundColor: 'transparent',
      borderColor: primary,
      color: primary,
    };
  } else {
    style = {
      width: size + 16,
      height: size + 16,
      backgroundColor: `${accent}18`,
      borderColor: `${accent}40`,
      color: accent,
    };
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border transition-colors ${className}`}
      style={style}
    >
      <Icon size={size} />
    </span>
  );
};
