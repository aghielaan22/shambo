import React, { useEffect, useState } from 'react';
import { Appearance, TerminalPalette } from '../types';
import { getNativeDeviceInfo } from '../lib/androidBridge';
import { TerminalCard } from './TerminalCard';

export interface SystemReadings {
  source: 'android' | 'browser';
  deviceModel: string;
  osText: string;
  batteryText: string;
  batteryDetail: string;
  batteryTempText: string;
  batteryHealthText: string;
  memoryText: string;
  storageText: string;
  networkText: string;
  coresText: string;
  abiText: string;
  refreshRateText: string;
  viewportText: string;
  uptimeText: string;
  securityPatchText: string;
  defaultLauncherText: string;
  micText: string;
}

function formatBytesGb(bytes: number): string {
  return (bytes / 1024 ** 3).toFixed(1);
}

function formatUptime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}d ${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function useSystemReadings(): SystemReadings {
  const [readings, setReadings] = useState<SystemReadings>({
    source: 'browser',
    deviceModel: 'Reading…',
    osText: 'Reading…',
    batteryText: 'Reading…',
    batteryDetail: 'Checking device API',
    batteryTempText: 'Unavailable',
    batteryHealthText: 'Unavailable',
    memoryText: 'Unavailable',
    storageText: 'Reading…',
    networkText: navigator.onLine ? 'Online' : 'Offline',
    coresText: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} cores` : 'Unavailable',
    abiText: 'Web',
    refreshRateText: 'Browser managed',
    viewportText: `${window.innerWidth} × ${window.innerHeight}`,
    uptimeText: 'Unavailable',
    securityPatchText: 'Unavailable',
    defaultLauncherText: 'Browser mode',
    micText: 'Checked on use',
  });

  useEffect(() => {
    let active = true;
    const read = async () => {
      const native = getNativeDeviceInfo();
      if (native) {
        const pct = typeof native.batteryPct === 'number' && native.batteryPct >= 0 ? `${native.batteryPct}%` : 'Unknown';
        const chargingLabel = native.batteryCharging ? 'Charging' : 'On battery';
        const plugged = native.batteryPlugged ? ` (${native.batteryPlugged})` : '';
        const memText =
          native.ramTotalBytes && native.ramAvailBytes
            ? `${formatBytesGb(native.ramAvailBytes)} GB free / ${formatBytesGb(native.ramTotalBytes)} GB`
            : 'Unavailable';
        const storageText =
          native.storageTotalBytes && native.storageAvailBytes
            ? `${formatBytesGb(native.storageAvailBytes)} GB free / ${formatBytesGb(native.storageTotalBytes)} GB`
            : 'Unavailable';
        const hzText =
          native.refreshRate && native.maxRefreshRate
            ? `${native.refreshRate} Hz (max ${native.maxRefreshRate} Hz)`
            : native.refreshRate
            ? `${native.refreshRate} Hz`
            : 'Unknown';
        const model = [native.manufacturer, native.model].filter(Boolean).join(' ').trim() || 'Android device';
        const res =
          native.screenWidth && native.screenHeight
            ? `${native.screenWidth} × ${native.screenHeight}${native.densityDpi ? ` · ${native.densityDpi} dpi` : ''}`
            : `${window.innerWidth} × ${window.innerHeight}`;

        if (active) {
          setReadings({
            source: 'android',
            deviceModel: model,
            osText: `Android ${native.androidVersion ?? '?'} (API ${native.sdkInt ?? '?'})`,
            batteryText: `${pct} · ${chargingLabel}`,
            batteryDetail: `${chargingLabel}${plugged}`,
            batteryTempText: typeof native.batteryTempC === 'number' ? `${native.batteryTempC.toFixed(1)} °C` : 'Unavailable',
            batteryHealthText: native.batteryHealth ?? 'Unknown',
            memoryText: memText,
            storageText,
            networkText: native.networkType ?? (navigator.onLine ? 'Online' : 'Offline'),
            coresText: native.cores ? `${native.cores} CPU cores` : 'Unavailable',
            abiText: native.abi || 'ARM',
            refreshRateText: hzText,
            viewportText: res,
            uptimeText: typeof native.uptimeMs === 'number' ? formatUptime(native.uptimeMs) : 'Unavailable',
            securityPatchText: native.securityPatch || 'Unavailable',
            defaultLauncherText: native.isDefaultLauncher ? 'Active (Default Home)' : 'Not default',
            micText: native.micGranted ? 'Granted' : 'Not granted yet',
          });
        }
        return;
      }

      // Honest browser-only fallback when not inside Android APK
      let batteryText = 'Unavailable';
      let batteryDetail = 'Battery API not exposed by browser';
      const navAny = navigator as unknown as {
        getBattery?: () => Promise<{ level: number; charging: boolean }>;
        deviceMemory?: number;
        connection?: { effectiveType?: string };
      };
      if (typeof navAny.getBattery === 'function') {
        try {
          const b = await navAny.getBattery();
          const pct = Math.round(b.level * 100);
          batteryText = `${pct}% · ${b.charging ? 'Charging' : 'On battery'}`;
          batteryDetail = b.charging ? 'Connected to power' : 'Discharging';
        } catch {
          // keep fallback
        }
      }

      let storageText = 'Unavailable';
      if (navigator.storage?.estimate) {
        try {
          const est = await navigator.storage.estimate();
          if (est.quota) {
            const freeGb = formatBytesGb(est.quota - (est.usage ?? 0));
            const totalGb = formatBytesGb(est.quota);
            storageText = `${freeGb} GB free / ${totalGb} GB (browser quota)`;
          }
        } catch {
          // keep fallback
        }
      }

      const memText = navAny.deviceMemory ? `~${navAny.deviceMemory} GB (capped by browser)` : 'Browser managed';
      const netType = navAny.connection?.effectiveType ? ` · ${navAny.connection.effectiveType.toUpperCase()}` : '';
      const networkText = (navigator.onLine ? 'Online' : 'Offline') + (navigator.onLine ? netType : '');

      if (active) {
        setReadings({
          source: 'browser',
          deviceModel: navigator.platform || 'Web browser',
          osText: 'Web / PWA runtime',
          batteryText,
          batteryDetail,
          batteryTempText: 'Android APK only',
          batteryHealthText: 'Android APK only',
          memoryText: memText,
          storageText,
          networkText,
          coresText: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical cores` : 'Unavailable',
          abiText: 'Web',
          refreshRateText: 'Display default',
          viewportText: `${window.innerWidth} × ${window.innerHeight} @ ${window.devicePixelRatio || 1}x`,
          uptimeText: 'Android APK only',
          securityPatchText: 'Android APK only',
          defaultLauncherText: 'Browser preview',
          micText: 'Checked on use',
        });
      }
    };
    read();
    const id = window.setInterval(read, 8000);
    window.addEventListener('online', read);
    window.addEventListener('offline', read);
    window.addEventListener('resize', read);
    window.addEventListener('focus', read);
    return () => {
      active = false;
      window.clearInterval(id);
      window.removeEventListener('online', read);
      window.removeEventListener('offline', read);
      window.removeEventListener('resize', read);
      window.removeEventListener('focus', read);
    };
  }, []);

  return readings;
}

