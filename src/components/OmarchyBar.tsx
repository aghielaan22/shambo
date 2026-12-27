import React, { useEffect, useState } from 'react';
import {
  Bell,
  CircleDot,
  Cloud,
  CloudOff,
  Command,
  Dumbbell,
  FolderOpen,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Mic,
  Palette,
  Settings,
  SlidersHorizontal,
  Terminal,
  X,
} from 'lucide-react';
import { HomeFace, LauncherPanel, TerminalPalette, ThemeProfile } from '../types';
import {
  isDefaultHomeLauncher,
  isNativeLauncherBridgeAvailable,
  requestDefaultHomeLauncher,
} from '../lib/androidBridge';
import { HOME_FACE_META, THEME_PROFILES } from '../lib/theme';
import { PWAInstallButton } from './PWAInstallButton';

interface OmarchyWaybarProps {
  palette: TerminalPalette;
  activeTheme: ThemeProfile;
  isCustomPalette: boolean;
  showBrand: boolean;
  unreadCount?: number;
  cloudConnected?: boolean;
  onOpenMenu: () => void;
  onOpenAppearance: () => void;
  onOpenDeck: () => void;
  onOpenOmaracle: () => void;
  onOpenInbox: () => void;
  onOpenSync?: () => void;
}

export const OmarchyWaybar: React.FC<OmarchyWaybarProps> = ({
  palette,
  activeTheme,
  isCustomPalette,
  showBrand,
  unreadCount = 0,
  cloudConnected = false,
  onOpenMenu,
  onOpenAppearance,
  onOpenDeck,
  onOpenOmaracle,
  onOpenInbox,
  onOpenSync,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const clockLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const dayLabel = now.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' });
  const themeLabel = isCustomPalette
    ? 'custom.toml'
    : (THEME_PROFILES[activeTheme]?.keyword ?? 'tokyo');

  return (
    <header
      className="shambo-safe-top sticky top-0 z-30 flex min-h-[40px] w-full max-w-full items-center justify-between gap-2 overflow-hidden border-b px-3 font-mono text-[11px] backdrop-blur-md sm:px-4"
      style={{
        borderColor: palette.line,
        backgroundColor: `${palette.background}E6`,
        color: palette.text,
      }}
    >
      {/* Left: Omarchy Menu trigger only (page numbers live inside Home) */}
      <button
        type="button"
        onClick={onOpenMenu}
        title="Omarchy Menu (Alt+Space)"
        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 border px-2 py-1 font-bold tracking-wider transition-colors oma-hover hover:border-[var(--shambo-primary)]"
        style={{ borderColor: palette.line, color: palette.primary }}
      >
        <span className="inline-block h-2 w-2" style={{ backgroundColor: palette.primary }} />
        {showBrand && <span>OMARCHY</span>}
      </button>

      {/* Center: Compact desktop clock */}
      <div className="hidden items-center gap-2 whitespace-nowrap tabular-nums sm:flex" style={{ color: palette.text }}>
        <span style={{ color: palette.muted }}>{dayLabel}</span>
        <span className="font-bold">{clockLabel}</span>
      </div>

      {/* Right: Cloud, Notification Bell, Control Deck, Voice, Theme (no battery / wifi) */}
      <div className="flex shrink-0 items-center gap-1">
        <PWAInstallButton palette={palette} compact />
        {onOpenSync && (
          <button
            type="button"
            onClick={onOpenSync}
            aria-label="Cloud Sync"
            title={cloudConnected ? 'Cloud Sync connected' : 'Sign in to Cloud Sync'}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover"
            style={{ color: cloudConnected ? palette.primary : palette.muted }}
          >
            {cloudConnected ? <Cloud size={14} /> : <CloudOff size={14} />}
          </button>
        )}
        <button
          type="button"
          onClick={onOpenInbox}
          aria-label="Notifications"
          title="Notification Inbox (Alt+I)"
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded px-1.5 tabular-nums oma-hover"
          style={{ color: unreadCount > 0 ? palette.primary : palette.muted }}
        >
          <Bell size={14} />
          {unreadCount > 0 && <span className="text-[10px] font-bold">{unreadCount}</span>}
        </button>
        <button
          type="button"
          onClick={onOpenDeck}
          aria-label="Control Deck"
          title="Control Deck"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover"
          style={{ color: palette.text }}
        >
          <SlidersHorizontal size={14} />
        </button>
        <button
          type="button"
          onClick={onOpenOmaracle}
          aria-label="Voice assistant"
          title="Omaracle Voice Orb (Alt+O)"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover"
          style={{ color: palette.primary }}
        >
          <Mic size={14} />
        </button>
        <button
          type="button"
          onClick={onOpenAppearance}
          title="Switch Omarchy Theme"
          className="hidden cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 oma-hover md:inline-flex"
          style={{ color: palette.secondary }}
        >
          <Palette size={12} />
          <span>{themeLabel}</span>
        </button>
      </div>
    </header>
  );
};

interface OmarchyMenuModalProps {
  palette: TerminalPalette;
  currentFace: HomeFace;
  onClose: () => void;
  onCommand: (cmd: string) => void;
  onOpenAppearance: () => void;
  onOpenDeck: () => void;
  onOpenOmaracle: () => void;
  onOpenWheel: () => void;
  onCycleFace: () => void;
  onNextTheme: () => void;
}

export const OmarchyMenuModal: React.FC<OmarchyMenuModalProps> = ({
  palette,
  currentFace,
  onClose,
  onCommand,
  onOpenAppearance,
  onOpenDeck,
  onOpenOmaracle,
  onOpenWheel,
  onCycleFace,
  onNextTheme,
}) => {
  const showSetHome = isNativeLauncherBridgeAvailable() && !isDefaultHomeLauncher();
  const entries = [
    ...(showSetHome
      ? [
          {
            icon: Home,
            label: 'Set as default home app',
            hint: 'Android',
            run: () => {
              requestDefaultHomeLauncher();
              onClose();
            },
          },
        ]
      : []),
    { icon: Command, label: 'Apps & Commands', hint: 'Ctrl+K', run: () => onCommand('apps') },
    { icon: Bell, label: 'Notification Inbox', hint: 'Alt+I', run: () => onCommand('inbox') },
    { icon: SlidersHorizontal, label: 'Control Deck', hint: 'Deck', run: onOpenDeck },
    { icon: CircleDot, label: 'One-Thumb Radial Wheel', hint: 'Alt+W', run: onOpenWheel },
    { icon: Mic, label: 'Omaracle Voice Orb', hint: 'Alt+O', run: onOpenOmaracle },
    { icon: ImageIcon, label: 'Big Brother × Lumen', hint: 'Alt+L', run: () => onCommand('lumen') },
    { icon: Dumbbell, label: 'GymMane Tracker', hint: 'Alt+G', run: () => onCommand('gym') },
    { icon: Palette, label: 'Style > Themes & Liquid Glass', hint: 'Alt+S', run: onOpenAppearance },
    { icon: LayoutGrid, label: `Style > Home Face (${HOME_FACE_META[currentFace].label})`, hint: 'Cycle', run: onCycleFace },
    { icon: Palette, label: 'Style > Next Omarchy Theme', hint: 'Quick', run: onNextTheme },
    { icon: ImageIcon, label: 'Style > Next Art Wallpaper', hint: 'Alt+R', run: () => onCommand('art next') },
    { icon: LayoutGrid, label: 'Widgets Store (.owl & Apps)', hint: 'Store', run: () => onCommand('widgets') },
    { icon: FolderOpen, label: 'Files Browser', hint: '~/files', run: () => onCommand('files') },
    { icon: Terminal, label: 'Terminal Console', hint: 'Alt+T', run: () => onCommand('help') },
    { icon: Settings, label: 'Setup > Settings, Guide & Sync', hint: 'Enc', run: () => onCommand('settings') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/65 p-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Omarchy Menu"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md border-2 shadow-2xl"
        style={{
          borderColor: palette.primary,
          backgroundColor: palette.panel,
          color: palette.text,
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-2.5 font-mono text-xs"
          style={{ borderColor: palette.line, backgroundColor: palette.background }}
        >
          <span className="font-bold tracking-widest" style={{ color: palette.primary }}>
            OMARCHY // MENU
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-1 oma-hover"
            aria-label="Close menu"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[70dvh] divide-y overflow-y-auto" style={{ borderColor: `${palette.line}80` }}>
          {entries.map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.label}
                type="button"
                onClick={() => {
                  onClose();
                  entry.run();
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left font-mono text-xs transition-colors oma-hover"
                style={{ borderColor: `${palette.line}55` }}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon size={14} className="shrink-0" style={{ color: palette.primary }} />
                  <span className="truncate">{entry.label}</span>
                </span>
                <span className="shrink-0 text-[10px]" style={{ color: palette.muted }}>
                  {entry.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Re-export enum check helper unused warning prevention
export { LauncherPanel };
