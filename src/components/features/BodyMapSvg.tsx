import React from 'react';
import { MuscleGroup, TerminalPalette } from '../../types';
import { MUSCLE_LABELS } from '../../lib/gymData';

interface BodyMapSvgProps {
  palette: TerminalPalette;
  mode: 'select' | 'heatmap';
  selected?: MuscleGroup[];
  heatmap?: Record<MuscleGroup, number>;
  onToggleMuscle?: (m: MuscleGroup) => void;
}

export const BodyMapSvg: React.FC<BodyMapSvgProps> = ({
  palette,
  mode,
  selected = [],
  heatmap,
  onToggleMuscle,
}) => {
  const maxHeat = heatmap ? Math.max(1, ...Object.values(heatmap)) : 1;

  const fillFor = (m: MuscleGroup): string => {
    if (mode === 'select') {
      return selected.includes(m) ? palette.primary : `${palette.line}99`;
    }
    const count = heatmap?.[m] ?? 0;
    if (count === 0) return `${palette.line}66`;
    const ratio = Math.min(1, count / maxHeat);
    if (ratio < 0.35) return `${palette.secondary}88`;
    if (ratio < 0.7) return `${palette.primary}AA`;
    return palette.primary;
  };

  const muscleProps = (m: MuscleGroup) => ({
    fill: fillFor(m),
    stroke: palette.background,
    strokeWidth: 1.5,
    className: mode === 'select' ? 'cursor-pointer transition-opacity hover:opacity-80' : 'transition-opacity',
    onClick: mode === 'select' && onToggleMuscle ? () => onToggleMuscle(m) : undefined,
    'aria-label': MUSCLE_LABELS[m],
  });

  const silhouette = palette.isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)';

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* FRONT VIEW */}
      <div className="flex flex-col items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: palette.muted }}>
          Front
        </span>
        <svg viewBox="0 0 180 340" className="w-full max-w-[190px]" role="img" aria-label="Front muscle map">
          {/* Head & neck silhouette */}
          <circle cx={90} cy={30} r={19} fill={silhouette} stroke={palette.line} strokeWidth={1.2} />
          <rect x={81} y={48} width={18} height={14} rx={5} fill={silhouette} />

          {/* Shoulders / Delts */}
          <ellipse cx={51} cy={78} rx={16} ry={13} {...muscleProps('shoulders')}>
            <title>{MUSCLE_LABELS.shoulders}</title>
          </ellipse>
          <ellipse cx={129} cy={78} rx={16} ry={13} {...muscleProps('shoulders')}>
            <title>{MUSCLE_LABELS.shoulders}</title>
          </ellipse>

          {/* Chest / Pecs */}
          <path d="M 60 66 Q 90 62 120 66 L 118 102 Q 98 108 90 98 Q 82 108 62 102 Z" {...muscleProps('chest')}>
            <title>{MUSCLE_LABELS.chest}</title>
          </path>

          {/* Biceps */}
          <rect x={34} y={92} width={18} height={44} rx={9} {...muscleProps('biceps')}>
            <title>{MUSCLE_LABELS.biceps}</title>
          </rect>
          <rect x={128} y={92} width={18} height={44} rx={9} {...muscleProps('biceps')}>
            <title>{MUSCLE_LABELS.biceps}</title>
          </rect>

          {/* Forearms */}
          <path d="M 33 139 L 50 139 L 44 186 L 30 186 Z" {...muscleProps('forearms')}>
            <title>{MUSCLE_LABELS.forearms}</title>
          </path>
          <path d="M 130 139 L 147 139 L 150 186 L 136 186 Z" {...muscleProps('forearms')}>
            <title>{MUSCLE_LABELS.forearms}</title>
          </path>

          {/* Abs / Core */}
          <rect x={70} y={107} width={40} height={62} rx={8} {...muscleProps('abs')}>
            <title>{MUSCLE_LABELS.abs}</title>
          </rect>
          <line x1={90} y1={109} x2={90} y2={167} stroke={palette.background} strokeWidth={1.2} pointerEvents="none" />
          <line x1={72} y1={127} x2={108} y2={127} stroke={palette.background} strokeWidth={1.2} pointerEvents="none" />
          <line x1={72} y1={147} x2={108} y2={147} stroke={palette.background} strokeWidth={1.2} pointerEvents="none" />

          {/* Hip base */}
          <path d="M 62 170 L 118 170 L 122 192 L 58 192 Z" fill={silhouette} stroke={palette.line} strokeWidth={1} />

          {/* Adductors */}
          <path d="M 80 192 L 89 192 L 87 248 L 76 240 Z" {...muscleProps('adductors')}>
            <title>{MUSCLE_LABELS.adductors}</title>
          </path>
          <path d="M 91 192 L 100 192 L 104 240 L 93 248 Z" {...muscleProps('adductors')}>
            <title>{MUSCLE_LABELS.adductors}</title>
          </path>

          {/* Quads */}
          <path d="M 56 192 L 79 192 L 75 262 L 56 260 Z" {...muscleProps('quads')}>
            <title>{MUSCLE_LABELS.quads}</title>
          </path>
          <path d="M 101 192 L 124 192 L 124 260 L 105 262 Z" {...muscleProps('quads')}>
            <title>{MUSCLE_LABELS.quads}</title>
          </path>

          {/* Calves / lower legs */}
          <path d="M 58 268 L 76 268 L 73 318 L 60 318 Z" {...muscleProps('calves')}>
            <title>{MUSCLE_LABELS.calves}</title>
          </path>
          <path d="M 104 268 L 122 268 L 120 318 L 107 318 Z" {...muscleProps('calves')}>
            <title>{MUSCLE_LABELS.calves}</title>
          </path>
        </svg>
      </div>

      {/* BACK VIEW */}
      <div className="flex flex-col items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: palette.muted }}>
          Back
        </span>
        <svg viewBox="0 0 180 340" className="w-full max-w-[190px]" role="img" aria-label="Back muscle map">
          <circle cx={90} cy={30} r={19} fill={silhouette} stroke={palette.line} strokeWidth={1.2} />
          <rect x={81} y={48} width={18} height={14} rx={5} fill={silhouette} />

          {/* Upper Back / Traps */}
          <path d="M 70 58 L 110 58 L 122 86 L 90 104 L 58 86 Z" {...muscleProps('upper_back')}>
            <title>{MUSCLE_LABELS.upper_back}</title>
          </path>

          {/* Rear Shoulders */}
          <ellipse cx={50} cy={78} rx={15} ry={12} {...muscleProps('shoulders')}>
            <title>{MUSCLE_LABELS.shoulders}</title>
          </ellipse>
          <ellipse cx={130} cy={78} rx={15} ry={12} {...muscleProps('shoulders')}>
            <title>{MUSCLE_LABELS.shoulders}</title>
          </ellipse>

          {/* Lats */}
          <path d="M 59 90 L 89 105 L 89 138 L 66 138 Z" {...muscleProps('lats')}>
            <title>{MUSCLE_LABELS.lats}</title>
          </path>
          <path d="M 121 90 L 91 105 L 91 138 L 114 138 Z" {...muscleProps('lats')}>
            <title>{MUSCLE_LABELS.lats}</title>
          </path>

          {/* Triceps */}
          <rect x={34} y={92} width={18} height={44} rx={9} {...muscleProps('triceps')}>
            <title>{MUSCLE_LABELS.triceps}</title>
          </rect>
          <rect x={128} y={92} width={18} height={44} rx={9} {...muscleProps('triceps')}>
            <title>{MUSCLE_LABELS.triceps}</title>
          </rect>

          {/* Forearms */}
          <path d="M 33 139 L 50 139 L 44 186 L 30 186 Z" {...muscleProps('forearms')}>
            <title>{MUSCLE_LABELS.forearms}</title>
          </path>
          <path d="M 130 139 L 147 139 L 150 186 L 136 186 Z" {...muscleProps('forearms')}>
            <title>{MUSCLE_LABELS.forearms}</title>
          </path>

          {/* Lower Back */}
          <rect x={70} y={139} width={40} height={30} rx={6} {...muscleProps('lower_back')}>
            <title>{MUSCLE_LABELS.lower_back}</title>
          </rect>

          {/* Glutes */}
          <path d="M 58 171 L 89 171 L 89 208 Q 70 212 56 200 Z" {...muscleProps('glutes')}>
            <title>{MUSCLE_LABELS.glutes}</title>
          </path>
          <path d="M 91 171 L 122 171 L 124 200 Q 110 212 91 208 Z" {...muscleProps('glutes')}>
            <title>{MUSCLE_LABELS.glutes}</title>
          </path>

          {/* Hamstrings */}
          <path d="M 56 206 L 86 212 L 80 264 L 58 264 Z" {...muscleProps('hamstrings')}>
            <title>{MUSCLE_LABELS.hamstrings}</title>
          </path>
          <path d="M 124 206 L 94 212 L 100 264 L 122 264 Z" {...muscleProps('hamstrings')}>
            <title>{MUSCLE_LABELS.hamstrings}</title>
          </path>

          {/* Calves */}
          <path d="M 58 268 L 78 268 L 73 318 L 60 318 Z" {...muscleProps('calves')}>
            <title>{MUSCLE_LABELS.calves}</title>
          </path>
          <path d="M 102 268 L 122 268 L 120 318 L 107 318 Z" {...muscleProps('calves')}>
            <title>{MUSCLE_LABELS.calves}</title>
          </path>
        </svg>
      </div>
    </div>
  );
};
