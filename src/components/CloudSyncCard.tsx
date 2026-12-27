import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, CloudOff, Download, LogIn, LogOut, Mail, RefreshCw, Upload } from 'lucide-react';
import { Appearance, DeviceSyncFlags, TerminalPalette } from '../types';
import { isNativeLauncherBridgeAvailable } from '../lib/androidBridge';
import { TerminalButton, TerminalCard, TerminalInput } from './TerminalCard';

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
  onGitHubSignIn?: () => void;
  onEmailSignIn?: (email: string, password: string) => void;
  onEmailSignUp?: (email: string, password: string) => void;
  onResendVerification?: () => void;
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
  onGitHubSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onResendVerification,
  onSignOut,
  onToggleAutoSync,
  onToggleFlag,
  onPushNow,
  onPullNow,
}) => {
  const isNative = isNativeLauncherBridgeAvailable();
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const statusText = !authReady
    ? 'Checking session…'
    : !user
    ? 'Local only · not signed in'
    : !user.emailVerified
    ? 'Verify email to unlock sync'
    : syncing
    ? 'Syncing…'
    : lastSyncedAt
    ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Connected · ready to sync';

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) return;
    if (authTab === 'signup') {
      onEmailSignUp?.(email.trim(), password);
    } else {
      onEmailSignIn?.(email.trim(), password);
    }
  };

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
          !isNative && (
            <div className="flex flex-wrap items-center gap-1.5">
              <TerminalButton palette={palette} variant="primary" disabled={!authReady} onClick={onSignIn}>
                <LogIn size={13} />
                Google
              </TerminalButton>
              {onGitHubSignIn && (
                <TerminalButton palette={palette} disabled={!authReady} onClick={onGitHubSignIn}>
                  <LogIn size={13} />
                  GitHub
                </TerminalButton>
              )}
            </div>
          )
        )
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: palette.muted }}>
        {user ? <Cloud size={14} style={{ color: palette.primary }} /> : <CloudOff size={14} />}
        <span className="break-all" style={{ color: user ? palette.text : palette.muted }}>
          {user ? user.email ?? user.displayName ?? 'Signed in' : 'Sign in to sync across devices'}
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{statusText}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono text-[11px]">{deviceId}</span>
      </div>

      {!user && (onEmailSignIn || onEmailSignUp) && (
        <div
          className="flex flex-col gap-2.5 border p-3"
          style={{ borderColor: palette.line, backgroundColor: `${palette.background}70` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold" style={{ color: palette.text }}>
              <Mail size={13} style={{ color: palette.primary }} />
              <span>Email &amp; Password sync{isNative ? ' (Recommended on Android)' : ''}</span>
            </div>
            <div className="flex items-center gap-1">
              {(['signin', 'signup'] as const).map((tab) => {
                const active = authTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAuthTab(tab)}
                    className="cursor-pointer border px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      borderColor: active ? palette.primary : palette.line,
                      backgroundColor: active ? `${palette.primary}1F` : 'transparent',
                      color: active ? palette.primary : palette.muted,
                    }}
                  >
                    {tab === 'signin' ? 'Sign in' : 'Create account'}
                  </button>
                );
              })}
            </div>
          </div>

          {isNative && (
            <p className="text-[11px] leading-snug" style={{ color: palette.muted }}>
              Android WebView blocks Google sign-in popups (“requested action is invalid”). Use Email &amp; Password below to sync directly inside the APK.
            </p>
          )}

          <form onSubmit={handleEmailSubmit} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <TerminalInput
              palette={palette}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              autoComplete="email"
            />
            <TerminalInput
              palette={palette}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (6+ chars)"
              autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
            />
            <TerminalButton
              palette={palette}
              variant="primary"
              type="submit"
              disabled={!authReady || !email.trim() || password.length < 6}
            >
              <LogIn size={13} />
              {authTab === 'signup' ? 'Create' : 'Sign in'}
            </TerminalButton>
          </form>

          {isNative && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <TerminalButton palette={palette} variant="ghost" disabled={!authReady} onClick={onSignIn}>
                Try Google
              </TerminalButton>
              {onGitHubSignIn && (
                <TerminalButton palette={palette} variant="ghost" disabled={!authReady} onClick={onGitHubSignIn}>
                  Try GitHub
                </TerminalButton>
              )}
            </div>
          )}
          <p className="text-[11px] leading-snug" style={{ color: palette.muted }}>
            Tip: Make sure <strong>Google</strong>, <strong>GitHub</strong>, and/or <strong>Email/Password</strong> are turned on in Firebase Console → Authentication → Sign-in method.
          </p>
        </div>
      )}

      {user && !user.emailVerified && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border p-3 text-xs"
          style={{ borderColor: '#F7C670', backgroundColor: `${palette.background}80`, color: '#F7C670' }}
        >
          <span>
            Please click the verification link sent to <strong>{user.email}</strong>, then sign back in (or refresh) to enable Firestore cloud sync.
          </span>
          <div className="flex flex-wrap gap-2">
            {onResendVerification && (
              <TerminalButton palette={palette} onClick={onResendVerification}>
                <Mail size={12} />
                Resend link
              </TerminalButton>
            )}
            <TerminalButton
              palette={palette}
              onClick={() => {
                window.location.reload();
              }}
            >
              <RefreshCw size={12} />
              I verified
            </TerminalButton>
          </div>
        </div>
      )}

      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Only your own verified account can read or write your sync slices. Raw photos and uploaded wallpapers stay strictly on this device in IndexedDB.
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
