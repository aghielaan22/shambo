import React, { useEffect, useState } from 'react';
import {
  Battery,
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
  Wifi,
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
  activePage: number;
  pageCount: number;
  activePanel: LauncherPanel;
  activeTheme: ThemeProfile;
  isCustomPalette: boolean;
  batteryText: string;
  networkText: string;
  showBrand: boolean;
  unreadCount?: number;
  cloudConnected?: boolean;
  onSelectPage: (idx: number) => void;
  onOpenMenu: () => void;
  onOpenAppearance: () => void;
  onOpenDeck: () => void;
  onOpenOmaracle: () => void;
  onOpenInbox: () => void;
  onOpenSync?: () => void;
}

export const OmarchyWaybar: React.FC<OmarchyWaybarProps> = ({
  palette,
  activePage,
  pageCount,
  activePanel,
  activeTheme,
  isCustomPalette,
  batteryText,
  networkText,
  showBrand,
  unreadCount = 0,
  cloudConnected = false,
  onSelectPage,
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
    <div
      className="sticky top-0 z-30 flex min-h-[34px] w-full items-center justify-between gap-2 border-b px-3 font-mono text-[11px] backdrop-blur-md sm:px-4"
      style={{
        borderColor: palette.line,
        backgroundColor: `${palette.background}E6`,
        color: palette.text,
      }}
    >
      {/* Left: Omarchy Menu trigger + Hyprland-style workspaces */}
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenMenu}
          title="Omarchy Menu (Alt+Space)"
          className="inline-flex cursor-pointer items-center gap-1.5 border px-2 py-0.5 font-bold tracking-wider transition-colors oma-hover hover:border-[var(--shambo-primary)]"
          style={{ borderColor: palette.line, color: palette.primary }}
        >
          <span className="inline-block h-2 w-2" style={{ backgroundColor: palette.primary }} />
          {showBrand && <span>OMARCHY</span>}
        </button>

        <div className="flex items-center gap-0.5 pl-1" role="tablist" aria-label="Workspaces">
          {Array.from({ length: pageCount }).map((_, idx) => {
            const active = activePanel === LauncherPanel.HOME && activePage === idx;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectPage(idx)}
                className="h-5 w-5 cursor-pointer tabular-nums transition-colors oma-hover"
                style={{
                  backgroundColor: active ? palette.primary : 'transparent',
                  color: active ? palette.background : palette.muted,
                  fontWeight: active ? 700 : 500,
                }}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center: Waybar clock */}
      <div className="hidden items-center gap-2 whitespace-nowrap tabular-nums sm:flex" style={{ color: palette.text }}>
        <span style={{ color: palette.muted }}>{dayLabel}</span>
        <span className="font-bold">{clockLabel}</span>
      </div>

      {/* Right: compact status modules */}
      <div className="flex shrink-0 items-center gap-1">
        <PWAInstallButton palette={palette} compact />
        {onOpenSync && (
          <button
            type="button"
            onClick={onOpenSync}
            title={cloudConnected ? 'Firebase Cloud Sync connected' : 'Set up or sign in to Cloud Sync'}
            className="inline-flex cursor-pointer items-center px-1.5 py-0.5 oma-hover"
            style={{ color: cloudConnected ? palette.primary : palette.muted }}
          >
            {cloudConnected ? <Cloud size={12} /> : <CloudOff size={12} />}
          </button>
        )}
        <button
          type="button"
          onClick={onOpenInbox}
          title="Notification Inbox (Alt+I)"
          className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-0.5 tabular-nums oma-hover"
          style={{ color: unreadCount > 0 ? palette.primary : palette.muted }}
        >
          <Bell size={12} />
          {unreadCount > 0 && <span className="font-bold">{unreadCount}</span>}
        </button>
        <button
          type="button"
          onClick={onOpenOmaracle}
          title="Omaracle Voice Agent (Alt+O)"
          className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-0.5 oma-hover"
          style={{ color: palette.primary }}
        >
          <Mic size={12} />
          <span className="hidden md:inline">orb</span>
        </button>
        <button
          type="button"
          onClick={onOpenAppearance}
          title="Switch Omarchy Theme"
          className="hidden cursor-pointer items-center gap-1 px-1.5 py-0.5 oma-hover md:inline-flex"
          style={{ color: palette.secondary }}
        >
          <Palette size={12} />
          <span>{themeLabel}</span>
        </button>
        <button
          type="button"
          onClick={onOpenDeck}
          title="Control Deck"
          className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-0.5 oma-hover"
          style={{ color: palette.muted }}
        >
          <Wifi size={12} />
          <span className="hidden lg:inline">{networkText}</span>
        </button>
        <button
          type="button"
          onClick={onOpenDeck}
          title="Battery & Deck"
          className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-0.5 tabular-nums oma-hover"
          style={{ color: palette.text }}
        >
          <Battery size={12} style={{ color: palette.primary }} />
          <span>{batteryText}</span>
        </button>
      </div>
    </div>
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
    { icon: CircleDot, label: 'One-Thumb Radial Wheel', hint: 'Alt+W', run: onOpenWheel },
    { icon: Mic, label: 'Omaracle Voice Orb', hint: 'Alt+O', run: onOpenOmaracle },
    { icon: ImageIcon, label: 'Big Brother × Lumen', hint: 'Alt+L', run: () => onCommand('lumen') },
    { icon: Dumbbell, label: 'GymMane Tracker', hint: 'Alt+G', run: () => onCommand('gym') },
    { icon: Palette, label: 'Style > Themes (colors.toml)', hint: 'Alt+S', run: onOpenAppearance },
    { icon: LayoutGrid, label: `Style > Home Face (${HOME_FACE_META[currentFace].label})`, hint: 'Cycle', run: onCycleFace },
    { icon: Palette, label: 'Style > Next Omarchy Theme', hint: 'Quick', run: onNextTheme },
    { icon: ImageIcon, label: 'Style > Next Art Wallpaper', hint: 'Alt+R', run: () => onCommand('art next') },
    { icon: LayoutGrid, label: 'Install > .owl Widgets', hint: 'Store', run: () => onCommand('widgets') },
    { icon: FolderOpen, label: 'Files Browser', hint: '~/files', run: () => onCommand('files') },
    { icon: SlidersHorizontal, label: 'System > Control Deck', hint: 'Deck', run: onOpenDeck },
    { icon: Terminal, label: 'Terminal Console', hint: 'Alt+T', run: () => onCommand('help') },
    { icon: Settings, label: 'Setup > Settings, Vault & PWA', hint: 'Enc', run: () => onCommand('settings') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 p-4 pt-16 backdrop-blur-sm"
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

        <div className="divide-y" style={{ borderColor: `${palette.line}80` }}>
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
                <span className="flex items-center gap-3">
                  <Icon size={14} style={{ color: palette.primary }} />
                  <span>{entry.label}</span>
                </span>
                <span className="text-[10px]" style={{ color: palette.muted }}>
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
