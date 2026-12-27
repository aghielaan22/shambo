import React, { createContext, useContext, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Download, Eye, EyeOff, Lock, Minus, Plus, RefreshCw, RotateCcw, Trash2, Undo2, Unlock, Upload, X } from 'lucide-react';
import {
  Appearance,
  AppIndexStyle,
  BackdropStyle,
  ClockPosition,
  ClockStyle,
  DockStyle,
  HomeFace,
  HomeSection,
  IconTintMode,
  TerminalPalette,
  TimeFormat,
  Typeface,
} from '../types';
import {
  getNativeIconPacks,
  isNativeLauncherBridgeAvailable,
  NativeIconPack,
} from '../lib/androidBridge';
import { ART_WALLPAPERS, artWallpaperForTime, findArtWallpaper } from '../lib/artWallpapers';
import {
  compressWallpaperDataUrl,
  deleteMediaDataUrl,
  loadMediaDataUrl,
  saveMediaDataUrl,
} from '../lib/mediaDb';
import { CUSTOM_WALLPAPER_IDB_KEY, downloadMatchedWallpaperPng } from './BackdropCanvas';
import { AppIcon } from './AppIcon';
import {
  DEFAULT_APPEARANCE,
  exportOmarchyColorsToml,
  glassCss,
  HOME_FACE_META,
  HOME_SECTION_LABELS,
  LIQUID_GLASS_PRESETS,
  parseOmarchyColorsToml,
  PRESET_ORDER,
  presetSettings,
  THEME_ORDER,
  THEME_PROFILES,
  validAccent,
} from '../lib/theme';
import { HomeClock } from './HomeClock';
import { TerminalButton, TerminalCard, TerminalInput } from './TerminalCard';

interface AppearanceStudioProps {
  appearance: Appearance;
  palette: TerminalPalette;
  onChange: (next: Appearance) => void;
  onClose: () => void;
}

type StudioTab = 'look' | 'glass' | 'clock' | 'layout';

const SlidersLockContext = createContext<boolean>(false);

