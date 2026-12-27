import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw, Upload, X } from 'lucide-react';
import {
  Appearance,
  AppearancePreset,
  AppIndexStyle,
  BackdropStyle,
  ClockPosition,
  ClockStyle,
  DockStyle,
  HomeSection,
  TerminalPalette,
  ThemeProfile,
  TimeFormat,
  Typeface,
} from '../types';
import {
  DEFAULT_APPEARANCE,
  glassCss,
  HOME_SECTION_LABELS,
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

const SliderRow: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  palette: TerminalPalette;
}> = ({ label, value, min = 0, max = 1, step = 0.01, format, onChange, palette }) => (
  <label className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between text-xs">
      <span style={{ color: palette.text }}>{label}</span>
      <span className="tabular-nums" style={{ color: palette.muted }}>
        {format ? format(value) : `${Math.round(value * 100)}%`}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="shambo-slider"
    />
  </label>
);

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

  const handleImageUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ ...appearance, backdrop: BackdropStyle.IMAGE, backdropImage: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-4 pb-12 sm:px-6">
      {/* Studio Top Bar */}
      <div
        style={glassCss(palette, appearance, { minimumOpacity: 0.7 })}
        className="sticky top-3 z-20 flex items-center justify-between gap-3 px-4 py-3"
      >
        <h1 className="text-lg font-bold tracking-tight" style={{ color: palette.text }}>
          Appearance
        </h1>
        <div className="flex items-center gap-2">
          <TerminalButton
            palette={palette}
            variant="ghost"
            onClick={() => {
              setHexDraft('');
              onChange({ ...DEFAULT_APPEARANCE });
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
          <TerminalCard title="Presets" appearance={appearance} palette={palette}>
            <SegmentedOption
              value={'' as AppearancePreset}
              options={[
                { id: AppearancePreset.PRISM, label: 'Prism' },
                { id: AppearancePreset.NOCTURNE, label: 'Nocturne' },
                { id: AppearancePreset.EMBER, label: 'Ember' },
                { id: AppearancePreset.TERMINAL, label: 'Terminal' },
              ]}
              onSelect={(p) => {
                const next = presetSettings(p);
                setHexDraft(next.accent);
                onChange(next);
              }}
              palette={palette}
            />
          </TerminalCard>

          <TerminalCard title="Color palette" appearance={appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-2">
              {THEME_ORDER.map((id) => {
                const meta = THEME_PROFILES[id];
                const active = appearance.palette === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChange({ ...appearance, palette: id })}
                    style={{
                      borderColor: active ? meta.palette.primary : palette.line,
                      backgroundColor: active ? `${meta.palette.primary}18` : `${palette.background}66`,
                      color: palette.text,
                    }}
                    className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-xs font-medium"
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                      style={{ backgroundColor: meta.palette.primary }}
                    />
                    <span className="truncate">{meta.keyword.charAt(0).toUpperCase() + meta.keyword.slice(1)}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <TerminalInput
                palette={palette}
                value={hexDraft}
                onChange={(e) => {
                  setHexDraft(e.target.value);
                  const valid = validAccent(e.target.value);
                  if (valid) onChange({ ...appearance, accent: valid });
                  else if (!e.target.value.trim()) onChange({ ...appearance, accent: '' });
                }}
                placeholder="Custom hex accent (e.g. #7CE8FF)"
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

          <TerminalCard title="Backdrop" appearance={appearance} palette={palette} className="md:col-span-2">
            <SegmentedOption
              value={appearance.backdrop}
              options={[
                { id: BackdropStyle.PRISM, label: 'Prism' },
                { id: BackdropStyle.AURORA, label: 'Aurora' },
                { id: BackdropStyle.GRID, label: 'Terminal grid' },
                { id: BackdropStyle.SOLID, label: 'Solid' },
                { id: BackdropStyle.IMAGE, label: 'My image' },
              ]}
              onSelect={(b) => onChange({ ...appearance, backdrop: b })}
              palette={palette}
            />
            {appearance.backdrop === BackdropStyle.IMAGE && (
              <label
                style={{ borderColor: palette.line, color: palette.secondary }}
                className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold hover:brightness-110"
              >
                <Upload size={14} />
                Upload wallpaper image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
              </label>
            )}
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
        <TerminalCard title="Glass & surface tuning" appearance={appearance} palette={palette}>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={appearance.glass.enabled}
              onChange={(e) =>
                onChange({ ...appearance, glass: { ...appearance.glass, enabled: e.target.checked } })
              }
            />
            <span style={{ color: palette.text }}>Enable translucent glass surfaces</span>
          </label>
          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <SliderRow
              label="Opacity"
              value={appearance.glass.opacity}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, opacity: v } })}
              palette={palette}
            />
            <SliderRow
              label="Backdrop blur"
              value={appearance.glass.blur}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, blur: v } })}
              palette={palette}
            />
            <SliderRow
              label="Accent tint"
              value={appearance.glass.tint}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, tint: v } })}
              palette={palette}
            />
            <SliderRow
              label="Edge rim highlight"
              value={appearance.glass.rim}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, rim: v } })}
              palette={palette}
            />
            <SliderRow
              label="Reflection sheen"
              value={appearance.glass.reflection}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, reflection: v } })}
              palette={palette}
            />
            <SliderRow
              label="Shadow depth"
              value={appearance.glass.shadow}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, shadow: v } })}
              palette={palette}
            />
            <SliderRow
              label="Corner radius"
              value={appearance.glass.corners}
              format={(v) => `${Math.round(v * 30)}px`}
              onChange={(v) => onChange({ ...appearance, glass: { ...appearance.glass, corners: v } })}
              palette={palette}
            />
          </div>
        </TerminalCard>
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
        <div className="grid gap-4 md:grid-cols-2">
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
            <SliderRow
              label="Spacing"
              value={appearance.spacing}
              onChange={(spacing) => onChange({ ...appearance, spacing })}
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
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === appearance.order.length - 1}
                        onClick={() => moveSection(sec, 1)}
                        aria-label={`Move ${HOME_SECTION_LABELS[sec]} down`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded hover:bg-white/10 disabled:opacity-30"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleHidden(sec)}
                        aria-label={`${isHidden ? 'Show' : 'Hide'} ${HOME_SECTION_LABELS[sec]}`}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded hover:bg-white/10"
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
  );
};
