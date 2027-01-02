import React, { useEffect, useState } from 'react';
import { getCharacterById, getColorById } from '../data/gameData';
import type { PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import { Dice3DCube, FACE_ROTATIONS } from './Dice3D';

interface DiceRollOverlayProps {
  visible: boolean;
  targetValue: number;
  rollId: number;
  player: PlayerState;
  landed: boolean;
  goalIndex?: number;
  multiplier?: number;
  isGamble?: boolean;
  isReverse?: boolean;
  isStar?: boolean;
  isMaster?: boolean;
  quizBonusSteps?: number;
  isJapanTour?: boolean;
}

/**
 * 盤面の上でオーソドックスな3Dサイコロ（1=赤丸、他=黒丸、黒枠）が転がりバウンドする演出
 */
export const DiceRollOverlay: React.FC<DiceRollOverlayProps> = ({
  visible,
  targetValue,
  rollId,
  player,
  landed,
  goalIndex,
  multiplier = 1,
  isGamble = false,
  isReverse = false,
  isStar = false,
  isMaster = false,
  quizBonusSteps = 0,
  isJapanTour = false,
}) => {
  const color = getColorById(player.colorId);
  const char = getCharacterById(player.characterId);
  const [rotation, setRotation] = useState<{ x: number; y: number; z: number }>({
    x: 240,
    y: 360,
    z: 90,
  });

  useEffect(() => {
    if (!visible) return;
    const target = FACE_ROTATIONS[Math.min(6, Math.max(1, targetValue))];
    setRotation({
      x: target.x - 900,
      y: target.y - 1080,
      z: -180,
    });

    const raf = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        setRotation({
          x: target.x,
          y: target.y,
          z: 0,
        });
      });
      return () => cancelAnimationFrame(raf2);
    });
    return () => cancelAnimationFrame(raf);
  }, [visible, targetValue, rollId]);

  if (!visible) return null;

  const starBonus = isStar ? 10 : 0;
  const quizBonus = quizBonusSteps > 0 ? quizBonusSteps : 0;
  const totalSteps = targetValue * multiplier + starBonus + quizBonus;
  const isExactGoal =
    !isJapanTour &&
    !isReverse &&
    goalIndex !== undefined &&
    player.position + totalSteps === goalIndex;
  const overshoot =
    !isJapanTour && !isReverse && goalIndex !== undefined
      ? player.position + totalSteps - goalIndex
      : 0;
  const willBounce = !isJapanTour && !isReverse && goalIndex !== undefined && overshoot > 0;
  const isHighRoll =
    !isReverse && (targetValue >= 5 || multiplier > 1 || isStar || isMaster || quizBonus > 0);

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center bg-[#1F2419]/24 backdrop-blur-[1.5px]"
      aria-live="polite"
    >
      <div
        key={rollId}
        className={`relative flex flex-col items-center justify-center gap-3 sm:gap-5 [@media(max-height:500px)]:gap-2 px-6 sm:px-9 py-5 sm:py-8 [@media(max-height:500px)]:py-3.5 rounded-[2rem] sm:rounded-[2.25rem] bg-[#FDF8EB]/95 border-[3px] shadow-[0_18px_42px_rgba(35,30,20,0.28)] min-w-[270px] sm:min-w-[360px] max-w-[92vw] max-h-[92dvh] overflow-hidden ${
          landed && isHighRoll ? 'ring-4 ring-amber-400/80' : ''
        } ${landed && isExactGoal ? 'ring-4 ring-rose-400/85' : ''}`}
        style={{
          borderColor:
            landed && isExactGoal
              ? '#E11D48'
              : isStar
              ? '#C026D3'
              : isMaster
              ? '#0891B2'
              : landed && isHighRoll
              ? '#D97706'
              : '#7B5E44',
        }}
      >
        {/* Golden starburst on landing high roll or exact goal */}
        {landed && (isHighRoll || isExactGoal) && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <div
              className="w-96 h-96 animate-dice-burst"
              style={{
                background: isExactGoal
                  ? 'repeating-conic-gradient(from 0deg, rgba(244,63,94,0.22) 0deg 12deg, transparent 12deg 24deg)'
                  : 'repeating-conic-gradient(from 0deg, rgba(245,158,11,0.24) 0deg 12deg, transparent 12deg 24deg)',
              }}
            />
          </div>
        )}

        {/* Player header */}
        <div className="relative z-10 flex flex-col items-center gap-1.5">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {isStar && (
              <span className="px-3 py-0.5 rounded-full text-xs sm:text-sm font-extrabold border-2 shadow-sm animate-modal-pop bg-gradient-to-r from-yellow-100 via-pink-100 to-sky-100 border-fuchsia-500 text-purple-900">
                🌟 スターむてきモード！（＋10マス）
              </span>
            )}
            {isMaster && (
              <span className="px-3 py-0.5 rounded-full text-xs sm:text-sm font-extrabold border-2 shadow-sm animate-modal-pop bg-gradient-to-r from-yellow-100 via-cyan-100 to-amber-100 border-cyan-600 text-cyan-950">
                💎 伝説のマスターサイコロ！（5ばい！）
              </span>
            )}
            {isReverse && (
              <span className="px-3 py-0.5 rounded-full text-xs sm:text-sm font-extrabold border-2 shadow-sm animate-modal-pop bg-indigo-100 border-indigo-500 text-indigo-900">
                ⏪ 逆サイコロ！うしろへ もどる！
              </span>
            )}
            {isGamble && (
              <span className="px-3 py-0.5 rounded-full text-xs sm:text-sm font-extrabold border-2 shadow-sm animate-modal-pop bg-rose-100 border-rose-500 text-rose-900">
                🎰 1・1・1・6・6・6！
              </span>
            )}
            {!isMaster && multiplier > 1 && (
              <span className="px-3 py-0.5 rounded-full text-xs sm:text-sm font-extrabold border-2 shadow-sm animate-modal-pop bg-amber-100 border-amber-500 text-amber-900">
                {multiplier === 3 ? '🥇 3ばいサイコロ！' : '🥈 2ばいサイコロ！'}
              </span>
            )}
            {quizBonus > 0 && (
              <span className="px-3 py-0.5 rounded-full text-xs sm:text-sm font-extrabold border-2 shadow-sm animate-modal-pop bg-emerald-100 border-emerald-500 text-emerald-900">
                🎁 クイズせいかいボーナス！（＋{quizBonus}マス）
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border-[2.5px] flex items-center justify-center shadow-sm"
              style={{ borderColor: color.hex }}
            >
              <CharacterAvatar characterId={char.id} size={28} />
            </div>
            <span className="text-base sm:text-lg font-extrabold text-[#3E2F21]">
              {player.name}
            </span>
          </div>
        </div>

        {/* 3D Rolling Arena */}
        <div className="relative z-10 w-52 h-36 sm:w-64 sm:h-44 [@media(max-height:500px)]:h-28 [@media(max-height:500px)]:scale-90 flex items-center justify-center">
          <div
            className="absolute inset-x-3 bottom-2 h-14 sm:h-16 rounded-full bg-[#E9DEC6] border border-[#C6B18F] opacity-85"
            aria-hidden="true"
          />

          <span
            aria-hidden="true"
            className="absolute bottom-4 w-24 h-12 rounded-full border-4 border-[#111827]/45 animate-dice-impact"
          />

          <span
            aria-hidden="true"
            className="absolute bottom-5 w-24 h-7 rounded-full bg-black/40 blur-[6px] animate-dice-shadow"
          />

          <div className="relative z-10 mb-4 animate-dice-throw-arc">
            <Dice3DCube
              value={targetValue}
              size={88}
              rotation={rotation}
              transitionDurationMs={1020}
              isGamble={isGamble}
              isMaster={isMaster}
              isStar={isStar}
            />
          </div>
        </div>

        {/* Result readout */}
        <div className="relative z-10 min-h-[2.2rem] sm:min-h-[2.7rem] flex flex-col items-center justify-center gap-1">
          {landed ? (
            <>
              <p className="text-lg sm:text-2xl font-extrabold text-[#2A2218] animate-modal-pop leading-none">
                <span
                  className="font-num text-2xl sm:text-3xl mr-1"
                  style={{ color: targetValue === 1 ? '#E53935' : '#111827' }}
                >
                  {targetValue}
                </span>
                {multiplier > 1 || isStar || quizBonus > 0 ? (
                  <>
                    <span className="font-num text-lg sm:text-xl text-amber-700 mx-1">
                      {multiplier > 1 ? `× ${multiplier}` : ''}
                      {isStar ? ' ＋ 10' : ''}
                      {quizBonus > 0 ? ` ＋ ${quizBonus}` : ''} ＝ {totalSteps}
                    </span>
                    <span className="text-base sm:text-lg">
                      {isReverse ? 'マス もどる！' : 'マス！'}
                    </span>
                  </>
                ) : isReverse ? (
                  <span className="text-indigo-700">マス もどる！</span>
                ) : (
                  <span>が でた！</span>
                )}
              </p>
              {isReverse ? (
                <span className="text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-300 animate-modal-pop">
                  ⏪ {isJapanTour ? totalSteps : Math.min(player.position, totalSteps)}マス うしろへ！
                </span>
              ) : isExactGoal ? (
                <span className="text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300 animate-modal-pop">
                  🏁 ピッタリ ゴール！！
                </span>
              ) : willBounce ? (
                <span className="text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300 animate-modal-pop">
                  ↩️ おりかえし {overshoot}マス！
                </span>
              ) : isHighRoll ? (
                <span className="text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 animate-modal-pop">
                  🎉 おおあたり！
                </span>
              ) : null}
            </>
          ) : (
            <p className="text-sm sm:text-base font-extrabold text-[#6F533B]">
              コロコロ 転がってるよ…
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