const SliderRow: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  palette: TerminalPalette;
}> = ({ label, value, min = 0, max = 1, step = 0.01, format, onChange, palette }) => {
  const locked = useContext(SlidersLockContext);
  const clamp = (n: number) => {
    const rounded = Math.round(n / step) * step;
    const fixed = Number(rounded.toFixed(4));
    return Math.max(min, Math.min(max, fixed));
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span style={{ color: palette.text }}>{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            onClick={() => onChange(clamp(value - step))}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-colors hover:brightness-110"
            style={{ borderColor: palette.line, color: palette.text, backgroundColor: `${palette.background}88` }}
          >
            <Minus size={11} />
          </button>
          <span className="min-w-[42px] text-center font-mono tabular-nums" style={{ color: palette.muted }}>
            {format ? format(value) : `${Math.round(value * 100)}%`}
          </span>
          <button
            type="button"
            aria-label={`Increase ${label}`}
            onClick={() => onChange(clamp(value + step))}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-colors hover:brightness-110"
            style={{ borderColor: palette.line, color: palette.text, backgroundColor: `${palette.background}88` }}
          >
            <Plus size={11} />
          </button>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={locked}
        onChange={(e) => onChange(Number(e.target.value))}
        className="shambo-slider"
      />
    </div>
  );
};

const SegmentedOption = <T extends string>({
  options,
  value,
  onSelect,
  palette,
}: {
  options: { id: T; label: string }[];
  value: T;
  onSelect: (id: T) => void;
  palette: TerminalPalette;
}) => (
  <div className="flex flex-wrap gap-1.5">
    {options.map((opt) => {
      const active = opt.id === value;
      return (
        <button
          key={opt.id}
          type="button"
          onClick={() => onSelect(opt.id)}
          style={{
            borderColor: active ? palette.primary : palette.line,
            backgroundColor: active ? `${palette.primary}22` : `${palette.background}66`,
            color: active ? palette.primary : palette.text,
          }}
          className="cursor-pointer whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const AppearanceStudio: React.FC<AppearanceStudioProps> = ({
  appearance,
  palette,
  onChange,
  onClose,
}) => {
  const [tab, setTab] = useState<StudioTab>('look');
  const [hexDraft, setHexDraft] = useState(appearance.accent);
  const [tomlOpen, setTomlOpen] = useState(false);
  const [tomlDraft, setTomlDraft] = useState(() => exportOmarchyColorsToml(palette, appearance.palette.toLowerCase()));
  const [tomlError, setTomlError] = useState<string | null>(null);
  const [prevAppearance, setPrevAppearance] = useState<Appearance | null>(null);
  const [matchArtPalette, setMatchArtPalette] = useState(true);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [customPreview, setCustomPreview] = useState<string>('');
  const [iconPacks, setIconPacks] = useState<NativeIconPack[]>([]);
  const [slidersLocked, setSlidersLocked] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: coarse)').matches;
  });

  useEffect(() => {
    setIconPacks(getNativeIconPacks());
  }, []);

  useEffect(() => {
    let active = true;
    if (appearance.backdropImage === `idb:${CUSTOM_WALLPAPER_IDB_KEY}`) {
      void loadMediaDataUrl(CUSTOM_WALLPAPER_IDB_KEY).then((url) => {
        if (active && url) setCustomPreview(url);
      });
    } else if (appearance.backdropImage) {
      setCustomPreview(appearance.backdropImage);
    } else {
      setCustomPreview('');
    }
    return () => {
      active = false;
    };
  }, [appearance.backdropImage]);

  const applyWithUndo = (next: Appearance) => {
    setPrevAppearance(appearance);
    onChange(next);
  };

  const moveSection = (section: HomeSection, offset: number) => {
    const idx = appearance.order.indexOf(section);
    const dest = idx + offset;
    if (idx < 0 || dest < 0 || dest >= appearance.order.length) return;
    const order = [...appearance.order];
    const [item] = order.splice(idx, 1);
    order.splice(dest, 0, item);
    onChange({ ...appearance, order });
  };

  const toggleHidden = (section: HomeSection) => {
    const exists = appearance.hidden.includes(section);
    const hidden = exists
      ? appearance.hidden.filter((s) => s !== section)
      : [...appearance.hidden, section];
    onChange({ ...appearance, hidden });
  };

  const handleImageUpload = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setUploadBusy(true);
    setUploadStatus(null);
    try {
      const compressed = await compressWallpaperDataUrl(file, 1440);
      await saveMediaDataUrl(CUSTOM_WALLPAPER_IDB_KEY, compressed);
      setCustomPreview(compressed);
      onChange({
        ...appearance,
        artAutoRotate: false,
        backdrop: BackdropStyle.IMAGE,
        backdropImage: `idb:${CUSTOM_WALLPAPER_IDB_KEY}`,
      });
      setUploadStatus(`Saved “${file.name}” locally as your wallpaper.`);
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? `Could not load image: ${err.message}` : 'Could not decode that image file.'
      );
    } finally {
      setUploadBusy(false);
    }
  };

  const handleRemoveWallpaper = async () => {
    await deleteMediaDataUrl(CUSTOM_WALLPAPER_IDB_KEY);
    setCustomPreview('');
    onChange({ ...appearance, backdrop: BackdropStyle.GRID, backdropImage: '' });
    setUploadStatus('Removed custom wallpaper.');
  };

  return (
    <SlidersLockContext.Provider value={slidersLocked}>
    <div className="relative z-10 mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-4 overflow-x-hidden px-3 py-4 pb-12 sm:px-6">
      {/* Studio Top Bar */}
      <div
        style={glassCss(palette, appearance, { minimumOpacity: 0.7 })}
        className="sticky top-2 z-20 flex w-full min-w-0 flex-wrap items-center justify-between gap-2 px-3.5 py-3"
      >
        <h1 className="text-base font-bold tracking-tight sm:text-lg" style={{ color: palette.text }}>
          Appearance
        </h1>
        <div className="flex flex-wrap items-center gap-1.5">
          <TerminalButton
            palette={palette}
            variant={slidersLocked ? 'outline' : 'ghost'}
            onClick={() => setSlidersLocked((v) => !v)}
            title="Lock sliders so scrolling never moves them accidentally"
          >
            {slidersLocked ? <Lock size={13} /> : <Unlock size={13} />}
            <span className="hidden sm:inline">{slidersLocked ? 'Sliders locked' : 'Sliders free'}</span>
            <span className="sm:hidden">{slidersLocked ? 'Locked' : 'Free'}</span>
          </TerminalButton>
          {prevAppearance && (
            <TerminalButton
              palette={palette}
              variant="ghost"
              onClick={() => {
                onChange(prevAppearance);
                setHexDraft(prevAppearance.accent);
                setPrevAppearance(null);
              }}
            >
              <Undo2 size={14} />
              Undo
            </TerminalButton>
          )}
          <TerminalButton
            palette={palette}
            variant="ghost"
            onClick={() => {
              setHexDraft('');
              applyWithUndo({ ...DEFAULT_APPEARANCE });
            }}
          >
            <RotateCcw size={14} />
            Reset
          </TerminalButton>
          <TerminalButton palette={palette} variant="primary" onClick={onClose}>
            <X size={14} />
            Done
          </TerminalButton>
        </div>
      </div>

      {/* Live Preview */}
      <HomeClock appearance={appearance} palette={palette} preview />

      {/* Section Tabs */}
      <div
        style={glassCss(palette, appearance, { elevationMultiplier: 0.35 })}
        className="grid grid-cols-4 gap-1 p-1"
      >
        {(
          [
            { id: 'look', label: 'Look' },
            { id: 'glass', label: 'Glass' },
            { id: 'clock', label: 'Clock' },
            { id: 'layout', label: 'Layout' },
          ] as { id: StudioTab; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              style={{
                backgroundColor: active ? `${palette.primary}24` : 'transparent',
                color: active ? palette.primary : palette.text,
              }}
              className="min-h-[40px] cursor-pointer rounded-lg text-xs font-semibold transition-colors"
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'look' && (
        <div className="grid gap-4 md:grid-cols-2">
          <TerminalCard title="Thoughtful setups" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {PRESET_ORDER.filter((p) => !p.gallery).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const next = presetSettings(preset.id);
                    setHexDraft(next.accent);
                    applyWithUndo(next);
                  }}
                  style={{
                    borderColor: palette.line,
                    backgroundColor: `${palette.background}88`,
                    color: palette.text,
                  }}
                  className="flex cursor-pointer flex-col gap-2 border p-3.5 text-left transition-colors oma-hover hover:border-[var(--shambo-primary)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold">{preset.label}</span>
                    <span className="flex shrink-0 items-center gap-0.5">
                      {preset.swatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="h-3.5 w-2.5 border border-black/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </div>
                  <span className="text-[11px]" style={{ color: palette.muted }}>
                    {preset.subtitle}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <div className="mb-2 text-xs font-semibold" style={{ color: palette.text }}>
                Gallery editions <span className="font-normal" style={{ color: palette.muted }}>· Impressionism &amp; Neo-Expressionism</span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {PRESET_ORDER.filter((p) => p.gallery).map((preset) => {
                  const art = findArtWallpaper(preset.artWallpaperId);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const next = presetSettings(preset.id);
                        setHexDraft(next.accent);
                        applyWithUndo(next);
                      }}
                      style={{
                        borderColor: appearance.backdrop === BackdropStyle.ART && appearance.artWallpaperId === art.id ? palette.primary : palette.line,
                        backgroundColor: `${palette.background}88`,
                        color: palette.text,
                      }}
                      className="group relative flex h-28 cursor-pointer flex-col justify-end overflow-hidden border text-left transition-colors hover:border-[var(--shambo-primary)]"
                    >
                      <img
                        src={art.src}
                        alt={art.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        style={{ transform: `scale(${art.cropScale})` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                      <div className="relative z-10 flex flex-col gap-0.5 p-3 text-white">
                        <span className="text-xs font-semibold leading-tight">{preset.label}</span>
                        <span className="text-[11px] text-white/80">{preset.subtitle}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Omalauncher Home Face" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {([HomeFace.GRID, HomeFace.SEARCH, HomeFace.TERMINAL, HomeFace.BAUHAUS, HomeFace.MANGA] as HomeFace[]).map((face) => {
                const active = (appearance.homeFace ?? HomeFace.GRID) === face;
                const meta = HOME_FACE_META[face];
                return (
                  <button
                    key={face}
                    type="button"
                    onClick={() => onChange({ ...appearance, homeFace: face })}
                    style={{
                      borderColor: active ? palette.primary : palette.line,
                      backgroundColor: active ? `${palette.primary}1F` : `${palette.background}66`,
                      color: active ? palette.primary : palette.text,
                    }}
                    className="flex cursor-pointer flex-col gap-0.5 border p-3 text-left transition-colors"
                  >
                    <span className="font-mono text-xs font-bold">{meta.label}</span>
                    <span className="text-[11px]" style={{ color: palette.muted }}>
                      {meta.description}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span style={{ color: palette.muted }}>Home grid pages (Grid face)</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active = (appearance.pageCount ?? 3) === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onChange({ ...appearance, pageCount: n })}
                      style={{
                        borderColor: active ? palette.primary : palette.line,
                        backgroundColor: active ? `${palette.primary}22` : 'transparent',
                        color: active ? palette.primary : palette.text,
                      }}
                      className="h-8 w-8 cursor-pointer border font-mono text-xs font-bold tabular-nums"
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="E-Ink & scheduled grayscale" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(appearance.eInkMode)}
                  onChange={(e) => onChange({ ...appearance, eInkMode: e.target.checked })}
                />
                <span style={{ color: palette.text }}>
                  Enable E-Ink mode now <span style={{ color: palette.muted }}>· strips color saturation to calm eye strain</span>
                </span>
              </label>

              <SegmentedOption
                value={appearance.grayscaleTone ?? 'mono'}
                options={[
                  { id: 'mono', label: 'Crisp mono' },
                  { id: 'paper', label: 'Warm e-paper' },
                ]}
                onSelect={(grayscaleTone) => onChange({ ...appearance, grayscaleTone })}
                palette={palette}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs"
              style={{ borderColor: palette.line }}
            >
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(appearance.grayscaleSchedule?.enabled)}
                  onChange={(e) =>
                    onChange({
                      ...appearance,
                      grayscaleSchedule: {
                        enabled: e.target.checked,
                        startHour: appearance.grayscaleSchedule?.startHour ?? 22,
                        endHour: appearance.grayscaleSchedule?.endHour ?? 7,
                      },
                    })
                  }
                />
                <span style={{ color: palette.text }}>Scheduled bedtime grayscale</span>
              </label>

              <div className="flex flex-wrap items-center gap-2 tabular-nums" style={{ color: palette.muted }}>
                <label className="inline-flex items-center gap-1.5">
                  From
                  <select
                    value={appearance.grayscaleSchedule?.startHour ?? 22}
                    onChange={(e) =>
                      onChange({
                        ...appearance,
                        grayscaleSchedule: {
                          enabled: appearance.grayscaleSchedule?.enabled ?? true,
                          startHour: Number(e.target.value),
                          endHour: appearance.grayscaleSchedule?.endHour ?? 7,
                        },
                      })
                    }
                    className="border px-2 py-1 font-mono text-xs"
                    style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                  >
                    {Array.from({ length: 24 }).map((_, h) => (
                      <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  to
                  <select
                    value={appearance.grayscaleSchedule?.endHour ?? 7}
                    onChange={(e) =>
                      onChange({
                        ...appearance,
                        grayscaleSchedule: {
                          enabled: appearance.grayscaleSchedule?.enabled ?? true,
                          startHour: appearance.grayscaleSchedule?.startHour ?? 22,
                          endHour: Number(e.target.value),
                        },
                      })
                    }
                    className="border px-2 py-1 font-mono text-xs"
                    style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                  >
                    {Array.from({ length: 24 }).map((_, h) => (
                      <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </TerminalCard>

          <TerminalCard
            title={`Omarchy Themes (${THEME_ORDER.length})`}
            appearance={appearance}
            palette={palette}
            className="md:col-span-2"
            action={
              <TerminalButton palette={palette} onClick={() => {
                setTomlDraft(exportOmarchyColorsToml(palette, appearance.palette.toLowerCase()));
                setTomlOpen((v) => !v);
              }}>
                {tomlOpen ? 'Close TOML' : 'Import colors.toml'}
              </TerminalButton>
            }
          >
            {tomlOpen && (
              <div className="flex flex-col gap-2 border-b pb-3" style={{ borderColor: palette.line }}>
                <div className="text-xs" style={{ color: palette.muted }}>
                  Paste any <span className="font-mono">colors.toml</span> from <span className="font-mono">themes.omarchy.org</span> to live-theme the entire launcher.
                </div>
                <textarea
                  rows={7}
                  value={tomlDraft}
                  onChange={(e) => setTomlDraft(e.target.value)}
                  className="w-full border p-2.5 font-mono text-xs"
                  style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                />
                {tomlError && <div className="text-xs" style={{ color: '#F7768E' }}>{tomlError}</div>}
                <div className="flex flex-wrap justify-between gap-2">
                  {appearance.customPalette ? (
                    <TerminalButton palette={palette} onClick={() => onChange({ ...appearance, customPalette: null })}>
                      Revert to preset
                    </TerminalButton>
                  ) : <span />}
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    onClick={() => {
                      const res = parseOmarchyColorsToml(tomlDraft);
                      if (!res.palette) {
                        setTomlError(res.error ?? 'Could not parse colors.toml');
                        return;
                      }
                      setTomlError(null);
                      onChange({ ...appearance, customPalette: res.palette, accent: '' });
                      setHexDraft('');
                      setTomlOpen(false);
                    }}
                  >
                    Apply TOML theme
                  </TerminalButton>
                </div>
              </div>
            )}
            {(['Omarchy Dark', 'Omarchy Light', 'SHAMBO Classic'] as const).map((group) => (
              <div key={group} className="flex flex-col gap-2">
                <div className="font-mono text-[10px] uppercase tracking-widest" style={{ color: palette.muted }}>
                  {group}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {THEME_ORDER.filter((id) => THEME_PROFILES[id].group === group).map((id) => {
                    const meta = THEME_PROFILES[id];
                    const active = !appearance.customPalette && appearance.palette === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChange({ ...appearance, palette: id, customPalette: null })}
                        style={{
                          borderColor: active ? meta.palette.primary : palette.line,
                          backgroundColor: active ? `${meta.palette.primary}1C` : meta.palette.background,
                          color: meta.palette.text,
                        }}
                        className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 border px-2.5 text-xs font-medium transition-colors"
                      >
                        <span className="truncate font-mono text-[11px]">{meta.title.toLowerCase()}</span>
                        <span className="flex shrink-0 items-center gap-0.5">
                          <span className="h-3 w-2" style={{ backgroundColor: meta.palette.primary }} />
                          <span className="h-3 w-2" style={{ backgroundColor: meta.palette.secondary }} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 pt-2">
              <TerminalInput
                palette={palette}
                value={hexDraft}
                onChange={(e) => {
                  setHexDraft(e.target.value);
                  const valid = validAccent(e.target.value);
                  if (valid) onChange({ ...appearance, accent: valid });
                  else if (!e.target.value.trim()) onChange({ ...appearance, accent: '' });
                }}
                placeholder="Custom hex accent override (e.g. #7CE8FF)"
              />
              {appearance.accent && (
                <TerminalButton
                  palette={palette}
                  variant="ghost"
                  onClick={() => {
                    setHexDraft('');
                    onChange({ ...appearance, accent: '' });
                  }}
                >
                  Clear
                </TerminalButton>
              )}
            </div>
          </TerminalCard>

          <TerminalCard title="App icons & custom icon packs" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="text-[11px]" style={{ color: palette.muted }}>
              Icon style
            </div>
            <SegmentedOption
              value={appearance.iconTint ?? IconTintMode.ORIGINAL}
              options={[
                { id: IconTintMode.ORIGINAL, label: 'Original colors' },
                { id: IconTintMode.MONOCHROME, label: 'Monochrome accent' },
                { id: IconTintMode.GLASS, label: 'Glass tile' },
                { id: IconTintMode.OUTLINE, label: 'Wire outline' },
              ]}
              onSelect={(iconTint) => onChange({ ...appearance, iconTint })}
              palette={palette}
            />
            <div
              className="flex flex-col gap-2 border-t pt-3"
              style={{ borderColor: `${palette.line}88` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: palette.text }}>
                  Custom icon pack <span style={{ color: palette.muted }}>· e.g. Cuscon, Whicons, Delta</span>
                </span>
                <TerminalButton
                  palette={palette}
                  variant="ghost"
                  onClick={() => setIconPacks(getNativeIconPacks())}
                >
                  <RefreshCw size={13} />
                  Scan packs
                </TerminalButton>
              </div>
              {isNativeLauncherBridgeAvailable() ? (
                <select
                  value={appearance.iconPack ?? ''}
                  onChange={(e) => onChange({ ...appearance, iconPack: e.target.value })}
                  style={{ backgroundColor: `${palette.background}B0`, color: palette.text, borderColor: palette.line }}
                  className="min-h-[42px] w-full rounded-lg border px-3 text-sm"
                >
                  <option value="">System original app icons</option>
                  {iconPacks.map((p) => (
                    <option key={p.packageName} value={p.packageName}>
                      {p.label} ({p.packageName})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-[11px]" style={{ color: palette.muted }}>
                  Install the updated Android APK (MainActivity v2) to load real app icons and icon packs like Cuscon directly from your phone.
                </div>
              )}
              {isNativeLauncherBridgeAvailable() && iconPacks.length === 0 && (
                <div className="text-[11px]" style={{ color: palette.muted }}>
                  No icon packs detected yet. Install an ADW/Nova-compatible icon pack (such as Cuscon), then tap Scan packs.
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[
                { key: 'mail', accent: '#4F9CF9' },
                { key: 'sparkles', accent: '#A78BFA' },
                { key: 'map-pin', accent: '#4ADE80' },
                { key: 'disc', accent: '#22C55E' },
                { key: 'message-circle', accent: '#34D399' },
                { key: 'play', accent: '#F87171' },
              ].map((it) => (
                <AppIcon
                  key={it.key}
                  iconKey={it.key}
                  accent={it.accent}
                  size={18}
                  tintMode={appearance.iconTint ?? IconTintMode.ORIGINAL}
                  palette={palette}
                />
              ))}
            </div>
          </TerminalCard>

          <TerminalCard title="Wallpaper & Backdrop" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SegmentedOption
                value={appearance.backdrop}
                options={[
                  { id: BackdropStyle.ART, label: 'Gallery art' },
                  { id: BackdropStyle.THEME_MATCH, label: 'Matched rice' },
                  { id: BackdropStyle.PRISM, label: 'Prism' },
                  { id: BackdropStyle.AURORA, label: 'Aurora' },
                  { id: BackdropStyle.GRID, label: 'Terminal grid' },
                  { id: BackdropStyle.SOLID, label: 'Solid' },
                  { id: BackdropStyle.IMAGE, label: 'My image' },
                ]}
                onSelect={(b) => {
                  if (b === BackdropStyle.ART) {
                    const art = findArtWallpaper(appearance.artWallpaperId);
                    applyWithUndo({
                      ...appearance,
                      backdrop: BackdropStyle.ART,
                      artWallpaperId: art.id,
                      backdropDim: art.defaultDim,
                      ...(matchArtPalette ? { palette: art.palette, customPalette: null, accent: '' } : {}),
                    });
                  } else {
                    applyWithUndo({ ...appearance, backdrop: b });
                  }
                }}
                palette={palette}
              />
              <TerminalButton
                palette={palette}
                onClick={() => downloadMatchedWallpaperPng(palette, appearance.customPalette ? 'custom' : appearance.palette)}
              >
                <Download size={13} />
                Export rice PNG
              </TerminalButton>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold" style={{ color: palette.text }}>
                  Art collection <span className="font-normal" style={{ color: palette.muted }}>· {ART_WALLPAPERS.length} plates · Van Gogh, Basquiat, Monet &amp; Whistler inspired</span>
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px]" style={{ color: palette.muted }}>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={matchArtPalette}
                      onChange={(e) => setMatchArtPalette(e.target.checked)}
                    />
                    Match palette
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(appearance.artAutoRotate)}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        if (enabled) {
                          const art = artWallpaperForTime();
                          applyWithUndo({
                            ...appearance,
                            artAutoRotate: true,
                            backdrop: BackdropStyle.ART,
                            artWallpaperId: art.id,
                            backdropDim: art.defaultDim,
                            ...(matchArtPalette ? { palette: art.palette, customPalette: null, accent: '' } : {}),
                          });
                        } else {
                          onChange({ ...appearance, artAutoRotate: false });
                        }
                      }}
                    />
                    Rotate by time of day
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {ART_WALLPAPERS.map((art) => {
                  const active = appearance.backdrop === BackdropStyle.ART && appearance.artWallpaperId === art.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => {
                        applyWithUndo({
                          ...appearance,
                          artAutoRotate: false,
                          backdrop: BackdropStyle.ART,
                          artWallpaperId: art.id,
                          backdropDim: art.defaultDim,
                          ...(matchArtPalette ? { palette: art.palette, customPalette: null, accent: '' } : {}),
                        });
                      }}
                      style={{
                        borderColor: active ? palette.primary : palette.line,
                        backgroundColor: `${palette.background}80`,
                      }}
                      className="group flex cursor-pointer flex-col overflow-hidden border text-left transition-colors hover:border-[var(--shambo-primary)]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <img
                          src={art.src}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          style={{ transform: `scale(${art.cropScale})` }}
                        />
                        {active && (
                          <span
                            className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full shadow"
                            style={{ backgroundColor: palette.primary, color: palette.background }}
                          >
                            <Check size={12} />
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5 p-2">
                        <span className="truncate text-xs font-semibold" style={{ color: palette.text }}>
                          {art.title}
                        </span>
                        <span className="truncate text-[10px] capitalize" style={{ color: palette.muted }}>
                          {art.slot} · {art.inspiredBy.replace(' inspired', '')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-3 border p-3"
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
            >
              <div className="flex min-w-0 items-center gap-3">
                {customPreview ? (
                  <img
                    src={customPreview}
                    alt="Custom wallpaper preview"
                    className="h-12 w-12 shrink-0 rounded-md border object-cover"
                    style={{ borderColor: palette.line }}
                  />
                ) : (
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border text-[10px]"
                    style={{ borderColor: palette.line, color: palette.muted }}
                  >
                    IMG
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: palette.text }}>
                    Custom wallpaper
                  </div>
                  <div className="truncate text-[11px]" style={{ color: palette.muted }}>
                    {uploadBusy
                      ? 'Optimizing image…'
                      : uploadStatus
                      ? uploadStatus
                      : customPreview
                      ? 'Stored privately on this device (IndexedDB).'
                      : 'Upload any photo from your gallery or computer.'}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  style={{ borderColor: palette.primary, color: palette.primary, backgroundColor: `${palette.primary}14` }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold hover:brightness-110"
                >
                  <Upload size={14} />
                  {customPreview ? 'Change image' : 'Upload wallpaper'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      void handleImageUpload(e.target);
                    }}
                  />
                </label>
                {customPreview && (
                  <TerminalButton palette={palette} variant="danger" onClick={() => void handleRemoveWallpaper()}>
                    <Trash2 size={13} />
                    Remove
                  </TerminalButton>
                )}
              </div>
            </div>
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
              <SliderRow
                label="Backdrop dim"
                value={appearance.backdropDim}
                onChange={(v) => onChange({ ...appearance, backdropDim: v })}
                palette={palette}
              />
              <SliderRow
                label="Backdrop zoom"
                value={appearance.backdropZoom}
                onChange={(v) => onChange({ ...appearance, backdropZoom: v })}
                palette={palette}
              />
              <SliderRow
                label="Film grain"
                value={appearance.grain}
                onChange={(v) => onChange({ ...appearance, grain: v })}
                palette={palette}
              />
              <SliderRow
                label="Scanlines"
                value={appearance.scanlines}
                onChange={(v) => onChange({ ...appearance, scanlines: v })}
                palette={palette}
              />
            </div>
          </TerminalCard>
        </div>
      )}

      {tab === 'glass' && (
        <div className="flex flex-col gap-4">
          <TerminalCard title="Liquid Glass Optical Studio" appearance={appearance} palette={palette}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={appearance.glass.enabled}
                  onChange={(e) =>
                    onChange({ ...appearance, glass: { ...appearance.glass, enabled: e.target.checked } })
                  }
                />
                <span style={{ color: palette.text }}>Enable Liquid Glass optics</span>
              </label>
              <span className="font-mono text-[10px]" style={{ color: palette.muted }}>
                GPU-composited · 120Hz friendly
              </span>
            </div>

            {/* Live optical preview tile */}
            <div
              className="relative flex min-h-[104px] items-center justify-center overflow-hidden border p-4"
              style={{
                borderColor: palette.line,
                background: `radial-gradient(circle at 20% 25%, ${palette.primary}66, transparent 52%), radial-gradient(circle at 82% 75%, ${palette.secondary}66, ${palette.background} 70%)`,
              }}
            >
              <div
                className="flex w-full max-w-sm flex-col gap-1 px-4 py-3"
                style={glassCss(palette, { ...appearance, glass: { ...appearance.glass, enabled: true } })}
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold" style={{ color: palette.text }}>
                  <span>Optical preview</span>
                  <span style={{ color: palette.primary }}>
                    {Math.round((appearance.glass.lightDirection ?? 0.13) * 360)}°
                  </span>
                </div>
                <div className="text-[11px]" style={{ color: palette.muted }}>
                  Blur {Math.round(appearance.glass.blur * 30)}px · Refract {Math.round(appearance.glass.refraction * 100)}% · Prism {Math.round(appearance.glass.dispersion * 100)}%
                </div>
              </div>
            </div>

            {/* Optical glass presets */}
            <div className="flex flex-col gap-2">
              <div className="text-xs font-semibold" style={{ color: palette.text }}>
                Optical glass presets
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {LIQUID_GLASS_PRESETS.map((preset) => {
                  const active = appearance.glass.enabled && appearance.glass.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChange({ ...appearance, glass: { ...preset.settings } })}
                      className="flex cursor-pointer flex-col gap-0.5 border p-3 text-left transition-colors oma-hover"
                      style={{
                        borderColor: active ? palette.primary : palette.line,
                        backgroundColor: active ? `${palette.primary}1C` : `${palette.background}66`,
                        color: palette.text,
                      }}
                    >
                      <span className="text-xs font-semibold" style={{ color: active ? palette.primary : palette.text }}>
                        {preset.label}
                      </span>
                      <span className="text-[11px]" style={{ color: palette.muted }}>
                        {preset.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Optics, refraction & reflections" appearance={appearance} palette={palette}>
            <div className="grid gap-4 sm:grid-cols-2">
              <SliderRow
                label="Opacity"
                value={appearance.glass.opacity}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, opacity: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Backdrop blur"
                value={appearance.glass.blur}
                format={(v) => `${Math.round(v * 30)}px`}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, blur: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Refraction index"
                value={appearance.glass.refraction}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, refraction: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Chromatic dispersion"
                value={appearance.glass.dispersion}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, dispersion: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Lens depth"
                value={appearance.glass.lensDepth}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, lensDepth: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Reflection sheen"
                value={appearance.glass.reflection}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, reflection: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Reflection width"
                value={appearance.glass.reflectionWidth}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, reflectionWidth: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Light direction"
                value={appearance.glass.lightDirection}
                format={(v) => `${Math.round(v * 360)}°`}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, lightDirection: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Edge rim highlight"
                value={appearance.glass.rim}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, rim: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Rim thickness"
                value={appearance.glass.rimWidth}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, rimWidth: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Accent tint"
                value={appearance.glass.tint}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, tint: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Shadow depth"
                value={appearance.glass.shadow}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, shadow: v, preset: undefined } })}
                palette={palette}
              />
              <SliderRow
                label="Corner radius"
                value={appearance.glass.corners}
                format={(v) => `${Math.round(v * 26)}px`}
                onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, corners: v, preset: undefined } })}
                palette={palette}
              />
            </div>
          </TerminalCard>
        </div>
      )}

      {tab === 'clock' && (
        <div className="grid gap-4 md:grid-cols-2">
          <TerminalCard title="Clock style" appearance={appearance} palette={palette}>
            <SegmentedOption
              value={appearance.clock.style}
              options={[
                { id: ClockStyle.DISPLAY, label: 'Digital' },
                { id: ClockStyle.STACKED, label: 'Stacked' },
                { id: ClockStyle.DIAL, label: 'Analog' },
                { id: ClockStyle.SEGMENTS, label: 'Seven-segment' },
                { id: ClockStyle.MINIMAL, label: 'Minimal' },
              ]}
              onSelect={(style) => onChange({ ...appearance, clock: { ...appearance.clock, style } })}
              palette={palette}
            />
            <div className="pt-1 text-xs font-medium" style={{ color: palette.muted }}>
              Alignment
            </div>
            <SegmentedOption
              value={appearance.clock.position}
              options={[
                { id: ClockPosition.START, label: 'Start' },
                { id: ClockPosition.CENTER, label: 'Center' },
                { id: ClockPosition.END, label: 'End' },
              ]}
              onSelect={(position) => onChange({ ...appearance, clock: { ...appearance.clock, position } })}
              palette={palette}
            />
            <div className="pt-1 text-xs font-medium" style={{ color: palette.muted }}>
              Time format
            </div>
            <SegmentedOption
              value={appearance.clock.format}
              options={[
                { id: TimeFormat.SYSTEM, label: 'System' },
                { id: TimeFormat.TWELVE, label: '12-hour' },
                { id: TimeFormat.TWENTY_FOUR, label: '24-hour' },
              ]}
              onSelect={(format) => onChange({ ...appearance, clock: { ...appearance.clock, format } })}
              palette={palette}
            />
          </TerminalCard>

          <TerminalCard title="Clock typography & glow" appearance={appearance} palette={palette}>
            <SegmentedOption
              value={appearance.clock.face}
              options={[
                { id: Typeface.MONO, label: 'Terminal' },
                { id: Typeface.SANS, label: 'Sans' },
                { id: Typeface.SERIF, label: 'Serif' },
                { id: Typeface.HAND, label: 'Handwritten' },
              ]}
              onSelect={(face) => onChange({ ...appearance, clock: { ...appearance.clock, face } })}
              palette={palette}
            />
            <SliderRow
              label="Size"
              value={appearance.clock.size}
              onChange={(size) => onChange({ ...appearance, clock: { ...appearance.clock, size } })}
              palette={palette}
            />
            <SliderRow
              label="Weight"
              value={appearance.clock.weight}
              onChange={(weight) => onChange({ ...appearance, clock: { ...appearance.clock, weight } })}
              palette={palette}
            />
            <SliderRow
              label="Glow"
              value={appearance.clock.glow}
              onChange={(glow) => onChange({ ...appearance, clock: { ...appearance.clock, glow } })}
              palette={palette}
            />
            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={appearance.clock.showDate}
                  onChange={(e) =>
                    onChange({ ...appearance, clock: { ...appearance.clock, showDate: e.target.checked } })
                  }
                />
                Show date
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={appearance.clock.showSeconds}
                  onChange={(e) =>
                    onChange({ ...appearance, clock: { ...appearance.clock, showSeconds: e.target.checked } })
                  }
                />
                Show seconds
              </label>
            </div>
          </TerminalCard>
        </div>
      )}

      {tab === 'layout' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TerminalCard title="Accessibility & sizing" appearance={appearance} palette={palette} className="md:col-span-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Compact', textScale: 0.25, iconScale: 0.88, buttonScale: 0.9, spacing: 0.2 },
                { label: 'Standard', textScale: 0.42, iconScale: 1, buttonScale: 1, spacing: 0.34 },
                { label: 'Comfortable', textScale: 0.62, iconScale: 1.15, buttonScale: 1.12, spacing: 0.48 },
                { label: 'Large Sight', textScale: 0.85, iconScale: 1.32, buttonScale: 1.28, spacing: 0.58 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...appearance,
                      textScale: p.textScale,
                      iconScale: p.iconScale,
                      buttonScale: p.buttonScale,
                      spacing: p.spacing,
                    })
                  }
                  style={{
                    borderColor: palette.line,
                    backgroundColor: `${palette.background}66`,
                    color: palette.text,
                  }}
                  className="cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors oma-hover hover:border-[var(--shambo-primary)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
              <SliderRow
                label="Text size"
                value={appearance.textScale ?? 0.42}
                min={0.1}
                max={1}
                step={0.02}
                format={(v) => `${Math.round((0.82 + v * 0.56) * 100)}%`}
                onChange={(textScale) => onChange({ ...appearance, textScale })}
                palette={palette}
              />
              <SliderRow
                label="Icon size"
                value={appearance.iconScale ?? 1}
                min={0.8}
                max={1.5}
                step={0.02}
                format={(v) => `${Math.round(v * 100)}%`}
                onChange={(iconScale) => onChange({ ...appearance, iconScale })}
                palette={palette}
              />
              <SliderRow
                label="Button & touch target size"
                value={appearance.buttonScale ?? 1}
                min={0.85}
                max={1.45}
                step={0.02}
                format={(v) => `${Math.round(v * 100)}%`}
                onChange={(buttonScale) => onChange({ ...appearance, buttonScale })}
                palette={palette}
              />
              <SliderRow
                label="Text weight"
                value={appearance.textWeight ?? 0.45}
                min={0}
                max={1}
                step={0.05}
                format={(v) => `${Math.round(350 + v * 350)}`}
                onChange={(textWeight) => onChange({ ...appearance, textWeight })}
                palette={palette}
              />
              <SliderRow
                label="Letter spacing"
                value={appearance.tracking ?? 0.18}
                min={0}
                max={1}
                step={0.02}
                format={(v) => `${(v * 0.08).toFixed(3)}em`}
                onChange={(tracking) => onChange({ ...appearance, tracking })}
                palette={palette}
              />
              <SliderRow
                label="Card spacing & padding"
                value={appearance.spacing}
                onChange={(spacing) => onChange({ ...appearance, spacing })}
                palette={palette}
              />
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(appearance.boldLabels)}
                  onChange={(e) => onChange({ ...appearance, boldLabels: e.target.checked })}
                />
                Bold buttons &amp; headings
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(appearance.highContrast)}
                  onChange={(e) => onChange({ ...appearance, highContrast: e.target.checked })}
                />
                High-contrast borders
              </label>
            </div>
          </TerminalCard>

          <TerminalCard title="Typography & dock" appearance={appearance} palette={palette}>
            <div className="text-xs font-medium" style={{ color: palette.muted }}>
              Interface typeface
            </div>
            <SegmentedOption
              value={appearance.font}
              options={[
                { id: Typeface.SANS, label: 'Sans' },
                { id: Typeface.MONO, label: 'Terminal' },
                { id: Typeface.SERIF, label: 'Serif' },
                { id: Typeface.HAND, label: 'Handwritten' },
                { id: Typeface.SYSTEM, label: 'System' },
              ]}
              onSelect={(font) => onChange({ ...appearance, font })}
              palette={palette}
            />
            <div className="text-xs font-medium" style={{ color: palette.muted }}>
              Dock style
            </div>
            <SegmentedOption
              value={appearance.dock}
              options={[
                { id: DockStyle.FLOATING, label: 'Floating' },
                { id: DockStyle.FULL, label: 'Full width' },
                { id: DockStyle.COMPACT, label: 'Compact' },
              ]}
              onSelect={(dock) => onChange({ ...appearance, dock })}
              palette={palette}
            />
            <div className="text-xs font-medium" style={{ color: palette.muted }}>
              App index view
            </div>
            <SegmentedOption
              value={appearance.appIndex}
              options={[
                { id: AppIndexStyle.LIST, label: 'Icon list' },
                { id: AppIndexStyle.GRID, label: 'Icon grid' },
                { id: AppIndexStyle.LABELS, label: 'Text list' },
              ]}
              onSelect={(appIndex) => onChange({ ...appearance, appIndex })}
              palette={palette}
            />
            <div className="flex flex-col gap-2 pt-1 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={appearance.dockOnTop}
                  onChange={(e) => onChange({ ...appearance, dockOnTop: e.target.checked })}
                />
                Show dock at top
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={appearance.showBrand}
                  onChange={(e) => onChange({ ...appearance, showBrand: e.target.checked })}
                />
                Show SHAMBO wordmark in header
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={appearance.showPackages}
                  onChange={(e) => onChange({ ...appearance, showPackages: e.target.checked })}
                />
                Show package identifiers in Apps
              </label>
            </div>
          </TerminalCard>

          <TerminalCard title="Home section order" appearance={appearance} palette={palette}>
            <div className="flex flex-col gap-2">
              {appearance.order.map((sec, idx) => {
                const isHidden = appearance.hidden.includes(sec);
                return (
                  <div
                    key={sec}
                    style={{
                      borderColor: palette.line,
                      backgroundColor: `${palette.background}66`,
                      opacity: isHidden ? 0.55 : 1,
                    }}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  >
                    <span className="text-xs font-medium" style={{ color: palette.text }}>
                      {HOME_SECTION_LABELS[sec]}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(sec, -1)}
                        aria-label={`Move ${HOME_SECTION_LABELS[sec]} up`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover disabled:opacity-30"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === appearance.order.length - 1}
                        onClick={() => moveSection(sec, 1)}
                        aria-label={`Move ${HOME_SECTION_LABELS[sec]} down`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover disabled:opacity-30"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleHidden(sec)}
                        aria-label={`${isHidden ? 'Show' : 'Hide'} ${HOME_SECTION_LABELS[sec]}`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded oma-hover"
                        style={{ color: isHidden ? palette.muted : palette.primary }}
                      >
                        {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </TerminalCard>
        </div>
      )}
    </div>
    </SlidersLockContext.Provider>
  );
};
