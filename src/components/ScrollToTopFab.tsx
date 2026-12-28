import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { TerminalPalette } from '../types';
import { triggerHaptic } from '../lib/androidBridge';

interface ScrollToTopFabProps {
  palette: TerminalPalette;
  hidden?: boolean;
}

/**
 * Smart Back-to-Top button:
 * Only appears once the user has scrolled deep down (> ~1.15 screens) AND has been
 * scrolling long enough (>= 520px travel or >= 1.1s of active deep browsing),
 * so it never pops up annoyingly on short pages or tiny nudges.
 */
export const ScrollToTopFab: React.FC<ScrollToTopFabProps> = ({ palette, hidden = false }) => {
  const [visible, setVisible] = useState(false);
  const rafRef = useRef<number | null>(null);
  const travelRef = useRef(0);
  const lastYRef = useRef(0);
  const deepStartRef = useRef<number | null>(null);

  useEffect(() => {
    lastYRef.current = window.scrollY;

    const evaluate = () => {
      rafRef.current = null;
      const y = window.scrollY;
      const delta = Math.abs(y - lastYRef.current);
      lastYRef.current = y;

      const deepThreshold = Math.max(window.innerHeight * 1.15, 680);
      if (y < 260) {
        travelRef.current = 0;
        deepStartRef.current = null;
        setVisible(false);
        return;
      }

      if (y > deepThreshold) {
        travelRef.current += delta;
        if (deepStartRef.current === null) {
          deepStartRef.current = Date.now();
        }
        const elapsed = Date.now() - deepStartRef.current;
        if (travelRef.current >= 520 || elapsed >= 1100) {
          setVisible(true);
        }
      }
    };

    const onScroll = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(evaluate);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (hidden || !visible) return null;

  return (
    <button
      type="button"
      aria-label="Scroll back to top"
      title="Back to top"
      onClick={() => {
        triggerHaptic(8);
        setVisible(false);
        travelRef.current = 0;
        deepStartRef.current = null;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className="fixed bottom-[72px] right-4 z-40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border shadow-lg transition-transform duration-150 hover:scale-105 active:scale-95"
      style={{
        borderColor: `${palette.primary}88`,
        backgroundColor: `${palette.panel}F0`,
        color: palette.primary,
      }}
    >
      <ArrowUp size={17} />
    </button>
  );
};
