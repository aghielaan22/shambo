import React, { useState } from 'react';
import { BatteryCharging, Layers, Moon, Palette, Sliders, Wifi, Wrench, X } from 'lucide-react';
import { Appearance, HomeWidget, TerminalPalette, WidgetLayoutState, WorkspaceData } from '../types';
import { glassCss } from '../lib/theme';
import { TerminalButton, TerminalCard } from './TerminalCard';
import { LabelMusicCard } from './LabelMusicCard';

interface ControlDeckProps {
  appearance: Appearance;
  palette: TerminalPalette;
  workspaces: WorkspaceData;
  widgets: WidgetLayoutState;
  batteryText: string;
  networkText: string;
  onClose: () => void;
  onCommand: (cmd: string) => void;
  onActivateWorkspace: (id: string) => void;
  onMoveWidget: (widgetId: string, target: 'Home' | 'Deck') => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  appearance,
  palette,
  workspaces,
  widgets,
  batteryText,
  networkText,
  onClose,
  onCommand,
  onActivateWorkspace,
  onMoveWidget,
}) => {
  const [batterySaver, setBatterySaver] = useState(false);
  const [quietMode, setQuietMode] = useState(false);
  const [editing, setEditing] = useState(false);

  const deckWidgets = widgets.widgets.filter((w) => widgets.placements[w.id] === 'Deck');

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-4 pb-12 sm:px-6">
      <div
        style={glassCss(palette, appearance, { minimumOpacity: 0.7 })}
        className="flex items-center justify-between gap-3 px-4 py-3"
      >
        <h1 className="text-lg font-bold tracking-tight" style={{ color: palette.text }}>
          Control Deck
        </h1>
        <TerminalButton palette={palette} variant="primary" onClick={onClose}>
          <X size={14} />
          Close
        </TerminalButton>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TerminalCard title="Device" appearance={appearance} palette={palette}>
          <div className="text-xs" style={{ color: palette.secondary }}>
            {batteryText} · {networkText}
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onCommand('system')}
              style={{
                borderColor: palette.line,
                backgroundColor: `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[60px] cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium hover:brightness-110"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <Wifi size={14} /> Network
              </span>
              <span className="opacity-75">{networkText}</span>
            </button>
            <button
              type="button"
              onClick={() => setBatterySaver((v) => !v)}
              style={{
                borderColor: batterySaver ? palette.primary : palette.line,
                backgroundColor: batterySaver ? `${palette.primary}1F` : `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[60px] cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <BatteryCharging size={14} /> Battery saver
              </span>
              <span className="opacity-75">{batterySaver ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => setQuietMode((v) => !v)}
              style={{
                borderColor: quietMode ? palette.primary : palette.line,
                backgroundColor: quietMode ? `${palette.primary}1F` : `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[60px] cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <Moon size={14} /> Quiet focus
              </span>
              <span className="opacity-75">{quietMode ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCommand('appearance');
              }}
              style={{
                borderColor: palette.line,
                backgroundColor: `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[60px] cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium hover:brightness-110"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <Palette size={14} /> Appearance
              </span>
              <span className="opacity-75">Theme & glass</span>
            </button>
          </div>
        </TerminalCard>

        <TerminalCard title="Launcher actions" appearance={appearance} palette={palette}>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'System monitor', cmd: 'system', icon: Sliders },
              { label: 'Focus timer', cmd: 'brief', icon: Moon },
              { label: 'Tools', cmd: 'tools', icon: Wrench },
              { label: 'Settings', cmd: 'settings', icon: Layers },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <TerminalButton
                  key={item.cmd}
                  palette={palette}
                  onClick={() => {
                    onClose();
                    onCommand(item.cmd);
                  }}
                >
                  <Icon size={14} />
                  {item.label}
                </TerminalButton>
              );
            })}
          </div>
        </TerminalCard>
      </div>

      {workspaces.spaces.length > 0 && (
        <TerminalCard title="Workspaces" appearance={appearance} palette={palette}>
          <div className="flex flex-wrap gap-2">
            {workspaces.spaces.map((ws) => {
              const active = ws.id === workspaces.activeId;
              return (
                <TerminalButton
                  key={ws.id}
                  palette={palette}
                  variant={active ? 'primary' : 'outline'}
                  onClick={() => onActivateWorkspace(ws.id)}
                >
                  {active ? `${ws.name} · Active` : ws.name}
                </TerminalButton>
              );
            })}
          </div>
        </TerminalCard>
      )}

      <TerminalCard
        title="Live widgets"
        appearance={appearance}
        palette={palette}
        action={
          deckWidgets.length > 0 && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="cursor-pointer text-xs font-semibold"
              style={{ color: palette.secondary }}
            >
              {editing ? 'Done' : 'Edit widgets'}
            </button>
          )
        }
      >
        {deckWidgets.length === 0 ? (
          <div className="text-xs" style={{ color: palette.muted }}>
            No widgets placed in Control Deck yet. Move one from Home in Edit Home mode.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {deckWidgets.map((w: HomeWidget) => (
              <div key={w.id} className="flex flex-col gap-2">
                {w.kind === 'label' ? (
                  <LabelMusicCard appearance={appearance} palette={palette} styleConfig={w.style} />
                ) : (
                  <div
                    style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                    className="rounded-xl border p-4 text-sm"
                  >
                    <div className="font-semibold" style={{ color: palette.primary }}>
                      {w.label}
                    </div>
                    <div className="mt-1 text-xs" style={{ color: palette.muted }}>
                      {w.kind === 'zarchiver'
                        ? 'Archive and bundle utility ready in Settings → Backup.'
                        : w.kind === 'pet'
                        ? 'Open Unlock Pet to interact with your companion.'
                        : 'Pinned card'}
                    </div>
                  </div>
                )}
                {editing && (
                  <TerminalButton palette={palette} onClick={() => onMoveWidget(w.id, 'Home')}>
                    Move to Home
                  </TerminalButton>
                )}
              </div>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};
