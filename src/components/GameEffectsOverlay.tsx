import React, { useMemo } from 'react';

export type GameEffectKind =
  | 'leadChange'
  | 'nearGoal'
  | 'bounceBack'
  | 'forward'
  | 'back'
  | 'bonus'
  | 'swap'
  | 'quizHard'
  | 'goal'
  | 'item'
  | 'whistle'
  | 'warp'
  | 'charm'
  | 'roadblock'
  | 'gamble'
  | 'rocket'
  | 'reverse'
  | 'sleep'
  | 'star'
  | 'bomb'
  | 'master'
  | 'shuffle'
  | 'puddle'
  | 'ball';

export interface ActiveGameEffect {
  id: number;
  kind: GameEffectKind;
  emoji: string;
  label: string;
  sublabel?: string;
  accentHex?: string;
  confetti?: boolean;
  speedLines?: boolean;
  flash?: boolean;
}

interface GameEffectsOverlayProps {
  effect: ActiveGameEffect | null;
}

const CONFETTI_COLORS = [
  '#F59E0B',
  '#EF4444',
  '#0EA5E9',
  '#22C55E',
  '#EC4899',
  '#8B5CF6',
  '#FACC15',
];

const EFFECT_THEME: Record<
  GameEffectKind,
  { bg: string; border: string; text: string; ray: string; glow: string }
