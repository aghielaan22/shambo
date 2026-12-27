import React, { useEffect, useMemo, useState } from 'react';
import { TerminalPalette } from '../types';
import {
  PetAccessory,
  PET_COLOR_META,
  PetColorOption,
  PetMood,
  PetScene,
  PixelSpecies,
  SCENE_META,
} from '../lib/pet';
import { buildPetGrid, GRID_SIZE, naturalPalette } from '../lib/pixelSprites';

interface PixelPetCanvasProps {
  species: PixelSpecies;
  mood: PetMood;
  colorOption: PetColorOption;
  accessory: PetAccessory;
  scene: PetScene;
  palette: TerminalPalette;
  size?: number;
  hopping?: boolean;
  happyFlash?: boolean;
  particles?: { id: number; glyph: string; x: number }[];
  onClick?: () => void;
}

export const PixelPetCanvas: React.FC<PixelPetCanvasProps> = ({
  species,
  mood,
  colorOption,
  accessory,
  scene,
  palette,
  size = 144,
  hopping = false,
  happyFlash = false,
  particles = [],
  onClick,
}) => {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 180);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const grid = useMemo(
    () =>
      buildPetGrid(species, mood, {
        isBlinking: blinking && mood !== PetMood.ASLEEP,
        happyEyesClosed: happyFlash && mood !== PetMood.ASLEEP,
        accessory,
      }),
    [species, mood, blinking, happyFlash, accessory]
  );

  const colorMap = useMemo(() => {
    const nat = naturalPalette(species);
    let body = nat.body;
    let dark = nat.dark;
    let light = nat.light;
    if (colorOption === PetColorOption.THEME) {
      body = palette.primary;
      dark = palette.line;
      light = palette.text;
    } else if (PET_COLOR_META[colorOption].hex) {
      body = PET_COLOR_META[colorOption].hex!;
    }
    return {
      B: body,
      D: dark,
      L: light,
      S: nat.stripe,
      E: '#14171A',
      P: nat.blush,
      T: '#64B5F6',
      W: '#FFFFFF',
      A: '#FF6B8B',
      G: '#FFD54F',
      V: '#9575CD',
    } as Record<string, string>;
  }, [species, colorOption, palette]);

  const bgGradient = SCENE_META[scene]?.gradient ?? 'transparent';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Interact with pet"
      style={{
        width: size,
        height: size,
        background: scene === PetScene.NONE ? `${palette.background}80` : bgGradient,
        borderColor: palette.line,
      }}
      className="relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border transition-transform active:scale-[0.98]"
    >
      <svg
        viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
        width={Math.round(size * 0.84)}
        height={Math.round(size * 0.84)}
        shapeRendering="crispEdges"
        className={hopping ? 'shambo-hop' : mood === PetMood.ASLEEP ? '' : 'shambo-breathe'}
      >
        {grid.map((row, r) =>
          row.map((ch, c) =>
            ch !== '.' ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width={1}
                height={1}
                fill={colorMap[ch] ?? colorMap.B}
              />
            ) : null
          )
        )}
      </svg>

      {mood === PetMood.ASLEEP && (
        <span
          className="pointer-events-none absolute right-3 top-2 text-xs font-bold"
          style={{ color: palette.secondary }}
        >
          Zzz
        </span>
      )}

      {particles.map((p) => (
        <span
          key={p.id}
          className="shambo-particle pointer-events-none absolute bottom-10 text-base font-bold"
          style={{ left: `${p.x}%`, color: palette.primary }}
        >
          {p.glyph}
        </span>
      ))}
    </button>
  );
};
