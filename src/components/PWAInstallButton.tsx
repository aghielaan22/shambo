import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { TerminalPalette } from '../types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import { contrastOn } from '../lib/theme';

interface PWAInstallButtonProps {
  palette: TerminalPalette;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ palette, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border font-mono font-semibold transition-colors ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'min-h-[40px] px-4 text-xs'
        }`}
        style={{
          borderColor: palette.primary,
          backgroundColor: palette.primary,
          color: contrastOn(palette.primary),
        }}
      >
        <Download size={compact ? 11 : 14} />
        <span>{compact ? 'Install' : 'Install SHAMBO App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border font-mono font-semibold oma-hover ${
            compact ? 'px-2 py-0.5 text-[11px]' : 'min-h-[40px] px-4 text-xs'
          }`}
          style={{ borderColor: palette.line, color: palette.primary }}
        >
          <Smartphone size={compact ? 11 : 14} />
          <span>{compact ? 'iOS' : 'Add to Home Screen'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-sm flex-col gap-3 border p-5 shadow-2xl"
              style={{ borderColor: palette.primary, backgroundColor: palette.panel, color: palette.text }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-sm font-bold" style={{ color: palette.primary }}>
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="cursor-pointer p-1 oma-hover"
                  aria-label="Close"
                >
                  <X size={15} />
                </button>
              </div>
              <ol className="flex flex-col gap-1.5 text-xs leading-relaxed" style={{ color: palette.text }}>
                <li>1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>3. Launch SHAMBO full-screen from your home grid.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[38px] w-full cursor-pointer border font-mono text-xs font-semibold"
                style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ palette: TerminalPalette }> = ({ palette }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-[72px] left-4 z-50 flex items-center gap-2 border px-3 py-1.5 font-mono text-[11px] font-semibold shadow-lg"
      style={{
        borderColor: palette.secondary,
        backgroundColor: palette.panel,
        color: palette.secondary,
      }}
      role="status"
    >
      <WifiOff size={13} />
      <span>Offline · Using local cache</span>
    </div>
  );
};
