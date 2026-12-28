import React, { useMemo, useState } from 'react';
import { Code2, Home, Music2, PawPrint, Plus, ScanSearch, Search, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react';
import {
  Appearance,
  CustomOwlWidgetSpec,
  HomeWidget,
  LauncherApp,
  TerminalPalette,
  WidgetLayoutState,
} from '../types';
import { generateWidgetsFromApps, OWL_WIDGET_STORE, parseCustomOwlJson, SAMPLE_OWL_JSON } from '../lib/owlWidgets';
import { TerminalButton, TerminalCard } from './TerminalCard';

interface WidgetStoreScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  widgets: WidgetLayoutState;
  pageCount: number;
  phoneApps?: LauncherApp[];
  onRefreshPhoneApps?: () => void;
  onInstall: (spec: CustomOwlWidgetSpec, target: 'Home' | 'Deck', page?: number) => void;
  onAddBuiltIn?: (kind: 'label' | 'pet', target: 'Home' | 'Deck', page?: number) => void;
  onMoveWidget: (widgetId: string, target: 'Home' | 'Deck') => void;
  onRemove: (widgetId: string) => void;
  onNotice: (msg: string) => void;
}

const SCANNED_KEY = 'shambo.scannedWidgets.v1';

function loadScannedWidgets(): CustomOwlWidgetSpec[] {
  try {
    const raw = localStorage.getItem(SCANNED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomOwlWidgetSpec[]) : [];
  } catch {
    return [];
  }
}

