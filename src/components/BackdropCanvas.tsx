import React, { useEffect, useRef } from 'react';
import { Appearance, BackdropStyle, TerminalPalette } from '../types';
import { hexToRgba } from '../lib/theme';

interface BackdropCanvasProps {
  appearance: Appearance;
  palette: TerminalPalette;
}

export const BackdropCanvas: React.FC<BackdropCanvasProps> = ({ appearance, palette }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (appearance.backdrop === BackdropStyle.IMAGE && appearance.backdropImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 960;
    const h = 720;
    canvas.width = w;
    canvas.height = h;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, w, h);

    if (appearance.backdrop === BackdropStyle.SOLID) return;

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

    if (appearance.backdrop === BackdropStyle.PRISM || appearance.backdrop === BackdropStyle.IMAGE) {
      glow(0.17, 0.11, 0.72, palette.primary, 0.34);
      glow(0.92, 0.62, 0.78, '#264A8A', 0.62);
      glow(0.18, 0.91, 0.66, '#13656B', 0.38);
      ribbon(palette.primary, 0.04, 0.26, 0.34, 0.28);
      ribbon('#64DBC7', 0.22, 0.32, 0.18, 0.44);
      ribbon('#8DAFFD', 0.45, 0.35, 0.2, 0.38);
      ribbon(palette.secondary, 0.56, 0.36, 0.09, 0.48);
      ribbon('#4559AD', 0.1, 0.74, 0.3, 0.34);
    } else if (appearance.backdrop === BackdropStyle.AURORA) {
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
    } else if (appearance.backdrop === BackdropStyle.GRID) {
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
  }, [appearance.backdrop, appearance.backdropImage, palette]);

  const zoomScale = 1 + appearance.backdropZoom * 0.35;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {appearance.backdrop === BackdropStyle.IMAGE && appearance.backdropImage ? (
        <img
          src={appearance.backdropImage}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          style={{ transform: `scale(${zoomScale})` }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          className="h-full w-full object-cover"
          style={{ transform: `scale(${zoomScale})` }}
        />
      )}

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
