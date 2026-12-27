import React, { useMemo, useState } from 'react';
import { Camera, Image as ImageIcon, Library, Lock, QrCode, Receipt, Search, Users } from 'lucide-react';
import { Appearance, ItemKind, LumenData, LumenPhotoMeta, SavedItem, TerminalPalette } from '../../types';
import { DEFAULT_LUMEN_EDIT } from '../../lib/lumenData';
import { processImageFile, saveMediaDataUrl } from '../../lib/mediaDb';
import { todayIsoDate } from '../../lib/money';
import { TerminalButton, TerminalCard } from '../TerminalCard';
import { BigBrotherScreen } from './BigBrotherScreen';
import { LumenScreen } from './LumenScreen';

export type UnifiedCaptureTab = 'photos' | 'capture' | 'scan' | 'search' | 'people' | 'albums' | 'library' | 'vault';

interface BigBrotherLumenScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  initialTab?: UnifiedCaptureTab;
  initialQuery?: string;
  lumen: LumenData;
  items: SavedItem[];
  activeWorkspaceId: string;
  onUpdateLumen: (next: LumenData) => void;
  onSaveItem: (item: SavedItem) => void;
  onOpenItem: (id: string) => void;
  onLogReceipt: (item: SavedItem) => void;
  onNotice: (msg: string) => void;
}

export const BigBrotherLumenScreen: React.FC<BigBrotherLumenScreenProps> = ({
  appearance,
  palette,
  initialTab = 'photos',
  initialQuery = '',
  lumen,
  items,
  activeWorkspaceId,
  onUpdateLumen,
  onSaveItem,
  onOpenItem,
  onLogReceipt,
  onNotice,
}) => {
  const [tab, setTab] = useState<UnifiedCaptureTab>(initialTab);

  const captureItemsCount = useMemo(
    () => items.filter((it) => it.kind === ItemKind.PHOTO || it.kind === ItemKind.SCAN).length,
    [items]
  );
  const photoCount = useMemo(() => lumen.photos.filter((p) => !p.hidden).length, [lumen.photos]);

  const isLumenView = tab === 'photos' || tab === 'search' || tab === 'people' || tab === 'albums' || tab === 'vault';

  // When a capture is saved in Big Brother with an attached image, mirror it safely into Lumen's IndexedDB gallery!
  const handleUnifiedSaveCapture = async (saved: SavedItem) => {
    onSaveItem(saved);
    if (!saved.imageDataUrl) return;
    try {
      const res = await fetch(saved.imageDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `${saved.title || 'capture'}.jpg`, { type: blob.type || 'image/jpeg' });
      const processed = await processImageFile(file, 1440);
      const id = `lum-cap-${Date.now()}`;
      await saveMediaDataUrl(id, processed.dataUrl);
      const meta: LumenPhotoMeta = {
        id,
        title: saved.title,
        caption: saved.suggestion || saved.category,
        ocrText: saved.body,
        tags: Array.from(new Set([...saved.tags, 'capture', saved.category.toLowerCase()])),
        albumIds: saved.category === 'Receipt' ? ['alb-receipts'] : [],
        people: [],
        favorite: false,
        hidden: false,
        width: processed.width,
        height: processed.height,
        sizeBytes: processed.sizeBytes,
        dominantTone: processed.dominantTone,
        createdAt: saved.createdAt,
        date: todayIsoDate(),
        mediaType: saved.category === 'Receipt' ? 'receipt' : 'image',
        edit: { ...DEFAULT_LUMEN_EDIT },
        thumbDataUrl: processed.thumbDataUrl,
      };
      onUpdateLumen({ ...lumen, photos: [meta, ...lumen.photos], seeded: true });
      onNotice(`Saved “${saved.title}” to both Library & Lumen Gallery.`);
    } catch {
      // Capture is already saved safely in workspaces.items
    }
  };

  const tabs: { id: UnifiedCaptureTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 'photos', label: 'Photos', icon: ImageIcon },
    { id: 'capture', label: 'Capture', icon: Camera },
    { id: 'scan', label: 'Scan', icon: QrCode },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'people', label: 'People', icon: Users },
    { id: 'albums', label: 'Albums', icon: Library },
    { id: 'library', label: 'Handoffs', icon: Receipt },
    { id: 'vault', label: 'Vault', icon: Lock },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Unified header & tabs */}
      <TerminalCard
        title={`Big Brother × Lumen · ${photoCount} photos · ${captureItemsCount} captures`}
        appearance={appearance}
        palette={palette}
      >
        <div className="flex flex-wrap gap-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors oma-hover"
                style={{
                  borderColor: active ? palette.primary : palette.line,
                  backgroundColor: active ? `${palette.primary}20` : palette.background,
                  color: active ? palette.primary : palette.text,
                }}
              >
                <Icon size={12} />
                {t.label}
              </button>
            );
          })}
        </div>
      </TerminalCard>

      {isLumenView ? (
        <LumenScreen
          key={tab}
          appearance={appearance}
          palette={palette}
          data={lumen}
          initialTab={tab}
          onUpdate={onUpdateLumen}
          onSendToBigBrother={(item) => {
            onSaveItem(item);
            onLogReceipt(item);
          }}
          onNotice={onNotice}
        />
      ) : (
        <BigBrotherScreen
          appearance={appearance}
          palette={palette}
          section={tab === 'scan' ? 'scan' : tab === 'library' ? 'library' : ''}
          initialQuery={initialQuery}
          scanResults={[]}
          items={items}
          activeWorkspaceId={activeWorkspaceId}
          onChangeSection={(sec) => setTab(sec === 'scan' ? 'scan' : sec === 'library' ? 'library' : 'capture')}
          onSaveItem={(it) => void handleUnifiedSaveCapture(it)}
          onOpenItem={onOpenItem}
          onLogReceipt={onLogReceipt}
          onNotice={onNotice}
        />
      )}

      {/* Quick cross-link strip for receipt OCR */}
      {tab === 'search' && captureItemsCount > 0 && (
        <div className="flex items-center justify-between border px-3.5 py-2 font-mono text-[11px]" style={{ borderColor: palette.line, backgroundColor: palette.panel, color: palette.muted }}>
          <span>{captureItemsCount} Big Brother scans & receipts saved in Handoffs</span>
          <TerminalButton palette={palette} onClick={() => setTab('library')}>
            Open Handoffs
          </TerminalButton>
        </div>
      )}
    </div>
  );
};
