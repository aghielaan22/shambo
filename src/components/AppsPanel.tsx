import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Folder, MoreVertical, RefreshCw, Search, X } from 'lucide-react';
import { Appearance, AppIndexStyle, LauncherApp, TerminalPalette } from '../types';
import {
  getNativeAppIcon,
  isNativeLauncherBridgeAvailable,
  triggerHaptic,
} from '../lib/androidBridge';
import { appMatches } from '../lib/appsCatalog';
import { AppIcon } from './AppIcon';
import { TerminalButton, TerminalCard, TerminalInput } from './TerminalCard';

interface AppsPanelProps {
  appearance: Appearance;
  palette: TerminalPalette;
  apps: LauncherApp[];
  query: string;
  onQueryChange: (q: string) => void;
  onRefresh: () => void;
  onLaunch: (app: LauncherApp) => void;
  onAppOptions: (app: LauncherApp) => void;
  onOpenFolders: () => void;
  notice?: string | null;
}

const LONG_PRESS_MS = 460;

export const AppsPanel: React.FC<AppsPanelProps> = ({
  appearance,
  palette,
  apps,
  query,
  onQueryChange,
  onRefresh,
  onLaunch,
  onAppOptions,
  onOpenFolders,
  notice,
}) => {
  const [letterFilter, setLetterFilter] = useState<string>('');
  const [pressingKey, setPressingKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const firedRef = useRef(false);

  const clearHold = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
    setPressingKey(null);
  };

  const holdHandlers = (app: LauncherApp) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button === 2) return;
      firedRef.current = false;
      startPosRef.current = { x: e.clientX, y: e.clientY };
      setPressingKey(app.component);
      timerRef.current = window.setTimeout(() => {
        firedRef.current = true;
        setPressingKey(null);
        triggerHaptic(18);
        onAppOptions(app);
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!startPosRef.current) return;
      const dx = Math.abs(e.clientX - startPosRef.current.x);
      const dy = Math.abs(e.clientY - startPosRef.current.y);
      if (dx > 8 || dy > 8) clearHold();
    },
    onPointerUp: clearHold,
    onPointerCancel: clearHold,
    onPointerLeave: clearHold,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      clearHold();
      triggerHaptic(10);
      onAppOptions(app);
    },
    onClick: (e: React.MouseEvent) => {
      if (firedRef.current) {
        e.preventDefault();
        e.stopPropagation();
        firedRef.current = false;
        return;
      }
      onLaunch(app);
    },
  });

  const letters = useMemo(
    () => Array.from(new Set(apps.map((a) => a.label[0]?.toUpperCase() ?? '#'))).sort(),
    [apps]
  );
  const filtered = apps.filter(
    (a) =>
      appMatches(a, query) &&
      (!letterFilter || (a.label[0]?.toUpperCase() ?? '#') === letterFilter)
  );

  // Load real Android app icons (or icons from selected pack such as Cuscon) lazily in small batches
  const [iconUrls, setIconUrls] = useState<Record<string, string>>({});
  const activePack = appearance.iconPack ?? '';
  const hasNative = isNativeLauncherBridgeAvailable();

  useEffect(() => {
    if (!hasNative || apps.length === 0) {
      setIconUrls({});
      return;
    }
    let cancelled = false;
    setIconUrls({});
    const queue = apps.slice();
    const loadBatch = () => {
      if (cancelled || queue.length === 0) return;
      const batch = queue.splice(0, 12);
      const next: Record<string, string> = {};
      for (const app of batch) {
        const url = getNativeAppIcon(app.packageName, activePack);
        if (url) next[app.packageName] = url;
      }
      if (Object.keys(next).length > 0 && !cancelled) {
        setIconUrls((prev) => ({ ...prev, ...next }));
      }
      if (queue.length > 0 && !cancelled) {
        window.setTimeout(loadBatch, 24);
      }
    };
    loadBatch();
    return () => {
      cancelled = true;
    };
  }, [activePack, apps, hasNative]);

  return (
    <TerminalCard
      title={`Apps · ${filtered.length}`}
      appearance={appearance}
      palette={palette}
      action={
        <div className="flex items-center gap-1.5">
          <TerminalButton palette={palette} onClick={onOpenFolders}>
            <Folder size={14} />
            Folders
          </TerminalButton>
          <TerminalButton palette={palette} variant="ghost" onClick={onRefresh} aria-label="Refresh apps">
            <RefreshCw size={14} />
          </TerminalButton>
        </div>
      }
    >
      <div className="relative">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-60"
          style={{ color: palette.primary }}
        />
        <TerminalInput
          palette={palette}
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            if (e.target.value) setLetterFilter('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && (query || letterFilter)) {
              e.stopPropagation();
              onQueryChange('');
              setLetterFilter('');
            }
          }}
          placeholder="Search apps or hold any icon for quick actions…"
          className="pl-9 pr-9"
        />
        {(query || letterFilter) && (
          <button
            type="button"
            aria-label="Clear filter"
            onClick={() => {
              onQueryChange('');
              setLetterFilter('');
            }}
            className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md oma-hover"
            style={{ color: palette.muted }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex items-center gap-0.5 overflow-x-auto pb-0.5 font-mono text-[10px]">
        <button
          type="button"
          onClick={() => setLetterFilter('')}
          className="cursor-pointer whitespace-nowrap px-1.5 py-0.5 font-semibold oma-hover"
          style={{
            color: !letterFilter ? palette.primary : palette.muted,
            backgroundColor: !letterFilter ? `${palette.primary}1F` : 'transparent',
          }}
        >
          ALL
        </button>
        {letters.map((ch) => {
          const active = letterFilter === ch;
          return (
            <button
              key={ch}
              type="button"
              onClick={() => setLetterFilter(active ? '' : ch)}
              className="cursor-pointer px-1.5 py-0.5 font-semibold oma-hover"
              style={{
                color: active ? palette.primary : palette.muted,
                backgroundColor: active ? `${palette.primary}1F` : 'transparent',
              }}
            >
              {ch}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="text-xs font-medium" style={{ color: palette.secondary }}>
          {notice}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-sm" style={{ color: palette.muted }}>
          No apps match “{query || letterFilter}”.
        </div>
      ) : appearance.appIndex === AppIndexStyle.GRID ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {filtered.map((app) => {
            const held = pressingKey === app.component;
            return (
              <div
                key={app.component}
                style={{
                  borderColor: held ? palette.primary : palette.line,
                  backgroundColor: `${palette.background}55`,
                  transform: held ? 'scale(0.95)' : 'scale(1)',
                }}
                className="group relative flex flex-col items-center rounded-xl border p-3 transition-transform duration-150 select-none hover:border-[var(--shambo-primary)]"
              >
                <button
                  type="button"
                  {...holdHandlers(app)}
                  className="flex w-full cursor-pointer flex-col items-center gap-2 text-center select-none"
                >
                  <AppIcon
                    iconKey={app.iconKey}
                    accent={app.accent}
                    size={24}
                    tintMode={appearance.iconTint}
                    palette={palette}
                    iconUrl={iconUrls[app.packageName]}
                    alt={app.label}
                  />
                  <span className="w-full truncate text-xs font-medium" style={{ color: palette.text }}>
                    {app.label}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onAppOptions(app)}
                  aria-label={`${app.label} options`}
                  className="absolute right-1 top-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md opacity-70 oma-hover hover:opacity-100"
                  style={{ color: palette.muted }}
                >
                  <MoreVertical size={13} />
                </button>
              </div>
            );
          })}
        </div>
      ) : appearance.appIndex === AppIndexStyle.LABELS ? (
        <div className="flex flex-wrap gap-2">
          {filtered.map((app) => {
            const held = pressingKey === app.component;
            return (
              <div
                key={app.component}
                style={{
                  borderColor: held ? palette.primary : palette.line,
                  backgroundColor: `${palette.background}66`,
                  transform: held ? 'scale(0.96)' : 'scale(1)',
                }}
                className="inline-flex items-center rounded-lg border pr-1 transition-transform duration-150 select-none"
              >
                <button
                  type="button"
                  {...holdHandlers(app)}
                  className="cursor-pointer px-3 py-2 text-xs font-medium hover:underline select-none"
                  style={{ color: palette.text }}
                >
                  {app.label}
                </button>
                <button
                  type="button"
                  onClick={() => onAppOptions(app)}
                  aria-label={`${app.label} options`}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover"
                  style={{ color: palette.muted }}
                >
                  <MoreVertical size={12} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {filtered.map((app) => {
            const held = pressingKey === app.component;
            return (
              <div
                key={app.component}
                style={{
                  borderColor: held ? palette.primary : `${palette.line}99`,
                  backgroundColor: `${palette.background}44`,
                  transform: held ? 'scale(0.98)' : 'scale(1)',
                }}
                className="flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-transform duration-150 select-none hover:border-[var(--shambo-primary)]"
              >
                <button
                  type="button"
                  {...holdHandlers(app)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left select-none"
                >
                  <AppIcon
                    iconKey={app.iconKey}
                    accent={app.accent}
                    size={20}
                    tintMode={appearance.iconTint}
                    palette={palette}
                    iconUrl={iconUrls[app.packageName]}
                    alt={app.label}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                      {app.label}
                    </div>
                    <div className="truncate text-[11px]" style={{ color: palette.muted }}>
                      {appearance.showPackages ? app.packageName : app.category}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onAppOptions(app)}
                  aria-label={`${app.label} options`}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg oma-hover"
                  style={{ color: palette.muted }}
                >
                  <MoreVertical size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-0.5 text-[11px]" style={{ color: palette.muted }}>
        Tip: Hold or right-click any app for quick actions, pin to dock, folders, and app info.
      </div>
    </TerminalCard>
  );
};
