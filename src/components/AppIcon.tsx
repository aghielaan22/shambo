import React from 'react';
import {
  Activity,
  Archive,
  BookOpen,
  Calculator,
  Calendar,
  Camera,
  Disc3,
  FileText,
  Layers,
  ListChecks,
  MapPin,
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

interface AppIconProps {
  iconKey: string;
  accent?: string;
  size?: number;
  className?: string;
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
};

export const AppIcon: React.FC<AppIconProps> = ({ iconKey, accent = '#aafa82', size = 20, className = '' }) => {
  const Icon = ICON_MAP[iconKey] ?? Layers;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border ${className}`}
      style={{
        width: size + 16,
        height: size + 16,
        backgroundColor: `${accent}18`,
        borderColor: `${accent}40`,
        color: accent,
      }}
    >
      <Icon size={size} />
    </span>
  );
};
