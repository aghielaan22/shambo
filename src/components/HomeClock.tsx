import React, { useEffect, useState } from 'react';
import { Appearance, ClockPosition, ClockStyle, TerminalPalette, TimeFormat } from '../types';
import { glassCss, hexToRgba, resolveFontFamily } from '../lib/theme';

interface HomeClockProps {
  appearance: Appearance;
  palette: TerminalPalette;
  preview?: boolean;
}

// Segment bitmask order: top, middle, bottom, upper-left, lower-left, upper-right, lower-right
const DIGIT_SEGMENTS = [125, 96, 55, 103, 106, 79, 95, 97, 127, 111];

const ClockDial: React.FC<{
  now: Date;
  seconds: boolean;
  weight: number;
  glow: number;
  palette: TerminalPalette;
  size: number;
}> = ({ now, seconds, weight, glow, palette, size }) => {
  const r = 46;
  const cx = 50;
  const cy = 50;
  const point = (turn: number, dist: number) => {
    const angle = (turn - 0.25) * 2 * Math.PI;
    return { x: cx + Math.cos(angle) * r * dist, y: cy + Math.sin(angle) * r * dist };
  };
  const handW = 1.6 + weight * 1.9;
  const hourPt = point(((now.getHours() % 12) + now.getMinutes() / 60) / 12, 0.48);
  const minPt = point(now.getMinutes() / 60, 0.72);
  const secPt = point(now.getSeconds() / 60, 0.8);

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={now.toLocaleTimeString()}
      className="shrink-0"
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={hexToRgba(palette.primary, 0.14 + glow * 0.34)}
        strokeWidth={1.2}
      />
      {Array.from({ length: 60 }, (_, tick) => {
        const bold = tick % 5 === 0;
        const p1 = point(tick / 60, bold ? 0.78 : 0.87);
        const p2 = point(tick / 60, 0.91);
        return (
          <line
            key={tick}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={bold ? palette.secondary : palette.line}
            strokeWidth={bold ? 1.4 : 0.7}
            strokeLinecap="round"
          />
        );
      })}
      <line x1={cx} y1={cy} x2={hourPt.x} y2={hourPt.y} stroke={palette.primary} strokeWidth={handW} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={minPt.x} y2={minPt.y} stroke={palette.text} strokeWidth={handW * 0.68} strokeLinecap="round" />
      {seconds && (
        <line x1={cx} y1={cy} x2={secPt.x} y2={secPt.y} stroke={palette.primary} strokeWidth={handW * 0.34} strokeLinecap="round" />
      )}
      <circle cx={cx} cy={cy} r={handW * 0.72} fill={palette.text} />
    </svg>
  );
};

