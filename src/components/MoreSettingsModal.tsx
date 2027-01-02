import React from 'react';
import { Minus, Plus, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_ITEM_RATIOS,
  DEFAULT_JAPAN_REQUIRED_PREFECTURES,
  DEFAULT_MAX_WARP_TUNNELS,
  DEFAULT_SQUARE_RATIOS,
  ITEM_LIST,
  SQUARE_RATIO_ITEMS,
  SQUARE_VISUAL_MAP,
} from '../data/gameData';
import type { ConfigurableSquareType, GameSettings, ItemId } from '../types/game';

interface MoreSettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

const MIN_RATIO = 0;
const MAX_RATIO = 10;
const MIN_WARP_TUNNELS = 1;
const MAX_WARP_TUNNELS = 10;
const MIN_JAPAN_PREFS = 1;
const MAX_JAPAN_PREFS = 47;

export const MoreSettingsModal: React.FC<MoreSettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const itemTotal = ITEM_LIST.reduce(
    (sum, item) => sum + Math.max(0, settings.itemRatios[item.id] ?? 0),
    0
  );

  const squareTotal = SQUARE_RATIO_ITEMS.reduce(
    (sum, sq) => sum + Math.max(0, settings.squareRatios[sq.id] ?? 0),
    0
  );

  const handleChangeItemRatio = (id: ItemId, delta: number) => {
    const current = settings.itemRatios[id] ?? 0;
    const next = Math.max(MIN_RATIO, Math.min(MAX_RATIO, current + delta));
    if (next === current) return;
    onUpdateSettings({
      itemRatios: {
        ...settings.itemRatios,
        [id]: next,
      },
    });
  };

  const handleChangeSquareRatio = (id: ConfigurableSquareType, delta: number) => {
    const current = settings.squareRatios[id] ?? 0;
    const next = Math.max(MIN_RATIO, Math.min(MAX_RATIO, current + delta));
    if (next === current) return;
    onUpdateSettings({
      squareRatios: {
        ...settings.squareRatios,
        [id]: next,
      },
    });
  };

  const handleChangeMaxWarpTunnels = (delta: number) => {
    const current = settings.maxWarpTunnels ?? DEFAULT_MAX_WARP_TUNNELS;
    const next = Math.max(MIN_WARP_TUNNELS, Math.min(MAX_WARP_TUNNELS, current + delta));
    if (next === current) return;
    onUpdateSettings({ maxWarpTunnels: next });
  };

  const handleChangeJapanRequiredPrefectures = (delta: number) => {
    const current =
      settings.japanRequiredPrefectures ?? DEFAULT_JAPAN_REQUIRED_PREFECTURES;
    const next = Math.max(MIN_JAPAN_PREFS, Math.min(MAX_JAPAN_PREFS, current + delta));
    if (next === current) return;
    onUpdateSettings({ japanRequiredPrefectures: next });
  };

  const handleResetRecommended = () => {
    onUpdateSettings({
      exactGoal: false,
      itemRatios: { ...DEFAULT_ITEM_RATIOS },
      squareRatios: { ...DEFAULT_SQUARE_RATIOS },
      maxWarpTunnels: DEFAULT_MAX_WARP_TUNNELS,
      japanRequiredPrefectures: DEFAULT_JAPAN_REQUIRED_PREFECTURES,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="いろんな設定"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#FFFBEB] border-b-2 border-[#E2EBD4] shrink-0">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#2A2B25] flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-amber-600 shrink-0" />
            <span>いろんな設定</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="とじる"
            className="p-2 rounded-xl hover:bg-amber-100 text-[#5C6154]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto nice-scroll p-4 sm:p-5 space-y-6 bg-[#FFFDF7]">
          {/* Section -1: Goal Rule */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2A2B25]">
                🏁 ゴールの ルール
              </h3>
              <span className="text-xs font-bold text-[#5C6154]">
                おすすめ：超えてもOK
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="ゴールのルール">
              <button
                type="button"
                aria-pressed={!settings.exactGoal}
                onClick={() => onUpdateSettings({ exactGoal: false })}
                className={`p-3 rounded-2xl border-2 text-left transition-all active:scale-[0.98] ${
                  !settings.exactGoal
                    ? 'bg-[#DCFCE7] border-[#22C55E] shadow-[0_3px_0_#16A34A] text-[#14532D]'
                    : 'bg-white border-[#DFE5D2] text-[#5C6154] hover:bg-[#F8FAF3]'
                }`}
              >
                <div className="text-sm font-extrabold">🏁 超えてもOK</div>
                <div className="text-[11px] font-bold opacity-85 mt-0.5">
                  こえたら そのままゴール
                </div>
              </button>
              <button
                type="button"
                aria-pressed={settings.exactGoal}
                onClick={() => onUpdateSettings({ exactGoal: true })}
                className={`p-3 rounded-2xl border-2 text-left transition-all active:scale-[0.98] ${
                  settings.exactGoal
                    ? 'bg-[#FFF8DE] border-[#F59E0B] shadow-[0_3px_0_#D97706] text-[#78350F]'
                    : 'bg-white border-[#DFE5D2] text-[#5C6154] hover:bg-[#F8FAF3]'
                }`}
              >
                <div className="text-sm font-extrabold">🎯 ピッタリのみ</div>
                <div className="text-[11px] font-bold opacity-85 mt-0.5">
                  こえたら おりかえし
                </div>
              </button>
            </div>
          </section>

          {/* Section 0: Max Warp Tunnels */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2A2B25]">
                🌀 ワープトンネルの さいだい数
              </h3>
              <span className="text-xs font-bold text-[#5C6154]">
                こえると ふるい トンネルから きえるよ
              </span>
            </div>

            <div className="rounded-2xl p-3.5 border-2 border-[#7C3AED] bg-[#EDE9FE] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#4C1D95] leading-tight">
                  コース内に のこる かず
                </p>
                <p className="text-[11px] font-bold text-[#5B21B6] leading-tight mt-0.5">
                  おすすめ：{DEFAULT_MAX_WARP_TUNNELS}つ
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleChangeMaxWarpTunnels(-1)}
                  disabled={(settings.maxWarpTunnels ?? DEFAULT_MAX_WARP_TUNNELS) <= MIN_WARP_TUNNELS}
                  aria-label="ワープトンネルの最大数をへらす"
                  className="w-9 h-9 rounded-xl bg-white border-2 border-[#7C3AED]/40 flex items-center justify-center hover:bg-purple-50 active:scale-95 disabled:opacity-35"
                >
                  <Minus className="w-4 h-4 text-[#4C1D95]" />
                </button>
                <span className="font-num min-w-[3.2rem] text-center text-lg font-extrabold text-[#4C1D95]">
                  {settings.maxWarpTunnels ?? DEFAULT_MAX_WARP_TUNNELS}つ
                </span>
                <button
                  type="button"
                  onClick={() => handleChangeMaxWarpTunnels(1)}
                  disabled={(settings.maxWarpTunnels ?? DEFAULT_MAX_WARP_TUNNELS) >= MAX_WARP_TUNNELS}
                  aria-label="ワープトンネルの最大数をふやす"
                  className="w-9 h-9 rounded-xl bg-white border-2 border-[#7C3AED]/40 flex items-center justify-center hover:bg-purple-50 active:scale-95 disabled:opacity-35"
                >
                  <Plus className="w-4 h-4 text-[#4C1D95]" />
                </button>
              </div>
            </div>
          </section>

          {/* Section 0.5: Japan Tour Required Prefectures */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2A2B25]">
                🗾 日本いっしゅう：ゴールに必要な都道府県数
              </h3>
              <span className="text-xs font-bold text-[#5C6154]">
                1〜47都道府県（おすすめ：{DEFAULT_JAPAN_REQUIRED_PREFECTURES}）
              </span>
            </div>

            <div className="rounded-2xl p-3.5 border-2 border-[#0284C7] bg-[#E0F2FE] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#0C4A6E] leading-tight">
                  クリアする 都道府県の かず
                </p>
                <p className="text-[11px] font-bold text-[#0369A1] leading-tight mt-0.5">
                  とまる・とおるだけで クリアに なるよ！
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleChangeJapanRequiredPrefectures(-1)}
                  disabled={
                    (settings.japanRequiredPrefectures ??
                      DEFAULT_JAPAN_REQUIRED_PREFECTURES) <= MIN_JAPAN_PREFS
                  }
                  aria-label="ゴールに必要な都道府県数をへらす"
                  className="w-9 h-9 rounded-xl bg-white border-2 border-[#0284C7]/40 flex items-center justify-center hover:bg-sky-50 active:scale-95 disabled:opacity-35"
                >
                  <Minus className="w-4 h-4 text-[#0C4A6E]" />
                </button>
                <span className="font-num min-w-[4.2rem] text-center text-lg font-extrabold text-[#0C4A6E]">
                  {settings.japanRequiredPrefectures ??
                    DEFAULT_JAPAN_REQUIRED_PREFECTURES}
                  <span className="text-xs font-bold ml-0.5">/47</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleChangeJapanRequiredPrefectures(1)}
                  disabled={
                    (settings.japanRequiredPrefectures ??
                      DEFAULT_JAPAN_REQUIRED_PREFECTURES) >= MAX_JAPAN_PREFS
                  }
                  aria-label="ゴールに必要な都道府県数をふやす"
                  className="w-9 h-9 rounded-xl bg-white border-2 border-[#0284C7]/40 flex items-center justify-center hover:bg-sky-50 active:scale-95 disabled:opacity-35"
                >
                  <Plus className="w-4 h-4 text-[#0C4A6E]" />
                </button>
              </div>
            </div>
          </section>

          {/* Section 1: Item Appearance Ratios */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2A2B25]">
                🎁 アイテムの でやすさ（比率）
              </h3>
              <span className="text-xs font-bold text-[#5C6154]">
                かずが おおきいほど でやすいよ
              </span>
            </div>

            {itemTotal === 0 && (
              <p className="text-xs font-extrabold text-amber-800 bg-amber-100 border border-amber-300 rounded-xl px-3 py-2">
                ぜんぶ 0 だと「シルバーサイコロ」だけ でるよ
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ITEM_LIST.map((item) => {
                const value = settings.itemRatios[item.id] ?? 0;
                const percent =
                  itemTotal > 0 ? Math.round((value / itemTotal) * 100) : 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl p-3 border-2 flex items-center justify-between gap-2.5"
                    style={{
                      backgroundColor: item.bg,
                      borderColor: item.border,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {item.emoji}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="text-sm font-extrabold truncate leading-tight"
                          style={{ color: item.text }}
                        >
                          {item.name}
                        </p>
                        <p
                          className="font-num text-[11px] font-bold opacity-80 leading-tight mt-0.5"
                          style={{ color: item.text }}
                        >
                          {itemTotal > 0 ? `約 ${percent}%` : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleChangeItemRatio(item.id, -1)}
                        disabled={value <= MIN_RATIO}
                        aria-label={`${item.name}の比率をへらす`}
                        className="w-8 h-8 rounded-xl bg-white border-2 border-black/15 flex items-center justify-center hover:bg-stone-50 active:scale-95 disabled:opacity-35"
                      >
                        <Minus className="w-4 h-4 text-[#2A2B25]" />
                      </button>
                      <span
                        className="font-num w-6 text-center text-base font-extrabold"
                        style={{ color: item.text }}
                      >
                        {value}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleChangeItemRatio(item.id, 1)}
                        disabled={value >= MAX_RATIO}
                        aria-label={`${item.name}の比率をふやす`}
                        className="w-8 h-8 rounded-xl bg-white border-2 border-black/15 flex items-center justify-center hover:bg-stone-50 active:scale-95 disabled:opacity-35"
                      >
                        <Plus className="w-4 h-4 text-[#2A2B25]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 2: Course Square Ratios */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2A2B25]">
                🗺️ コースの マスの わりあい（比率）
              </h3>
              <span className="text-xs font-bold text-[#5C6154]">
                つぎの ゲームの コースに はんえいされるよ
              </span>
            </div>

            {squareTotal === 0 && (
              <p className="text-xs font-extrabold text-amber-800 bg-amber-100 border border-amber-300 rounded-xl px-3 py-2">
                ぜんぶ 0 だと「なにもなし」の マスだけになるよ
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SQUARE_RATIO_ITEMS.map((sq) => {
                const vis = SQUARE_VISUAL_MAP[sq.id];
                const value = settings.squareRatios[sq.id] ?? 0;
                const percent =
                  squareTotal > 0 ? Math.round((value / squareTotal) * 100) : 0;

                return (
                  <div
                    key={sq.id}
                    className="rounded-2xl p-3 border-2 flex items-center justify-between gap-2.5"
                    style={{
                      backgroundColor: vis.bg,
                      borderColor: vis.border,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {sq.emoji}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="text-sm font-extrabold truncate leading-tight"
                          style={{ color: vis.text }}
                        >
                          {sq.label}
                        </p>
                        <p
                          className="font-num text-[11px] font-bold opacity-80 leading-tight mt-0.5"
                          style={{ color: vis.text }}
                        >
                          {squareTotal > 0 ? `約 ${percent}%` : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleChangeSquareRatio(sq.id, -1)}
                        disabled={value <= MIN_RATIO}
                        aria-label={`${sq.label}の比率をへらす`}
                        className="w-8 h-8 rounded-xl bg-white border-2 border-black/15 flex items-center justify-center hover:bg-stone-50 active:scale-95 disabled:opacity-35"
                      >
                        <Minus className="w-4 h-4 text-[#2A2B25]" />
                      </button>
                      <span
                        className="font-num w-6 text-center text-base font-extrabold"
                        style={{ color: vis.text }}
                      >
                        {value}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleChangeSquareRatio(sq.id, 1)}
                        disabled={value >= MAX_RATIO}
                        aria-label={`${sq.label}の比率をふやす`}
                        className="w-8 h-8 rounded-xl bg-white border-2 border-black/15 flex items-center justify-center hover:bg-stone-50 active:scale-95 disabled:opacity-35"
                      >
                        <Plus className="w-4 h-4 text-[#2A2B25]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F8FAF3] border-t-2 border-[#E2EBD4] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetRecommended}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E0F2FE] hover:bg-[#BAE6FD] border-2 border-[#38BDF8] shadow-[0_3px_0_#0284C7] text-[#0C4A6E] text-sm font-extrabold whitespace-nowrap active:translate-y-0.5 transition-all"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>おすすめ</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-2xl toy-btn-primary text-sm font-extrabold whitespace-nowrap"
          >
            けってい！
          </button>
        </div>
      </div>
    </div>
  );
};
