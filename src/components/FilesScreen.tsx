import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Receipt,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { Appearance, GymData, LumenData, SavedItem, TerminalPalette } from '../types';
import { shareContent } from '../lib/androidBridge';
import { TerminalButton, TerminalCard } from './TerminalCard';

interface FilesScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  items: SavedItem[];
  lumen: LumenData;
  gym: GymData;
  onOpenItem: (id: string) => void;
  onDeleteItem?: (id: string) => void;
  onOpenLumen: () => void;
  onExportBackup: () => void;
  onExportGymCsv: () => void;
  onNotice?: (msg: string) => void;
}

type FileDir = 'all' | 'photos' | 'captures' | 'notes' | 'exports';
type SortMode = 'newest' | 'name' | 'size';

interface FileEntry {
  id: string;
  name: string;
  path: string;
  kind: Exclude<FileDir, 'all'>;
  timestamp: number;
  sizeBytes: number;
  meta: string;
  previewText?: string;
  thumb?: string;
  deletable?: boolean;
  onOpen: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export const FilesScreen: React.FC<FilesScreenProps> = ({
  appearance,
  palette,
  items,
  lumen,
  gym,
  onOpenItem,
  onDeleteItem,
  onOpenLumen,
  onExportBackup,
  onExportGymCsv,
  onNotice,
}) => {
  const [dir, setDir] = useState<FileDir>('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [previewId, setPreviewId] = useState<string | null>(null);

  const allEntries = useMemo<FileEntry[]>(() => {
    const list: FileEntry[] = [];
    for (const it of items) {
      const kind: Exclude<FileDir, 'all'> =
        it.kind === 'SCAN' || it.kind === 'PHOTO' ? 'captures' : 'notes';
      const bytes = Math.max(64, (it.title.length + it.body.length) * 2);
      list.push({
        id: it.id,
        name: it.title,
        path: kind === 'captures' ? '~/captures' : '~/notes',
        kind,
        timestamp: it.createdAt,
        sizeBytes: bytes,
        meta: `${it.category}${it.dueOn ? ` · due ${it.dueOn}` : ` · ${new Date(it.createdAt).toLocaleDateString()}`}`,
        previewText: it.body || 'No extra body text.',
        deletable: Boolean(onDeleteItem),
        onOpen: () => onOpenItem(it.id),
      });
    }
    for (const ph of lumen.photos.filter((p) => !p.hidden)) {
      list.push({
        id: ph.id,
        name: ph.title,
        path: '~/lumen',
        kind: 'photos',
        timestamp: ph.createdAt,
        sizeBytes: ph.sizeBytes || 0,
        meta: `${ph.width}×${ph.height} · ${formatBytes(ph.sizeBytes || 0)}`,
        previewText: ph.caption || `Album photo · ${ph.width}×${ph.height}px`,
        thumb: ph.thumbDataUrl,
        onOpen: onOpenLumen,
      });
    }
    list.push({
      id: 'exp-shambo',
      name: 'shambo-backup.json',
      path: '~/exports',
      kind: 'exports',
      timestamp: Date.now() - 1000,
      sizeBytes: 0,
      meta: 'Full launcher backup JSON',
      previewText: 'Downloads your complete SHAMBO launcher state, workspaces, widgets, and preferences.',
      onOpen: onExportBackup,
    });
    list.push({
      id: 'exp-gym',
      name: `gymmane-workouts-${gym.workouts.length}.csv`,
      path: '~/exports',
      kind: 'exports',
      timestamp: Date.now() - 2000,
      sizeBytes: gym.workouts.length * 140,
      meta: `${gym.workouts.length} workout logs`,
      previewText: 'Downloads your GymMane exercise & set history as a spreadsheet-ready CSV.',
      onOpen: onExportGymCsv,
    });
    return list;
  }, [gym.workouts.length, items, lumen.photos, onDeleteItem, onExportBackup, onExportGymCsv, onOpenItem, onOpenLumen]);

  const counts = useMemo(() => {
    const c: Record<FileDir, number> = { all: allEntries.length, photos: 0, captures: 0, notes: 0, exports: 0 };
    for (const e of allEntries) c[e.kind] += 1;
    return c;
  }, [allEntries]);

  const totalPhotoBytes = useMemo(
    () => lumen.photos.filter((p) => !p.hidden).reduce((sum, p) => sum + (p.sizeBytes || 0), 0),
    [lumen.photos]
  );

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = allEntries.filter(
      (e) =>
        (dir === 'all' || e.kind === dir) &&
        (!q ||
          e.name.toLowerCase().includes(q) ||
          e.path.toLowerCase().includes(q) ||
          e.meta.toLowerCase().includes(q) ||
          (e.previewText ?? '').toLowerCase().includes(q))
    );
    return filtered.sort((a, b) => {
      if (sortMode === 'name') return a.name.localeCompare(b.name);
      if (sortMode === 'size') return b.sizeBytes - a.sizeBytes;
      return b.timestamp - a.timestamp;
    });
  }, [allEntries, dir, query, sortMode]);

