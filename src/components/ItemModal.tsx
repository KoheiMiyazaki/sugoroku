import React from 'react';
import { Backpack, X } from 'lucide-react';
import { ITEM_LIST, getCharacterById, getColorById } from '../data/gameData';
import type { ItemId, PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface ItemModalProps {
  player: PlayerState;
  itemUsedThisTurn: boolean;
  multiplierActive: number;
  gambleActive: boolean;
  starActive: boolean;
  canUseWarp: boolean;
  canUseRoadblock: boolean;
  canUsePuddle: boolean;
  hasGatherTargets: boolean;
  hasPlayersAhead: boolean;
  onUseItem: (itemId: ItemId) => void;
  onClose: () => void;
}

export const ItemModal: React.FC<ItemModalProps> = ({
  player,
  itemUsedThisTurn,
  multiplierActive,
  gambleActive,
  starActive,
  canUseWarp,
  canUseRoadblock,
  canUsePuddle,
  hasGatherTargets,
  hasPlayersAhead,
  onUseItem,
  onClose,
}) => {
  const color = getColorById(player.colorId);
  const char = getCharacterById(player.characterId);

  const counts = player.items.reduce<Partial<Record<ItemId, number>>>(
    (acc, id) => {
      acc[id] = (acc[id] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const ownedItems = ITEM_LIST.filter((item) => (counts[item.id] ?? 0) > 0);

  const getDisabledReason = (itemId: ItemId): string | null => {
    if (itemId === 'charm') {
      return 'もっていると じどうで 発動するよ！';
    }
    if (itemUsedThisTurn) {
      return 'このターンは もう つかえないよ';
    }
    if ((itemId === 'silver_dice' || itemId === 'gold_dice') && multiplierActive > 1) {
      return `このターンは すでに ${multiplierActive}ばい！`;
    }
    if (itemId === 'gamble_dice' && gambleActive) {
      return 'このターンは もう つかってるよ！';
    }
    if (itemId === 'star' && starActive) {
      return 'もう スターが 発動ちゅう！';
    }
    if (itemId === 'warp_pickaxe' && !canUseWarp) {
      return 'えらべる マスが ないよ';
    }
    if (itemId === 'roadblock' && !canUseRoadblock) {
      return 'おける マスが ないよ';
    }
    if (itemId === 'puddle' && !canUsePuddle) {
      return 'おける マスが ないよ';
    }
    if (itemId === 'gather_whistle' && !hasGatherTargets) {
      return 'よべる おともだちが いないよ';
    }
    if (itemId === 'shuffle_bag' && !hasGatherTargets) {
      return 'まぜあう おともだちが いないよ';
    }
    if (itemId === 'ball' && !hasPlayersAhead) {
      return 'まえに おともだちが いないよ';
    }
    if (
      (itemId === 'reverse_dice' || itemId === 'sleep_pillow' || itemId === 'bomb') &&
      !hasGatherTargets
    ) {
      return 'えらべる おともだちが いないよ';
    }
    if (itemId === 'rocket' && player.activeRocket) {
      return `いま ロケットで とんでるよ（あと${player.activeRocket.turnsLeft}ターン）`;
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="アイテム"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
        style={{ borderColor: color.hex }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 border-b-2 shrink-0"
          style={{ backgroundColor: color.softBg, borderColor: color.hex }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl bg-white border-[2.5px] flex items-center justify-center shrink-0"
              style={{ borderColor: color.hex }}
            >
              <CharacterAvatar characterId={char.id} size={34} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-[#5C6154] truncate">
                {player.name}
              </p>
              <h2 className="text-lg font-extrabold text-[#2A2B25] flex items-center gap-1.5 leading-tight">
                <Backpack className="w-5 h-5 text-[#7B5E44] shrink-0" />
                <span>もってる アイテム</span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="とじる"
            className="p-2 rounded-xl hover:bg-black/5 text-[#3F4636] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto nice-scroll p-4 space-y-3 bg-[#FFFDF7]">
          {(itemUsedThisTurn ||
            multiplierActive > 1 ||
            gambleActive ||
            starActive ||
            (player.reverseDiceTurns ?? 0) > 0 ||
            (player.activeBombs?.length ?? 0) > 0 ||
            player.activeRocket) && (
            <div className="space-y-1.5">
              {itemUsedThisTurn && (
                <div className="px-3.5 py-2 rounded-2xl bg-stone-100 border-2 border-stone-300 text-xs sm:text-sm font-extrabold text-stone-700 text-center">
                  アイテムは 1ターンに 1つまで！（このターンは もう つかったよ）
                </div>
              )}
              {starActive && (
                <div className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-yellow-100 via-pink-100 to-sky-100 border-2 border-fuchsia-400 text-xs sm:text-sm font-extrabold text-purple-900 text-center">
                  🌟 スター発動ちゅう！（でめ＋10マス・むてきモード！）
                </div>
              )}
              {(player.reverseDiceTurns ?? 0) > 0 && (
                <div className="px-3.5 py-2 rounded-2xl bg-indigo-100 border-2 border-indigo-400 text-xs sm:text-sm font-extrabold text-indigo-900 text-center">
                  ⏪ 逆サイコロちゅう！（あと {player.reverseDiceTurns}ターン ぎゃくに すすむよ）
                </div>
              )}
              {(player.activeBombs?.length ?? 0) > 0 && (
                <div className="px-3.5 py-2 rounded-2xl bg-red-100 border-2 border-red-400 text-xs sm:text-sm font-extrabold text-red-900 text-center">
                  💣 バクダンを もってるよ！（あと {Math.min(...(player.activeBombs ?? []).map((b) => b.turnsLeft))}ターンで ばくはつ！）
                </div>
              )}
              {multiplierActive > 1 && (
                <div className="px-3.5 py-2 rounded-2xl bg-amber-100 border-2 border-amber-400 text-xs sm:text-sm font-extrabold text-amber-900 text-center">
                  {multiplierActive === 5
                    ? '💎 伝説のマスターサイコロ！（でめの 5ばい！）'
                    : multiplierActive === 3
                    ? '🥇 このターンの サイコロは 3ばい！'
                    : '🥈 このターンの サイコロは 2ばい！'}
                </div>
              )}
              {gambleActive && (
                <div className="px-3.5 py-2 rounded-2xl bg-rose-100 border-2 border-rose-400 text-xs sm:text-sm font-extrabold text-rose-900 text-center">
                  🎰 ギャンブルサイコロ（1,1,1,6,6,6）を セットちゅう！
                </div>
              )}
              {player.activeRocket && (
                <div className="px-3.5 py-2 rounded-2xl bg-sky-100 border-2 border-sky-400 text-xs sm:text-sm font-extrabold text-sky-900 text-center">
                  🚀 ロケット ひこうちゅう！（あと {player.activeRocket.turnsLeft}ターンで ちゃくりく！）
                </div>
              )}
            </div>
          )}

          {ownedItems.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <div className="text-5xl leading-none" aria-hidden="true">
                🎁
              </div>
              <p className="text-base font-extrabold text-[#3E2F21]">
                まだ アイテムを もっていないよ
              </p>
              <p className="text-xs font-bold text-[#6F533B]">
                「あいてむ」マスに とまると もらえるよ！
              </p>
            </div>
          ) : (
            ownedItems.map((item) => {
              const count = counts[item.id] ?? 0;
              const disabledReason = getDisabledReason(item.id);
              const disabled = disabledReason !== null;
              const isPassiveCharm = item.id === 'charm';

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-3.5 border-2 space-y-2.5 transition-opacity ${
                    disabled && !isPassiveCharm ? 'opacity-65' : ''
                  }`}
                  style={{
                    backgroundColor: item.bg,
                    borderColor: item.border,
                    boxShadow: `0 4px 0 ${item.lip}33`,
                  }}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl leading-none shrink-0 mt-0.5" aria-hidden="true">
                      {item.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className="text-base font-extrabold leading-tight flex items-center gap-1.5"
                          style={{ color: item.text }}
                        >
                          <span>{item.name}</span>
                          {isPassiveCharm && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-white border border-green-500 text-green-800 whitespace-nowrap">
                              じどう発動
                            </span>
                          )}
                        </h3>
                        <span
                          className="font-num px-2 py-0.5 rounded-full text-xs font-extrabold bg-white border-2 shrink-0"
                          style={{ borderColor: item.border, color: item.text }}
                        >
                          ×{count}
                        </span>
                      </div>
                      <p
                        className="text-xs font-bold leading-snug mt-1 opacity-90"
                        style={{ color: item.text }}
                      >
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onUseItem(item.id)}
                    className={`w-full py-2.5 rounded-xl text-sm font-extrabold transition-all active:translate-y-0.5 ${
                      isPassiveCharm
                        ? 'bg-emerald-50 border-2 border-emerald-400 text-emerald-900 cursor-default'
                        : disabled
                        ? 'bg-white/70 border border-black/15 text-[#6F533B] cursor-not-allowed'
                        : 'toy-btn-primary'
                    }`}
                  >
                    {disabled ? disabledReason : 'つかう！'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#F8FAF3] border-t border-[#E2EBD4] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-white border-2 border-[#D5DEC6] text-sm font-extrabold text-[#3F4636] hover:bg-[#F3F7EC]"
          >
            とじる
          </button>
        </div>
      </div>
    </div>
  );
};
