import React, { useEffect, useRef } from 'react';
import { Appearance, BackdropStyle, TerminalPalette } from '../types';
import { findArtWallpaper } from '../lib/artWallpapers';
import { hexToRgba } from '../lib/theme';

interface BackdropCanvasProps {
  appearance: Appearance;
  palette: TerminalPalette;
}

function seedFromHex(hex: string): number {
  let h = 2166136261;
  for (let i = 0; i < hex.length; i++) {
    h ^= hex.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function renderBackdropToCanvas(
  canvas: HTMLCanvasElement,
  backdrop: BackdropStyle,
  palette: TerminalPalette,
  w = 960,
  h = 720
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = w;
  canvas.height = h;

  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, w, h);

  if (backdrop === BackdropStyle.SOLID) return;

  const glow = (x: number, y: number, radius: number, color: string, strength: number) => {
    const grad = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * radius);
    grad.addColorStop(0, hexToRgba(color, strength));
    grad.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  };

  const ribbon = (color: string, x: number, y: number, width: number, opacity: number) => {
    ctx.save();
    ctx.translate(x * w, y * h);
    ctx.rotate((-32 * Math.PI) / 180);
    const stripe = width * w;
    const top = -2 * h;
    const height = 4 * h;
    const grad = ctx.createLinearGradient(0, 0, stripe, 0);
    grad.addColorStop(0, hexToRgba(color, 0));
    grad.addColorStop(0.58, hexToRgba(color, opacity * 0.2));
    grad.addColorStop(0.82, hexToRgba(color, opacity));
    grad.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, stripe, height);

    ctx.strokeStyle = hexToRgba(color, opacity * 0.67);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(stripe * 0.83, top);
    ctx.lineTo(stripe * 0.83, top + height);
    ctx.stroke();
    ctx.restore();
  };

  if (backdrop === BackdropStyle.THEME_MATCH) {
    // Deterministic Omarchy rice wallpaper tailored uniquely to each theme palette
    const seed = seedFromHex(palette.primary + palette.background + palette.secondary);
    const shiftX = ((seed % 30) - 15) / 100;
    const shiftY = (((seed >> 4) % 24) - 12) / 100;

    glow(0.22 + shiftX, 0.2 + shiftY, 0.65, palette.primary, palette.isLight ? 0.22 : 0.28);
    glow(0.78 - shiftX, 0.76 - shiftY, 0.72, palette.secondary, palette.isLight ? 0.18 : 0.24);

    // Subtle geometric contour arcs
    for (let i = 0; i < 6; i++) {
      const baseR = Math.min(w, h) * (0.28 + i * 0.11);
      ctx.beginPath();
      ctx.arc(w * (0.76 - shiftX * 0.5), h * (0.24 + shiftY * 0.4), baseR, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(i % 2 === 0 ? palette.primary : palette.line, palette.isLight ? 0.2 : 0.16 - i * 0.015);
      ctx.lineWidth = i === 0 ? 1.8 : 1;
      ctx.stroke();
    }

    // Stacked architectural ridge bands
    const ridges = [
      { y: 0.64, amp: 0.06, color: palette.panel, alpha: palette.isLight ? 0.65 : 0.55 },
      { y: 0.74, amp: 0.05, color: palette.primary, alpha: palette.isLight ? 0.11 : 0.12 },
      { y: 0.84, amp: 0.04, color: palette.secondary, alpha: palette.isLight ? 0.09 : 0.1 },
    ];
    ridges.forEach((ridge, idx) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += Math.max(16, w / 48)) {
        const t = x / w;
        const y =
          h * ridge.y +
          Math.sin(t * Math.PI * (2.2 + idx * 0.6) + seed * 0.01 + idx) * h * ridge.amp +
          Math.cos(t * Math.PI * 4.5 + idx) * h * (ridge.amp * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(ridge.color, ridge.alpha);
      ctx.fill();
    });

    // Precision tiling hairline grid near top-left corner
    const step = Math.round(w / 24);
    ctx.strokeStyle = hexToRgba(palette.line, palette.isLight ? 0.18 : 0.12);
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    return;
  }

  if (backdrop === BackdropStyle.PRISM || backdrop === BackdropStyle.IMAGE) {
    glow(0.17, 0.11, 0.72, palette.primary, 0.34);
    glow(0.92, 0.62, 0.78, '#264A8A', 0.62);
    glow(0.18, 0.91, 0.66, '#13656B', 0.38);
    ribbon(palette.primary, 0.04, 0.26, 0.34, 0.28);
    ribbon('#64DBC7', 0.22, 0.32, 0.18, 0.44);
    ribbon('#8DAFFD', 0.45, 0.35, 0.2, 0.38);
    ribbon(palette.secondary, 0.56, 0.36, 0.09, 0.48);
    ribbon('#4559AD', 0.1, 0.74, 0.3, 0.34);
  } else if (backdrop === BackdropStyle.AURORA) {
    glow(0.8, 0.24, 0.7, palette.primary, 0.29);
    glow(0.19, 0.72, 0.78, palette.primary, 0.24);
    glow(0.9, 0.85, 0.62, '#314577', 0.46);
    for (let i = 0; i < 12; i++) {
      const offset = i * h * 0.016;
      ctx.beginPath();
      ctx.moveTo(-0.1 * w, 0.62 * h + offset);
      ctx.bezierCurveTo(
        0.34 * w,
        0.54 * h + offset,
        0.39 * w,
        0.11 * h + offset,
        1.08 * w,
        0.25 * h + offset
      );
      ctx.strokeStyle = hexToRgba(palette.secondary, Math.max(0.02, 0.13 - i * 0.007));
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1;
      ctx.stroke();
    }
  } else if (backdrop === BackdropStyle.GRID) {
    glow(0.1, 0.06, 0.8, palette.primary, 0.16);
    ctx.strokeStyle = hexToRgba(palette.primary, 0.12);
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }
  }
}

