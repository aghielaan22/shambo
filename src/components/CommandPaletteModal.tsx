import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Pin, Search, Terminal, X } from 'lucide-react';
import { Appearance, LauncherApp, TerminalPalette } from '../types';
import { PaletteAction, paletteSearch } from '../lib/commands';
import { glassCss } from '../lib/theme';
import { AppIcon } from './AppIcon';

interface CommandPaletteModalProps {
  appearance: Appearance;
  palette: TerminalPalette;
  apps: LauncherApp[];
  onClose: () => void;
  onExecuteCommand: (cmd: string) => void;
  onLaunchApp: (app: LauncherApp) => void;
  onPinAction: (title: string, command: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  appearance,
  palette,
  apps,
  onClose,
  onExecuteCommand,
  onLaunchApp,
  onPinAction,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(() => paletteSearch(query, apps), [query, apps]);

  const flatActions = useMemo(() => {
    const items: { key: string; label: string; sub?: string; action: PaletteAction; app?: LauncherApp }[] = [];
    for (const c of results.commands) {
      items.push({ key: `cmd:${c.text}`, label: c.text, sub: c.action.type === 'complete' ? 'Complete' : 'Command', action: c.action });
    }
    if (results.searchesApps) {
      for (const app of results.apps.slice(0, 8)) {
        items.push({
          key: `app:${app.component}`,
          label: app.label,
          sub: appearance.showPackages ? app.packageName : app.category,
          action: { type: 'app', app },
          app,
        });
      }
    }
    return items;
  }, [results, appearance.showPackages]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const runAction = (action: PaletteAction) => {
    if (action.type === 'complete') {
      setQuery(action.input);
      inputRef.current?.focus();
    } else if (action.type === 'command') {
      onClose();
      onExecuteCommand(action.input);
    } else {
      onClose();
      onLaunchApp(action.app);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatActions.length) setActiveIndex((i) => (i + 1) % flatActions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatActions.length) setActiveIndex((i) => (i - 1 + flatActions.length) % flatActions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = flatActions[activeIndex]?.action ?? results.submit;
      if (selected) runAction(selected);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        style={{
          ...glassCss(palette, appearance, { minimumOpacity: 0.88 }),
        }}
        className="w-full max-w-xl overflow-hidden shadow-2xl"
      >
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: palette.line }}
        >
          <Search size={18} style={{ color: palette.primary }} className="shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search apps or type a command (e.g. focus 25, split, theme amber)"
            style={{ color: palette.text }}
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-55"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close palette"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
            style={{ color: palette.muted }}
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {flatActions.length === 0 && (
            <div className="px-4 py-8 text-center text-sm" style={{ color: palette.muted }}>
              No matching apps or commands. Try <span style={{ color: palette.primary }}>help</span>.
            </div>
          )}

          {flatActions.map((item, idx) => {
            const active = idx === activeIndex;
            const pinnable = item.action.type === 'command' || item.action.type === 'app';
            const pinCmd =
              item.action.type === 'command'
                ? item.action.input
                : item.action.type === 'app'
                ? `open ${item.action.app.component}`
                : '';
            return (
              <div
                key={item.key}
                onMouseEnter={() => setActiveIndex(idx)}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 transition-colors"
                style={{
                  backgroundColor: active ? `${palette.primary}1A` : 'transparent',
                }}
              >
                <button
                  type="button"
                  onClick={() => runAction(item.action)}
                  className="flex min-h-[42px] flex-1 cursor-pointer items-center gap-3 text-left"
                >
                  {item.app ? (
                    <AppIcon iconKey={item.app.iconKey} accent={item.app.accent} size={18} />
                  ) : (
                    <span
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: `${palette.line}`,
                        backgroundColor: `${palette.background}80`,
                        color: palette.primary,
                      }}
                    >
                      <Terminal size={16} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium" style={{ color: palette.text }}>
                      {item.label}
                    </div>
                    {item.sub && (
                      <div className="truncate text-xs" style={{ color: palette.muted }}>
                        {item.sub}
                      </div>
                    )}
                  </div>
                  {active && (
                    <CornerDownLeft size={14} style={{ color: palette.primary }} className="shrink-0 opacity-80" />
                  )}
                </button>
                {pinnable && (
                  <button
                    type="button"
                    title="Pin to Home"
                    aria-label={`Pin ${item.label} to Home`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPinAction(item.label, pinCmd);
                    }}
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
                    style={{ color: palette.muted }}
                  >
                    <Pin size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 text-[11px]"
          style={{ borderColor: palette.line, color: palette.muted }}
        >
          <span>Use ↑ ↓ to navigate · Enter to run</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
