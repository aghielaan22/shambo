import React, { useState } from 'react';
import { Download, Laptop, Play, Plus, RefreshCw, Smartphone, Trash2, Zap } from 'lucide-react';
import {
  Appearance,
  AutomationRule,
  DeviceSyncFlags,
  SyncedDevice,
  TerminalPalette,
} from '../types';
import {
  downloadTextFile,
  getAndroidBuildScript,
  getAndroidHomeManifestSnippet,
  getAndroidMainActivitySnippet,
  getCapacitorConfigJson,
} from '../lib/automations';
import { PRESET_ORDER } from '../lib/theme';
import { TerminalButton, TerminalCard, TerminalInput } from './TerminalCard';

interface AutomationsCardProps {
  appearance: Appearance;
  palette: TerminalPalette;
  rules: AutomationRule[];
  onUpdate: (next: AutomationRule[]) => void;
  onRunRule: (rule: AutomationRule) => void;
}

export const AutomationsCard: React.FC<AutomationsCardProps> = ({
  appearance,
  palette,
  rules,
  onUpdate,
  onRunRule,
}) => (
  <TerminalCard title="Smart mode automations" appearance={appearance} palette={palette} className="md:col-span-2">
    <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
      Toggle automatic time windows to shift your thoughtful setup, quiet digest, and focus timer as the day moves—or press Run to switch immediately.
    </p>
    <div className="grid gap-2.5 sm:grid-cols-2">
      {rules.map((rule) => {
        const presetLabel = PRESET_ORDER.find((p) => p.id === rule.preset)?.label ?? rule.preset;
        const windowLabel = `${String(rule.startHour).padStart(2, '0')}:00–${String(rule.endHour).padStart(2, '0')}:00`;
        return (
          <div
            key={rule.id}
            className="flex flex-col justify-between gap-2.5 border p-3.5"
            style={{
              borderColor: rule.enabled ? palette.primary : palette.line,
              backgroundColor: `${palette.background}70`,
            }}
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-mono text-xs font-bold" style={{ color: palette.text }}>
                  <Zap size={13} style={{ color: rule.enabled ? palette.primary : palette.muted }} />
                  {rule.name}
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[10px]">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) =>
                      onUpdate(rules.map((r) => (r.id === rule.id ? { ...r, enabled: e.target.checked } : r)))
                    }
                  />
                  <span style={{ color: rule.enabled ? palette.primary : palette.muted }}>
                    {rule.enabled ? 'AUTO' : 'OFF'}
                  </span>
                </label>
              </div>
              <div className="text-[11px] leading-snug" style={{ color: palette.muted }}>
                {rule.description}
              </div>
              <div className="font-mono text-[10px] tabular-nums" style={{ color: palette.secondary }}>
                {windowLabel} · {presetLabel}{rule.quietDigest ? ' · Quiet' : ''}{rule.focusMinutes ? ` · ${rule.focusMinutes}m` : ''}
              </div>
            </div>
            <div className="flex justify-end">
              <TerminalButton palette={palette} onClick={() => onRunRule(rule)}>
                <Play size={12} />
                Run now
              </TerminalButton>
            </div>
          </div>
        );
      })}
    </div>
  </TerminalCard>
);

const FLAG_LABELS: { key: keyof DeviceSyncFlags; label: string }[] = [
  { key: 'theme', label: 'theme' },
  { key: 'widgets', label: 'widgets' },
  { key: 'workspaces', label: 'workspaces' },
  { key: 'gym', label: 'gymmane' },
  { key: 'lumenMeta', label: 'lumen meta' },
  { key: 'automations', label: 'automations' },
];

interface DeviceSyncCardProps {
  appearance: Appearance;
  palette: TerminalPalette;
  deviceId: string;
  devices: SyncedDevice[];
  onUpdate: (next: SyncedDevice[]) => void;
  onNotice: (msg: string) => void;
}

