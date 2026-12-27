import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Heart,
  Info,
  LayoutGrid,
  Lock,
  Plus,
  Receipt,
  RotateCw,
  Scissors,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Appearance,
  ItemKind,
  LumenData,
  LumenEditState,
  LumenPhotoMeta,
  SavedItem,
  TerminalPalette,
} from '../../types';
import {
  DEFAULT_LUMEN_EDIT,
  generateSeedLumenPhotos,
  hashPin,
  matchLumenQuery,
} from '../../lib/lumenData';
import {
  deleteMediaDataUrl,
  loadMediaDataUrl,
  processImageFile,
  saveMediaDataUrl,
} from '../../lib/mediaDb';
import { todayIsoDate } from '../../lib/money';
import { TerminalButton, TerminalCard, TerminalInput } from '../TerminalCard';

type LumenTab = 'photos' | 'search' | 'people' | 'albums' | 'vault';

interface LumenScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  data: LumenData;
  initialTab?: LumenTab;
  onUpdate: (next: LumenData) => void;
  onSendToBigBrother: (item: SavedItem) => void;
  onNotice: (msg: string) => void;
}

const PRESETS: Record<LumenEditState['preset'], Partial<LumenEditState>> = {
  original: { brightness: 100, contrast: 100, saturation: 100, warmth: 0, vignette: 0 },
  vivid: { brightness: 104, contrast: 114, saturation: 132, warmth: 4, vignette: 8 },
  mono: { brightness: 102, contrast: 120, saturation: 0, warmth: 0, vignette: 18 },
  film: { brightness: 98, contrast: 94, saturation: 88, warmth: 14, vignette: 24 },
  warm: { brightness: 104, contrast: 104, saturation: 112, warmth: 24, vignette: 6 },
  cool: { brightness: 100, contrast: 108, saturation: 96, warmth: -22, vignette: 10 },
};