export const SystemPanel: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  readings: SystemReadings;
}> = ({ appearance, palette, readings }) => {
  const sections: { title: string; rows: { label: string; value: string }[] }[] = [
    {
      title: readings.source === 'android' ? 'Device & Display (Live Android)' : 'Device & Display (Web Preview)',
      rows: [
        { label: 'Model', value: readings.deviceModel },
        { label: 'Operating system', value: readings.osText },
        { label: 'Security patch', value: readings.securityPatchText },
        { label: 'Resolution', value: readings.viewportText },
        { label: 'Refresh rate', value: readings.refreshRateText },
        { label: 'Processor & ABI', value: `${readings.coresText} · ${readings.abiText}` },
        { label: 'Uptime', value: readings.uptimeText },
      ],
    },
    {
      title: 'Battery, Memory & Storage',
      rows: [
        { label: 'Battery', value: readings.batteryText },
        { label: 'Power source', value: readings.batteryDetail },
        { label: 'Temperature', value: readings.batteryTempText },
        { label: 'Battery health', value: readings.batteryHealthText },
        { label: 'RAM', value: readings.memoryText },
        { label: 'Storage', value: readings.storageText },
        { label: 'Network', value: readings.networkText },
      ],
    },
    {
      title: 'Launcher Permissions',
      rows: [
        { label: 'Default Home role', value: readings.defaultLauncherText },
        { label: 'Microphone (RECORD_AUDIO)', value: readings.micText },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      {sections.map((sec) => (
        <TerminalCard key={sec.title} title={sec.title} appearance={appearance} palette={palette}>
          <div className="divide-y" style={{ borderColor: `${palette.line}99` }}>
            {sec.rows.map((r) => (
              <div
                key={r.label}
                className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
              >
                <span className="text-xs" style={{ color: palette.muted }}>
                  {r.label}
                </span>
                <span className="text-right font-mono text-xs font-medium tabular-nums" style={{ color: palette.text }}>
                  {r.value}
                </span>
              </div>
            ))}
          </div>
        </TerminalCard>
      ))}
      {readings.source === 'browser' && (
        <p className="px-1 text-[11px]" style={{ color: palette.muted }}>
          Install the APK with the updated <span className="font-mono">android-overrides/</span> files to read real RAM, internal storage, refresh rate, battery temperature, and Android version directly from the phone.
        </p>
      )}
    </div>
  );
};
