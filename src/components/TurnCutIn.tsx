import React from 'react';
import { getCharacterById, getColorById } from '../data/gameData';
import type { PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface TurnCutInProps {
  player: PlayerState;
  cutInId: number;
  isBonus?: boolean;
  onDismiss: () => void;
}

/**
 * ターン切り替え時に画面を大胆に横切るカットイン演出
 */
export const TurnCutIn: React.FC<TurnCutInProps> = ({
  player,
  cutInId,
  isBonus = false,
  onDismiss,
}) => {
  const color = getColorById(player.colorId);
  const char = getCharacterById(player.characterId);

  return (
    <div
      key={cutInId}
      onClick={onDismiss}
      role="status"
      aria-live="assertive"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] animate-cutin-bg cursor-pointer overflow-hidden"
    >
      {/* Dynamic Diagonal Ribbon Slash */}
      <div
        className="w-[125vw] py-6 sm:py-8 border-y-[6px] border-white shadow-[0_18px_48px_rgba(0,0,0,0.38)] animate-cutin-banner flex items-center justify-center px-6"
        style={{
          background: `linear-gradient(135deg, ${color.hex} 0%, ${color.darkHex} 100%)`,
        }}
      >
        <div
          className="flex items-center justify-center gap-4 sm:gap-7 max-w-4xl w-full"
          style={{ transform: 'skewY(5deg)' }}
        >
          {/* Oversized Bouncing Character Emblem */}
          <div
            className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-white border-[5px] shadow-[0_10px_28px_rgba(0,0,0,0.28)] flex items-center justify-center shrink-0 animate-cutin-avatar"
            style={{ borderColor: color.ringHex }}
          >
            <CharacterAvatar characterId={char.id} size={96} className="w-[78%] h-[78%]" />
            <span
              className="absolute -bottom-2 -right-2 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm sm:text-base font-black border-[3px] border-white shadow-md"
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
            <p className="text-sm sm:text-xl font-extrabold tracking-wide opacity-95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]">
              {isBonus ? '⭐ ラッキー！ もう1かい！' : 'つぎは…'}
            </p>
            <p className="text-3xl sm:text-6xl font-extrabold leading-tight truncate drop-shadow-[0_4px_0_rgba(0,0,0,0.28)]">
              {player.name}
            </p>
            <p className="text-xl sm:text-3xl font-extrabold tracking-wider opacity-95 drop-shadow-[0_2px_0_rgba(0,0,0,0.22)]">
              のばん！
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
