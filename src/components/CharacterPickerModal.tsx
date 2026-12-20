import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  CHARACTER_CATEGORIES,
  CHARACTER_DATA,
  getCharacterById,
  getColorById,
} from '../data/gameData';
import type { CharacterCategoryId, PlayerConfig } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface CharacterPickerModalProps {
  player: PlayerConfig;
  playerIndex: number;
  usedCharacterIds: Map<string, string>; // characterId -> player name
  onSelectCharacter: (characterId: string) => void;
  onClose: () => void;
}

export const CharacterPickerModal: React.FC<CharacterPickerModalProps> = ({
  player,
  playerIndex,
  usedCharacterIds,
  onSelectCharacter,
  onClose,
}) => {
  const currentChar = getCharacterById(player.characterId);
  const color = getColorById(player.colorId);
  const [activeCategory, setActiveCategory] = useState<CharacterCategoryId>(
    currentChar.category
  );

  const filtered = CHARACTER_DATA.filter((c) => c.category === activeCategory);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="キャラクターえらび"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 sm:py-4 [@media(max-height:500px)]:py-2 border-b-2 shrink-0"
          style={{ backgroundColor: color.softBg, borderColor: color.ringHex }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0"
              style={{ backgroundColor: color.hex, color: color.textOnHex }}
            >
              {color.symbol}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#5C6154]">
                {playerIndex + 1}ばんめ · {color.name}
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#2A2B25] truncate">
                {player.name.trim() || `プレイヤー${playerIndex + 1}`} の キャラをえらぼう
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="とじる"
            className="w-10 h-10 rounded-2xl bg-white/90 hover:bg-white border border-black/10 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5 text-[#2A2B25]" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 sm:p-4 pb-2.5 sm:pb-3 [@media(max-height:500px)]:p-2.5 bg-[#F8FAF3] border-b border-[#E2EBD4] shrink-0">
          {CHARACTER_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-3 [@media(max-height:500px)]:py-2 rounded-2xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all border-2 ${
                  active
                    ? 'bg-white text-[#2A2B25] border-[#F59E0B] shadow-[0_3px_0_#D97706]'
                    : 'bg-white/60 text-[#5C6154] border-[#DFE5D2] hover:bg-white'
                }`}
              >
                <span className="text-lg leading-none" aria-hidden="true">
                  {cat.emoji}
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Character Grid */}
        <div className="p-3.5 sm:p-5 overflow-y-auto nice-scroll grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3 bg-[#FFFDF7] flex-1">
          {filtered.map((char) => {
            const isSelected = player.characterId === char.id;
            const otherOwner = usedCharacterIds.get(char.id);
            const takenByOther = Boolean(otherOwner && !isSelected);

            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  onSelectCharacter(char.id);
                  onClose();
                }}
                className={`relative flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${
                  isSelected
                    ? 'scale-[1.02] shadow-[0_4px_0_rgba(0,0,0,0.14)]'
                    : 'border-[#E2EBD4] bg-white hover:border-[#F59E0B] hover:-translate-y-0.5'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: color.softBg,
                        borderColor: color.hex,
                      }
                    : undefined
                }
              >
                {isSelected && (
                  <span
                    className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: color.hex, color: color.textOnHex }}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center border border-black/5"
                  style={{ backgroundColor: char.accentBg }}
                >
                  <CharacterAvatar characterId={char.id} size={68} />
                </div>
                <span className="text-sm font-extrabold text-[#2A2B25] whitespace-nowrap">
                  {char.name}
                </span>
                {takenByOther && (
                  <span className="text-[11px] font-bold text-[#7A7F72] truncate max-w-full">
                    {otherOwner}も選択中
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#F8FAF3] border-t border-[#E2EBD4] flex items-center justify-between">
          <p className="text-xs font-bold text-[#5C6154]">
            おなじキャラも えらべるよ。いろで みわけよう！
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white border-2 border-[#D5DEC6] text-sm font-bold text-[#2A2B25] hover:bg-[#F3F7EC] whitespace-nowrap"
          >
            もどる
          </button>
        </div>
      </div>
    </div>
  );
};
