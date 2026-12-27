import React from 'react';
import { Bell, Camera, Dumbbell, Image as ImageIcon, Mic, Wallet, X } from 'lucide-react';
import { RadialSlot, TerminalPalette } from '../types';
import { triggerHaptic } from '../lib/androidBridge';
import { contrastOn } from '../lib/theme';

interface RadialThumbWheelProps {
  palette: TerminalPalette;
  slots: RadialSlot[];
  onSelect: (slot: RadialSlot) => void;
  onClose: () => void;
}

const SLOT_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  dumbbell: Dumbbell,
  image: ImageIcon,
  camera: Camera,
  wallet: Wallet,
  bell: Bell,
  mic: Mic,
};

export const RadialThumbWheel: React.FC<RadialThumbWheelProps> = ({
  palette,
  slots,
  onSelect,
  onClose,
}) => {
  const count = slots.length;
  const radius = 104;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 pb-20 backdrop-blur-[2px] sm:items-center sm:pb-0"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="One-thumb radial quick wheel"
    >
      <div
        className="relative flex h-[280px] w-[280px] items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Outer guide ring */}
        <div
          className="pointer-events-none absolute inset-3 rounded-full border border-dashed"
          style={{ borderColor: `${palette.primary}66` }}
        />

        {/* Radial Slots */}
        {slots.map((slot, idx) => {
          const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / count;
          const x = Math.round(Math.cos(angle) * radius);
          const y = Math.round(Math.sin(angle) * radius);
          const Icon = SLOT_ICONS[slot.iconKey] ?? Dumbbell;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => {
                triggerHaptic(14);
                onClose();
                onSelect(slot);
              }}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                borderColor: palette.primary,
                backgroundColor: palette.panel,
                color: palette.text,
              }}
              className="absolute flex h-[68px] w-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-full border-2 shadow-xl transition-transform hover:scale-110 active:scale-95"
            >
              <span style={{ color: palette.primary }}>
                <Icon size={18} />
              </span>
              <span className="max-w-[58px] truncate font-mono text-[9px] font-bold uppercase tracking-wider">
                {slot.label}
              </span>
            </button>
          );
        })}

        {/* Center close thumb hub */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            onClose();
          }}
          aria-label="Close radial wheel"
          style={{
            backgroundColor: palette.primary,
            color: contrastOn(palette.primary),
          }}
          className="relative z-10 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full shadow-2xl transition-transform hover:scale-105 active:scale-95"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};
