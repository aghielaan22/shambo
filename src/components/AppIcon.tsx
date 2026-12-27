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
  HardDrive,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  ListChecks,
  Mail,
  MapPin,
  MessageCircle,
  Mic,
  Music,
  Palette,
  PawPrint,
  Play,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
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
  iconUrl?: string;
  alt?: string;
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
  smartphone: Smartphone,
  mail: Mail,
  sparkles: Sparkles,
  'message-circle': MessageCircle,
  play: Play,
  music: Music,
  'hard-drive': HardDrive,
};

export const AppIcon: React.FC<AppIconProps> = ({
  iconKey,
  accent = '#aafa82',
  size = 20,
  className = '',
  tintMode,
  palette,
  iconUrl,
  alt = '',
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

  const boxSizeCss = `calc(${size + 16}px * var(--shambo-icon-scale, 1))`;
  const scaledIconPx = Math.round(size * (typeof document !== 'undefined' ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--shambo-icon-scale')) || 1 : 1));

  if (iconUrl) {
    const imgFilter =
      effectiveMode === IconTintMode.MONOCHROME
        ? 'grayscale(1) contrast(1.15)'
        : effectiveMode === IconTintMode.OUTLINE
        ? 'grayscale(1) brightness(1.08) contrast(1.2)'
        : undefined;

    const frameStyle: React.CSSProperties =
      effectiveMode === IconTintMode.ORIGINAL
        ? { width: boxSizeCss, height: boxSizeCss }
        : effectiveMode === IconTintMode.GLASS
        ? {
            width: boxSizeCss,
            height: boxSizeCss,
            backgroundColor: `color-mix(in srgb, ${panel} 55%, transparent)`,
            borderColor: `color-mix(in srgb, ${primary} 34%, ${line})`,
            backdropFilter: 'blur(8px)',
            padding: 3,
          }
        : effectiveMode === IconTintMode.OUTLINE
        ? {
            width: boxSizeCss,
            height: boxSizeCss,
            borderColor: primary,
            padding: 3,
          }
        : {
            width: boxSizeCss,
            height: boxSizeCss,
            backgroundColor: `color-mix(in srgb, ${primary} 14%, ${panel})`,
            borderColor: `color-mix(in srgb, ${primary} 45%, transparent)`,
            padding: 3,
          };

    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl transition-colors ${
          effectiveMode === IconTintMode.ORIGINAL ? '' : 'border'
        } ${className}`}
        style={frameStyle}
      >
        <img
          src={iconUrl}
          alt={alt}
          className="h-full w-full rounded-[10px] object-contain"
          style={imgFilter ? { filter: imgFilter } : undefined}
          loading="lazy"
          draggable={false}
        />
      </span>
    );
  }

  let style: React.CSSProperties;
  if (effectiveMode === IconTintMode.MONOCHROME) {
    style = {
      width: boxSizeCss,
      height: boxSizeCss,
      backgroundColor: `color-mix(in srgb, ${primary} 16%, ${panel})`,
      borderColor: `color-mix(in srgb, ${primary} 48%, transparent)`,
      color: primary,
    };
  } else if (effectiveMode === IconTintMode.GLASS) {
    style = {
      width: boxSizeCss,
      height: boxSizeCss,
      backgroundColor: `color-mix(in srgb, ${panel} 62%, ${accent} 18%)`,
      borderColor: `color-mix(in srgb, ${primary} 30%, ${line})`,
      color: palette?.text ?? 'var(--shambo-text, #C0CAF5)',
      backdropFilter: 'blur(8px)',
    };
  } else if (effectiveMode === IconTintMode.OUTLINE) {
    style = {
      width: boxSizeCss,
      height: boxSizeCss,
      backgroundColor: 'transparent',
      borderColor: primary,
      color: primary,
    };
  } else {
    style = {
      width: boxSizeCss,
      height: boxSizeCss,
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
      <Icon size={scaledIconPx} />
    </span>
  );
};
