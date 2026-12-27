import React, { useEffect, useState } from 'react';
import { Disc3, Pause, Play, SkipBack, SkipForward, SlidersHorizontal, X } from 'lucide-react';
import {
  Appearance,
  LabelArtShape,
  LabelBackdrop,
  LabelColors,
  LabelControlsStyle,
  LabelLayout,
  LabelWidgetStyle,
  TerminalPalette,
} from '../types';
import { DEFAULT_LABEL_STYLE, hexToRgba } from '../lib/theme';

interface Track {
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  base: string;
  accent: string;
}

const SAMPLE_TRACKS: Track[] = [
  {
    title: 'Night Phosphor',
    artist: 'Signal Drift',
    album: 'Quiet Terminals',
    durationSec: 214,
    base: '#12211d',
    accent: '#78e8c6',
  },
  {
    title: 'Jalan Telawi Rain',
    artist: 'Mono & Tape',
    album: 'After Midnight',
    durationSec: 189,
    base: '#1f182e',
    accent: '#d69eff',
  },
  {
    title: 'Amber Transit',
    artist: 'Klang Collective',
    album: 'Warm Circuits',
    durationSec: 242,
    base: '#2b1b0d',
    accent: '#ffbe63',
  },
];

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

interface LabelMusicCardProps {
  styleConfig?: LabelWidgetStyle;
  appearance: Appearance;
  palette: TerminalPalette;
  editing?: boolean;
  onUpdateStyle?: (next: LabelWidgetStyle) => void;
}