export const DeviceSyncCard: React.FC<DeviceSyncCardProps> = ({
  appearance,
  palette,
  deviceId,
  devices,
  onUpdate,
  onNotice,
}) => {
  const [nameDraft, setNameDraft] = useState('');
  const [platformDraft, setPlatformDraft] = useState<SyncedDevice['platform']>('Android');

  const addDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    const item: SyncedDevice = {
      id: `dev-${Date.now()}`,
      name: nameDraft.trim(),
      platform: platformDraft,
      lastSyncedAt: Date.now(),
      connected: true,
      flags: { theme: true, widgets: true, workspaces: true, gym: true, lumenMeta: false, automations: true },
    };
    onUpdate([...devices, item]);
    setNameDraft('');
    onNotice(`Paired “${item.name}” for selective sync.`);
  };

  return (
    <TerminalCard
      title={`Selective device sync · ${deviceId}`}
      appearance={appearance}
      palette={palette}
      className="md:col-span-2"
    >
      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Choose exactly what syncs with each phone or Omarchy desktop—just like <span className="font-mono">omalauncher devices sync</span>. Use Encrypted Vault export above to move bundles securely across devices today, or enable cloud sync when you want live automatic push.
      </p>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {devices.map((dev) => (
          <div
            key={dev.id}
            className="flex flex-col gap-2.5 border p-3.5"
            style={{ borderColor: palette.line, backgroundColor: `${palette.background}70` }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold" style={{ color: palette.text }}>
                {dev.platform === 'Omarchy Linux' ? (
                  <Laptop size={14} style={{ color: palette.primary }} />
                ) : (
                  <Smartphone size={14} style={{ color: palette.primary }} />
                )}
                <span>{dev.name}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Mark synced"
                  onClick={() => {
                    onUpdate(devices.map((d) => (d.id === dev.id ? { ...d, lastSyncedAt: Date.now(), connected: true } : d)));
                    onNotice(`Updated sync manifest for ${dev.name}.`);
                  }}
                  className="cursor-pointer p-1 oma-hover"
                  style={{ color: palette.secondary }}
                >
                  <RefreshCw size={12} />
                </button>
                <button
                  type="button"
                  title="Remove device"
                  onClick={() => onUpdate(devices.filter((d) => d.id !== dev.id))}
                  className="cursor-pointer p-1 oma-hover"
                  style={{ color: palette.muted }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
            <div className="font-mono text-[10px]" style={{ color: palette.muted }}>
              {dev.platform} · {dev.connected ? 'paired' : 'paused'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FLAG_LABELS.map(({ key, label }) => {
                const on = dev.flags[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      onUpdate(
                        devices.map((d) =>
                          d.id === dev.id ? { ...d, flags: { ...d.flags, [key]: !on } } : d
                        )
                      )
                    }
                    className="cursor-pointer border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors"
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
          </div>
        ))}
      </div>

      <form onSubmit={addDevice} className="flex flex-wrap items-center gap-2 pt-1">
        <TerminalInput
          palette={palette}
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          placeholder="Pair new device name (e.g. Studio Tablet)"
          className="flex-1 min-w-[200px]"
        />
        <select
          value={platformDraft}
          onChange={(e) => setPlatformDraft(e.target.value as SyncedDevice['platform'])}
          className="min-h-[42px] border px-3 font-mono text-xs"
          style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
        >
          <option value="Android">Android</option>
          <option value="Omarchy Linux">Omarchy Linux</option>
          <option value="Web PWA">Web PWA</option>
        </select>
        <TerminalButton palette={palette} type="submit">
          <Plus size={13} />
          Pair
        </TerminalButton>
      </form>
    </TerminalCard>
  );
};

export const AndroidPackagingCard: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  onNotice: (msg: string) => void;
}> = ({ appearance, palette, onNotice }) => {
  const steps = [
    { label: '01. Web build & offline service worker', status: 'Ready' },
    { label: '02. Home-role manifest & package index', status: 'Download below' },
    { label: '03. Edge-to-edge MainActivity back guard', status: 'Download below' },
    { label: '04. Sign APK & set Default Home app', status: 'Android Studio' },
  ];

  return (
    <TerminalCard title="Android launcher packaging blueprints" appearance={appearance} palette={palette} className="md:col-span-2">
      <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
        Download everything needed to wrap this exact SHAMBO build into a signed Android APK that claims the Default Home role, lists installed apps, prevents accidental Back-exit, and mirrors live notifications.
      </p>

      <div className="grid gap-1.5 border-y py-3 text-xs sm:grid-cols-2" style={{ borderColor: palette.line }}>
        {steps.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-2">
            <span style={{ color: palette.text }}>{s.label}</span>
            <span className="shrink-0 text-[11px]" style={{ color: s.status === 'Ready' ? palette.primary : palette.muted }}>
              {s.status}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <TerminalButton
          palette={palette}
          onClick={() => {
            downloadTextFile(getCapacitorConfigJson(), 'capacitor.config.json', 'application/json');
            onNotice('Downloaded capacitor.config.json.');
          }}
        >
          <Download size={13} />
          capacitor.config.json
        </TerminalButton>
        <TerminalButton
          palette={palette}
          onClick={() => {
            downloadTextFile(getAndroidHomeManifestSnippet(), 'AndroidManifest-home-role.xml', 'application/xml');
            onNotice('Downloaded AndroidManifest home-role snippet.');
          }}
        >
          <Download size={13} />
          AndroidManifest-home-role.xml
        </TerminalButton>
        <TerminalButton
          palette={palette}
          onClick={() => {
            downloadTextFile(getAndroidMainActivitySnippet(), 'MainActivity.java', 'text/plain');
            onNotice('Downloaded MainActivity.java bridge snippet.');
          }}
        >
          <Download size={13} />
          MainActivity.java
        </TerminalButton>
        <TerminalButton
          palette={palette}
          onClick={() => {
            downloadTextFile(getAndroidBuildScript(), 'build-android.sh', 'text/x-shellscript');
            onNotice('Downloaded build-android.sh quickstart script.');
          }}
        >
          <Download size={13} />
          build-android.sh
        </TerminalButton>
      </div>
    </TerminalCard>
  );
};
