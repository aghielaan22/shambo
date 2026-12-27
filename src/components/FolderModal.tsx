import React, { useState } from 'react';
import { ArrowDown, ArrowUp, FolderPlus, Trash2, X } from 'lucide-react';
import { Appearance, AppFolder, FolderEntry, LauncherApp, TerminalPalette } from '../types';
import { glassCss } from '../lib/theme';
import { AppIcon } from './AppIcon';
import { TerminalButton, TerminalInput } from './TerminalCard';

interface FolderModalProps {
  appearance: Appearance;
  palette: TerminalPalette;
  folders: AppFolder[];
  apps: LauncherApp[];
  initialFolderId?: string | null;
  pendingAddEntry?: FolderEntry | null;
  onClose: () => void;
  onUpdateFolders: (next: AppFolder[]) => void;
  onLaunchEntry: (entry: FolderEntry) => void;
}

export const FolderModal: React.FC<FolderModalProps> = ({
  appearance,
  palette,
  folders,
  apps,
  initialFolderId = null,
  pendingAddEntry = null,
  onClose,
  onUpdateFolders,
  onLaunchEntry,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialFolderId);
  const [newName, setNewName] = useState('');

  const activeFolder = folders.find((f) => f.id === selectedId) ?? null;

  const createFolder = () => {
    const name = newName.trim().slice(0, 40);
    if (!name) return;
    const created: AppFolder = {
      id: `fld-${Date.now()}`,
      name,
      entries: pendingAddEntry ? [pendingAddEntry] : [],
    };
    onUpdateFolders([...folders, created]);
    setNewName('');
    setSelectedId(created.id);
    if (pendingAddEntry) onClose();
  };

  const deleteFolder = (id: string) => {
    onUpdateFolders(folders.filter((f) => f.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const addEntryToFolder = (folderId: string, entry: FolderEntry) => {
    onUpdateFolders(
      folders.map((f) => {
        if (f.id !== folderId) return f;
        if (f.entries.some((e) => e.key === entry.key)) return f;
        return { ...f, entries: [...f.entries, entry] };
      })
    );
    if (pendingAddEntry) onClose();
  };

  const removeEntry = (folderId: string, key: string) => {
    onUpdateFolders(
      folders.map((f) => (f.id === folderId ? { ...f, entries: f.entries.filter((e) => e.key !== key) } : f))
    );
  };

  const moveEntry = (folderId: string, key: string, offset: number) => {
    onUpdateFolders(
      folders.map((f) => {
        if (f.id !== folderId) return f;
        const idx = f.entries.findIndex((e) => e.key === key);
        const dest = idx + offset;
        if (idx < 0 || dest < 0 || dest >= f.entries.length) return f;
        const next = [...f.entries];
        const [item] = next.splice(idx, 1);
        next.splice(dest, 0, item);
        return { ...f, entries: next };
      })
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={glassCss(palette, appearance, { minimumOpacity: 0.9 })}
        className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden shadow-2xl"
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: palette.line }}
        >
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold" style={{ color: palette.text }}>
              {pendingAddEntry
                ? `Add “${pendingAddEntry.label}” to folder`
                : activeFolder
                ? activeFolder.name
                : 'Folders'}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {activeFolder && !pendingAddEntry && (
              <TerminalButton palette={palette} variant="ghost" onClick={() => setSelectedId(null)}>
                All folders
              </TerminalButton>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
              style={{ color: palette.muted }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
          {pendingAddEntry ? (
            <>
              <div className="flex flex-col gap-2">
                {folders.map((f) => (
                  <TerminalButton
                    key={f.id}
                    palette={palette}
                    className="w-full justify-between"
                    onClick={() => addEntryToFolder(f.id, pendingAddEntry)}
                  >
                    <span>{f.name}</span>
                    <span className="opacity-65">{f.entries.length} items</span>
                  </TerminalButton>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                <TerminalInput
                  palette={palette}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Or create a new folder…"
                />
                <TerminalButton palette={palette} variant="primary" onClick={createFolder} disabled={!newName.trim()}>
                  <FolderPlus size={14} />
                  Create
                </TerminalButton>
              </div>
            </>
          ) : activeFolder ? (
            <>
              {activeFolder.entries.length === 0 ? (
                <div className="py-6 text-center text-sm" style={{ color: palette.muted }}>
                  This folder is empty. Open Apps and choose Options → Add to folder.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {activeFolder.entries.map((entry, idx) => {
                    const app = entry.type === 'app' ? apps.find((a) => a.component === entry.component) : undefined;
                    return (
                      <div
                        key={entry.key}
                        style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                        className="flex items-center gap-2 rounded-xl border px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onLaunchEntry(entry);
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        >
                          <AppIcon iconKey={app?.iconKey ?? 'layers'} accent={app?.accent ?? palette.primary} size={18} />
                          <span className="truncate text-sm font-medium" style={{ color: palette.text }}>
                            {entry.label}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveEntry(activeFolder.id, entry.key, -1)}
                          aria-label="Move up"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded hover:bg-white/10 disabled:opacity-30"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeFolder.entries.length - 1}
                          onClick={() => moveEntry(activeFolder.id, entry.key, 1)}
                          aria-label="Move down"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded hover:bg-white/10 disabled:opacity-30"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEntry(activeFolder.id, entry.key)}
                          aria-label="Remove from folder"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="mt-2 flex justify-end border-t pt-3" style={{ borderColor: palette.line }}>
                <TerminalButton palette={palette} variant="danger" onClick={() => deleteFolder(activeFolder.id)}>
                  <Trash2 size={14} />
                  Delete folder
                </TerminalButton>
              </div>
            </>
          ) : (
            <>
              <div className="flex gap-2">
                <TerminalInput
                  palette={palette}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && createFolder()}
                  placeholder="New folder name…"
                />
                <TerminalButton palette={palette} variant="primary" onClick={createFolder} disabled={!newName.trim()}>
                  <FolderPlus size={14} />
                  Add
                </TerminalButton>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {folders.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedId(f.id)}
                    style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                    className="flex min-h-[54px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left hover:border-[var(--shambo-primary)]"
                  >
                    <span className="text-sm font-semibold" style={{ color: palette.primary }}>
                      {f.name}
                    </span>
                    <span className="text-xs" style={{ color: palette.muted }}>
                      {f.entries.length} {f.entries.length === 1 ? 'item' : 'items'}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
