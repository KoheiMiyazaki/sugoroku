import React from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { getCharacterById, getColorById } from '../data/gameData';
import type { PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface ResultScreenProps {
  players: PlayerState[];
  totalSquares: number;
  roundNumber: number;
  isJapanTour?: boolean;
  japanRequiredPrefectures?: number;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  players,
  totalSquares,
  roundNumber,
  isJapanTour = false,
  japanRequiredPrefectures = 30,
  onPlayAgain,
  onBackToSetup,
}) => {
  const sorted = [...players].sort((a, b) => {
    if (a.finishedRank !== null && b.finishedRank !== null) {
      return a.finishedRank - b.finishedRank;
    }
    if (a.finishedRank !== null) return -1;
    if (b.finishedRank !== null) return 1;
    if (isJapanTour) {
      return (b.clearedPrefectures?.length ?? 0) - (a.clearedPrefectures?.length ?? 0);
    }
    return b.position - a.position;
  });

  const topThree = sorted.slice(0, 3);
  const rest = sorted.slice(3);

  const medalStyle = (rank: number) => {
    if (rank === 1) return { emoji: '👑', label: '1位', bg: '#FEF3C7', border: '#F59E0B', text: '#78350F' };
    if (rank === 2) return { emoji: '🥈', label: '2位', bg: '#F1F5F9', border: '#94A3B8', text: '#334155' };
    return { emoji: '🥉', label: '3位', bg: '#FFEDD5', border: '#EA580C', text: '#7C2D12' };
  };

  // Visual confetti pieces (pure CSS, zero images)
  const confettiPieces = Array.from({ length: 24 }, (_, idx) => {
    const colors = ['#F59E0B', '#EF4444', '#0EA5E9', '#22C55E', '#EC4899', '#8B5CF6'];
    return {
      left: `${(idx * 4.2 + 2) % 98}%`,
      delay: `${(idx % 6) * 0.22}s`,
      color: colors[idx % colors.length],
    };
  });

  return (
    <div
      className="relative min-h-[100dvh] flex flex-col items-center justify-center overflow-x-hidden overflow-y-auto"
      style={{
        paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* Confetti overlay */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        {confettiPieces.map((c, idx) => (
          <span
            key={idx}
            className="absolute top-0 w-3 h-3 rounded-sm animate-confetti"
            style={{
              left: c.left,
              backgroundColor: c.color,
              animationDelay: c.delay,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-4xl space-y-5 sm:space-y-6 [@media(max-height:500px)]:space-y-3.5">
        <div className="text-center space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-100 border-2 border-amber-400 shadow-sm">
            <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-amber-600" />
          </div>
          <h1 className="text-3xl sm:text-5xl [@media(max-height:500px)]:text-2xl font-extrabold text-[#2A2B25] text-balance">
            けっかはっぴょう！
          </h1>
          <p className="text-sm sm:text-base font-bold text-[#5C6154]">
            {players.length}にん · {roundNumber}ラウンド ·{' '}
            {isJapanTour
              ? `🗾 日本いっしゅう（もくひょう ${japanRequiredPrefectures}都道府県）`
              : `${totalSquares}マスコース`}
          </p>
        </div>

        {/* Podium Cards (Top 3) */}
        <div
          className={`grid gap-3 sm:gap-4 ${
            topThree.length === 1
              ? 'grid-cols-1 max-w-xs mx-auto'
              : topThree.length === 2
              ? 'grid-cols-2 max-w-lg mx-auto'
              : 'grid-cols-1 min-[560px]:grid-cols-3'
          }`}
        >
          {topThree.map((p, idx) => {
            const rank = p.finishedRank ?? idx + 1;
            const medal = medalStyle(rank);
            const c = getColorById(p.colorId);
            const char = getCharacterById(p.characterId);

            return (
              <article
                key={p.id}
                className={`rounded-3xl border-[3px] p-5 flex flex-col items-center text-center gap-2.5 shadow-[0_6px_0_rgba(0,0,0,0.1)] ${
                  idx === 0 && topThree.length === 3 ? 'sm:-translate-y-2' : ''
                }`}
                style={{
                  backgroundColor: medal.bg,
                  borderColor: medal.border,
                }}
              >
                <div className="text-3xl leading-none" aria-hidden="true">
                  {medal.emoji}
                </div>
                <span
                  className="font-num text-xl font-extrabold"
                  style={{ color: medal.text }}
                >
                  {medal.label}
                </span>
                <div
                  className="w-20 h-20 rounded-2xl bg-white border-[3px] flex items-center justify-center shadow-sm"
                  style={{ borderColor: c.hex }}
                >
                  <CharacterAvatar characterId={char.id} size={66} />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-[#2A2B25]">
                    {p.name || 'プレイヤー'}
                  </p>
                  <p className="text-xs font-bold text-[#5C6154]">
                    {c.name} · {char.name}
                  </p>
                </div>
                <p className="text-xs font-extrabold text-[#3F4636] font-num">
                  {p.finishedRank !== null
                    ? isJapanTour
                      ? `ゴール！（${p.turnsTaken}ターン / 🗾${p.clearedPrefectures?.length ?? 0}県）`
                      : `ゴール！（${p.turnsTaken}ターン）`
                    : isJapanTour
                    ? `🗾 ${p.clearedPrefectures?.length ?? 0} / ${japanRequiredPrefectures}都道府県`
                    : `${p.position} / ${totalSquares - 1}マス`}
                </p>
              </article>
            );
          })}
        </div>

        {/* Remaining Players (4th - 10th) */}
        {rest.length > 0 && (
          <div className="rounded-3xl board-card p-3.5 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {rest.map((p, idx) => {
              const rank = p.finishedRank ?? idx + 4;
              const c = getColorById(p.colorId);
              const char = getCharacterById(p.characterId);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white border border-[#E2EBD4]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-num text-base font-extrabold text-[#5C6154] w-9 shrink-0">
                      {rank}位
                    </span>
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0"
                      style={{ backgroundColor: c.softBg, borderColor: c.hex }}
                    >
                      <CharacterAvatar characterId={char.id} size={30} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-extrabold text-[#2A2B25] truncate">
                        {p.name || 'プレイヤー'}
                      </p>
                      <p className="text-[11px] font-bold text-[#7A7F72]">
                        {c.name} · {char.name}
                      </p>
                    </div>
                  </div>
                  <span className="font-num text-xs sm:text-sm font-extrabold text-[#5C6154] whitespace-nowrap">
                    {p.finishedRank !== null
                      ? isJapanTour
                        ? `ゴール (🗾${p.clearedPrefectures?.length ?? 0}県)`
                        : `ゴール (${p.turnsTaken}回)`
                      : isJapanTour
                      ? `🗾 ${p.clearedPrefectures?.length ?? 0}/${japanRequiredPrefectures}`
                      : `${p.position}マス`}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl toy-btn-primary text-base font-extrabold whitespace-nowrap"
          >
            <RotateCcw className="w-5 h-5" />
            <span>おなじメンバーで もういちど</span>
          </button>
          <button
            type="button"
            onClick={onBackToSetup}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-white hover:bg-[#F8FAF3] border-2 border-[#D5DEC6] shadow-[0_4px_0_#B7C4A2] text-[#2A2B25] text-base font-extrabold whitespace-nowrap active:translate-y-0.5 transition-all"
          >
            <Home className="w-5 h-5" />
            <span>メンバー・コースをかえる</span>
          </button>
        </div>
      </div>
    </div>
  );
};
