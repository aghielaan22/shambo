import { LumenAlbum, LumenData, LumenEditState, LumenPhotoMeta } from '../types';
import { saveMediaDataUrl } from './mediaDb';
import { todayIsoDate } from './money';

export const DEFAULT_LUMEN_EDIT: LumenEditState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  vignette: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  preset: 'original',
  cropRatio: 'free',
};

export function createDefaultLumenData(): LumenData {
  return {
    photos: [],
    albums: [
      { id: 'alb-favs', name: 'Highlights', createdAt: Date.now() },
      { id: 'alb-receipts', name: 'Receipts & Docs', createdAt: Date.now() },
    ],
    vaultPinHash: null,
    seeded: false,
  };
}

// SHA-256 PIN hashing via Web Crypto API (fallback deterministic digest if unavailable)
export async function hashPin(pin: string): Promise<string> {
  const salted = `shambo-lumen-vault::${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(salted);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

// Natural-language descriptive search matcher for Lumen
export function matchLumenQuery(photo: LumenPhotoMeta, albums: LumenAlbum[], rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const stopWords = new Set(['a', 'an', 'the', 'of', 'with', 'and', 'or', 'in', 'on', 'show', 'me', 'find', 'photos', 'pictures']);
  const tokens = q.split(/\s+/).filter((t) => t.length > 0 && !stopWords.has(t));
  if (tokens.length === 0) return true;

  const albumNames = photo.albumIds
    .map((id) => albums.find((a) => a.id === id)?.name.toLowerCase() ?? '')
    .join(' ');
  const peopleNames = photo.people.map((p) => p.person.toLowerCase()).join(' ');
  const orient = photo.width > photo.height * 1.15 ? 'landscape wide' : photo.height > photo.width * 1.15 ? 'portrait vertical tall' : 'square';
  const today = todayIsoDate();
  const isToday = photo.date === today ? 'today recent new' : '';
  const fav = photo.favorite ? 'favorite favourite starred liked heart' : '';
  const typeWords = photo.mediaType === 'receipt' ? 'receipt bill invoice document scan text' : photo.mediaType;

  const haystack = [
    photo.title,
    photo.caption,
    photo.ocrText,
    photo.tags.join(' '),
    albumNames,
    peopleNames,
    photo.dominantTone,
    orient,
    isToday,
    fav,
    typeWords,
    photo.date,
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((tok) => haystack.includes(tok));
}

// Generate sleek local procedural sample gallery assets (zero external URLs)
export async function generateSeedLumenPhotos(): Promise<LumenPhotoMeta[]> {
  const today = todayIsoDate();
  const specs: Array<{
    id: string;
    title: string;
    caption: string;
    ocrText: string;
    tags: string[];
    people: string[];
    dominantTone: string;
    mediaType: LumenPhotoMeta['mediaType'];
    favorite: boolean;
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  }> = [
    {
      id: 'lum-seed-dusk',
      title: 'Evening Ridge',
      caption: 'Layered alpine horizon at dusk',
      ocrText: '',
      tags: ['landscape', 'mountain', 'dusk', 'calm'],
      people: [],
      dominantTone: 'cool',
      mediaType: 'image',
      favorite: true,
      draw: (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#101628');
        g.addColorStop(0.52, '#2d3b63');
        g.addColorStop(1, '#e89b8e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // Moon
        ctx.fillStyle = 'rgba(248, 240, 224, 0.9)';
        ctx.beginPath();
        ctx.arc(w * 0.72, h * 0.24, 42, 0, Math.PI * 2);
        ctx.fill();
        // Ridges
        const layers = [
          { y: 0.56, amp: 58, col: '#28314f' },
          { y: 0.68, amp: 44, col: '#1c233a' },
          { y: 0.8, amp: 32, col: '#111626' },
        ];
        layers.forEach((l, idx) => {
          ctx.fillStyle = l.col;
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 24) {
            const yy = h * l.y + Math.sin(x * 0.008 + idx * 1.9) * l.amp + Math.cos(x * 0.02 + idx) * 18;
            ctx.lineTo(x, yy);
          }
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
        });
      },
    },
    {
      id: 'lum-seed-coffee',
      title: 'Kopi Receipt · Bangsar',
      caption: 'Morning coffee & toast receipt scan',
      ocrText: `KOPI & TOAST KL\nDate: ${today}\nFlat White  RM 12.00\nKaya Toast  RM 6.50\nGrand Total: RM 18.50\nJalan Telawi 3, Bangsar`,
      tags: ['receipt', 'coffee', 'document', 'kl'],
      people: ['Maya'],
      dominantTone: 'bright',
      mediaType: 'receipt',
      favorite: false,
      draw: (ctx, w, h) => {
        ctx.fillStyle = '#e7e4dc';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#fffdf8';
        ctx.shadowColor = 'rgba(0,0,0,0.12)';
        ctx.shadowBlur = 24;
        ctx.fillRect(w * 0.2, h * 0.08, w * 0.6, h * 0.84);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#222222';
        ctx.font = 'bold 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('KOPI & TOAST KL', w * 0.5, h * 0.2);
        ctx.font = '18px monospace';
        ctx.fillStyle = '#555555';
        ctx.fillText(`DATE: ${today}`, w * 0.5, h * 0.27);
        ctx.fillStyle = '#999999';
        ctx.fillRect(w * 0.26, h * 0.32, w * 0.48, 2);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#222222';
        ctx.font = '20px monospace';
        ctx.fillText('Flat White', w * 0.27, h * 0.42);
        ctx.fillText('Kaya Toast', w * 0.27, h * 0.5);
        ctx.textAlign = 'right';
        ctx.fillText('RM 12.00', w * 0.73, h * 0.42);
        ctx.fillText('RM  6.50', w * 0.73, h * 0.5);
        ctx.fillStyle = '#999999';
        ctx.fillRect(w * 0.26, h * 0.58, w * 0.48, 2);
        ctx.font = 'bold 22px monospace';
        ctx.fillStyle = '#111111';
        ctx.textAlign = 'left';
        ctx.fillText('TOTAL', w * 0.27, h * 0.67);
        ctx.textAlign = 'right';
        ctx.fillText('RM 18.50', w * 0.73, h * 0.67);
        ctx.textAlign = 'center';
        ctx.font = '15px monospace';
        ctx.fillStyle = '#666666';
        ctx.fillText('JALAN TELAWI 3, BANGSAR', w * 0.5, h * 0.8);
      },
    },
    {
      id: 'lum-seed-bauhaus',
      title: 'Studio Poster Study',
      caption: 'Geometric Bauhaus color composition',
      ocrText: 'FORM 04 · 2026',
      tags: ['design', 'art', 'bauhaus', 'poster'],
      people: ['Daniel'],
      dominantTone: 'amber',
      mediaType: 'image',
      favorite: true,
      draw: (ctx, w, h) => {
        ctx.fillStyle = '#f2ede1';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1d1f21';
        ctx.fillRect(w * 0.08, h * 0.1, w * 0.36, h * 0.8);
        ctx.fillStyle = '#d9534f';
        ctx.beginPath();
        ctx.arc(w * 0.66, h * 0.36, h * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eab308';
        ctx.fillRect(w * 0.48, h * 0.62, w * 0.42, h * 0.28);
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.moveTo(w * 0.18, h * 0.82);
        ctx.lineTo(w * 0.44, h * 0.35);
        ctx.lineTo(w * 0.44, h * 0.82);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      id: 'lum-seed-jade',
      title: 'Osaka Moss Garden',
      caption: 'Emerald minimalist gradient study',
      ocrText: '',
      tags: ['nature', 'green', 'minimal', 'calm'],
      people: ['Maya', 'Daniel'],
      dominantTone: 'emerald',
      mediaType: 'image',
      favorite: false,
      draw: (ctx, w, h) => {
        const g = ctx.createRadialGradient(w * 0.35, h * 0.3, 40, w * 0.5, h * 0.5, w * 0.72);
        g.addColorStop(0, '#9fe6c3');
        g.addColorStop(0.45, '#2b6a50');
        g.addColorStop(1, '#0d1814');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        for (let r = 80; r <= 340; r += 48) {
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.58, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      },
    },
  ];

  const metas: LumenPhotoMeta[] = [];
  for (const s of specs) {
    const w = 800;
    const h = 600;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) s.draw(ctx, w, h);
    const dataUrl = c.toDataURL('image/jpeg', 0.86);

    const tc = document.createElement('canvas');
    tc.width = 320;
    tc.height = 240;
    const tctx = tc.getContext('2d');
    if (tctx) tctx.drawImage(c, 0, 0, 320, 240);
    const thumbDataUrl = tc.toDataURL('image/jpeg', 0.72);

    await saveMediaDataUrl(s.id, dataUrl);

    metas.push({
      id: s.id,
      title: s.title,
      caption: s.caption,
      ocrText: s.ocrText,
      tags: s.tags,
      albumIds: s.favorite ? ['alb-favs'] : s.mediaType === 'receipt' ? ['alb-receipts'] : [],
      people: s.people.map((person, i) => ({
        id: `ft-${s.id}-${i}`,
        person,
        xPct: 35 + i * 28,
        yPct: 45,
      })),
      favorite: s.favorite,
      hidden: false,
      width: w,
      height: h,
      sizeBytes: Math.round(dataUrl.length * 0.75),
      dominantTone: s.dominantTone,
      createdAt: Date.now() - metas.length * 3600_000,
      date: today,
      mediaType: s.mediaType,
      edit: { ...DEFAULT_LUMEN_EDIT },
      thumbDataUrl,
    });
  }
  return metas;
}
