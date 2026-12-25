import React from 'react';
import { X } from 'lucide-react';
import { getCharacterById, getColorById } from '../data/gameData';
import type { PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

export type TargetItemMode = 'reverse_dice' | 'sleep_pillow' | 'bomb';

interface TargetPlayerModalProps {
  mode: TargetItemMode;
  actor: PlayerState;
  candidates: PlayerState[];
  goalIndex: number;
  onSelectTarget: (targetId: string) => void;
  onCancel: () => void;
}

const MODE_THEME: Record<
  TargetItemMode,
  {
    emoji: string;
    title: string;
    subtitle: string;
    headerBg: string;
    border: string;
    text: string;
    btnBg: string;
    btnBorder: string;
    btnLip: string;
    btnText: string;
  }
> = {
  reverse_dice: {
    emoji: '⏪',
    title: '逆サイコロを つかう！',
    subtitle: '2ターンの あいだ ぎゃくに すすむ おともだちを えらぼう！',
    headerBg: '#EEF2FF',
    border: '#4F46E5',
    text: '#312E81',
    btnBg: '#FFFFFF',
    btnBorder: '#6366F1',
    btnLip: '#3730A3',
    btnText: '#312E81',
  },
  sleep_pillow: {
    emoji: '🛌',
    title: 'おやすみマクラを つかう！',
    subtitle: '2ターンの あいだ おやすみに する おともだちを えらぼう！',
    headerBg: '#F3E8FF',
    border: '#9333EA',
    text: '#581C87',
    btnBg: '#FFFFFF',
    btnBorder: '#A855F7',
    btnLip: '#6B21A8',
    btnText: '#581C87',
  },
  bomb: {
    emoji: '💣',
    title: 'バクダンを わたす！',
    subtitle: '2〜4ターンごに ばくはつ！（まわり3マスも まきこむよ！）だれに わたす？',
    headerBg: '#FEE2E2',
    border: '#DC2626',
    text: '#7F1D1D',
    btnBg: '#FFFFFF',
    btnBorder: '#EF4444',
    btnLip: '#991B1B',
    btnText: '#7F1D1D',
  },
};

export const TargetPlayerModal: React.FC<TargetPlayerModalProps> = ({
  mode,
  actor,
  candidates,
  goalIndex,
  onSelectTarget,
  onCancel,
}) => {
  const theme = MODE_THEME[mode];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={theme.title}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
        style={{ borderColor: theme.border }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b-2 shrink-0"
          style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-3xl leading-none shrink-0" aria-hidden="true">
              {theme.emoji}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold opacity-80 truncate" style={{ color: theme.text }}>
                {actor.name}
              </p>
              <h2 className="text-lg font-extrabold leading-tight" style={{ color: theme.text }}>
                {theme.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="やめる"
            className="p-2 rounded-xl hover:bg-black/5 shrink-0"
            style={{ color: theme.text }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto nice-scroll p-4 space-y-3 bg-[#FFFDF7]">
          <p className="text-xs sm:text-sm font-extrabold text-[#3F4636] text-center leading-relaxed">
            {theme.subtitle}
          </p>

          <div className="space-y-2.5">
            {candidates.map((target) => {
              const c = getColorById(target.colorId);
              const char = getCharacterById(target.characterId);
              const remain = Math.max(0, goalIndex - target.position);
              const revTurns = target.reverseDiceTurns ?? 0;

              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => onSelectTarget(target.id)}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border-2 active:translate-y-0.5 transition-all hover:brightness-[0.98]"
                  style={{
                    backgroundColor: theme.btnBg,
                    borderColor: theme.btnBorder,
                    boxShadow: `0 4px 0 ${theme.btnLip}33`,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center border-[2.5px] shrink-0"
                      style={{ backgroundColor: c.softBg, borderColor: c.hex }}
                    >
                      <CharacterAvatar characterId={char.id} size={32} />
                    </div>
                    <div className="min-w-0 text-left">
                      <p className="text-base font-extrabold text-[#2A2B25] truncate leading-tight">
                        {target.name}
                      </p>
                      <p className="text-[11px] font-bold text-[#6F533B] leading-tight mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>{c.name}</span>
                        {target.skipTurns > 0 && (
                          <span className="text-purple-700 font-extrabold">
                            💤おやすみ({target.skipTurns})
                          </span>
                        )}
                        {revTurns > 0 && (
                          <span className="text-indigo-700 font-extrabold">
                            ⏪ぎゃく({revTurns})
                          </span>
                        )}
                        {target.items.includes('charm') && (
                          <span className="text-emerald-700 font-extrabold">
                            🧿おまもり
                          </span>
                        )}
                        {target.activeRocket && (
                          <span className="text-sky-700 font-extrabold">
                            🚀ひこうちゅう
                          </span>
                        )}
                        {(target.activeBombs?.length ?? 0) > 0 && (
                          <span className="text-red-700 font-extrabold">
                            💣あと{Math.min(...(target.activeBombs ?? []).map((b) => b.turnsLeft))}
                          </span>
                        )}
                        {target.masterDicePending && (
                          <span className="text-cyan-700 font-extrabold">
                            💎マスター
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <span
                    className="font-num text-xs font-extrabold px-2.5 py-1 rounded-full border shrink-0 whitespace-nowrap"
                    style={{
                      backgroundColor: theme.headerBg,
                      borderColor: theme.border,
                      color: theme.text,
                    }}
                  >
                    あと{remain}マス
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#F8FAF3] border-t border-[#E2EBD4] shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2.5 rounded-2xl bg-white border-2 border-[#D5DEC6] text-sm font-extrabold text-[#3F4636] hover:bg-[#F3F7EC]"
          >
            やめる
          </button>
        </div>
      </div>
    </div>
  );
};
