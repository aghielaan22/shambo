import React, { useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Copy,
  ExternalLink,
  Layers,
  Moon,
  Palette,
  Plus,
  Sliders,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import {
  Appearance,
  EssayEntry,
  GymData,
  HomeWidget,
  LumenData,
  MoneyLedger,
  TerminalPalette,
  WidgetLayoutState,
  WorkspaceData,
} from '../types';
import { openNativeNetworkSettings } from '../lib/androidBridge';
import { glassCss } from '../lib/theme';
import { OwlWidgetCard } from './HomeFaces';
import { TerminalButton, TerminalCard } from './TerminalCard';
import { LabelMusicCard } from './LabelMusicCard';

interface ControlDeckProps {
  appearance: Appearance;
  palette: TerminalPalette;
  workspaces: WorkspaceData;
  widgets: WidgetLayoutState;
  gym: GymData;
  lumen: LumenData;
  money?: MoneyLedger;
  essays?: EssayEntry[];
  unlocksToday?: number;
  unlockGoal?: number;
  batteryText: string;
  networkText: string;
  onClose: () => void;
  onCommand: (cmd: string) => void;
  onActivateWorkspace: (id: string) => void;
  onMoveWidget: (widgetId: string, target: 'Home' | 'Deck') => void;
  onRemoveWidget?: (widgetId: string) => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  appearance,
  palette,
  workspaces,
  widgets,
  gym,
  lumen,
  money,
  essays = [],
  unlocksToday = 0,
  unlockGoal = 40,
  batteryText,
  networkText,
  onClose,
  onCommand,
  onActivateWorkspace,
  onMoveWidget,
  onRemoveWidget,
}) => {
  const [batterySaver, setBatterySaver] = useState(false);
  const [quietMode, setQuietMode] = useState(false);
  const [editing, setEditing] = useState(false);
  const [networkOpen, setNetworkOpen] = useState(false);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [pingBusy, setPingBusy] = useState(false);
  const [netStatusMsg, setNetStatusMsg] = useState<string | null>(null);

  const deckWidgets = widgets.widgets.filter((w) => widgets.placements[w.id] === 'Deck');
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const conn =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & {
          connection?: { effectiveType?: string; type?: string; downlink?: number; rtt?: number; saveData?: boolean };
        }).connection
      : undefined;

  const runPing = async () => {
    setPingBusy(true);
    setNetStatusMsg(null);
    const start = performance.now();
    try {
      await fetch('/manifest.webmanifest', { cache: 'no-store' });
      const elapsed = Math.max(1, Math.round(performance.now() - start));
      setPingMs(elapsed);
      setNetStatusMsg(`Ping OK · ${elapsed} ms`);
    } catch {
      setPingMs(null);
      setNetStatusMsg(online ? 'Could not reach endpoint (cached/offline).' : 'Device is offline.');
    } finally {
      setPingBusy(false);
    }
  };

  const copyNetInfo = async () => {
    const summary = [
      `Status: ${online ? 'Online' : 'Offline'}`,
      `Link: ${networkText}`,
      conn?.type ? `Type: ${conn.type}` : null,
      conn?.effectiveType ? `Speed tier: ${conn.effectiveType.toUpperCase()}` : null,
      typeof conn?.downlink === 'number' ? `Downlink: ${conn.downlink} Mbps` : null,
      typeof conn?.rtt === 'number' ? `RTT: ${conn.rtt} ms` : null,
      pingMs !== null ? `Last ping: ${pingMs} ms` : null,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setNetStatusMsg('Copied network summary.');
    } catch {
      setNetStatusMsg('Clipboard unavailable on this device.');
    }
  };

  return (
    <div className="shambo-safe-top relative z-10 mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-3.5 overflow-x-hidden px-3 py-3 pb-12 sm:px-6">
      <div
        style={glassCss(palette, appearance, { minimumOpacity: 0.72 })}
        className="flex w-full min-w-0 items-center justify-between gap-2 px-4 py-3"
      >
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold tracking-tight sm:text-lg" style={{ color: palette.text }}>
            Control Deck
          </h1>
          <div className="truncate font-mono text-[10px]" style={{ color: palette.muted }}>
            {batteryText} · {networkText}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <TerminalButton
            palette={palette}
            onClick={() => {
              onClose();
              onCommand('widgets');
            }}
          >
            <Plus size={13} />
            <span className="hidden sm:inline">Widgets</span>
          </TerminalButton>
          <TerminalButton palette={palette} variant="primary" onClick={onClose}>
            <X size={14} />
            Close
          </TerminalButton>
        </div>
      </div>

      <div className="grid w-full min-w-0 gap-3.5 md:grid-cols-2">
        <TerminalCard title="Device & quick toggles" appearance={appearance} palette={palette} className="min-w-0">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setNetworkOpen((v) => !v)}
              style={{
                borderColor: networkOpen ? palette.primary : palette.line,
                backgroundColor: networkOpen ? `${palette.primary}1F` : `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[58px] min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium oma-hover"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                {online ? <Wifi size={14} /> : <WifiOff size={14} />} Network
              </span>
              <span className="w-full truncate text-[11px] opacity-75">
                {networkOpen ? 'Hide details' : networkText}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBatterySaver((v) => !v)}
              style={{
                borderColor: batterySaver ? palette.primary : palette.line,
                backgroundColor: batterySaver ? `${palette.primary}1F` : `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[58px] min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <BatteryCharging size={14} /> Saver
              </span>
              <span className="text-[11px] opacity-75">{batterySaver ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => setQuietMode((v) => !v)}
              style={{
                borderColor: quietMode ? palette.primary : palette.line,
                backgroundColor: quietMode ? `${palette.primary}1F` : `${palette.background}66`,
                color: palette.text,
              }}
              className="flex min-h-[58px] min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <Moon size={14} /> Quiet
              </span>
              <span className="text-[11px] opacity-75">{quietMode ? 'On' : 'Off'}</span>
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
              className="flex min-h-[58px] min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 text-left text-xs font-medium oma-hover"
            >
              <span className="flex items-center gap-1.5" style={{ color: palette.primary }}>
                <Palette size={14} /> Glass
              </span>
              <span className="w-full truncate text-[11px] opacity-75">Theme &amp; optics</span>
            </button>
          </div>
        </TerminalCard>

        <TerminalCard title="Quick jumps" appearance={appearance} palette={palette} className="min-w-0">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'System info', cmd: 'system', icon: Sliders },
              { label: 'Focus brief', cmd: 'brief', icon: Moon },
              { label: 'Tools', cmd: 'tools', icon: Wrench },
              { label: 'Settings', cmd: 'settings', icon: Layers },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <TerminalButton
                  key={item.cmd}
                  palette={palette}
                  className="min-h-[46px] min-w-0 justify-start"
                  onClick={() => {
                    onClose();
                    onCommand(item.cmd);
                  }}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </TerminalButton>
              );
            })}
          </div>
        </TerminalCard>
      </div>

      {networkOpen && (
        <TerminalCard
          title="Network & Connectivity"
          appearance={appearance}
          palette={palette}
          className="min-w-0"
          action={
            <button
              type="button"
              onClick={() => setNetworkOpen(false)}
              className="cursor-pointer text-xs font-semibold"
              style={{ color: palette.muted }}
            >
              Close
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div
              className="rounded-lg border p-2.5"
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
            >
              <div className="text-[10px]" style={{ color: palette.muted }}>Status</div>
              <div className="mt-0.5 font-semibold" style={{ color: online ? palette.primary : '#F7768E' }}>
                {online ? 'Online' : 'Offline'}
              </div>
            </div>
            <div
              className="rounded-lg border p-2.5"
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
            >
              <div className="text-[10px]" style={{ color: palette.muted }}>Connection</div>
              <div className="mt-0.5 truncate font-semibold" style={{ color: palette.text }}>
                {networkText}
              </div>
            </div>
            <div
              className="rounded-lg border p-2.5"
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
            >
              <div className="text-[10px]" style={{ color: palette.muted }}>Downlink</div>
              <div className="mt-0.5 font-semibold tabular-nums" style={{ color: palette.text }}>
                {typeof conn?.downlink === 'number' ? `${conn.downlink} Mbps` : conn?.effectiveType?.toUpperCase() || '—'}
              </div>
            </div>
            <div
              className="rounded-lg border p-2.5"
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
            >
              <div className="text-[10px]" style={{ color: palette.muted }}>Latency / Ping</div>
              <div className="mt-0.5 font-semibold tabular-nums" style={{ color: palette.text }}>
                {pingMs !== null ? `${pingMs} ms` : typeof conn?.rtt === 'number' ? `${conn.rtt} ms` : '—'}
              </div>
            </div>
          </div>
          {netStatusMsg && (
            <div className="font-mono text-[11px]" style={{ color: palette.secondary }}>
              {netStatusMsg}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <TerminalButton
              palette={palette}
              variant="primary"
              onClick={() => {
                const opened = openNativeNetworkSettings();
                if (!opened) {
                  setNetStatusMsg('Wi-Fi settings shortcut requires the Android APK (updated MainActivity v3).');
                }
              }}
            >
              <ExternalLink size={13} />
              Open Wi-Fi Settings
            </TerminalButton>
            <TerminalButton palette={palette} disabled={pingBusy} onClick={() => void runPing()}>
              <Activity size={13} />
              {pingBusy ? 'Pinging…' : 'Ping check'}
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => void copyNetInfo()}>
              <Copy size={13} />
              Copy status
            </TerminalButton>
          </div>
        </TerminalCard>
      )}

      {workspaces.spaces.length > 0 && (
        <TerminalCard title="Workspaces" appearance={appearance} palette={palette} className="min-w-0">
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
        title={`Deck widgets · ${deckWidgets.length}`}
        appearance={appearance}
        palette={palette}
        className="min-w-0"
        action={
          deckWidgets.length > 0 ? (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="cursor-pointer text-xs font-semibold"
              style={{ color: palette.secondary }}
            >
              {editing ? 'Done' : 'Arrange'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onCommand('widgets');
              }}
              className="cursor-pointer text-xs font-semibold"
              style={{ color: palette.primary }}
            >
              + Add widget
            </button>
          )
        }
      >
        {deckWidgets.length === 0 ? (
          <div className="text-xs leading-relaxed" style={{ color: palette.muted }}>
            No widgets placed in Control Deck yet. Open <strong>Widgets Store</strong> and tap <strong>+ Deck</strong> on Outlook, Gemini, Maps, or any .owl widget.
          </div>
        ) : (
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            {deckWidgets.map((w: HomeWidget) => (
              <div key={w.id} className="flex min-w-0 flex-col gap-2">
                {w.kind === 'owl' ? (
                  <OwlWidgetCard
                    spec={w.owlSpec}
                    appearance={appearance}
                    palette={palette}
                    gym={gym}
                    lumen={lumen}
                    workspaces={workspaces}
                    money={money}
                    essays={essays}
                    unlocksToday={unlocksToday}
                    unlockGoal={unlockGoal}
                    batteryText={batteryText}
                    networkText={networkText}
                    onCommand={(cmd) => {
                      onClose();
                      onCommand(cmd);
                    }}
                  />
                ) : w.kind === 'label' ? (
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
                      {w.kind === 'pet' ? 'Unlock Pet companion' : 'Pinned card'}
                    </div>
                  </div>
                )}
                {editing && (
                  <div className="flex flex-wrap gap-2">
                    <TerminalButton palette={palette} onClick={() => onMoveWidget(w.id, 'Home')}>
                      Move to Home
                    </TerminalButton>
                    {onRemoveWidget && (
                      <TerminalButton palette={palette} variant="danger" onClick={() => onRemoveWidget(w.id)}>
                        Remove
                      </TerminalButton>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};