export const LabelMusicCard: React.FC<LabelMusicCardProps> = ({
  styleConfig = DEFAULT_LABEL_STYLE,
  palette,
  editing = false,
  onUpdateStyle,
}) => {
  const cfg = { ...DEFAULT_LABEL_STYLE, ...styleConfig };
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [posSec, setPosSec] = useState(46);
  const [customizing, setCustomizing] = useState(false);

  const track = SAMPLE_TRACKS[trackIdx];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPosSec((p) => {
        if (p + 1 >= track.durationSec) {
          setTrackIdx((i) => (i + 1) % SAMPLE_TRACKS.length);
          return 0;
        }
        return p + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, track.durationSec]);

  const accent =
    cfg.colors === LabelColors.THEME
      ? palette.primary
      : cfg.colors === LabelColors.CUSTOM
      ? `hsl(${cfg.customHue}, 82%, 70%)`
      : track.accent;
  const baseBg =
    cfg.colors === LabelColors.THEME
      ? palette.panel
      : cfg.colors === LabelColors.CUSTOM
      ? `hsl(${cfg.customHue}, 40%, 14%)`
      : track.base;

  const containerStyle: React.CSSProperties = {
    borderRadius: `${cfg.cornerDp}px`,
    border: `1px solid ${hexToRgba(accent, 0.35)}`,
    color: '#f5f7f8',
    fontSize: `${cfg.textScale * 100}%`,
    background:
      cfg.backdrop === LabelBackdrop.SOLID
        ? baseBg
        : cfg.backdrop === LabelBackdrop.GLASS
        ? hexToRgba(baseBg, 0.58)
        : `linear-gradient(135deg, ${baseBg} 0%, rgba(10, 12, 16, ${0.5 + cfg.darkness * 0.45}) 100%)`,
    backdropFilter:
      cfg.backdrop === LabelBackdrop.GLASS || cfg.backdrop === LabelBackdrop.ART
        ? `blur(${Math.round(cfg.blur * 22)}px)`
        : undefined,
  };

  const artRadius =
    cfg.layout === LabelLayout.VINYL || cfg.artShape === LabelArtShape.CIRCLE
      ? '9999px'
      : cfg.artShape === LabelArtShape.SHARP
      ? '4px'
      : '14px';

  const btnShape =
    cfg.controls === LabelControlsStyle.ROUND
      ? 'rounded-full'
      : cfg.controls === LabelControlsStyle.PILL
      ? 'rounded-full px-3'
      : 'rounded-md';

  const ctrlBg =
    cfg.controls === LabelControlsStyle.MINIMAL ? 'transparent' : hexToRgba(accent, 0.16);

  const prevTrack = () => {
    setTrackIdx((i) => (i - 1 + SAMPLE_TRACKS.length) % SAMPLE_TRACKS.length);
    setPosSec(0);
  };
  const nextTrack = () => {
    setTrackIdx((i) => (i + 1) % SAMPLE_TRACKS.length);
    setPosSec(0);
  };

  const ArtGraphic = ({ size }: { size: number }) => (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: artRadius,
        background: `radial-gradient(circle at 30% 25%, ${accent}, ${baseBg} 72%)`,
        border: `1px solid ${hexToRgba(accent, 0.4)}`,
      }}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ${
        cfg.layout === LabelLayout.VINYL && playing && cfg.spinVinyl ? 'shambo-spin' : ''
      }`}
    >
      <Disc3 size={Math.round(size * 0.46)} style={{ color: 'rgba(255,255,255,0.85)' }} />
      {cfg.layout === LabelLayout.VINYL && (
        <span
          className="absolute h-3 w-3 rounded-full"
          style={{ backgroundColor: '#0c0e12', border: `2px solid ${accent}` }}
        />
      )}
    </div>
  );

  const progressPct = Math.min(100, (posSec / Math.max(1, track.durationSec)) * 100);

  return (
    <div style={containerStyle} className="relative overflow-hidden p-4 transition-colors">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wide opacity-80" style={{ color: accent }}>
          LAbel
        </span>
        {(editing || customizing) && onUpdateStyle && (
          <button
            type="button"
            onClick={() => setCustomizing((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium"
            style={{ borderColor: hexToRgba(accent, 0.4), color: accent }}
          >
            {customizing ? <X size={12} /> : <SlidersHorizontal size={12} />}
            {customizing ? 'Done' : 'Customize'}
          </button>
        )}
      </div>

      {cfg.layout === LabelLayout.MINI ? (
        <div className="flex items-center gap-3">
          <ArtGraphic size={40} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{track.title}</div>
            <div className="truncate text-xs opacity-70">{track.artist}</div>
          </div>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause' : 'Play'}
            style={{ backgroundColor: accent, color: '#0c0e12' }}
            className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center ${btnShape}`}
          >
            {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
          </button>
        </div>
      ) : (
        <div className={cfg.layout === LabelLayout.POSTER ? 'flex flex-col items-center gap-3 text-center' : 'flex items-center gap-4'}>
          <ArtGraphic size={cfg.layout === LabelLayout.POSTER ? 96 : 64} />
          <div className="min-w-0 flex-1 w-full">
            <div className="truncate text-sm font-semibold">{track.title}</div>
            <div className="truncate text-xs opacity-75">
              {track.artist}
              {cfg.showAlbum ? ` · ${track.album}` : ''}
            </div>

            {cfg.showProgress && (
              <div className="mt-2.5 flex flex-col gap-1">
                <input
                  type="range"
                  min={0}
                  max={track.durationSec}
                  value={posSec}
                  onChange={(e) => setPosSec(Number(e.target.value))}
                  aria-label="Seek track"
                  className="shambo-slider"
                  style={{ accentColor: accent }}
                />
                {cfg.showTimes && (
                  <div className="flex justify-between text-[11px] tabular-nums opacity-70">
                    <span>{fmtTime(posSec)}</span>
                    <span>{fmtTime(track.durationSec)}</span>
                  </div>
                )}
              </div>
            )}

            <div className={`mt-2 flex items-center gap-2 ${cfg.layout === LabelLayout.POSTER ? 'justify-center' : ''}`}>
              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous track"
                style={{ backgroundColor: ctrlBg, color: '#f5f7f8' }}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center ${btnShape}`}
              >
                <SkipBack size={14} />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause' : 'Play'}
                style={{ backgroundColor: accent, color: '#0c0e12' }}
                className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center ${btnShape}`}
              >
                {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                aria-label="Next track"
                style={{ backgroundColor: ctrlBg, color: '#f5f7f8' }}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center ${btnShape}`}
              >
                <SkipForward size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {!cfg.showProgress && (
        <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full" style={{ width: `${progressPct}%`, backgroundColor: accent }} />
        </div>
      )}

      {customizing && onUpdateStyle && (
        <div className="mt-4 flex flex-col gap-3 border-t border-white/15 pt-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: LabelLayout.CARD, label: 'Card' },
              { id: LabelLayout.POSTER, label: 'Poster' },
              { id: LabelLayout.VINYL, label: 'Vinyl' },
              { id: LabelLayout.MINI, label: 'Mini' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateStyle({ ...cfg, layout: opt.id })}
                className="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  borderColor: cfg.layout === opt.id ? accent : 'rgba(255,255,255,0.2)',
                  backgroundColor: cfg.layout === opt.id ? hexToRgba(accent, 0.22) : 'transparent',
                  color: cfg.layout === opt.id ? accent : '#e5e7eb',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: LabelColors.ART, label: 'Album art' },
              { id: LabelColors.THEME, label: 'Theme' },
              { id: LabelColors.CUSTOM, label: 'Custom hue' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateStyle({ ...cfg, colors: opt.id })}
                className="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium"
                style={{
                  borderColor: cfg.colors === opt.id ? accent : 'rgba(255,255,255,0.2)',
                  color: cfg.colors === opt.id ? accent : '#e5e7eb',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {cfg.colors === LabelColors.CUSTOM && (
            <label className="flex flex-col gap-1">
              <span className="opacity-75">Custom hue ({Math.round(cfg.customHue)}°)</span>
              <input
                type="range"
                min={0}
                max={360}
                value={cfg.customHue}
                onChange={(e) => onUpdateStyle({ ...cfg, customHue: Number(e.target.value) })}
                className="shambo-slider"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="opacity-75">Corners ({cfg.cornerDp}px)</span>
              <input
                type="range"
                min={0}
                max={36}
                value={cfg.cornerDp}
                onChange={(e) => onUpdateStyle({ ...cfg, cornerDp: Number(e.target.value) })}
                className="shambo-slider"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="opacity-75">Text scale ({Math.round(cfg.textScale * 100)}%)</span>
              <input
                type="range"
                min={0.8}
                max={1.25}
                step={0.05}
                value={cfg.textScale}
                onChange={(e) => onUpdateStyle({ ...cfg, textScale: Number(e.target.value) })}
                className="shambo-slider"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px]">
            {(
              [
                ['showProgress', 'Progress bar'],
                ['showTimes', 'Times'],
                ['showAlbum', 'Album name'],
                ['spinVinyl', 'Spin vinyl'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={cfg[key]}
                  onChange={(e) => onUpdateStyle({ ...cfg, [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