export const WidgetStoreScreen: React.FC<WidgetStoreScreenProps> = ({
  appearance,
  palette,
  widgets,
  pageCount,
  phoneApps = [],
  onRefreshPhoneApps,
  onInstall,
  onAddBuiltIn,
  onMoveWidget,
  onRemove,
  onNotice,
}) => {
  const [targetPage, setTargetPage] = useState(0);
  const [catFilter, setCatFilter] = useState<string>('All');
  const [searchDraft, setSearchDraft] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState(SAMPLE_OWL_JSON);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [scannedSpecs, setScannedSpecs] = useState<CustomOwlWidgetSpec[]>(() => loadScannedWidgets());
  const [scanSummary, setScanSummary] = useState<string | null>(null);

  const categories = ['All', 'Featured', 'Scanned', 'Apps', 'Productivity', 'Utility', 'Media', 'System', 'Fitness', 'Photos'];

  const fullCatalog = useMemo(() => {
    const seen = new Set(OWL_WIDGET_STORE.map((w) => w.id));
    const extras = scannedSpecs.filter((w) => !seen.has(w.id));
    return [...extras, ...OWL_WIDGET_STORE];
  }, [scannedSpecs]);

  const q = searchDraft.trim().toLowerCase();
  const catalog = fullCatalog.filter((w) => {
    if (catFilter === 'Scanned') {
      if (w.author !== 'scanned') return false;
    } else if (catFilter === 'Apps') {
      if (w.kind !== 'app_card') return false;
    } else if (catFilter === 'Featured') {
      return false;
    } else if (catFilter !== 'All' && w.category !== catFilter) {
      return false;
    }
    if (!q) return true;
    return (
      w.name.toLowerCase().includes(q) ||
      w.description.toLowerCase().includes(q) ||
      w.author.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q)
    );
  });

  const installedCount = widgets.widgets.length;
  const labelInstalled = widgets.widgets.find((w) => w.kind === 'label');
  const petInstalled = widgets.widgets.find((w) => w.kind === 'pet');

  const showBuiltIns =
    (catFilter === 'All' || catFilter === 'Featured' || catFilter === 'Media' || catFilter === 'Fitness') &&
    (!q || 'label music player'.includes(q) || 'unlock pet companion'.includes(q) || q.includes('label') || q.includes('pet'));

  const handleScanPhoneApps = () => {
    onRefreshPhoneApps?.();
    const generated = generateWidgetsFromApps(phoneApps);
    setScannedSpecs(generated);
    try {
      localStorage.setItem(SCANNED_KEY, JSON.stringify(generated));
    } catch {
      // ignore storage errors
    }
    const labelHit = generated.find((w) => /label/i.test(w.name) || /label/i.test(w.launchPackage ?? ''));
    const summary =
      generated.length > 0
        ? `Found ${generated.length} app widget${generated.length === 1 ? '' : 's'}${
            labelHit ? ` (including ${labelHit.name})` : ''
          } ready to add.`
        : 'All detected apps already have widgets in the catalog.';
    setScanSummary(summary);
    setCatFilter(generated.length > 0 ? 'Scanned' : 'All');
    onNotice(summary);
  };

  const handleInstallCustom = (target: 'Home' | 'Deck') => {
    const { spec, error } = parseCustomOwlJson(jsonDraft);
    if (!spec) {
      setJsonError(error ?? 'Invalid widget definition.');
      return;
    }
    setJsonError(null);
    onInstall(spec, target, targetPage);
    onNotice(
      target === 'Deck'
        ? `Added “${spec.name}” to Control Deck.`
        : `Added “${spec.name}” to Home Page ${targetPage + 1}.`
    );
    setBuilderOpen(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard
        title="Widgets Store · Apps, LAbel, Pet & .owl"
        appearance={appearance}
        palette={palette}
      >
        <div className="flex flex-wrap items-center gap-2">
          <TerminalButton palette={palette} variant="primary" onClick={handleScanPhoneApps}>
            <ScanSearch size={14} />
            Scan phone apps
          </TerminalButton>
          <TerminalButton palette={palette} onClick={() => setBuilderOpen((v) => !v)}>
            <Code2 size={14} />
            {builderOpen ? 'Close JSON' : 'Custom JSON'}
          </TerminalButton>
          <span className="ml-auto text-xs tabular-nums" style={{ color: palette.muted }}>
            {installedCount} active · {fullCatalog.length + 2} total
          </span>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex w-full min-w-0 items-center gap-2 rounded-lg border px-2.5 py-2 sm:max-w-sm" style={{ borderColor: palette.line, backgroundColor: palette.background }}>
            <Search size={13} className="shrink-0" style={{ color: palette.primary }} />
            <input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search LAbel, Pet, Outlook, Maps…"
              className="w-full min-w-0 bg-transparent text-xs outline-none"
              style={{ color: palette.text }}
            />
          </label>
          <span className="text-[11px] tabular-nums" style={{ color: palette.muted }}>
            {phoneApps.length} phone apps scanned
          </span>
        </div>

        {scanSummary && (
          <div
            className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs"
            style={{ borderColor: palette.primary, backgroundColor: `${palette.primary}15`, color: palette.text }}
          >
            <Sparkles size={13} style={{ color: palette.primary }} />
            <span>{scanSummary}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = catFilter === cat;
              const badge = cat === 'Scanned' && scannedSpecs.length > 0 ? ` (${scannedSpecs.length})` : '';
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className="cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? palette.primary : palette.line,
                    backgroundColor: active ? `${palette.primary}20` : 'transparent',
                    color: active ? palette.primary : palette.text,
                  }}
                >
                  {cat}
                  {badge}
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-2 text-xs" style={{ color: palette.muted }}>
            Home page
            <select
              value={targetPage}
              onChange={(e) => setTargetPage(Number(e.target.value))}
              className="rounded-lg border px-2 py-1 font-mono text-xs"
              style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
            >
              {Array.from({ length: pageCount }).map((_, idx) => (
                <option key={idx} value={idx}>
                  P{idx + 1}
                </option>
              ))}
            </select>
          </label>
        </div>

        {builderOpen && (
          <div className="flex flex-col gap-2.5 border-t pt-3" style={{ borderColor: palette.line }}>
            <div className="text-xs font-medium" style={{ color: palette.secondary }}>
              Declarative .owl JSON widget
            </div>
            <textarea
              rows={8}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              className="w-full rounded-lg border p-3 font-mono text-xs leading-relaxed"
              style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
            />
            {jsonError && (
              <div className="text-xs" style={{ color: '#F7768E' }}>
                {jsonError}
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <TerminalButton palette={palette} onClick={() => setBuilderOpen(false)}>
                Cancel
              </TerminalButton>
              <TerminalButton palette={palette} onClick={() => handleInstallCustom('Deck')}>
                <SlidersHorizontal size={13} />
                Add to Deck
              </TerminalButton>
              <TerminalButton palette={palette} variant="primary" onClick={() => handleInstallCustom('Home')}>
                <Plus size={14} />
                Add to Home P{targetPage + 1}
              </TerminalButton>
            </div>
          </div>
        )}
      </TerminalCard>

      {showBuiltIns && onAddBuiltIn && (
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalCard title="LAbel Music Player" appearance={appearance} palette={palette} className="min-w-0">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed" style={{ color: palette.muted }}>
              <Music2 size={16} style={{ color: palette.primary }} className="mt-0.5 shrink-0" />
              <span>
                Live music player widget with Card, Poster, Vinyl &amp; Mini styles, play/pause controls, scrubber, and custom theme colors.
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono text-[10px]" style={{ color: palette.secondary }}>
                {labelInstalled
                  ? `In ${widgets.placements[labelInstalled.id] === 'Deck' ? 'Control Deck' : `Home P${(labelInstalled.page ?? 0) + 1}`}`
                  : 'Featured · Music widget'}
              </span>
              {labelInstalled ? (
                <div className="flex flex-wrap gap-1.5">
                  <TerminalButton
                    palette={palette}
                    onClick={() => {
                      const nextTarget = widgets.placements[labelInstalled.id] === 'Deck' ? 'Home' : 'Deck';
                      onMoveWidget(labelInstalled.id, nextTarget);
                      onNotice(`Moved LAbel player to ${nextTarget === 'Deck' ? 'Control Deck' : 'Home'}.`);
                    }}
                  >
                    {widgets.placements[labelInstalled.id] === 'Deck' ? <Home size={12} /> : <SlidersHorizontal size={12} />}
                    {widgets.placements[labelInstalled.id] === 'Deck' ? 'To Home' : 'To Deck'}
                  </TerminalButton>
                  <TerminalButton palette={palette} variant="danger" onClick={() => onRemove(labelInstalled.id)}>
                    <Trash2 size={12} />
                    Remove
                  </TerminalButton>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    onClick={() => {
                      onAddBuiltIn('label', 'Home', targetPage);
                      onNotice(`Added LAbel Music Player to Home Page ${targetPage + 1}.`);
                    }}
                  >
                    <Home size={12} />+ Home
                  </TerminalButton>
                  <TerminalButton
                    palette={palette}
                    onClick={() => {
                      onAddBuiltIn('label', 'Deck', targetPage);
                      onNotice('Added LAbel Music Player to Control Deck.');
                    }}
                  >
                    <SlidersHorizontal size={12} />+ Deck
                  </TerminalButton>
                </div>
              )}
            </div>
          </TerminalCard>

          <TerminalCard title="Unlock Pet Companion" appearance={appearance} palette={palette} className="min-w-0">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed" style={{ color: palette.muted }}>
              <PawPrint size={16} style={{ color: palette.secondary }} className="mt-0.5 shrink-0" />
              <span>
                Live pixel pet widget showing your companion mood, health bar, daily phone unlocks, and tap-to-open focus sprints.
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono text-[10px]" style={{ color: palette.secondary }}>
                {petInstalled
                  ? `In ${widgets.placements[petInstalled.id] === 'Deck' ? 'Control Deck' : `Home P${(petInstalled.page ?? 0) + 1}`}`
                  : 'Featured · Pet widget'}
              </span>
              {petInstalled ? (
                <div className="flex flex-wrap gap-1.5">
                  <TerminalButton
                    palette={palette}
                    onClick={() => {
                      const nextTarget = widgets.placements[petInstalled.id] === 'Deck' ? 'Home' : 'Deck';
                      onMoveWidget(petInstalled.id, nextTarget);
                      onNotice(`Moved Unlock Pet to ${nextTarget === 'Deck' ? 'Control Deck' : 'Home'}.`);
                    }}
                  >
                    {widgets.placements[petInstalled.id] === 'Deck' ? <Home size={12} /> : <SlidersHorizontal size={12} />}
                    {widgets.placements[petInstalled.id] === 'Deck' ? 'To Home' : 'To Deck'}
                  </TerminalButton>
                  <TerminalButton palette={palette} variant="danger" onClick={() => onRemove(petInstalled.id)}>
                    <Trash2 size={12} />
                    Remove
                  </TerminalButton>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    onClick={() => {
                      onAddBuiltIn('pet', 'Home', targetPage);
                      onNotice(`Added Unlock Pet widget to Home Page ${targetPage + 1}.`);
                    }}
                  >
                    <Home size={12} />+ Home
                  </TerminalButton>
                  <TerminalButton
                    palette={palette}
                    onClick={() => {
                      onAddBuiltIn('pet', 'Deck', targetPage);
                      onNotice('Added Unlock Pet widget to Control Deck.');
                    }}
                  >
                    <SlidersHorizontal size={12} />+ Deck
                  </TerminalButton>
                </div>
              )}
            </div>
          </TerminalCard>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {catalog.map((spec) => {
          const installed = widgets.widgets.find(
            (w): w is Extract<HomeWidget, { kind: 'owl' }> => w.kind === 'owl' && w.owlSpec.id === spec.id
          );
          const placement = installed ? widgets.placements[installed.id] ?? 'Home' : null;
          return (
            <TerminalCard key={spec.id} title={spec.name} appearance={appearance} palette={palette} className="min-w-0">
              <div className="text-xs leading-relaxed" style={{ color: palette.muted }}>
                {spec.description}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-mono text-[10px]" style={{ color: palette.secondary }}>
                  {installed
                    ? `In ${placement === 'Deck' ? 'Control Deck' : `Home P${(installed.page ?? 0) + 1}`}`
                    : spec.author === 'scanned'
                    ? `Generated from phone · ${spec.category}`
                    : `${spec.kind === 'app_card' ? 'App widget' : spec.category}`}
                </span>
                {installed ? (
                  <div className="flex flex-wrap gap-1.5">
                    <TerminalButton
                      palette={palette}
                      onClick={() => {
                        const nextTarget = placement === 'Deck' ? 'Home' : 'Deck';
                        onMoveWidget(installed.id, nextTarget);
                        onNotice(`Moved ${spec.name} to ${nextTarget === 'Deck' ? 'Control Deck' : 'Home'}.`);
                      }}
                    >
                      {placement === 'Deck' ? <Home size={12} /> : <SlidersHorizontal size={12} />}
                      {placement === 'Deck' ? 'To Home' : 'To Deck'}
                    </TerminalButton>
                    <TerminalButton
                      palette={palette}
                      variant="danger"
                      onClick={() => {
                        onRemove(installed.id);
                        onNotice(`Removed ${spec.name}.`);
                      }}
                    >
                      <Trash2 size={12} />
                      Remove
                    </TerminalButton>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    <TerminalButton
                      palette={palette}
                      variant="primary"
                      onClick={() => {
                        onInstall(spec, 'Home', targetPage);
                        onNotice(`Added ${spec.name} to Home Page ${targetPage + 1}.`);
                      }}
                    >
                      <Home size={12} />+ Home
                    </TerminalButton>
                    <TerminalButton
                      palette={palette}
                      onClick={() => {
                        onInstall(spec, 'Deck', targetPage);
                        onNotice(`Added ${spec.name} to Control Deck.`);
                      }}
                    >
                      <SlidersHorizontal size={12} />+ Deck
                    </TerminalButton>
                  </div>
                )}
              </div>
            </TerminalCard>
          );
        })}
      </div>
    </div>
  );
};
