// Lightweight IndexedDB media store for Lumen photos so localStorage never exceeds quota.

const DB_NAME = 'shambo_lumen_media_v1';
const STORE_NAME = 'photos';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

export async function saveMediaDataUrl(id: string, dataUrl: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if private browsing blocks IndexedDB
  }
}

export async function loadMediaDataUrl(id: string): Promise<string | null> {
  try {
    const db = await openDb();
    const res = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function deleteMediaDataUrl(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore delete failures
  }
}

export interface CompressedImageResult {
  dataUrl: string;
  thumbDataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  dominantTone: string;
}

export function classifyDominantTone(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const sat = max === 0 ? 0 : (max - min) / max;

  if (lum < 0.22) return 'dark';
  if (lum > 0.8 && sat < 0.22) return 'bright';
  if (sat < 0.14) return 'monochrome';
  if (r >= g && r >= b) {
    if (g > b * 1.25 && g > r * 0.65) return 'amber';
    return 'warm';
  }
  if (g >= r && g >= b) return 'emerald';
  if (b >= r && b >= g) {
    if (r > g * 1.15) return 'violet';
    return 'cool';
  }
  return 'balanced';
}

export async function processImageFile(file: File, maxDim = 1440): Promise<CompressedImageResult> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image'));
    el.src = rawUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);

  // Thumbnail for crisp fast grid & backup safety
  const thumbScale = Math.min(1, 320 / Math.max(width, height, 1));
  const tw = Math.max(1, Math.round(width * thumbScale));
  const th = Math.max(1, Math.round(height * thumbScale));
  const tCanvas = document.createElement('canvas');
  tCanvas.width = tw;
  tCanvas.height = th;
  const tCtx = tCanvas.getContext('2d');
  let dominantTone = 'balanced';
  let thumbDataUrl = dataUrl;
  if (tCtx) {
    tCtx.drawImage(canvas, 0, 0, tw, th);
    thumbDataUrl = tCanvas.toDataURL('image/jpeg', 0.72);
    try {
      const sample = tCtx.getImageData(0, 0, tw, th).data;
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let i = 0; i < sample.length; i += 16) {
        r += sample[i];
        g += sample[i + 1];
        b += sample[i + 2];
        count += 1;
      }
      if (count > 0) dominantTone = classifyDominantTone(r / count, g / count, b / count);
    } catch {
      dominantTone = 'balanced';
    }
  }

  return {
    dataUrl,
    thumbDataUrl,
    width: img.width,
    height: img.height,
    sizeBytes: file.size || Math.round(dataUrl.length * 0.75),
    dominantTone,
  };
}

export async function compressWallpaperDataUrl(file: File, maxDim = 1600): Promise<string> {
  const res = await processImageFile(file, maxDim);
  return res.dataUrl;
}
