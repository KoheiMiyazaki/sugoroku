import React from 'react';
import { getCharacterById, getColorById } from '../data/gameData';
import type { PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface TurnCutInProps {
  player: PlayerState;
  cutInId: number;
  isBonus?: boolean;
  rank?: number;
  remainingSteps?: number;
  onDismiss: () => void;
}

/**
 * ターン切り替え時に画面を大胆に横切るカットイン演出
 */
export const TurnCutIn: React.FC<TurnCutInProps> = ({
  player,
  cutInId,
  isBonus = false,
  rank,
  remainingSteps,
  onDismiss,
}) => {
  const color = getColorById(player.colorId);
  const char = getCharacterById(player.characterId);
  const isFinalStretch = remainingSteps !== undefined && remainingSteps > 0 && remainingSteps <= 4;

  return (
    <div
      key={cutInId}
      onClick={onDismiss}
      role="status"
      aria-live="assertive"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/32 backdrop-blur-[2px] animate-cutin-bg cursor-pointer overflow-hidden"
    >
      {/* Dynamic Diagonal Ribbon Slash */}
      <div
        className="relative w-[125vw] py-5 sm:py-8 [@media(max-height:500px)]:py-3.5 border-y-[5px] sm:border-y-[6px] border-white shadow-[0_18px_48px_rgba(0,0,0,0.38)] animate-cutin-banner flex items-center justify-center px-6 overflow-hidden"
        style={{
          background: isBonus
            ? `linear-gradient(135deg, #F59E0B 0%, ${color.hex} 60%, #D97706 100%)`
            : `linear-gradient(135deg, ${color.hex} 0%, ${color.darkHex} 100%)`,
        }}
      >
        {/* Kinetic Comic Speed Lines */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-45" aria-hidden="true">
          <div className="absolute top-[16%] left-0 w-48 h-1.5 rounded-full bg-white animate-cutin-speedline" />
          <div
            className="absolute top-[42%] left-0 w-64 h-2 rounded-full bg-white/80 animate-cutin-speedline"
            style={{ animationDelay: '0.14s' }}
          />
          <div
            className="absolute top-[72%] left-0 w-52 h-1.5 rounded-full bg-white animate-cutin-speedline"
            style={{ animationDelay: '0.28s' }}
          />
        </div>

        <div
          className="relative z-10 flex items-center justify-center gap-4 sm:gap-7 max-w-4xl w-full"
          style={{ transform: 'skewY(5deg)' }}
        >
          {/* Oversized Bouncing Character Emblem */}
          <div
            className="relative w-20 h-20 sm:w-32 sm:h-32 [@media(max-height:500px)]:w-20 [@media(max-height:500px)]:h-20 rounded-3xl bg-white border-[4px] sm:border-[5px] shadow-[0_10px_28px_rgba(0,0,0,0.28)] flex items-center justify-center shrink-0 animate-cutin-avatar"
            style={{ borderColor: isBonus ? '#FACC15' : color.ringHex }}
          >
            <CharacterAvatar characterId={char.id} size={96} className="w-[78%] h-[78%]" />
            <span
              className="absolute -bottom-2 -right-2 w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs sm:text-base font-black border-[3px] border-white shadow-md"
              style={{ backgroundColor: color.hex, color: color.textOnHex }}
              aria-hidden="true"
            >
              {color.symbol}
            </span>
          </div>

          {/* Bold Kinetic Typography */}
          <div
            className="min-w-0 animate-cutin-text"
            style={{ color: color.textOnHex }}
          >
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <p className="text-sm sm:text-xl [@media(max-height:500px)]:text-sm font-extrabold tracking-wide opacity-95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]">
                {isBonus ? '⭐ ラッキー！ もう1かい！' : isFinalStretch ? '🔥 ゴール目前！' : 'つぎは…'}
              </p>
              {rank !== undefined && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-[#2A2B25] text-[11px] sm:text-sm font-extrabold shadow-sm">
                  {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🏁'}
                  <span>{rank}位</span>
                  {remainingSteps !== undefined && remainingSteps > 0 && (
                    <span className="opacity-75">· あと{remainingSteps}</span>
                  )}
                </span>
              )}
            </div>
            <p className="text-3xl sm:text-6xl [@media(max-height:500px)]:text-4xl font-extrabold leading-tight truncate drop-shadow-[0_4px_0_rgba(0,0,0,0.28)]">
              {player.name}
            </p>
            <p className="text-lg sm:text-3xl [@media(max-height:500px)]:text-xl font-extrabold tracking-wider opacity-95 drop-shadow-[0_2px_0_rgba(0,0,0,0.22)]">
              {isBonus ? 'おかわりターン！' : 'のばん！'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
