import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Terminal, Trash2, X } from 'lucide-react';
import { Appearance, ConsoleEntry, LauncherApp, TerminalPalette } from '../types';
import { commandSuggestions } from '../lib/commands';
import { glassCss } from '../lib/theme';

interface ConsoleModalProps {
  appearance: Appearance;
  palette: TerminalPalette;
  apps: LauncherApp[];
  entries: ConsoleEntry[];
  history: string[];
  onClose: () => void;
  onRun: (command: string) => void;
  onClear: () => void;
}

export const ConsoleModal: React.FC<ConsoleModalProps> = ({
  appearance,
  palette,
  apps,
  entries,
  history,
  onClose,
  onRun,
  onClear,
}) => {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries.length]);

  const suggestions = useMemo(() => commandSuggestions(input, apps), [input, apps]);

  const submit = (cmd?: string) => {
    const value = (cmd ?? input).trim();
    if (!value) return;
    onRun(value);
    setInput('');
    setHistoryIndex(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      const nextIdx = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === null) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= history.length) {
        setHistoryIndex(null);
        setInput('');
      } else {
        setHistoryIndex(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'Tab' && suggestions.length > 0) {
      e.preventDefault();
      setInput(suggestions[0]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Console"
        onClick={(e) => e.stopPropagation()}
        style={{
          ...glassCss(palette, appearance, { minimumOpacity: 0.9 }),
          fontFamily: "'JetBrains Mono', ui-monospace, monospace",
        }}
        className="flex h-[min(76vh,620px)] w-full max-w-2xl flex-col overflow-hidden shadow-2xl"
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: palette.line }}
        >
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: palette.primary }}>
            <Terminal size={16} />
            <span>Console</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear console"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs hover:bg-white/10"
              style={{ color: palette.muted }}
            >
              <Trash2 size={13} />
              Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close console"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
              style={{ color: palette.muted }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 text-xs leading-relaxed">
          {entries.length === 0 ? (
            <div style={{ color: palette.muted }}>
              Type <span style={{ color: palette.primary }}>help</span> to list available commands, or try{' '}
              <span style={{ color: palette.secondary }}>theme amber</span>,{' '}
              <span style={{ color: palette.secondary }}>focus 25</span>,{' '}
              <span style={{ color: palette.secondary }}>battery</span>, or{' '}
              <span style={{ color: palette.secondary }}>pet</span>.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {entries.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2" style={{ color: palette.primary }}>
                    <span>›</span>
                    <span>{entry.input}</span>
                  </div>
                  {entry.output && (
                    <pre
                      className="whitespace-pre-wrap break-words pl-4 font-mono text-xs"
                      style={{ color: entry.isError ? '#fca5a5' : palette.text }}
                    >
                      {entry.output}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {suggestions.length > 0 && (
          <div
            className="flex flex-wrap gap-1.5 border-t px-4 py-2"
            style={{ borderColor: palette.line }}
          >
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setInput(s);
                  inputRef.current?.focus();
                }}
                style={{
                  borderColor: palette.line,
                  color: palette.secondary,
                  backgroundColor: `${palette.background}80`,
                }}
                className="cursor-pointer rounded-md border px-2 py-1 text-[11px] hover:brightness-125"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div
          className="flex items-center gap-2 border-t px-4 py-3"
          style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
        >
          <span className="text-sm font-bold" style={{ color: palette.primary }}>
            ›
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setHistoryIndex(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Enter command…"
            style={{ color: palette.text }}
            className="w-full bg-transparent text-xs outline-none placeholder:opacity-50"
          />
          <button
            type="button"
            onClick={() => submit()}
            aria-label="Run command"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
            style={{ color: palette.primary }}
          >
            <CornerDownLeft size={15} />
          </button>
        </div>
      </div>
    </div>
  );
};
