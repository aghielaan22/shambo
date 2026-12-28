import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Folder, MoreVertical, RefreshCw, Search, X } from 'lucide-react';
import { Appearance, AppIndexStyle, IconTintMode, LauncherApp, TerminalPalette } from '../types';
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

interface AppItemProps {
  app: LauncherApp;
  palette: TerminalPalette;
  iconTint: IconTintMode;
  iconUrl?: string;
  showPackages: boolean;
  onLaunch: (app: LauncherApp) => void;
  onAppOptions: (app: LauncherApp) => void;
}

function useLongPress(app: LauncherApp, onLaunch: (a: LauncherApp) => void, onOptions: (a: LauncherApp) => void) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const firedRef = useRef(false);

  const clearHold = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  }, []);

  useEffect(() => clearHold, [clearHold]);

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button === 2) return;
      firedRef.current = false;
      startPosRef.current = { x: e.clientX, y: e.clientY };
      timerRef.current = window.setTimeout(() => {
        firedRef.current = true;
        triggerHaptic(18);
        onOptions(app);
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!startPosRef.current) return;
      if (Math.abs(e.clientX - startPosRef.current.x) > 8 || Math.abs(e.clientY - startPosRef.current.y) > 8) {
        clearHold();
      }
    },
    onPointerUp: clearHold,
    onPointerCancel: clearHold,
    onPointerLeave: clearHold,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      clearHold();
      triggerHaptic(10);
      onOptions(app);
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
  };
}

const AppGridTile = memo<AppItemProps>(({ app, palette, iconTint, iconUrl, onLaunch, onAppOptions }) => {
  const handlers = useLongPress(app, onLaunch, onAppOptions);
  return (
    <div
      style={{
        borderColor: palette.line,
        backgroundColor: `${palette.background}66`,
      }}
      className="shambo-app-item group relative flex flex-col items-center rounded-xl border p-3 select-none active:scale-[0.96] hover:border-[var(--shambo-primary)]"
    >
      <button
        type="button"
        {...handlers}
        className="flex w-full cursor-pointer flex-col items-center gap-2 text-center select-none"
      >
        <AppIcon
          iconKey={app.iconKey}
          accent={app.accent}
          size={24}
          tintMode={iconTint}
          palette={palette}
          iconUrl={iconUrl}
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
        className="absolute right-1 top-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md opacity-70 hover:opacity-100"
        style={{ color: palette.muted }}
      >
        <MoreVertical size={13} />
      </button>
    </div>
  );
});

const AppLabelChip = memo<AppItemProps>(({ app, palette, onLaunch, onAppOptions }) => {
  const handlers = useLongPress(app, onLaunch, onAppOptions);
  return (
    <div
      style={{
        borderColor: palette.line,
        backgroundColor: `${palette.background}70`,
      }}
      className="inline-flex items-center rounded-lg border pr-1 select-none active:scale-[0.96]"
    >
      <button
        type="button"
        {...handlers}
        className="cursor-pointer px-3 py-2 text-xs font-medium hover:underline select-none"
        style={{ color: palette.text }}
      >
        {app.label}
      </button>
      <button
        type="button"
        onClick={() => onAppOptions(app)}
        aria-label={`${app.label} options`}
        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded"
        style={{ color: palette.muted }}
      >
        <MoreVertical size={12} />
      </button>
    </div>
  );
});

const AppListRow = memo<AppItemProps>(({ app, palette, iconTint, iconUrl, showPackages, onLaunch, onAppOptions }) => {
  const handlers = useLongPress(app, onLaunch, onAppOptions);
  return (
    <div
      style={{
        borderColor: `${palette.line}99`,
        backgroundColor: `${palette.background}52`,
      }}
      className="shambo-app-row flex items-center gap-2 rounded-xl border px-2.5 py-2 select-none active:scale-[0.98] hover:border-[var(--shambo-primary)]"
    >
      <button
        type="button"
        {...handlers}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left select-none"
      >
        <AppIcon
          iconKey={app.iconKey}
          accent={app.accent}
          size={20}
          tintMode={iconTint}
          palette={palette}
          iconUrl={iconUrl}
          alt={app.label}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
            {app.label}
          </div>
          <div className="truncate text-[11px]" style={{ color: palette.muted }}>
            {showPackages ? app.packageName : app.category}
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={() => onAppOptions(app)}
        aria-label={`${app.label} options`}
        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg"
        style={{ color: palette.muted }}
      >
        <MoreVertical size={15} />
      </button>
    </div>
  );
});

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
  const [iconUrls, setIconUrls] = useState<Record<string, string>>({});
  const activePack = appearance.iconPack ?? '';
  const iconTint = appearance.iconTint ?? IconTintMode.ORIGINAL;
  const hasNative = isNativeLauncherBridgeAvailable();
  const prevPackRef = useRef(activePack);

  const letters = useMemo(
    () => Array.from(new Set(apps.map((a) => a.label[0]?.toUpperCase() ?? '#'))).sort(),
    [apps]
  );

  const filtered = useMemo(
    () =>
      apps.filter(
        (a) =>
          appMatches(a, query) &&
          (!letterFilter || (a.label[0]?.toUpperCase() ?? '#') === letterFilter)
      ),
    [apps, letterFilter, query]
  );

  // Incrementally load & cache real Android app icons without wiping cached icons or thrashing re-renders
  useEffect(() => {
    if (!hasNative || apps.length === 0) return;
    const packChanged = prevPackRef.current !== activePack;
    prevPackRef.current = activePack;
    if (packChanged) {
      setIconUrls({});
    }

    let cancelled = false;
    const queue = apps.filter((a) => packChanged || !(a.packageName in iconUrls));
    if (queue.length === 0) return;

    let timerId: number | null = null;
    const loadBatch = () => {
      if (cancelled || queue.length === 0) return;
      const batch = queue.splice(0, 20);
      const next: Record<string, string> = {};
      for (const app of batch) {
        if (!app.packageName) continue;
        const url = getNativeAppIcon(app.packageName, activePack);
        if (url) next[app.packageName] = url;
      }
      if (Object.keys(next).length > 0 && !cancelled) {
        setIconUrls((prev) => ({ ...prev, ...next }));
      }
      if (queue.length > 0 && !cancelled) {
        timerId = window.setTimeout(loadBatch, 32);
      }
    };
    loadBatch();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          {filtered.map((app) => (
            <AppGridTile
              key={app.component}
              app={app}
              palette={palette}
              iconTint={iconTint}
              iconUrl={iconUrls[app.packageName]}
              showPackages={appearance.showPackages}
              onLaunch={onLaunch}
              onAppOptions={onAppOptions}
            />
          ))}
        </div>
      ) : appearance.appIndex === AppIndexStyle.LABELS ? (
        <div className="flex flex-wrap gap-2">
          {filtered.map((app) => (
            <AppLabelChip
              key={app.component}
              app={app}
              palette={palette}
              iconTint={iconTint}
              iconUrl={iconUrls[app.packageName]}
              showPackages={appearance.showPackages}
              onLaunch={onLaunch}
              onAppOptions={onAppOptions}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {filtered.map((app) => (
            <AppListRow
              key={app.component}
              app={app}
              palette={palette}
              iconTint={iconTint}
              iconUrl={iconUrls[app.packageName]}
              showPackages={appearance.showPackages}
              onLaunch={onLaunch}
              onAppOptions={onAppOptions}
            />
          ))}
        </div>
      )}

      <div className="pt-0.5 text-[11px]" style={{ color: palette.muted }}>
        Tip: Hold or right-click any app for quick actions, pin to dock, folders, and app info.
      </div>
    </TerminalCard>
  );
};
