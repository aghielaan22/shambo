import React, { useMemo, useState } from 'react';
import { Calendar, Copy, ExternalLink, MapPin, Receipt, Search, Upload } from 'lucide-react';
import { Appearance, ItemKind, SavedItem, TerminalPalette } from '../../types';
import { buildCalendarIcsUrl, suggestHandoff, webAddress } from '../../lib/handoff';
import { formatRm, parseReceiptDraft } from '../../lib/money';
import { TerminalButton, TerminalCard, TerminalInput } from '../TerminalCard';

interface BigBrotherScreenProps {
  appearance: Appearance;
  palette: TerminalPalette;
  section: '' | 'scan' | 'library';
  initialQuery: string;
  scanResults: string[];
  items: SavedItem[];
  activeWorkspaceId: string;
  onChangeSection: (section: '' | 'scan' | 'library') => void;
  onSaveItem: (item: SavedItem) => void;
  onOpenItem: (id: string) => void;
  onLogReceipt: (item: SavedItem) => void;
  onNotice: (msg: string) => void;
}

export const BigBrotherScreen: React.FC<BigBrotherScreenProps> = ({
  appearance,
  palette,
  section,
  initialQuery,
  items,
  activeWorkspaceId,
  onChangeSection,
  onSaveItem,
  onOpenItem,
  onLogReceipt,
  onNotice,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [scanInput, setScanInput] = useState('');
  const [showHandoff, setShowHandoff] = useState(false);

  const captures = useMemo(
    () =>
      items.filter((it) => {
        if (it.kind !== ItemKind.PHOTO && it.kind !== ItemKind.SCAN) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          it.title.toLowerCase().includes(q) ||
          it.body.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q) ||
          it.tags.some((t) => t.toLowerCase().includes(q))
        );
      }),
    [items, query]
  );

  const handoff = useMemo(() => suggestHandoff(text, title), [text, title]);
  const receipt = useMemo(() => parseReceiptDraft(text), [text]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const savePhotoCapture = () => {
    const cleanTitle = title.trim() || 'Captured photo';
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const saved: SavedItem = {
      id: `cap-${Date.now()}`,
      kind: ItemKind.PHOTO,
      title: cleanTitle,
      body: text.trim(),
      category: receipt.sen ? 'Receipt' : 'Photo',
      workspaceId: activeWorkspaceId,
      suggestion: receipt.sen ? `Detected ${formatRm(receipt.sen)}` : handoff.date ? `Date: ${handoff.date}` : '',
      dueOn: '',
      createdAt: Date.now(),
      tags,
      suggestedTags: [],
      sourceItemId: '',
      imageDataUrl: imageDataUrl || undefined,
    };
    onSaveItem(saved);
    onNotice(`Saved “${saved.title}” to Capture library.`);
    setTitle('');
    setText('');
    setTagsText('');
    setImageDataUrl('');
    setShowHandoff(false);
  };

  const saveScanCapture = () => {
    const raw = scanInput.trim();
    if (!raw) return;
    const link = webAddress(raw);
    const scanTitle = link ? new URL(link).hostname : raw.split('\n')[0].slice(0, 60);
    const saved: SavedItem = {
      id: `scan-${Date.now()}`,
      kind: ItemKind.SCAN,
      title: scanTitle,
      body: raw,
      category: link ? 'Link scan' : 'Barcode',
      workspaceId: activeWorkspaceId,
      suggestion: '',
      dueOn: '',
      createdAt: Date.now(),
      tags: ['scan'],
      suggestedTags: [],
      sourceItemId: '',
    };
    onSaveItem(saved);
    setScanInput('');
    onNotice(`Saved scan “${saved.title}”.`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: '', label: 'Photo' },
            { id: 'scan', label: 'Scan' },
            { id: 'library', label: 'Library' },
          ] as const
        ).map((tab) => (
          <TerminalButton
            key={tab.id}
            palette={palette}
            variant={section === tab.id ? 'primary' : 'outline'}
            onClick={() => onChangeSection(tab.id)}
          >
            {tab.label}
          </TerminalButton>
        ))}
      </div>

      {section === 'library' ? (
        <TerminalCard title={`Capture library · ${captures.length}`} appearance={appearance} palette={palette}>
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-60"
              style={{ color: palette.primary }}
            />
            <TerminalInput
              palette={palette}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search captures by title, tag, or text…"
              className="pl-9"
            />
          </div>
          {captures.length === 0 ? (
            <div className="py-6 text-sm" style={{ color: palette.muted }}>
              {query.trim() ? 'No captures match that search.' : 'Your photos and scans will appear here.'}
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {captures.map((cap) => (
                <div
                  key={cap.id}
                  style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                  className="flex flex-col justify-between gap-2 rounded-xl border p-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenItem(cap.id)}
                    className="flex cursor-pointer flex-col items-start gap-1 text-left"
                  >
                    {cap.imageDataUrl && (
                      <img
                        src={cap.imageDataUrl}
                        alt={cap.title}
                        className="mb-1 h-28 w-full rounded-lg object-cover"
                      />
                    )}
                    <div className="text-sm font-semibold" style={{ color: palette.primary }}>
                      {cap.title}
                    </div>
                    <div className="text-xs" style={{ color: palette.muted }}>
                      {cap.category}
                      {cap.tags.length ? ` · ${cap.tags.join(', ')}` : ''}
                    </div>
                    {cap.body && (
                      <div className="line-clamp-2 text-xs opacity-80" style={{ color: palette.text }}>
                        {cap.body}
                      </div>
                    )}
                  </button>
                  {cap.body && (
                    <div className="flex justify-end">
                      <TerminalButton palette={palette} variant="ghost" onClick={() => onLogReceipt(cap)}>
                        <Receipt size={13} />
                        Log in Money
                      </TerminalButton>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TerminalCard>
      ) : section === 'scan' ? (
        <TerminalCard title="QR & barcode review" appearance={appearance} palette={palette}>
          <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
            Paste or enter scanned QR/barcode text to review links, copy values, or save it to your workspace.
          </p>
          <textarea
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            rows={4}
            placeholder="Paste scanned URL, product code, or text…"
            style={{
              backgroundColor: `${palette.background}B0`,
              color: palette.text,
              borderColor: palette.line,
            }}
            className="w-full rounded-lg border p-3 text-sm outline-none focus:border-[var(--shambo-primary)]"
          />
          <div className="flex flex-wrap gap-2">
            <TerminalButton palette={palette} variant="primary" disabled={!scanInput.trim()} onClick={saveScanCapture}>
              Save scan
            </TerminalButton>
            <TerminalButton
              palette={palette}
              disabled={!scanInput.trim()}
              onClick={() => {
                navigator.clipboard?.writeText(scanInput);
                onNotice('Copied scan text.');
              }}
            >
              <Copy size={14} />
              Copy
            </TerminalButton>
            {webAddress(scanInput) && (
              <a
                href={webAddress(scanInput)!}
                target="_blank"
                rel="noreferrer"
                style={{ borderColor: palette.line, color: palette.secondary }}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-4 text-xs font-semibold"
              >
                <ExternalLink size={14} />
                Open link
              </a>
            )}
          </div>
        </TerminalCard>
      ) : (
        <TerminalCard title="Photo & text capture" appearance={appearance} palette={palette}>
          <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>
            Import an image and attach receipt text, event notes, or tags. Use Handoff to parse dates, times, locations, and RM totals.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <label
              style={{ borderColor: palette.line, color: palette.primary }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border px-4 text-xs font-semibold hover:brightness-110"
            >
              <Upload size={14} />
              Choose image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
            {imageDataUrl && (
              <span className="text-xs" style={{ color: palette.secondary }}>
                Image attached
              </span>
            )}
          </div>
          {imageDataUrl && (
            <img
              src={imageDataUrl}
              alt="Capture preview"
              className="max-h-56 w-full rounded-xl border object-cover"
              style={{ borderColor: palette.line }}
            />
          )}
          <TerminalInput
            palette={palette}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Capture title (e.g. Coffee receipt, Meetup poster)"
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder={`Paste or type text from image…\nExample:\nTeam Sync\nDate: 2026-12-28\nTime: 14:30\nVenue: Jalan Telawi 3, Bangsar\nGrand Total: RM 18.50`}
            style={{
              backgroundColor: `${palette.background}B0`,
              color: palette.text,
              borderColor: palette.line,
            }}
            className="w-full rounded-lg border p-3 text-sm outline-none focus:border-[var(--shambo-primary)]"
          />
          <TerminalInput
            palette={palette}
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Tags (comma-separated, e.g. receipt, work)"
          />
          <div className="flex flex-wrap gap-2">
            <TerminalButton
              palette={palette}
              variant="primary"
              disabled={!title.trim() && !text.trim() && !imageDataUrl}
              onClick={savePhotoCapture}
            >
              Save capture
            </TerminalButton>
            <TerminalButton
              palette={palette}
              disabled={!text.trim()}
              onClick={() => setShowHandoff((v) => !v)}
            >
              {showHandoff ? 'Hide Handoff' : 'Open Handoff'}
            </TerminalButton>
          </div>

          {showHandoff && text.trim() && (
            <div
              style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
              className="mt-1 flex flex-col gap-3 rounded-xl border p-4"
            >
              <div className="text-xs font-semibold" style={{ color: palette.primary }}>
                Handoff draft
              </div>
              <div className="grid gap-1.5 text-xs">
                <div>
                  <span style={{ color: palette.muted }}>Title: </span>
                  <span style={{ color: palette.text }}>{handoff.title || '—'}</span>
                </div>
                {handoff.date && (
                  <div>
                    <span style={{ color: palette.muted }}>Date: </span>
                    <span className="tabular-nums" style={{ color: palette.text }}>{handoff.date}</span>
                  </div>
                )}
                {handoff.time && (
                  <div>
                    <span style={{ color: palette.muted }}>Time: </span>
                    <span className="tabular-nums" style={{ color: palette.text }}>{handoff.time}</span>
                  </div>
                )}
                {handoff.location && (
                  <div>
                    <span style={{ color: palette.muted }}>Location: </span>
                    <span style={{ color: palette.text }}>{handoff.location}</span>
                  </div>
                )}
                {receipt.sen && (
                  <div>
                    <span style={{ color: palette.muted }}>Detected total: </span>
                    <span className="font-semibold tabular-nums" style={{ color: palette.primary }}>
                      {formatRm(receipt.sen)}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {handoff.date && (
                  <a
                    href={buildCalendarIcsUrl(handoff.title, handoff.date, handoff.time, handoff.location)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ borderColor: palette.line, color: palette.text }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
                  >
                    <Calendar size={13} />
                    Draft calendar event
                  </a>
                )}
                {handoff.location && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(handoff.location)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ borderColor: palette.line, color: palette.text }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold"
                  >
                    <MapPin size={13} />
                    Open in Maps
                  </a>
                )}
                {receipt.sen && (
                  <TerminalButton
                    palette={palette}
                    variant="primary"
                    onClick={() => {
                      const temp: SavedItem = {
                        id: `cap-${Date.now()}`,
                        kind: ItemKind.PHOTO,
                        title: title.trim() || handoff.title || 'Receipt',
                        body: text.trim(),
                        category: 'Receipt',
                        workspaceId: activeWorkspaceId,
                        suggestion: '',
                        dueOn: '',
                        createdAt: Date.now(),
                        tags: ['receipt'],
                        suggestedTags: [],
                        sourceItemId: '',
                        imageDataUrl: imageDataUrl || undefined,
                      };
                      onSaveItem(temp);
                      onLogReceipt(temp);
                    }}
                  >
                    <Receipt size={13} />
                    Log receipt in Money
                  </TerminalButton>
                )}
              </div>
            </div>
          )}
        </TerminalCard>
      )}
    </div>
  );
};
