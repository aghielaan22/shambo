// Client-side AES-256-GCM encrypted backup & portable sync bundle helper (Web Crypto API)
// Zero server secrets — passphrase never leaves the device.

export interface EncryptedEnvelope {
  format: 'shambo-encrypted-v1';
  cipher: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltB64: string;
  ivB64: string;
  dataB64: string;
  checksum: string;
  createdAt: string;
}

const PBKDF2_ITERATIONS = 150_000;

function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function deriveKey(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isEncryptedEnvelope(obj: unknown): obj is EncryptedEnvelope {
  if (!obj || typeof obj !== 'object') return false;
  const o = obj as Partial<EncryptedEnvelope>;
  return o.format === 'shambo-encrypted-v1' && typeof o.saltB64 === 'string' && typeof o.ivB64 === 'string' && typeof o.dataB64 === 'string';
}

export async function encryptPayload(payload: unknown, passphrase: string): Promise<EncryptedEnvelope> {
  if (!crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context.');
  }
  if (passphrase.trim().length < 4) {
    throw new Error('Use a passphrase of at least 4 characters.');
  }
  const plaintext = JSON.stringify(payload);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    new TextEncoder().encode(plaintext)
  );
  const checksum = (await sha256Hex(plaintext)).slice(0, 12);
  return {
    format: 'shambo-encrypted-v1',
    cipher: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    saltB64: bytesToB64(salt),
    ivB64: bytesToB64(iv),
    dataB64: bytesToB64(new Uint8Array(cipherBuf)),
    checksum,
    createdAt: new Date().toISOString(),
  };
}

export async function decryptPayload<T = unknown>(envelope: EncryptedEnvelope, passphrase: string): Promise<T> {
  if (!crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context.');
  }
  const salt = b64ToBytes(envelope.saltB64);
  const iv = b64ToBytes(envelope.ivB64);
  const data = b64ToBytes(envelope.dataB64);
  const key = await deriveKey(passphrase, salt, envelope.iterations || PBKDF2_ITERATIONS);
  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv) },
      key,
      toArrayBuffer(data)
    );
  } catch {
    throw new Error('Incorrect passphrase or corrupted encrypted backup.');
  }
  const plaintext = new TextDecoder().decode(plainBuf);
  const checksum = (await sha256Hex(plaintext)).slice(0, 12);
  if (envelope.checksum && checksum !== envelope.checksum) {
    throw new Error('Integrity checksum mismatch.');
  }
  return JSON.parse(plaintext) as T;
}

export function downloadEncryptedFile(envelope: EncryptedEnvelope, filenameDate: string): void {
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shambo-vault-${filenameDate}.shambo.enc`;
  a.click();
  URL.revokeObjectURL(url);
}
