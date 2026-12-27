import React, { useState } from 'react';
import { Code2, Plus, Search, Trash2 } from 'lucide-react';
import {
  Appearance,
  CustomOwlWidgetSpec,
  HomeWidget,
  TerminalPalette,
  WidgetLayoutState,
} from '../types';
import { OWL_WIDGET_STORE, parseCustomOwlJson, SAMPLE_OWL_JSON } from '../lib/owlWidgets';
import { TerminalButton, TerminalCard } from './TerminalCard';

interface WidgetStoreScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  widgets: WidgetLayoutState;
  pageCount: number;
  onInstall: (spec: CustomOwlWidgetSpec, page: number) => void;
  onRemove: (widgetId: string) => void;
  onNotice: (msg: string) => void;
}

export const WidgetStoreScreen: React.FC<WidgetStoreScreenProps> = ({
  appearance,
  palette,
  widgets,
  pageCount,
  onInstall,
  onRemove,
  onNotice,
}) => {
  const [targetPage, setTargetPage] = useState(0);
  const [catFilter, setCatFilter] = useState<string>('All');
  const [searchDraft, setSearchDraft] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState(SAMPLE_OWL_JSON);
  const [jsonError, setJsonError] = useState<string | null>(null);

  const categories = ['All', 'System', 'Fitness', 'Photos', 'Productivity', 'Media', 'Utility'];
  const q = searchDraft.trim().toLowerCase();
  const catalog = OWL_WIDGET_STORE.filter((w) => {
    if (catFilter !== 'All' && w.category !== catFilter) return false;
    if (!q) return true;
    return (
      w.name.toLowerCase().includes(q) ||
      w.description.toLowerCase().includes(q) ||
      w.author.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q)
    );
  });
  const installedCount = widgets.widgets.filter((w) => w.kind === 'owl').length;

  const handleInstallCustom = () => {
    const { spec, error } = parseCustomOwlJson(jsonDraft);
    if (!spec) {
      setJsonError(error ?? 'Invalid widget definition.');
      return;
    }
    setJsonError(null);
    onInstall(spec, targetPage);
    onNotice(`Installed custom .owl widget “${spec.name}” on Page ${targetPage + 1}.`);
    setBuilderOpen(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard
        title="Omalauncher .owl Widget Store"
        appearance={appearance}
        palette={palette}
        action={
          <TerminalButton palette={palette} variant="primary" onClick={() => setBuilderOpen((v) => !v)}>
            <Code2 size={14} />
            {builderOpen ? 'Close builder' : 'New .owl JSON'}
          </TerminalButton>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: palette.muted }}>
          <span className="tabular-nums">
            {installedCount} installed · {OWL_WIDGET_STORE.length} widgets in store
          </span>
          <label className="flex items-center gap-2 border px-2.5 py-1" style={{ borderColor: palette.line, backgroundColor: palette.background }}>
            <Search size={13} style={{ color: palette.primary }} />
            <input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Filter widgets…"
              className="w-40 bg-transparent text-xs outline-none sm:w-52"
              style={{ color: palette.text }}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = catFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className="cursor-pointer whitespace-nowrap border px-2.5 py-1 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? palette.primary : palette.line,
                    backgroundColor: active ? `${palette.primary}20` : 'transparent',
                    color: active ? palette.primary : palette.text,
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <label className="flex items-center gap-2 text-xs" style={{ color: palette.muted }}>
            Install to
            <select
              value={targetPage}
              onChange={(e) => setTargetPage(Number(e.target.value))}
              className="border px-2 py-1 text-xs font-mono"
              style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
            >
              {Array.from({ length: pageCount }).map((_, idx) => (
                <option key={idx} value={idx}>
                  Page {idx + 1}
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
              className="w-full border p-3 font-mono text-xs leading-relaxed"
              style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
            />
            {jsonError && (
              <div className="text-xs" style={{ color: '#F7768E' }}>
                {jsonError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <TerminalButton palette={palette} onClick={() => setBuilderOpen(false)}>
                Cancel
              </TerminalButton>
              <TerminalButton palette={palette} variant="primary" onClick={handleInstallCustom}>
                <Plus size={14} />
                Install widget
              </TerminalButton>
            </div>
          </div>
        )}
      </TerminalCard>

      <div className="grid gap-3 md:grid-cols-2">
        {catalog.map((spec) => {
          const installed = widgets.widgets.find(
            (w): w is Extract<HomeWidget, { kind: 'owl' }> => w.kind === 'owl' && w.owlSpec.id === spec.id
          );
          return (
            <TerminalCard key={spec.id} title={spec.name} appearance={appearance} palette={palette}>
              <div className="text-xs leading-relaxed" style={{ color: palette.muted }}>
                {spec.description}
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-[11px]" style={{ color: palette.secondary }}>
                  {spec.category} · @{spec.author}
                </span>
                {installed ? (
                  <TerminalButton
                    palette={palette}
                    variant="danger"
                    onClick={() => {
                      onRemove(installed.id);
                      onNotice(`Removed ${spec.name}.`);
                    }}
                  >
                    <Trash2 size={13} />
                    Remove
                  </TerminalButton>
                ) : (
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    onClick={() => {
                      onInstall(spec, targetPage);
                      onNotice(`Installed ${spec.name} on Page ${targetPage + 1}.`);
                    }}
                  >
                    <Plus size={13} />
                    Add to P{targetPage + 1}
                  </TerminalButton>
                )}
              </div>
            </TerminalCard>
          );
        })}
      </div>
    </div>
  );
};
