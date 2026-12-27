import React, { useEffect, useState } from 'react';
import { Appearance, TerminalPalette } from '../types';
import { TerminalCard } from './TerminalCard';

export interface SystemReadings {
  batteryText: string;
  batteryDetail: string;
  memoryText: string;
  storageText: string;
  networkText: string;
  coresText: string;
  viewportText: string;
}

export function useSystemReadings(): SystemReadings {
  const [readings, setReadings] = useState<SystemReadings>({
    batteryText: 'Reading…',
    batteryDetail: 'Checking device API',
    memoryText: 'Unavailable',
    storageText: 'Reading…',
    networkText: navigator.onLine ? 'Online' : 'Offline',
    coresText: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical cores` : 'Unavailable',
    viewportText: `${window.innerWidth} × ${window.innerHeight}`,
  });

  useEffect(() => {
    let active = true;
    const read = async () => {
      let batteryText = 'AC / Browser managed';
      let batteryDetail = 'Battery API unavailable';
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
            const freeGb = ((est.quota - (est.usage ?? 0)) / 1024 ** 3).toFixed(1);
            const totalGb = (est.quota / 1024 ** 3).toFixed(1);
            storageText = `${freeGb} GB free of ${totalGb} GB`;
          }
        } catch {
          // keep fallback
        }
      }

      const memText = navAny.deviceMemory ? `${navAny.deviceMemory} GiB reported` : 'Browser managed';
      const netType = navAny.connection?.effectiveType ? ` · ${navAny.connection.effectiveType.toUpperCase()}` : '';
      const networkText = (navigator.onLine ? 'Online' : 'Offline') + (navigator.onLine ? netType : '');

      if (active) {
        setReadings({
          batteryText,
          batteryDetail,
          memoryText: memText,
          storageText,
          networkText,
          coresText: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical cores` : 'Unavailable',
          viewportText: `${window.innerWidth} × ${window.innerHeight}`,
        });
      }
    };
    read();
    const id = window.setInterval(read, 15000);
    window.addEventListener('online', read);
    window.addEventListener('offline', read);
    window.addEventListener('resize', read);
    return () => {
      active = false;
      window.clearInterval(id);
      window.removeEventListener('online', read);
      window.removeEventListener('offline', read);
      window.removeEventListener('resize', read);
    };
  }, []);

  return readings;
}

export const SystemPanel: React.FC<{
  appearance: Appearance;
  palette: TerminalPalette;
  readings: SystemReadings;
}> = ({ appearance, palette, readings }) => {
  const rows = [
    { label: 'Battery', value: readings.batteryText },
    { label: 'Power status', value: readings.batteryDetail },
    { label: 'Memory', value: readings.memoryText },
    { label: 'Browser storage', value: readings.storageText },
    { label: 'Network', value: readings.networkText },
    { label: 'Processor', value: readings.coresText },
    { label: 'Display viewport', value: readings.viewportText },
  ];

  return (
    <TerminalCard title="System monitor" appearance={appearance} palette={palette}>
      <div className="divide-y" style={{ borderColor: palette.line }}>
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs" style={{ color: palette.muted }}>
              {r.label}
            </span>
            <span className="text-sm font-medium tabular-nums" style={{ color: palette.text }}>
              {r.value}
            </span>
          </div>
        ))}
      </div>
    </TerminalCard>
  );
};
