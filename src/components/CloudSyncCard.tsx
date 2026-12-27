import React from 'react';
import type { User } from 'firebase/auth';
import { Cloud, CloudOff, Download, LogIn, LogOut, Upload } from 'lucide-react';
import { Appearance, DeviceSyncFlags, TerminalPalette } from '../types';
import { TerminalButton, TerminalCard } from './TerminalCard';

interface CloudSyncCardProps {
  appearance: Appearance;
  palette: TerminalPalette;
  authReady: boolean;
  user: User | null;
  deviceId: string;
  autoSync: boolean;
  syncing: boolean;
  lastSyncedAt: number | null;
  error: string | null;
  flags: DeviceSyncFlags;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onToggleFlag: (key: keyof DeviceSyncFlags) => void;
  onPushNow: () => void;
  onPullNow: () => void;
}

const SLICE_OPTIONS: { key: keyof DeviceSyncFlags; label: string }[] = [
  { key: 'theme', label: 'Theme & art' },
  { key: 'widgets', label: 'Widgets & dock' },
  { key: 'workspaces', label: 'Workspaces & money' },
  { key: 'gym', label: 'GymMane' },
  { key: 'lumenMeta', label: 'Lumen metadata' },
  { key: 'automations', label: 'Automations & essays' },
];

export const CloudSyncCard: React.FC<CloudSyncCardProps> = ({
  appearance,
  palette,
  authReady,
  user,
  deviceId,
  autoSync,
  syncing,
  lastSyncedAt,
  error,
  flags,
  onSignIn,
  onSignOut,
  onToggleAutoSync,
  onToggleFlag,
  onPushNow,
  onPullNow,
}) => {
  const statusText = !authReady
    ? 'Checking session…'
    : !user
    ? 'Local only · not signed in'
    : syncing
    ? 'Syncing…'
    : lastSyncedAt
    ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Connected · ready to sync';

  return (
    <TerminalCard
      title="Firebase Cloud Sync"
      appearance={appearance}
      palette={palette}
      className="md:col-span-2"
      action={
        user ? (
          <TerminalButton palette={palette} variant="ghost" onClick={onSignOut}>
            <LogOut size={13} />
            Sign out
          </TerminalButton>
        ) : (
          <TerminalButton palette={palette} variant="primary" disabled={!authReady} onClick={onSignIn}>
            <LogIn size={13} />
            Sign in with Google
          </TerminalButton>
        )
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: palette.muted }}>
        {user ? <Cloud size={14} style={{ color: palette.primary }} /> : <CloudOff size={14} />}
        <span style={{ color: user ? palette.text : palette.muted }}>
          {user ? user.email ?? user.displayName ?? 'Signed in' : 'Sign in with Google to sync across devices'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{statusText}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono text-[11px]">{deviceId}</span>
      </div>

      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Only your own verified Google account can read or write your sync slices. Raw photos and uploaded wallpapers stay strictly on this device in IndexedDB.
      </p>

      {error && (
        <div className="text-xs font-medium" style={{ color: '#F7768E' }}>
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {SLICE_OPTIONS.map(({ key, label }) => {
          const on = flags[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleFlag(key)}
              className="cursor-pointer border px-2.5 py-1 text-[11px] font-medium transition-colors"
              style={{
                borderColor: on ? palette.primary : palette.line,
                backgroundColor: on ? `${palette.primary}1F` : 'transparent',
                color: on ? palette.primary : palette.muted,
              }}
            >
              {label}: {on ? 'on' : 'off'}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={autoSync}
            disabled={!user}
            onChange={(e) => onToggleAutoSync(e.target.checked)}
          />
          <span style={{ color: user ? palette.text : palette.muted }}>
            Auto-sync changes across devices
          </span>
        </label>

        {user && (
          <div className="flex flex-wrap gap-2">
            <TerminalButton palette={palette} disabled={syncing} onClick={onPullNow}>
              <Download size={13} />
              Pull from cloud
            </TerminalButton>
            <TerminalButton palette={palette} variant="primary" disabled={syncing} onClick={onPushNow}>
              <Upload size={13} />
              Push now
            </TerminalButton>
          </div>
        )}
      </div>
    </TerminalCard>
  );
};