export function downloadMatchedWallpaperPng(palette: TerminalPalette, themeKey: string): void {
  const canvas = document.createElement('canvas');
  renderBackdropToCanvas(canvas, BackdropStyle.THEME_MATCH, palette, 1440, 2560);
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `shambo-wallpaper-${themeKey.toLowerCase()}.png`;
  a.click();
}

export const BackdropCanvas: React.FC<BackdropCanvasProps> = ({ appearance, palette }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);

  const activeArt = appearance.backdrop === BackdropStyle.ART ? findArtWallpaper(appearance.artWallpaperId) : null;
  const artCrop = activeArt?.cropScale ?? 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (appearance.backdrop === BackdropStyle.ART) return;
    if (appearance.backdrop === BackdropStyle.IMAGE && appearance.backdropImage) return;
    renderBackdropToCanvas(canvas, appearance.backdrop, palette, 960, 720);
  }, [appearance.backdrop, appearance.backdropImage, palette]);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!appearance.tiltParallax || prefersReduced) {
      el.style.transform = artCrop > 1 || appearance.backdropZoom > 0 ? `scale(${artCrop + appearance.backdropZoom * 0.35})` : '';
      return;
    }
    const zoomScale = artCrop * 1.05 + appearance.backdropZoom * 0.35;
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      el.style.transform = `translate3d(${(-nx * 10).toFixed(1)}px, ${(-ny * 10).toFixed(1)}px, 0) scale(${zoomScale})`;
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 40) / 30));
      el.style.transform = `translate3d(${(-nx * 12).toFixed(1)}px, ${(-ny * 12).toFixed(1)}px, 0) scale(${zoomScale})`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('deviceorientation', onOrient, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, [appearance.backdropZoom, appearance.tiltParallax, artCrop]);

  const zoomScale = (appearance.tiltParallax ? 1.05 : 1) * artCrop + appearance.backdropZoom * 0.35;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        ref={layerRef}
        className="h-full w-full transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: `scale(${zoomScale})` }}
      >
        {activeArt ? (
          <img
            src={activeArt.src}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : appearance.backdrop === BackdropStyle.IMAGE && appearance.backdropImage ? (
          <img
            src={appearance.backdropImage}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <canvas ref={canvasRef} className="h-full w-full object-cover" />
        )}
      </div>

      {/* Dim overlay */}
      {appearance.backdropDim > 0 && (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: `rgba(0, 0, 0, ${Math.min(0.82, appearance.backdropDim * 0.82)})` }}
        />
      )}

      {/* Subtle grain */}
      {appearance.grain > 0.01 && (
        <div
          className="absolute inset-0 mix-blend-overlay"
          style={{
            opacity: appearance.grain * 0.28,
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.45) 0.5px, transparent 0.5px), radial-gradient(rgba(0,0,0,0.45) 0.5px, transparent 0.5px)',
            backgroundSize: '4px 4px',
            backgroundPosition: '0 0, 2px 2px',
          }}
        />
      )}

      {/* Scanlines */}
      {appearance.scanlines > 0.01 && (
        <div
          className="absolute inset-0"
          style={{
            opacity: appearance.scanlines * 0.45,
            backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 4px)',
          }}
        />
      )}
    </div>
  );
};