  const previewEntry = previewId ? allEntries.find((e) => e.id === previewId) ?? null : null;

  const renderIcon = (kind: Exclude<FileDir, 'all'>, size = 16) => {
    if (kind === 'photos') return <ImageIcon size={size} style={{ color: palette.secondary }} className="shrink-0" />;
    if (kind === 'captures') return <Receipt size={size} style={{ color: palette.primary }} className="shrink-0" />;
    if (kind === 'exports') return <Download size={size} style={{ color: palette.primary }} className="shrink-0" />;
    return <FileText size={size} style={{ color: palette.muted }} className="shrink-0" />;
  };

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard
        title="~/files"
        appearance={appearance}
        palette={palette}
        action={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSortMode((s) => (s === 'newest' ? 'name' : s === 'name' ? 'size' : 'newest'))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium"
              style={{ borderColor: palette.line, color: palette.text, backgroundColor: `${palette.background}66` }}
              title="Cycle sort order"
            >
              <ArrowUpDown size={12} style={{ color: palette.primary }} />
              {sortMode === 'newest' ? 'Newest' : sortMode === 'name' ? 'Name' : 'Size'}
            </button>
            <div className="flex overflow-hidden rounded-lg border" style={{ borderColor: palette.line }}>
              <button
                type="button"
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center"
                style={{
                  backgroundColor: viewMode === 'list' ? `${palette.primary}22` : 'transparent',
                  color: viewMode === 'list' ? palette.primary : palette.muted,
                }}
              >
                <List size={14} />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-l"
                style={{
                  borderColor: palette.line,
                  backgroundColor: viewMode === 'grid' ? `${palette.primary}22` : 'transparent',
                  color: viewMode === 'grid' ? palette.primary : palette.muted,
                }}
              >
                <LayoutGrid size={14} />
              </button>
            </div>
          </div>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: palette.muted }}>
          <span className="tabular-nums">
            {allEntries.length} items · Lumen media {formatBytes(totalPhotoBytes)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'photos', 'captures', 'notes', 'exports'] as FileDir[]).map((d) => {
            const active = dir === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDir(d)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs transition-colors"
                style={{
                  borderColor: active ? palette.primary : palette.line,
                  backgroundColor: active ? `${palette.primary}1F` : 'transparent',
                  color: active ? palette.primary : palette.text,
                }}
              >
                <Folder size={12} />
                <span>{d === 'all' ? 'All' : d}</span>
                <span className="opacity-65 tabular-nums">{counts[d]}</span>
              </button>
            );
          })}
        </div>

        <label
          className="flex items-center gap-2 rounded-lg border px-3 py-2"
          style={{ borderColor: palette.line, backgroundColor: `${palette.background}A8` }}
        >
          <Search size={14} style={{ color: palette.primary }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files, notes, receipts, photos…"
            className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:opacity-60 sm:text-sm"
            style={{ color: palette.text }}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="cursor-pointer opacity-70" style={{ color: palette.text }}>
              <X size={14} />
            </button>
          )}
        </label>
      </TerminalCard>

      {previewEntry && (
        <TerminalCard
          title={previewEntry.name}
          appearance={appearance}
          palette={palette}
          action={
            <button
              type="button"
              onClick={() => setPreviewId(null)}
              className="cursor-pointer rounded-md p-1 opacity-75 hover:opacity-100"
              style={{ color: palette.text }}
              aria-label="Close preview"
            >
              <X size={15} />
            </button>
          }
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            {previewEntry.thumb && (
              <img
                src={previewEntry.thumb}
                alt={previewEntry.name}
                className="h-32 w-full rounded-lg border object-cover sm:w-44"
                style={{ borderColor: palette.line }}
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="font-mono text-[11px]" style={{ color: palette.secondary }}>
                {previewEntry.path} · {previewEntry.meta}
              </div>
              <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed" style={{ color: palette.text }}>
                {previewEntry.previewText}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <TerminalButton palette={palette} variant="primary" onClick={previewEntry.onOpen}>
                  {previewEntry.kind === 'exports' ? <Download size={13} /> : <ExternalLink size={13} />}
                  {previewEntry.kind === 'exports' ? 'Download' : 'Open'}
                </TerminalButton>
                <TerminalButton
                  palette={palette}
                  onClick={() => {
                    void shareContent(previewEntry.name, previewEntry.previewText ?? previewEntry.meta).then((ok) => {
                      onNotice?.(ok ? `Shared “${previewEntry.name}”.` : 'Could not share item.');
                    });
                  }}
                >
                  <Share2 size={13} />
                  Share
                </TerminalButton>
                {previewEntry.deletable && onDeleteItem && (
                  <TerminalButton
                    palette={palette}
                    variant="danger"
                    onClick={() => {
                      onDeleteItem(previewEntry.id);
                      setPreviewId(null);
                      onNotice?.(`Deleted “${previewEntry.name}”.`);
                    }}
                  >
                    <Trash2 size={13} />
                    Delete
                  </TerminalButton>
                )}
              </div>
            </div>
          </div>
        </TerminalCard>
      )}

      <TerminalCard title={`${entries.length} ${entries.length === 1 ? 'file' : 'files'}`} appearance={appearance} palette={palette}>
        {entries.length === 0 ? (
          <div className="py-6 text-center text-xs" style={{ color: palette.muted }}>
            No matching files in this folder.
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {entries.map((entry) => (
              <div
                key={entry.id}
                onClick={() => setPreviewId(entry.id)}
                className="flex cursor-pointer flex-col gap-2 overflow-hidden rounded-xl border p-2.5 transition-colors oma-hover"
                style={{
                  borderColor: previewId === entry.id ? palette.primary : palette.line,
                  backgroundColor: `${palette.background}66`,
                }}
              >
                {entry.thumb ? (
                  <img
                    src={entry.thumb}
                    alt={entry.name}
                    className="h-24 w-full rounded-lg object-cover"
                  />
                ) : (
                  <div
                    className="flex h-24 w-full items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${palette.primary}12` }}
                  >
                    {renderIcon(entry.kind, 24)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-semibold" style={{ color: palette.text }}>
                    {entry.name}
                  </div>
                  <div className="truncate text-[10px]" style={{ color: palette.muted }}>
                    {entry.meta}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: palette.line }}>
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2.5 py-2.5"
                style={{ borderColor: palette.line }}
              >
                <button
                  type="button"
                  onClick={() => setPreviewId(previewId === entry.id ? null : entry.id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                >
                  {entry.thumb ? (
                    <img src={entry.thumb} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${palette.primary}14` }}
                    >
                      {renderIcon(entry.kind, 16)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-semibold" style={{ color: palette.text }}>
                      {entry.name}
                    </div>
                    <div className="truncate font-mono text-[10px]" style={{ color: palette.muted }}>
                      {entry.path} · {entry.meta}
                    </div>
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Preview ${entry.name}`}
                    onClick={() => setPreviewId(entry.id)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border"
                    style={{ borderColor: palette.line, color: palette.muted }}
                  >
                    <Eye size={13} />
                  </button>
                  <TerminalButton palette={palette} onClick={entry.onOpen} className="min-h-[34px] px-2.5 text-[11px]">
                    {entry.kind === 'exports' ? 'Save' : 'Open'}
                  </TerminalButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};