> = {
  leadChange: {
    bg: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
    border: '#D97706',
    text: '#78350F',
    ray: 'rgba(245, 158, 11, 0.28)',
    glow: '0 12px 32px rgba(217, 119, 6, 0.42)',
  },
  nearGoal: {
    bg: 'linear-gradient(135deg, #FEE2E2 0%, #FED7AA 100%)',
    border: '#EA580C',
    text: '#7C2D12',
    ray: 'rgba(249, 115, 22, 0.26)',
    glow: '0 12px 32px rgba(234, 88, 12, 0.4)',
  },
  bounceBack: {
    bg: 'linear-gradient(135deg, #FFEDD5 0%, #FED7AA 100%)',
    border: '#C2410C',
    text: '#7C2D12',
    ray: 'rgba(234, 88, 12, 0.22)',
    glow: '0 10px 26px rgba(194, 65, 12, 0.35)',
  },
  forward: {
    bg: 'linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)',
    border: '#16A34A',
    text: '#14532D',
    ray: 'rgba(34, 197, 94, 0.24)',
    glow: '0 12px 28px rgba(22, 163, 74, 0.36)',
  },
  back: {
    bg: 'linear-gradient(135deg, #FFE4E6 0%, #FECDD3 100%)',
    border: '#E11D48',
    text: '#881337',
    ray: 'rgba(225, 29, 72, 0.18)',
    glow: '0 10px 24px rgba(225, 29, 72, 0.3)',
  },
  bonus: {
    bg: 'linear-gradient(135deg, #FEF9C3 0%, #FDE047 100%)',
    border: '#CA8A04',
    text: '#713F12',
    ray: 'rgba(250, 204, 21, 0.3)',
    glow: '0 12px 32px rgba(202, 138, 4, 0.44)',
  },
  swap: {
    bg: 'linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 100%)',
    border: '#7C3AED',
    text: '#4C1D95',
    ray: 'rgba(139, 92, 246, 0.26)',
    glow: '0 12px 32px rgba(124, 58, 237, 0.4)',
  },
  quizHard: {
    bg: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
    border: '#D97706',
    text: '#78350F',
    ray: 'rgba(245, 158, 11, 0.32)',
    glow: '0 14px 36px rgba(217, 119, 6, 0.48)',
  },
  goal: {
    bg: 'linear-gradient(135deg, #FEF3C7 0%, #FDE047 100%)',
    border: '#B45309',
    text: '#78350F',
    ray: 'rgba(245, 158, 11, 0.34)',
    glow: '0 14px 40px rgba(180, 83, 9, 0.5)',
  },
  item: {
    bg: 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 100%)',
    border: '#DB2777',
    text: '#831843',
    ray: 'rgba(236, 72, 153, 0.28)',
    glow: '0 12px 32px rgba(219, 39, 119, 0.4)',
  },
  whistle: {
    bg: 'linear-gradient(135deg, #FCE7F3 0%, #FDE68A 100%)',
    border: '#DB2777',
    text: '#831843',
    ray: 'rgba(236, 72, 153, 0.3)',
    glow: '0 12px 34px rgba(219, 39, 119, 0.42)',
  },
  warp: {
    bg: 'linear-gradient(135deg, #EDE9FE 0%, #C4B5FD 100%)',
    border: '#7C3AED',
    text: '#4C1D95',
    ray: 'rgba(139, 92, 246, 0.3)',
    glow: '0 12px 34px rgba(124, 58, 237, 0.44)',
  },
  charm: {
    bg: 'linear-gradient(135deg, #DCFCE7 0%, #A7F3D0 100%)',
    border: '#16A34A',
    text: '#14532D',
    ray: 'rgba(16, 185, 129, 0.3)',
    glow: '0 12px 34px rgba(22, 163, 74, 0.42)',
  },
  roadblock: {
    bg: 'linear-gradient(135deg, #FEF3C7 0%, #FDBA74 100%)',
    border: '#EA580C',
    text: '#7C2D12',
    ray: 'rgba(234, 88, 12, 0.28)',
    glow: '0 12px 34px rgba(234, 88, 12, 0.44)',
  },
  gamble: {
    bg: 'linear-gradient(135deg, #FFE4E6 0%, #FDE68A 100%)',
    border: '#E11D48',
    text: '#881337',
    ray: 'rgba(225, 29, 72, 0.28)',
    glow: '0 12px 34px rgba(225, 29, 72, 0.44)',
  },
  rocket: {
    bg: 'linear-gradient(135deg, #E0F2FE 0%, #BAE6FD 100%)',
    border: '#0284C7',
    text: '#0C4A6E',
    ray: 'rgba(14, 165, 233, 0.3)',
    glow: '0 12px 36px rgba(2, 132, 199, 0.46)',
  },
  reverse: {
    bg: 'linear-gradient(135deg, #EEF2FF 0%, #C7D2FE 100%)',
    border: '#4F46E5',
    text: '#312E81',
    ray: 'rgba(79, 70, 229, 0.28)',
    glow: '0 12px 34px rgba(79, 70, 229, 0.42)',
  },
  sleep: {
    bg: 'linear-gradient(135deg, #F3E8FF 0%, #E9D5FF 100%)',
    border: '#9333EA',
    text: '#581C87',
    ray: 'rgba(147, 51, 234, 0.24)',
    glow: '0 12px 34px rgba(147, 51, 234, 0.4)',
  },
  star: {
    bg: 'linear-gradient(125deg, #FEF08A 0%, #FBCFE8 34%, #BAE6FD 68%, #BBF7D0 100%)',
    border: '#C026D3',
    text: '#4A044E',
    ray: 'rgba(236, 72, 153, 0.34)',
    glow: '0 14px 40px rgba(192, 38, 211, 0.52)',
  },
  bomb: {
    bg: 'linear-gradient(135deg, #FEE2E2 0%, #FDBA74 52%, #FEF08A 100%)',
    border: '#DC2626',
    text: '#7F1D1D',
    ray: 'rgba(239, 68, 68, 0.38)',
    glow: '0 14px 42px rgba(220, 38, 38, 0.56)',
  },
  master: {
    bg: 'linear-gradient(135deg, #FEF9C3 0%, #A5F3FC 52%, #FDE68A 100%)',
    border: '#0891B2',
    text: '#164E63',
    ray: 'rgba(8, 145, 178, 0.32)',
    glow: '0 14px 40px rgba(8, 145, 178, 0.5)',
  },
  shuffle: {
    bg: 'linear-gradient(135deg, #CCFBF1 0%, #99F6E4 50%, #FEF08A 100%)',
    border: '#0D9488',
    text: '#134E4A',
    ray: 'rgba(20, 184, 166, 0.3)',
    glow: '0 14px 36px rgba(13, 148, 136, 0.44)',
  },
  puddle: {
    bg: 'linear-gradient(135deg, #E0F2FE 0%, #7DD3FC 100%)',
    border: '#0284C7',
    text: '#0C4A6E',
    ray: 'rgba(14, 165, 233, 0.3)',
    glow: '0 12px 34px rgba(2, 132, 199, 0.44)',
  },
  ball: {
    bg: 'linear-gradient(135deg, #FFEDD5 0%, #FDBA74 52%, #FEF08A 100%)',
    border: '#EA580C',
    text: '#7C2D12',
    ray: 'rgba(249, 115, 22, 0.34)',
    glow: '0 14px 40px rgba(234, 88, 12, 0.48)',
  },
};

