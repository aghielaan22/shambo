import React from 'react';
import { Folder, MoreVertical, RefreshCw, Search } from 'lucide-react';
import { Appearance, AppIndexStyle, LauncherApp, TerminalPalette } from '../types';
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
  const filtered = apps.filter((a) => appMatches(a, query));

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
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search apps by name or package…"
          className="pl-9"
        />
      </div>

      {notice && (
        <div className="text-xs font-medium" style={{ color: palette.secondary }}>
          {notice}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-8 text-center text-sm" style={{ color: palette.muted }}>
          No apps match “{query}”.
        </div>
      ) : appearance.appIndex === AppIndexStyle.GRID ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {filtered.map((app) => (
            <div
              key={app.component}
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}55` }}
              className="group relative flex flex-col items-center rounded-xl border p-3 transition-colors hover:border-[var(--shambo-primary)]"
            >
              <button
                type="button"
                onClick={() => onLaunch(app)}
                className="flex w-full cursor-pointer flex-col items-center gap-2 text-center"
              >
                <AppIcon iconKey={app.iconKey} accent={app.accent} size={22} />
                <span className="w-full truncate text-xs font-medium" style={{ color: palette.text }}>
                  {app.label}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onAppOptions(app)}
                aria-label={`${app.label} options`}
                className="absolute right-1 top-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md opacity-70 hover:bg-white/10 hover:opacity-100"
                style={{ color: palette.muted }}
              >
                <MoreVertical size={13} />
              </button>
            </div>
          ))}
        </div>
      ) : appearance.appIndex === AppIndexStyle.LABELS ? (
        <div className="flex flex-wrap gap-2">
          {filtered.map((app) => (
            <div
              key={app.component}
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
              className="inline-flex items-center rounded-lg border pr-1"
            >
              <button
                type="button"
                onClick={() => onLaunch(app)}
                className="cursor-pointer px-3 py-2 text-xs font-medium hover:underline"
                style={{ color: palette.text }}
              >
                {app.label}
              </button>
              <button
                type="button"
                onClick={() => onAppOptions(app)}
                aria-label={`${app.label} options`}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded hover:bg-white/10"
                style={{ color: palette.muted }}
              >
                <MoreVertical size={12} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {filtered.map((app) => (
            <div
              key={app.component}
              style={{ borderColor: `${palette.line}99`, backgroundColor: `${palette.background}44` }}
              className="flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors hover:border-[var(--shambo-primary)]"
            >
              <button
                type="button"
                onClick={() => onLaunch(app)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              >
                <AppIcon iconKey={app.iconKey} accent={app.accent} size={18} />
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
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
                style={{ color: palette.muted }}
              >
                <MoreVertical size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </TerminalCard>
  );
};