export const LumenScreen: React.FC<LumenScreenProps> = ({
  appearance,
  palette,
  data,
  initialTab,
  onUpdate,
  onSendToBigBrother,
  onNotice,
}) => {
  const [tab, setTab] = useState<LumenTab>(initialTab ?? 'photos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [activeFullUrl, setActiveFullUrl] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<'none' | 'info' | 'ocr' | 'people' | 'edit' | 'cutout'>('none');
  const [editDraft, setEditDraft] = useState<LumenEditState>({ ...DEFAULT_LUMEN_EDIT });
  const [cutoutRadius, setCutoutRadius] = useState(42);
  const [personDraft, setPersonDraft] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [toneFilter, setToneFilter] = useState<'all' | 'cool' | 'warm' | 'bright' | 'dark' | 'favorites' | 'receipts'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'exhibition'>('grid');

  // Hidden Vault PIN state
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [pinDraft, setPinDraft] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const cutoutCanvasRef = useRef<HTMLCanvasElement>(null);

  // Seed procedural sample gallery once on first run
  useEffect(() => {
    if (data.seeded || data.photos.length > 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const seeded = await generateSeedLumenPhotos();
        if (!cancelled) {
          onUpdate({ ...data, photos: seeded, seeded: true });
        }
      } catch {
        // Ignore seed failures
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visiblePhotos = useMemo(() => {
    if (tab === 'vault') return vaultUnlocked ? data.photos.filter((p) => p.hidden) : [];
    const base = data.photos.filter((p) => !p.hidden);
    if (tab === 'search') return base.filter((p) => matchLumenQuery(p, data.albums, searchQuery));
    if (tab === 'people') {
      if (!selectedPerson) return base;
      return base.filter((p) => p.people.some((f) => f.person === selectedPerson));
    }
    if (tab === 'albums') {
      if (selectedAlbumId === '__favs') return base.filter((p) => p.favorite);
      if (selectedAlbumId === '__receipts') return base.filter((p) => p.mediaType === 'receipt' || p.ocrText.trim().length > 0);
      if (selectedAlbumId === '__cutouts') return base.filter((p) => p.mediaType === 'cutout');
      if (selectedAlbumId) return base.filter((p) => p.albumIds.includes(selectedAlbumId));
      return base;
    }
    if (tab === 'photos' && toneFilter !== 'all') {
      if (toneFilter === 'favorites') return base.filter((p) => p.favorite);
      if (toneFilter === 'receipts') return base.filter((p) => p.mediaType === 'receipt' || p.ocrText.trim().length > 0);
      return base.filter((p) => {
        const tone = p.dominantTone.toLowerCase();
        const tagText = p.tags.join(' ').toLowerCase();
        return tone.includes(toneFilter) || tagText.includes(toneFilter);
      });
    }
    return base;
  }, [data.albums, data.photos, searchQuery, selectedAlbumId, selectedPerson, tab, toneFilter, vaultUnlocked]);

  const activePhoto = useMemo(
    () => data.photos.find((p) => p.id === activePhotoId) ?? null,
    [activePhotoId, data.photos]
  );

  // Load full image from IndexedDB when lightbox opens
  useEffect(() => {
    if (!activePhoto) {
      setActiveFullUrl(null);
      return;
    }
    setEditDraft(activePhoto.edit ? { ...activePhoto.edit } : { ...DEFAULT_LUMEN_EDIT });
    let cancelled = false;
    setActiveFullUrl(activePhoto.thumbDataUrl ?? null);
    void loadMediaDataUrl(activePhoto.id).then((url) => {
      if (!cancelled && url) setActiveFullUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [activePhoto]);

  // Render live Subject Cutout preview canvas
  useEffect(() => {
    if (drawer !== 'cutout' || !activeFullUrl || !cutoutCanvasRef.current) return;
    const canvas = cutoutCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      const maxW = 560;
      const scale = Math.min(1, maxW / Math.max(img.width, 1));
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const rx = (canvas.width * cutoutRadius) / 100;
      const ry = (canvas.height * cutoutRadius) / 100;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    };
    img.src = activeFullUrl;
  }, [activeFullUrl, cutoutRadius, drawer]);

  const navigateLightbox = useCallback(
    (delta: number) => {
      if (!activePhoto || visiblePhotos.length === 0) return;
      const idx = visiblePhotos.findIndex((p) => p.id === activePhoto.id);
      if (idx < 0) return;
      const next = visiblePhotos[(idx + delta + visiblePhotos.length) % visiblePhotos.length];
      setActivePhotoId(next.id);
    },
    [activePhoto, visiblePhotos]
  );

  // Lightbox keyboard navigation
  useEffect(() => {
    if (!activePhoto) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') setActivePhotoId(null);
      else if (e.key === 'ArrowLeft') navigateLightbox(-1);
      else if (e.key === 'ArrowRight') navigateLightbox(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePhoto, navigateLightbox]);

  const importFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: LumenPhotoMeta[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const res = await processImageFile(file, 1440);
        const id = `lum-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await saveMediaDataUrl(id, res.dataUrl);
        added.push({
          id,
          title: file.name.replace(/\.[^.]+$/, '') || 'Imported photo',
          caption: '',
          ocrText: '',
          tags: [res.dominantTone],
          albumIds: selectedAlbumId && !selectedAlbumId.startsWith('__') ? [selectedAlbumId] : [],
          people: [],
          favorite: false,
          hidden: tab === 'vault' && vaultUnlocked,
          width: res.width,
          height: res.height,
          sizeBytes: res.sizeBytes,
          dominantTone: res.dominantTone,
          createdAt: Date.now(),
          date: todayIsoDate(),
          mediaType: 'image',
          edit: { ...DEFAULT_LUMEN_EDIT },
          thumbDataUrl: res.thumbDataUrl,
        });
      } catch {
        onNotice(`Could not import ${file.name}.`);
      }
    }
    if (added.length > 0) {
      onUpdate({ ...data, photos: [...added, ...data.photos], seeded: true });
      onNotice(`Imported ${added.length} ${added.length === 1 ? 'photo' : 'photos'} locally.`);
    }
  };

  const updatePhoto = (id: string, patch: Partial<LumenPhotoMeta>) => {
    onUpdate({
      ...data,
      photos: data.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const deletePhoto = async (photo: LumenPhotoMeta) => {
    await deleteMediaDataUrl(photo.id);
    onUpdate({ ...data, photos: data.photos.filter((p) => p.id !== photo.id) });
    setActivePhotoId(null);
    onNotice(`Deleted “${photo.title}”.`);
  };

  const downloadCutoutPng = () => {
    if (!cutoutCanvasRef.current || !activePhoto) return;
    const url = cutoutCanvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePhoto.title.replace(/\s+/g, '-').toLowerCase()}-cutout.png`;
    a.click();
    onNotice('Downloaded transparent PNG cutout.');
  };

  const saveCutoutCopy = async () => {
    if (!cutoutCanvasRef.current || !activePhoto) return;
    const url = cutoutCanvasRef.current.toDataURL('image/png');
    const id = `lum-cut-${Date.now()}`;
    await saveMediaDataUrl(id, url);
    const copy: LumenPhotoMeta = {
      ...activePhoto,
      id,
      title: `${activePhoto.title} (Cutout)`,
      mediaType: 'cutout',
      createdAt: Date.now(),
      thumbDataUrl: url,
      tags: Array.from(new Set([...activePhoto.tags, 'cutout'])),
    };
    onUpdate({ ...data, photos: [copy, ...data.photos] });
    setActivePhotoId(id);
    setDrawer('none');
    onNotice('Saved subject cutout copy to Lumen.');
  };

  const peopleGroups = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of data.photos.filter((x) => !x.hidden)) {
      for (const f of p.people) {
        map.set(f.person, (map.get(f.person) ?? 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [data.photos]);

  const filterCss = (ed: LumenEditState): string =>
    `brightness(${ed.brightness}%) contrast(${ed.contrast}%) saturate(${ed.saturation}%) sepia(${Math.max(0, ed.warmth)}%) hue-rotate(${Math.min(0, ed.warmth)}deg)`;

  const handleSetVaultPin = async () => {
    if (pinDraft.length < 4) {
      setPinError('Enter at least 4 digits.');
      return;
    }
    if (pinDraft !== pinConfirm) {
      setPinError('PIN confirmation does not match.');
      return;
    }
    const hashed = await hashPin(pinDraft);
    onUpdate({ ...data, vaultPinHash: hashed });
    setVaultUnlocked(true);
    setPinDraft('');
    setPinConfirm('');
    setPinError(null);
    onNotice('Hidden Vault PIN configured (SHA-256 hashed locally).');
  };

  const handleUnlockVault = async () => {
    if (!data.vaultPinHash) return;
    const hashed = await hashPin(pinDraft);
    if (hashed === data.vaultPinHash) {
      setVaultUnlocked(true);
      setPinDraft('');
      setPinError(null);
    } else {
      setPinError('Incorrect PIN.');
    }
  };

  return (
    <div
      className="flex flex-col gap-4"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        void importFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void importFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'photos', label: 'Photos' },
              { id: 'search', label: 'Search' },
              { id: 'people', label: 'People' },
              { id: 'albums', label: 'Albums' },
              { id: 'vault', label: 'Vault' },
            ] as { id: LumenTab; label: string }[]
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="cursor-pointer whitespace-nowrap border px-3 py-1.5 font-mono text-xs font-semibold transition-colors"
                style={{
                  borderColor: active ? palette.primary : palette.line,
                  backgroundColor: active ? `${palette.primary}20` : palette.panel,
                  color: active ? palette.primary : palette.text,
                }}
              >
                {t.id === 'vault' && <Lock size={11} className="mr-1 inline" />}
                {t.label}
              </button>
            );
          })}
        </div>

        <TerminalButton palette={palette} variant="primary" onClick={() => fileRef.current?.click()}>
          <Upload size={13} />
          Import photos
        </TerminalButton>
      </div>

      {isDragging && (
        <div
          className="border-2 border-dashed p-6 text-center font-mono text-xs"
          style={{ borderColor: palette.primary, color: palette.primary, backgroundColor: `${palette.primary}12` }}
        >
          Drop images here to store privately in Lumen (IndexedDB)
        </div>
      )}

      {/* Curated Tone / Mood Filter Bar & Exhibition Toggle */}
      {tab === 'photos' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter gallery by tone or mood">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'cool', label: 'Cool' },
                { id: 'warm', label: 'Warm' },
                { id: 'bright', label: 'Bright' },
                { id: 'dark', label: 'Dark' },
                { id: 'favorites', label: 'Favorites' },
                { id: 'receipts', label: 'Receipts' },
              ] as const
            ).map((opt) => {
              const active = toneFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setToneFilter(opt.id)}
                  className="cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors oma-hover"
                  style={{
                    backgroundColor: active ? `${palette.primary}20` : 'transparent',
                    color: active ? palette.primary : palette.muted,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div
            className="inline-flex items-center border p-0.5"
            style={{ borderColor: palette.line, backgroundColor: `${palette.background}80` }}
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors"
              style={{
                backgroundColor: viewMode === 'grid' ? `${palette.primary}22` : 'transparent',
                color: viewMode === 'grid' ? palette.primary : palette.muted,
              }}
            >
              <LayoutGrid size={12} />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('exhibition')}
              aria-label="Exhibition view"
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors"
              style={{
                backgroundColor: viewMode === 'exhibition' ? `${palette.primary}22` : 'transparent',
                color: viewMode === 'exhibition' ? palette.primary : palette.muted,
              }}
            >
              <Square size={12} />
              Exhibition
            </button>
          </div>
        </div>
      )}

      {/* Search bar */}
      {tab === 'search' && (
        <TerminalCard title="Natural Language Search" appearance={appearance} palette={palette}>
          <div className="flex items-center gap-2">
            <Search size={15} style={{ color: palette.primary }} className="shrink-0" />
            <TerminalInput
              palette={palette}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Try "coffee receipt", "landscape cool", "Maya", or "favorites today"'
            />
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {['receipt', 'landscape', 'favorites', 'emerald', 'Maya', 'bauhaus'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setSearchQuery(chip)}
                className="cursor-pointer border px-2 py-0.5 oma-hover"
                style={{ borderColor: palette.line, color: palette.secondary }}
              >
                {chip}
              </button>
            ))}
          </div>
        </TerminalCard>
      )}

      {/* People filter */}
      {tab === 'people' && (
        <TerminalCard title="People & Face Tags" appearance={appearance} palette={palette}>
          {peopleGroups.length === 0 ? (
            <div className="text-xs" style={{ color: palette.muted }}>
              Open any photo and use the People drawer to tag faces.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedPerson(null)}
                className="cursor-pointer border px-3 py-1.5 font-mono text-xs"
                style={{
                  borderColor: !selectedPerson ? palette.primary : palette.line,
                  color: !selectedPerson ? palette.primary : palette.text,
                }}
              >
                All
              </button>
              {peopleGroups.map(([person, count]) => (
                <button
                  key={person}
                  type="button"
                  onClick={() => setSelectedPerson(person)}
                  className="inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-mono text-xs"
                  style={{
                    borderColor: selectedPerson === person ? palette.primary : palette.line,
                    color: selectedPerson === person ? palette.primary : palette.text,
                  }}
                >
                  <Users size={12} />
                  {person} · {count}
                </button>
              ))}
            </div>
          )}
        </TerminalCard>
      )}

      {/* Albums view */}
      {tab === 'albums' && (
        <TerminalCard title="Smart & Custom Albums" appearance={appearance} palette={palette}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: null, label: 'All Photos' },
              { id: '__favs', label: 'Favorites' },
              { id: '__receipts', label: 'Receipts & Text' },
              { id: '__cutouts', label: 'Cutouts' },
              ...data.albums.map((a) => ({ id: a.id, label: a.name })),
            ].map((alb) => {
              const active = selectedAlbumId === alb.id;
              return (
                <button
                  key={alb.id ?? 'all'}
                  type="button"
                  onClick={() => setSelectedAlbumId(alb.id)}
                  className="cursor-pointer border px-3 py-2 text-left font-mono text-xs transition-colors"
                  style={{
                    borderColor: active ? palette.primary : palette.line,
                    backgroundColor: active ? `${palette.primary}1F` : `${palette.background}66`,
                    color: active ? palette.primary : palette.text,
                  }}
                >
                  {alb.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <TerminalInput
              palette={palette}
              value={newAlbumName}
              onChange={(e) => setNewAlbumName(e.target.value)}
              placeholder="New album name..."
            />
            <TerminalButton
              palette={palette}
              onClick={() => {
                const name = newAlbumName.trim();
                if (!name) return;
                onUpdate({
                  ...data,
                  albums: [...data.albums, { id: `alb-${Date.now()}`, name, createdAt: Date.now() }],
                });
                setNewAlbumName('');
              }}
            >
              <Plus size={13} />
              Add
            </TerminalButton>
          </div>
        </TerminalCard>
      )}

      {/* Hidden Vault Lock Screen */}
      {tab === 'vault' && !vaultUnlocked ? (
        <TerminalCard title="Hidden Vault (Locked)" appearance={appearance} palette={palette}>
          <div className="mx-auto flex w-full max-w-xs flex-col gap-3 py-4 text-center">
            <Lock size={28} className="mx-auto" style={{ color: palette.primary }} />
            <div className="text-xs" style={{ color: palette.muted }}>
              {data.vaultPinHash
                ? 'Enter your local Vault PIN to view hidden photos.'
                : 'Set a 4+ digit PIN to protect your local Hidden Vault. Stored only as a SHA-256 hash.'}
            </div>
            <TerminalInput
              palette={palette}
              type="password"
              inputMode="numeric"
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="Enter PIN"
            />
            {!data.vaultPinHash && (
              <TerminalInput
                palette={palette}
                type="password"
                inputMode="numeric"
                value={pinConfirm}
                onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Confirm PIN"
              />
            )}
            {pinError && <div className="text-xs" style={{ color: '#F7768E' }}>{pinError}</div>}
            <TerminalButton
              palette={palette}
              variant="primary"
              onClick={data.vaultPinHash ? handleUnlockVault : handleSetVaultPin}
            >
              {data.vaultPinHash ? 'Unlock Vault' : 'Create Vault PIN'}
            </TerminalButton>
          </div>
        </TerminalCard>
      ) : (
        /* Photo Grid / Exhibition Wall */
        <div
          className={
            viewMode === 'exhibition' && tab === 'photos'
              ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4'
          }
        >
          {visiblePhotos.length === 0 ? (
            <div
              className="col-span-full flex flex-col items-center gap-3 border p-8 text-center text-xs"
              style={{ borderColor: palette.line, color: palette.muted, backgroundColor: palette.panel }}
            >
              <span>
                {tab === 'vault'
                  ? 'Vault is empty. Hide a photo from the lightbox viewer.'
                  : 'No photos match this tone or filter.'}
              </span>
              {tab === 'photos' && toneFilter !== 'all' && (
                <TerminalButton palette={palette} onClick={() => setToneFilter('all')}>
                  Show all photos
                </TerminalButton>
              )}
            </div>
          ) : viewMode === 'exhibition' && tab === 'photos' ? (
            visiblePhotos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActivePhotoId(p.id);
                  setDrawer('none');
                }}
                className="group flex cursor-pointer flex-col overflow-hidden border p-3 text-left transition-colors hover:border-[var(--shambo-primary)]"
                style={{ borderColor: palette.line, backgroundColor: palette.panel }}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border" style={{ borderColor: `${palette.line}99` }}>
                  {p.thumbDataUrl ? (
                    <img
                      src={p.thumbDataUrl}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      style={p.edit ? { filter: filterCss(p.edit) } : undefined}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs" style={{ color: palette.muted }}>
                      No preview
                    </div>
                  )}
                </div>
                <div className="flex items-start justify-between gap-2 pt-2.5">
                  <div className="min-w-0">
                    <div
                      className="truncate text-sm font-semibold leading-snug"
                      style={{ color: palette.text, fontFamily: "'Lora', Georgia, serif" }}
                    >
                      {p.title}
                    </div>
                    <div className="truncate pt-0.5 text-[11px] tabular-nums" style={{ color: palette.muted }}>
                      {p.date} · {p.dominantTone} · {p.width}×{p.height}
                    </div>
                  </div>
                  {p.favorite && <Heart size={13} className="mt-0.5 shrink-0 fill-rose-400 text-rose-400" />}
                </div>
              </button>
            ))
          ) : (
            visiblePhotos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActivePhotoId(p.id);
                  setDrawer('none');
                }}
                className="group relative aspect-[4/3] cursor-pointer overflow-hidden border text-left transition-colors hover:border-[var(--shambo-primary)]"
                style={{ borderColor: palette.line, backgroundColor: palette.panel }}
              >
                {p.thumbDataUrl ? (
                  <img
                    src={p.thumbDataUrl}
                    alt={p.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    style={p.edit ? { filter: filterCss(p.edit) } : undefined}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-mono text-[10px]" style={{ color: palette.muted }}>
                    No preview
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/80 to-transparent p-2 text-white">
                  <span className="truncate font-mono text-[10px] font-medium">{p.title}</span>
                  {p.favorite && <Heart size={11} className="shrink-0 fill-rose-400 text-rose-400" />}
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* ===== FROSTED GLASS LIGHTBOX ===== */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/92 text-white backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
        >
          {/* Top floating toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-black/60 px-4 py-2.5 backdrop-blur-xl">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{activePhoto.title}</div>
              <div className="font-mono text-[10px] text-white/60 tabular-nums">
                {activePhoto.date} · {activePhoto.width}×{activePhoto.height} · {activePhoto.dominantTone}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => updatePhoto(activePhoto.id, { favorite: !activePhoto.favorite })}
                className="cursor-pointer rounded-md p-2 hover:bg-white/10"
                title="Favorite"
              >
                <Heart size={16} className={activePhoto.favorite ? 'fill-rose-400 text-rose-400' : ''} />
              </button>
              <button
                type="button"
                onClick={() => {
                  updatePhoto(activePhoto.id, { hidden: !activePhoto.hidden });
                  onNotice(activePhoto.hidden ? 'Restored from Vault.' : 'Moved to Hidden Vault.');
                  setActivePhotoId(null);
                }}
                className="cursor-pointer rounded-md p-2 hover:bg-white/10"
                title={activePhoto.hidden ? 'Unhide from Vault' : 'Hide in Vault'}
              >
                {activePhoto.hidden ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'ocr' ? 'none' : 'ocr'))}
                className={`cursor-pointer rounded-md p-2 hover:bg-white/10 ${drawer === 'ocr' ? 'bg-white/15 text-sky-300' : ''}`}
                title="Text / OCR"
              >
                <Type size={16} />
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'people' ? 'none' : 'people'))}
                className={`cursor-pointer rounded-md p-2 hover:bg-white/10 ${drawer === 'people' ? 'bg-white/15 text-sky-300' : ''}`}
                title="People tags"
              >
                <Users size={16} />
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'edit' ? 'none' : 'edit'))}
                className={`cursor-pointer rounded-md p-2 hover:bg-white/10 ${drawer === 'edit' ? 'bg-white/15 text-sky-300' : ''}`}
                title="Edit photo"
              >
                <SlidersHorizontal size={16} />
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'cutout' ? 'none' : 'cutout'))}
                className={`cursor-pointer rounded-md p-2 hover:bg-white/10 ${drawer === 'cutout' ? 'bg-white/15 text-sky-300' : ''}`}
                title="Subject cutout"
              >
                <Scissors size={16} />
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'info' ? 'none' : 'info'))}
                className={`cursor-pointer rounded-md p-2 hover:bg-white/10 ${drawer === 'info' ? 'bg-white/15 text-sky-300' : ''}`}
                title="Info"
              >
                <Info size={16} />
              </button>
              <button
                type="button"
                onClick={() => void deletePhoto(activePhoto)}
                className="cursor-pointer rounded-md p-2 text-rose-300 hover:bg-white/10"
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => setActivePhotoId(null)}
                className="cursor-pointer rounded-md p-2 hover:bg-white/10"
                aria-label="Close viewer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Center canvas + optional side drawer */}
          <div className="relative flex min-h-0 flex-1 flex-col md:flex-row">
            <div className="relative flex min-h-0 flex-1 items-center justify-center p-4">
              {visiblePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => navigateLightbox(-1)}
                    className="absolute left-3 top-1/2 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-black/55 p-2.5 text-white backdrop-blur hover:bg-black/80"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateLightbox(1)}
                    className="absolute right-3 top-1/2 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-black/55 p-2.5 text-white backdrop-blur hover:bg-black/80"
                    aria-label="Next photo"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}

              {drawer === 'cutout' ? (
                <div className="flex flex-col items-center gap-3">
                  <div
                    className="border border-white/20 p-2"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #2a2a2a 25%, transparent 25%), linear-gradient(-45deg, #2a2a2a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2a2a2a 75%), linear-gradient(-45deg, transparent 75%, #2a2a2a 75%)',
                      backgroundSize: '16px 16px',
                      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                    }}
                  >
                    <canvas ref={cutoutCanvasRef} className="max-h-[60vh] max-w-full" />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-2">
                      Mask size
                      <input type="range" min={18} max={68} value={cutoutRadius} onChange={(e) => setCutoutRadius(Number(e.target.value))} />
                    </label>
                    <button type="button" onClick={downloadCutoutPng} className="cursor-pointer border border-white/30 bg-white/10 px-3 py-1.5 font-mono text-xs hover:bg-white/20">
                      <Download size={12} className="mr-1 inline" />PNG
                    </button>
                    <button type="button" onClick={() => void saveCutoutCopy()} className="cursor-pointer bg-sky-400 px-3 py-1.5 font-mono text-xs font-bold text-black">
                      Save copy
                    </button>
                  </div>
                </div>
              ) : activeFullUrl ? (
                <img
                  src={activeFullUrl}
                  alt={activePhoto.title}
                  className="max-h-[78vh] max-w-full object-contain transition-transform"
                  style={{
                    filter: filterCss(editDraft),
                    transform: `rotate(${editDraft.rotation}deg) scaleX(${editDraft.flipH ? -1 : 1}) scaleY(${editDraft.flipV ? -1 : 1})`,
                  }}
                />
              ) : null}
            </div>

            {drawer !== 'none' && drawer !== 'cutout' && (
              <div className="w-full overflow-y-auto border-t border-white/15 bg-black/80 p-4 text-xs md:w-80 md:border-l md:border-t-0">
                {drawer === 'info' && (
                  <div className="flex flex-col gap-3">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-white/60">Info & Caption</div>
                    <input
                      value={activePhoto.title}
                      onChange={(e) => updatePhoto(activePhoto.id, { title: e.target.value })}
                      className="border border-white/20 bg-white/5 px-2.5 py-1.5 text-white"
                    />
                    <textarea
                      rows={3}
                      value={activePhoto.caption}
                      onChange={(e) => updatePhoto(activePhoto.id, { caption: e.target.value })}
                      placeholder="Add caption or subtitle notes..."
                      className="border border-white/20 bg-white/5 p-2 text-white"
                    />
                    <div className="grid grid-cols-2 gap-1 font-mono text-[11px] text-white/70">
                      <span>Dimensions</span><span className="text-right">{activePhoto.width}×{activePhoto.height}</span>
                      <span>Size</span><span className="text-right">{Math.max(1, Math.round(activePhoto.sizeBytes / 1024))} KB</span>
                      <span>Tone</span><span className="text-right">{activePhoto.dominantTone}</span>
                      <span>Date</span><span className="text-right">{activePhoto.date}</span>
                    </div>
                  </div>
                )}

                {drawer === 'ocr' && (
                  <div className="flex flex-col gap-3">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-white/60">Text / OCR Note</div>
                    <textarea
                      rows={8}
                      value={activePhoto.ocrText}
                      onChange={(e) => updatePhoto(activePhoto.id, { ocrText: e.target.value })}
                      placeholder="Extracted or pasted text for local search & handoff..."
                      className="border border-white/20 bg-white/5 p-2.5 font-mono text-xs text-white"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(activePhoto.ocrText);
                          onNotice('Copied text to clipboard.');
                        }}
                        className="cursor-pointer border border-white/25 px-3 py-1.5 font-mono hover:bg-white/10"
                      >
                        <Copy size={12} className="mr-1 inline" />Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const item: SavedItem = {
                            id: `lum-ho-${Date.now()}`,
                            kind: ItemKind.SCAN,
                            title: activePhoto.title,
                            body: activePhoto.ocrText || activePhoto.caption || activePhoto.title,
                            category: 'Receipt',
                            workspaceId: '',
                            suggestion: 'From Lumen OCR',
                            dueOn: '',
                            createdAt: Date.now(),
                            tags: ['lumen', 'ocr'],
                            suggestedTags: [],
                            sourceItemId: '',
                          };
                          onSendToBigBrother(item);
                          setActivePhotoId(null);
                        }}
                        className="cursor-pointer bg-sky-400 px-3 py-1.5 font-mono font-bold text-black"
                      >
                        <Receipt size={12} className="mr-1 inline" />Send to Money
                      </button>
                    </div>
                  </div>
                )}

                {drawer === 'people' && (
                  <div className="flex flex-col gap-3">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-white/60">People in Photo</div>
                    <div className="flex gap-1.5">
                      <input
                        value={personDraft}
                        onChange={(e) => setPersonDraft(e.target.value)}
                        placeholder="Tag name..."
                        className="flex-1 border border-white/20 bg-white/5 px-2.5 py-1.5 text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = personDraft.trim();
                          if (!name) return;
                          updatePhoto(activePhoto.id, {
                            people: [...activePhoto.people, { id: `ft-${Date.now()}`, person: name, xPct: 50, yPct: 50 }],
                          });
                          setPersonDraft('');
                        }}
                        className="cursor-pointer bg-sky-400 px-3 py-1.5 font-mono font-bold text-black"
                      >
                        Tag
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activePhoto.people.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            updatePhoto(activePhoto.id, { people: activePhoto.people.filter((x) => x.id !== f.id) })
                          }
                          className="cursor-pointer border border-white/25 px-2 py-1 font-mono text-[11px] hover:bg-rose-500/30"
                        >
                          {f.person} ×
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {drawer === 'edit' && (
                  <div className="flex flex-col gap-3">
                    <div className="font-mono text-[11px] uppercase tracking-widest text-white/60">Adjust & Presets</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(Object.keys(PRESETS) as LumenEditState['preset'][]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setEditDraft({ ...editDraft, ...PRESETS[p], preset: p })}
                          className={`cursor-pointer border py-1 font-mono text-[10px] uppercase ${
                            editDraft.preset === p ? 'border-sky-400 bg-sky-400/20 text-sky-300' : 'border-white/20'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => setEditDraft({ ...editDraft, rotation: (editDraft.rotation + 90) % 360 })} className="cursor-pointer border border-white/20 p-2 hover:bg-white/10" title="Rotate 90°"><RotateCw size={14} /></button>
                      <button type="button" onClick={() => setEditDraft({ ...editDraft, flipH: !editDraft.flipH })} className="cursor-pointer border border-white/20 p-2 hover:bg-white/10" title="Flip H"><FlipHorizontal size={14} /></button>
                      <button type="button" onClick={() => setEditDraft({ ...editDraft, flipV: !editDraft.flipV })} className="cursor-pointer border border-white/20 p-2 hover:bg-white/10" title="Flip V"><FlipVertical size={14} /></button>
                    </div>
                    {[
                      { key: 'brightness' as const, label: 'Brightness', min: 50, max: 150 },
                      { key: 'contrast' as const, label: 'Contrast', min: 50, max: 150 },
                      { key: 'saturation' as const, label: 'Saturation', min: 0, max: 200 },
                      { key: 'warmth' as const, label: 'Warmth', min: -50, max: 50 },
                    ].map((s) => (
                      <label key={s.key} className="flex flex-col gap-1">
                        <div className="flex justify-between font-mono text-[10px] text-white/75">
                          <span>{s.label}</span><span>{editDraft[s.key]}</span>
                        </div>
                        <input
                          type="range"
                          min={s.min}
                          max={s.max}
                          value={editDraft[s.key]}
                          onChange={(e) => setEditDraft({ ...editDraft, [s.key]: Number(e.target.value) })}
                        />
                      </label>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditDraft({ ...DEFAULT_LUMEN_EDIT })}
                        className="cursor-pointer border border-white/25 px-3 py-1.5 font-mono"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updatePhoto(activePhoto.id, { edit: editDraft });
                          onNotice('Saved photo edits.');
                        }}
                        className="flex-1 cursor-pointer bg-sky-400 px-3 py-1.5 font-mono font-bold text-black"
                      >
                        Save edits
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