export const GameEffectsOverlay: React.FC<GameEffectsOverlayProps> = ({ effect }) => {
  const confetti = useMemo(() => {
    if (!effect?.confetti) return [];
    const count = effect.kind === 'goal' ? 36 : 24;
    return Array.from({ length: count }, (_, idx) => ({
      left: `${(idx * 97.3) % 98}%`,
      delay: `${(idx % 8) * 0.08}s`,
      duration: `${1.8 + (idx % 5) * 0.28}s`,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      size: idx % 3 === 0 ? 12 : idx % 3 === 1 ? 9 : 7,
      round: idx % 4 === 0,
    }));
  }, [effect]);

  if (!effect) return null;

  const theme = EFFECT_THEME[effect.kind];

  return (
    <div
      key={effect.id}
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden flex items-center justify-center"
      aria-hidden="true"
    >
      {/* Screen Flash */}
      {effect.flash && (
        <div
          className="absolute inset-0 animate-fx-flash"
          style={{
            background: `radial-gradient(circle at 50% 45%, rgba(255,255,255,0.88) 0%, ${theme.ray} 55%, transparent 100%)`,
          }}
        />
      )}

      {/* Radial Comic Burst / Sunburst Rays */}
      {effect.speedLines && (
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div
            className="w-[160vmax] h-[160vmax] animate-fx-rays opacity-75"
            style={{
              background: `repeating-conic-gradient(from 0deg, ${theme.ray} 0deg 9deg, transparent 9deg 22.5deg)`,
            }}
          />
        </div>
      )}

      {/* Confetti Burst */}
      {confetti.length > 0 && (
        <div className="absolute inset-0 overflow-hidden">
          {confetti.map((c, idx) => (
            <span
              key={idx}
              className="absolute top-0 animate-confetti"
              style={{
                left: c.left,
                width: c.size,
                height: c.round ? c.size : c.size * 1.4,
                borderRadius: c.round ? '9999px' : '2px',
                backgroundColor: c.color,
                animationDelay: c.delay,
                animationDuration: c.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Punchy Dramatic Stamp Banner */}
      <div
        className="relative flex items-center gap-3 sm:gap-4 px-5 sm:px-8 py-3 sm:py-4 rounded-3xl border-[4px] animate-fx-stamp max-w-[90vw]"
        style={{
          background: theme.bg,
          borderColor: effect.accentHex ?? theme.border,
          boxShadow: `${theme.glow}, 0 6px 0 ${theme.border}`,
        }}
      >
        <span className="text-3xl sm:text-5xl leading-none shrink-0 animate-fx-emoji-pop">
          {effect.emoji}
        </span>
        <div className="min-w-0">
          <p
            className="text-xl sm:text-3xl [@media(max-height:500px)]:text-lg font-extrabold leading-tight tracking-tight"
            style={{ color: theme.text }}
          >
            {effect.label}
          </p>
          {effect.sublabel && (
            <p
              className="text-xs sm:text-base font-extrabold opacity-90 truncate mt-0.5"
              style={{ color: theme.text }}
            >
              {effect.sublabel}
            </p>
          )}
        </div>
        <span className="text-2xl sm:text-3xl leading-none shrink-0 animate-fx-twinkle">
          ✨
        </span>
      </div>
    </div>
  );
};