const ClockSegments: React.FC<{
  time: string;
  weight: number;
  glow: number;
  palette: TerminalPalette;
  height: number;
}> = ({ time, weight, glow, palette, height }) => {
  const unit = 100;
  const dw = 54;
  const step = 64;
  const thickness = 5 + weight * 6.5;
  const totalW = step * time.length - (step - dw);

  return (
    <svg
      viewBox={`0 0 ${totalW} ${unit}`}
      style={{ height: `${height}px`, maxWidth: '100%' }}
      role="img"
      aria-label={time}
    >
      {glow > 0.05 && (
        <defs>
          <filter id="seg-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={glow * 4.5} result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      )}
      {time.split('').map((ch, idx) => {
        const x = idx * step;
        if (ch === ':') {
          return (
            <g key={idx} filter={glow > 0.05 ? 'url(#seg-glow)' : undefined}>
              <circle cx={x + dw / 2} cy={35} r={thickness * 0.52} fill={palette.primary} />
              <circle cx={x + dw / 2} cy={67} r={thickness * 0.52} fill={palette.primary} />
            </g>
          );
        }
        const digit = Number(ch);
        if (Number.isNaN(digit)) return null;
        const mask = DIGIT_SEGMENTS[digit] ?? 0;
        return (
          <g key={idx}>
            {[0, 1, 2, 3, 4, 5, 6].map((seg) => {
              const horizontal = seg <= 2;
              const active = (mask & (1 << seg)) !== 0;
              const left = horizontal ? x + thickness : seg <= 4 ? x : x + dw - thickness;
              const top = horizontal
                ? seg * ((unit - thickness) / 2)
                : (seg % 2 === 0 ? unit / 2 : 0) + thickness;
              const width = horizontal ? dw - thickness * 2 : thickness;
              const h = horizontal ? thickness : unit / 2 - thickness * 1.5;
              return (
                <rect
                  key={seg}
                  x={left}
                  y={top}
                  width={width}
                  height={h}
                  rx={thickness * 0.42}
                  fill={palette.primary}
                  opacity={active ? 1 : 0.11}
                  filter={active && glow > 0.05 ? 'url(#seg-glow)' : undefined}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};

export const HomeClock: React.FC<HomeClockProps> = ({ appearance, palette, preview = false }) => {
  const [now, setNow] = useState(() => new Date());
  const settings = appearance.clock;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), settings.showSeconds ? 1000 : 15000);
    return () => window.clearInterval(id);
  }, [settings.showSeconds]);

  const use24 =
    settings.format === TimeFormat.TWENTY_FOUR
      ? true
      : settings.format === TimeFormat.TWELVE
      ? false
      : !now.toLocaleTimeString().match(/AM|PM/i);

  const rawHour = now.getHours();
  const h = use24 ? String(rawHour).padStart(2, '0') : String(rawHour % 12 || 12);
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const digits = `${h}:${m}`;
  const period = use24 ? '' : rawHour >= 12 ? 'PM' : 'AM';
  const dateText = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const captionParts: string[] = [];
  if (settings.showDate) captionParts.push(dateText);
  if (settings.showSeconds && settings.style !== ClockStyle.DIAL) captionParts.push(`:${s}`);
  if (period) captionParts.push(period);

  const alignClass =
    settings.position === ClockPosition.CENTER
      ? 'items-center text-center'
      : settings.position === ClockPosition.END
      ? 'items-end text-right'
      : 'items-start text-left';

  const scale = 0.5 + settings.size * 0.56;
  const maxPx = preview ? 54 : 84;
  const fontSize = Math.round(maxPx * scale);
  const fontWeight = Math.min(800, Math.max(200, Math.round(200 + settings.weight * 600)));
  const glowPx = Math.round(settings.glow * 24);
  const textStyle: React.CSSProperties = {
    fontFamily: resolveFontFamily(settings.face),
    color: palette.primary,
    fontWeight,
    letterSpacing: '-0.05em',
    lineHeight: 1.0,
    textShadow: glowPx > 0 ? `0 0 ${glowPx}px ${hexToRgba(palette.primary, settings.glow * 0.72)}` : undefined,
  };

  return (
    <div
      style={{
        ...glassCss(palette, appearance, { minimumOpacity: 0.38 }),
        padding: `${Math.round(12 + appearance.spacing * 12)}px ${Math.round(16 + appearance.spacing * 14)}px`,
      }}
      className={`flex w-full flex-col gap-2 ${alignClass}`}
    >
      {settings.style === ClockStyle.DISPLAY && (
        <div className="tabular-nums select-none" style={{ ...textStyle, fontSize: `${fontSize}px` }}>
          {digits}
        </div>
      )}
      {settings.style === ClockStyle.STACKED && (
        <div className="flex flex-col tabular-nums select-none leading-none">
          <span style={{ ...textStyle, fontSize: `${fontSize}px` }}>{h}</span>
          <span style={{ ...textStyle, fontSize: `${fontSize}px`, opacity: 0.8 }}>{m}</span>
        </div>
      )}
      {settings.style === ClockStyle.MINIMAL && (
        <div
          className="tabular-nums select-none"
          style={{
            ...textStyle,
            fontSize: `${Math.round(fontSize * 0.65)}px`,
            fontWeight: Math.max(200, fontWeight - 180),
          }}
        >
          {digits}
        </div>
      )}
      {settings.style === ClockStyle.DIAL && (
        <ClockDial
          now={now}
          seconds={settings.showSeconds}
          weight={settings.weight}
          glow={settings.glow}
          palette={palette}
          size={Math.round((preview ? 116 : 168) * scale)}
        />
      )}
      {settings.style === ClockStyle.SEGMENTS && (
        <ClockSegments
          time={digits}
          weight={settings.weight}
          glow={settings.glow}
          palette={palette}
          height={Math.round((preview ? 52 : 82) * scale)}
        />
      )}
      {captionParts.length > 0 && (
        <div className="text-xs font-medium tabular-nums" style={{ color: palette.secondary }}>
          {captionParts.join(' · ')}
        </div>
      )}
    </div>
  );
};
