import React, { useMemo, useState } from 'react';
import { Download, FileText, Folder, Image as ImageIcon, Receipt } from 'lucide-react';
import { Appearance, GymData, LumenData, SavedItem, TerminalPalette } from '../types';
import { TerminalButton, TerminalCard, TerminalInput } from './TerminalCard';

interface FilesScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  items: SavedItem[];
  lumen: LumenData;
  gym: GymData;
  onOpenItem: (id: string) => void;
  onOpenLumen: () => void;
  onExportBackup: () => void;
  onExportGymCsv: () => void;
}

type FileDir = 'all' | 'captures' | 'photos' | 'notes' | 'exports';

export const FilesScreen: React.FC<FilesScreenProps> = ({
  appearance,
  palette,
  items,
  lumen,
  gym,
  onOpenItem,
  onOpenLumen,
  onExportBackup,
  onExportGymCsv,
}) => {
  const [dir, setDir] = useState<FileDir>('all');
  const [query, setQuery] = useState('');

  const entries = useMemo(() => {
    const list: { id: string; name: string; path: string; kind: FileDir; meta: string; onOpen: () => void }[] = [];
    for (const it of items) {
      const kind: FileDir = it.kind === 'SCAN' || it.kind === 'PHOTO' ? 'captures' : 'notes';
      list.push({
        id: it.id,
        name: it.title,
        path: kind === 'captures' ? '~/captures' : '~/notes',
        kind,
        meta: `${it.category} · ${it.dueOn || new Date(it.createdAt).toLocaleDateString()}`,
        onOpen: () => onOpenItem(it.id),
      });
    }
    for (const ph of lumen.photos.filter((p) => !p.hidden)) {
      list.push({
        id: ph.id,
        name: ph.title,
        path: '~/lumen',
        kind: 'photos',
        meta: `${ph.width}×${ph.height} · ${Math.max(1, Math.round(ph.sizeBytes / 1024))} KB`,
        onOpen: onOpenLumen,
      });
    }
    list.push({
      id: 'exp-shambo',
      name: 'shambo-backup.json',
      path: '~/exports',
      kind: 'exports',
      meta: 'Full launcher state',
      onOpen: onExportBackup,
    });
    list.push({
      id: 'exp-gym',
      name: `gymmane-workouts (${gym.workouts.length}).csv`,
      path: '~/exports',
      kind: 'exports',
      meta: 'Workout history CSV',
      onOpen: onExportGymCsv,
    });

    const q = query.trim().toLowerCase();
    return list.filter((e) => (dir === 'all' || e.kind === dir) && (!q || e.name.toLowerCase().includes(q) || e.path.includes(q)));
  }, [dir, gym.workouts.length, items, lumen.photos, onExportBackup, onExportGymCsv, onOpenItem, onOpenLumen, query]);

  return (
    <div className="flex flex-col gap-4">
      <TerminalCard title="~/files" appearance={appearance} palette={palette}>
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'captures', 'photos', 'notes', 'exports'] as FileDir[]).map((d) => {
            const active = dir === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDir(d)}
                className="inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 font-mono text-xs transition-colors"
                style={{
                  borderColor: active ? palette.primary : palette.line,
                  backgroundColor: active ? `${palette.primary}1F` : 'transparent',
                  color: active ? palette.primary : palette.text,
                }}
              >
                <Folder size={13} />
                {d === 'all' ? 'all' : `${d}/`}
              </button>
            );
          })}
        </div>
        <TerminalInput
          palette={palette}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter files by name or path..."
        />
      </TerminalCard>

      <TerminalCard title={`${entries.length} entries`} appearance={appearance} palette={palette}>
        {entries.length === 0 ? (
          <div className="text-xs" style={{ color: palette.muted }}>
            Directory is empty.
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: palette.line }}>
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 py-2.5"
                style={{ borderColor: palette.line }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {entry.kind === 'photos' ? (
                    <ImageIcon size={15} style={{ color: palette.secondary }} className="shrink-0" />
                  ) : entry.kind === 'captures' ? (
                    <Receipt size={15} style={{ color: palette.primary }} className="shrink-0" />
                  ) : entry.kind === 'exports' ? (
                    <Download size={15} style={{ color: palette.primary }} className="shrink-0" />
                  ) : (
                    <FileText size={15} style={{ color: palette.muted }} className="shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-semibold" style={{ color: palette.text }}>
                      {entry.name}
                    </div>
                    <div className="truncate font-mono text-[11px]" style={{ color: palette.muted }}>
                      {entry.path} · {entry.meta}
                    </div>
                  </div>
                </div>
                <TerminalButton palette={palette} onClick={entry.onOpen}>
                  {entry.kind === 'exports' ? 'Download' : 'Open'}
                </TerminalButton>
              </div>
            ))}
          </div>
        )}
      </TerminalCard>
    </div>
  );
};
