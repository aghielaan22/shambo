import React from 'react';
import { Appearance, TerminalPalette } from '../types';
import { glassCss } from '../lib/theme';

interface TerminalCardProps {
  title?: string;
  action?: React.ReactNode;
  appearance: Appearance;
  palette: TerminalPalette;
  children: React.ReactNode;
  className?: string;
}

export const TerminalCard: React.FC<TerminalCardProps> = ({
  title,
  action,
  appearance,
  palette,
  children,
  className = '',
}) => {
  const pad = Math.round(12 + appearance.spacing * 10);
  return (
    <section
      style={{
        ...glassCss(palette, appearance),
        padding: `${pad}px`,
      }}
      className={`shambo-card-perf flex w-full max-w-full min-w-0 flex-col gap-3 overflow-hidden ${className}`}
    >
      {(title || action) && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          {title && (
            <h2
              className="min-w-0 flex-1 truncate text-sm font-semibold tracking-wide"
              style={{ color: palette.primary }}
            >
              {title}
            </h2>
          )}
          {action && <div className="flex shrink-0 flex-wrap items-center gap-1.5">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
};

export const TerminalButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    palette: TerminalPalette;
    variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  }
> = ({ palette, variant = 'outline', className = '', style, ...rest }) => {
  const baseStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          backgroundColor: palette.primary,
          color: palette.background,
          borderColor: palette.primary,
        }
      : variant === 'danger'
      ? {
          backgroundColor: 'rgba(239, 68, 68, 0.14)',
          color: '#fca5a5',
          borderColor: 'rgba(239, 68, 68, 0.45)',
        }
      : variant === 'ghost'
      ? {
          backgroundColor: 'transparent',
          color: palette.secondary,
          borderColor: 'transparent',
        }
      : {
          backgroundColor: `${palette.background}66`,
          color: palette.text,
          borderColor: palette.line,
        };

  return (
    <button
      {...rest}
      style={{
        minHeight: 'calc(40px * var(--shambo-button-scale, 1))',
        fontSize: 'calc(0.75rem * var(--shambo-button-scale, 1))',
        paddingInline: 'calc(0.95rem * var(--shambo-button-scale, 1))',
        ...baseStyle,
        ...style,
      }}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border py-2 font-semibold transition-transform duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
    />
  );
};

export const TerminalInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { palette: TerminalPalette }
> = ({ palette, className = '', style, ...rest }) => (
  <input
    {...rest}
    style={{
      minHeight: 'calc(42px * var(--shambo-button-scale, 1))',
      backgroundColor: `${palette.background}B0`,
      color: palette.text,
      borderColor: palette.line,
      ...style,
    }}
    className={`w-full min-w-0 max-w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors placeholder:opacity-55 focus:border-[var(--shambo-primary)] ${className}`}
  />
);
