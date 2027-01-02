import React, { useMemo, useState } from 'react';
import {
  Mic,
  MicOff,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHARACTER_CATEGORIES,
  COURSE_OPTIONS,
  DEFAULT_JAPAN_REQUIRED_PREFECTURES,
  GAME_CONFIG,
  PLAYER_COLORS,
  getCharacterById,
  getColorById,
} from '../data/gameData';
import type {
  GameSettings,
  PlayerConfig,
  SavedGameState,
  WinRecord,
} from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import { CharacterPickerModal } from './CharacterPickerModal';
import { MoreSettingsModal } from './MoreSettingsModal';
import { PWAInstallButton } from './PWAInstallButton';

interface SetupScreenProps {
  players: PlayerConfig[];
  settings: GameSettings;
  savedGame: SavedGameState | null;
  winRecords: WinRecord[];
  onChangePlayerCount: (count: number) => void;
  onUpdatePlayer: (index: number, patch: Partial<PlayerConfig>) => void;
  onSelectColorWithSwap: (playerIndex: number, colorId: string) => void;
  onRandomizeAll: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartGame: () => void;
  onResumeGame: () => void;
  onDiscardSavedGame: () => void;
  onClearRecords: () => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  players,
  settings,
  savedGame,
  winRecords,
  onChangePlayerCount,
  onUpdatePlayer,
  onSelectColorWithSwap,
  onRandomizeAll,
  onUpdateSettings,
  onStartGame,
  onResumeGame,
  onDiscardSavedGame,
  onClearRecords,
}) => {
  const [editingPlayerIndex, setEditingPlayerIndex] = useState<number | null>(null);
  const [showRecords, setShowRecords] = useState(false);
  const [showMoreSettings, setShowMoreSettings] = useState(false);

  const usedCharacterIds = useMemo(() => {
    const map = new Map<string, string>();
    players.forEach((p, idx) => {
      if (editingPlayerIndex === idx) return;
      map.set(p.characterId, p.name.trim() || `P${idx + 1}`);
    });
    return map;
  }, [players, editingPlayerIndex]);

  const ownerByColorId = useMemo(() => {
    const map = new Map<string, number>();
    players.forEach((p, idx) => map.set(p.colorId, idx));
    return map;
  }, [players]);

  const activeCategoryLabel = (charId: string) => {
    const catId = getCharacterById(charId).category;
    return CHARACTER_CATEGORIES.find((c) => c.id === catId)?.label ?? '';
  };

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Top Bar: single row, 3 clean zones */}
      <header
        className="w-full max-w-7xl mx-auto px-4 sm:px-6 pb-2 flex items-center justify-between gap-4"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        <div className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#2A2B25] whitespace-nowrap shrink-0">
          {GAME_CONFIG.appTitle}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          {winRecords.length > 0 && (
            <button
              type="button"
              onClick={() => setShowRecords(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-[#D5DEC6] text-xs sm:text-sm font-bold text-[#3F4636] whitespace-nowrap shrink-0 transition-colors"
            >
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <span>きろく</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ commentaryEnabled: !settings.commentaryEnabled })
            }
            aria-label={
              settings.commentaryEnabled
                ? 'じっきょうをオフにする'
                : 'じっきょうをオンにする'
            }
            title={
              settings.commentaryEnabled ? 'じっきょう：オン' : 'じっきょう：オフ'
            }
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              settings.commentaryEnabled
                ? 'bg-[#FFFBEB] hover:bg-amber-100 border-[#F59E0B]'
                : 'bg-white hover:bg-stone-50 border-[#D5DEC6]'
            }`}
          >
            {settings.commentaryEnabled ? (
              <Mic className="w-5 h-5 text-amber-600" />
            ) : (
              <MicOff className="w-5 h-5 text-[#8A9080]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            aria-label={settings.soundEnabled ? 'おとをけす' : 'おとをだす'}
            title={settings.soundEnabled ? 'こうかおん：オン' : 'こうかおん：オフ'}
            className="w-10 h-10 rounded-xl bg-white hover:bg-amber-50 border border-[#D5DEC6] flex items-center justify-center shrink-0 transition-colors"
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-[#2A2B25]" />
            ) : (
              <VolumeX className="w-5 h-5 text-[#8A9080]" />
            )}
          </button>
        </div>
      </header>

      <main
        className="flex-1 w-full max-w-7xl mx-auto pb-28 sm:pb-12 pt-3 space-y-5 sm:space-y-6 [@media(max-height:500px)]:space-y-4 [@media(max-height:500px)]:pt-1"
        style={{
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Hero Intro */}
        <section className="text-center max-w-2xl mx-auto space-y-1.5 sm:space-y-2 py-1 sm:py-2">
          <h1 className="text-2xl sm:text-5xl [@media(max-height:500px)]:text-2xl font-extrabold text-[#2A2B25] leading-tight text-balance">
            みんなで ゴールを めざそう！
          </h1>
          <p className="text-sm sm:text-base font-bold text-[#5C6154]">
            1〜10にん · どうぶつ・きょうりゅう・おとこのこ・おんなのこ · いろで わかりやすい
          </p>
        </section>

        {/* Resume Saved Game Banner */}
        {savedGame && savedGame.screen === 'PLAYING' && (
          <section className="rounded-3xl bg-[#FFFBEB] border-2 border-[#F59E0B] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_4px_0_rgba(217,119,6,0.2)]">
            <div className="space-y-1">
              <p className="text-base sm:text-lg font-extrabold text-[#78350F]">
                さっきの ゲームの つづきが あるよ
              </p>
              <p className="text-xs sm:text-sm font-bold text-[#92400E]">
                {savedGame.players.length}にん · ラウンド {savedGame.roundNumber} ·{' '}
                {savedGame.settings?.courseId === 'japan' ||
                savedGame.board.some((s) => s.type === 'prefecture')
                  ? `🗾 日本いっしゅう（もくひょう ${savedGame.settings?.japanRequiredPrefectures ?? DEFAULT_JAPAN_REQUIRED_PREFECTURES}都道府県）`
                  : `${savedGame.board.length}マス`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onResumeGame}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl toy-btn-primary text-sm font-extrabold whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>つづきから</span>
              </button>
              <button
                type="button"
                onClick={onDiscardSavedGame}
                className="px-4 py-2.5 rounded-2xl bg-white border border-amber-300 text-xs sm:text-sm font-bold text-[#78350F] hover:bg-amber-50 whitespace-nowrap"
              >
                けす
              </button>
            </div>
          </section>
        )}

        {/* Game Settings Panel */}
        <section className="rounded-3xl board-card p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Player Count */}
            <div className="lg:col-span-4 space-y-2">
              <p className="text-xs font-extrabold text-[#5C6154]">あそぶ にんずう（さいだい10にん）</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onChangePlayerCount(players.length - 1)}
                  disabled={players.length <= GAME_CONFIG.minPlayers}
                  aria-label="にんずうをへらす"
                  className="w-12 h-12 rounded-2xl bg-white border-2 border-[#D5DEC6] shadow-[0_3px_0_#B7C4A2] flex items-center justify-center hover:bg-[#F3F7EC] active:translate-y-0.5 disabled:opacity-40"
                >
                  <Minus className="w-5 h-5 text-[#2A2B25]" />
                </button>
                <div className="flex-1 text-center py-2 px-3 rounded-2xl bg-[#F3F7EC] border border-[#D5DEC6]">
                  <span className="font-num text-3xl font-bold text-[#2A2B25] leading-none">
                    {players.length}
                  </span>
                  <span className="ml-1.5 text-sm font-extrabold text-[#5C6154]">にん</span>
                </div>
                <button
                  type="button"
                  onClick={() => onChangePlayerCount(players.length + 1)}
                  disabled={players.length >= GAME_CONFIG.maxPlayers}
                  aria-label="にんずうをふやす"
                  className="w-12 h-12 rounded-2xl bg-white border-2 border-[#D5DEC6] shadow-[0_3px_0_#B7C4A2] flex items-center justify-center hover:bg-[#F3F7EC] active:translate-y-0.5 disabled:opacity-40"
                >
                  <Plus className="w-5 h-5 text-[#2A2B25]" />
                </button>
              </div>
            </div>

            {/* Course Selector */}
            <div className="lg:col-span-5 space-y-2">
              <p className="text-xs font-extrabold text-[#5C6154]">コースの ながさ</p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {COURSE_OPTIONS.map((course) => {
                  const active = settings.courseId === course.id;
                  const isJapan = course.id === 'japan';
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => onUpdateSettings({ courseId: course.id })}
                      className={`px-1 py-2.5 rounded-2xl border-2 text-center transition-all ${
                        active
                          ? isJapan
                            ? 'bg-[#E0F2FE] border-[#0284C7] shadow-[0_3px_0_#0369A1] text-[#0C4A6E]'
                            : 'bg-[#FFF8DE] border-[#F59E0B] shadow-[0_3px_0_#D97706] text-[#78350F]'
                          : 'bg-white border-[#DFE5D2] text-[#5C6154] hover:bg-[#F8FAF3]'
                      }`}
                    >
                      <div className="text-lg leading-none" aria-hidden="true">
                        {course.emoji}
                      </div>
                      <div className="mt-1 text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                        {isJapan ? '日本いっしゅう' : `${course.totalSquares}マス`}
                      </div>
                      {isJapan && (
                        <div className="text-[9px] font-bold opacity-80 whitespace-nowrap leading-tight">
                          47都道府県
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Options */}
            <div className="lg:col-span-3 flex flex-col gap-2">
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={onRandomizeAll}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-[#E0F2FE] hover:bg-[#BAE6FD] border-2 border-[#38BDF8] shadow-[0_3px_0_#0284C7] text-[#0C4A6E] text-xs sm:text-sm font-extrabold whitespace-nowrap active:translate-y-0.5 transition-all"
                >
                  <Shuffle className="w-4 h-4 shrink-0" />
                  <span>おまかせセット</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowMoreSettings(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] border-2 border-[#F59E0B] shadow-[0_3px_0_#D97706] text-[#78350F] text-xs sm:text-sm font-extrabold whitespace-nowrap active:translate-y-0.5 transition-all"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span>いろんな設定</span>
                </button>
              </div>
            </div>
          </div>

          {/* Goal Rule Selector */}
          <div className="pt-4 border-t border-[#E2EBD4] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-[#5C6154]">ゴールの ルール</p>
              <p className="text-[11px] sm:text-xs font-bold text-[#7A7F72]">
                {settings.exactGoal
                  ? 'ゴールを こえたら おりかえし！ピッタリとまろう'
                  : 'ゴールを こえても そのまま ゴールイン！（おすすめ）'}
              </p>
            </div>
            <div
              className="grid grid-cols-2 gap-2 sm:w-auto shrink-0"
              role="group"
              aria-label="ゴールのルール"
            >
              <button
                type="button"
                aria-pressed={!settings.exactGoal}
                onClick={() => onUpdateSettings({ exactGoal: false })}
                className={`px-3.5 sm:px-4 py-2 rounded-2xl border-2 text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all active:translate-y-0.5 ${
                  !settings.exactGoal
                    ? 'bg-[#DCFCE7] border-[#22C55E] shadow-[0_3px_0_#16A34A] text-[#14532D]'
                    : 'bg-white border-[#DFE5D2] text-[#5C6154] hover:bg-[#F8FAF3]'
                }`}
              >
                🏁 超えてもOK
              </button>
              <button
                type="button"
                aria-pressed={settings.exactGoal}
                onClick={() => onUpdateSettings({ exactGoal: true })}
                className={`px-3.5 sm:px-4 py-2 rounded-2xl border-2 text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all active:translate-y-0.5 ${
                  settings.exactGoal
                    ? 'bg-[#FFF8DE] border-[#F59E0B] shadow-[0_3px_0_#D97706] text-[#78350F]'
                    : 'bg-white border-[#DFE5D2] text-[#5C6154] hover:bg-[#F8FAF3]'
                }`}
              >
                🎯 ピッタリのみ
              </button>
            </div>
          </div>

          {/* Japan Tour Required Prefectures Selector */}
          {settings.courseId === 'japan' && (
            <div className="pt-4 border-t border-[#E2EBD4] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5">
                <p className="text-xs font-extrabold text-[#0C4A6E]">
                  🗾 ゴールに ひつような 都道府県（とどうふけん）の数
                </p>
                <p className="text-[11px] sm:text-xs font-bold text-[#5C6154]">
                  ぜんぶで47都道府県！とまると ごとうちクイズ（せいかいで つぎ＋3マス！）
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      japanRequiredPrefectures: Math.max(
                        1,
                        (settings.japanRequiredPrefectures ??
                          DEFAULT_JAPAN_REQUIRED_PREFECTURES) - 1
                      ),
                    })
                  }
                  disabled={
                    (settings.japanRequiredPrefectures ??
                      DEFAULT_JAPAN_REQUIRED_PREFECTURES) <= 1
                  }
                  aria-label="ゴールに必要な都道府県数をへらす"
                  className="w-10 h-10 rounded-xl bg-white border-2 border-[#38BDF8] shadow-[0_2px_0_#0284C7] flex items-center justify-center hover:bg-sky-50 active:translate-y-0.5 disabled:opacity-40"
                >
                  <Minus className="w-4 h-4 text-[#0C4A6E]" />
                </button>
                <div className="min-w-[6.5rem] text-center py-1.5 px-3 rounded-xl bg-[#E0F2FE] border border-[#7DD3FC]">
                  <span className="font-num text-xl font-extrabold text-[#0C4A6E] leading-none">
                    {settings.japanRequiredPrefectures ??
                      DEFAULT_JAPAN_REQUIRED_PREFECTURES}
                  </span>
                  <span className="ml-1 text-xs font-extrabold text-[#0369A1]">
                    / 47
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      japanRequiredPrefectures: Math.min(
                        47,
                        (settings.japanRequiredPrefectures ??
                          DEFAULT_JAPAN_REQUIRED_PREFECTURES) + 1
                      ),
                    })
                  }
                  disabled={
                    (settings.japanRequiredPrefectures ??
                      DEFAULT_JAPAN_REQUIRED_PREFECTURES) >= 47
                  }
                  aria-label="ゴールに必要な都道府県数をふやす"
                  className="w-10 h-10 rounded-xl bg-white border-2 border-[#38BDF8] shadow-[0_2px_0_#0284C7] flex items-center justify-center hover:bg-sky-50 active:translate-y-0.5 disabled:opacity-40"
                >
                  <Plus className="w-4 h-4 text-[#0C4A6E]" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Player Registration Cards */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#2A2B25]">
              プレイヤーを とうろくしよう
            </h2>
            <p className="text-xs sm:text-sm font-bold text-[#5C6154]">
              なまえ・キャラクター・いろ をえらんでね
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
            {players.map((player, index) => {
              const color = getColorById(player.colorId);
              const char = getCharacterById(player.characterId);

              return (
                <article
                  key={player.id}
                  className="rounded-3xl p-4 sm:p-5 border-2 transition-colors"
                  style={{
                    backgroundColor: color.softBg,
                    borderColor: color.hex,
                    boxShadow: `0 4px 0 ${color.darkHex}33`,
                  }}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* Character Picker Trigger */}
                    <button
                      type="button"
                      onClick={() => setEditingPlayerIndex(index)}
                      aria-label={`${index + 1}ばんめのキャラクターをかえる`}
                      className="group relative flex flex-col items-center gap-1 shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 rounded-2xl"
                    >
                      <div
                        className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-white border-[3px] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform"
                        style={{ borderColor: color.hex }}
                      >
                        <CharacterAvatar characterId={char.id} size={64} />
                      </div>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap"
                        style={{
                          backgroundColor: color.hex,
                          color: color.textOnHex,
                        }}
                      >
                        キャラ変更
                      </span>
                    </button>

                    {/* Name + Selected Info */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#3F4636] whitespace-nowrap">
                          {index + 1}ばんめ · {color.name}
                        </span>
                        <span className="text-xs font-bold text-[#5C6154] truncate">
                          {activeCategoryLabel(char.id)} / {char.name}
                        </span>
                      </div>

                      <div className="relative">
                        <input
                          type="text"
                          value={player.name}
                          maxLength={GAME_CONFIG.maxPlayerNameLength}
                          placeholder={`P${index + 1}`}
                          onChange={(e) =>
                            onUpdatePlayer(index, {
                              name: e.target.value.slice(0, GAME_CONFIG.maxPlayerNameLength),
                            })
                          }
                          aria-label={`${index + 1}ばんめのなまえ（さいだい5もじ）`}
                          className="w-full h-11 pl-3.5 pr-12 rounded-xl bg-white border-2 border-black/15 text-base font-extrabold text-[#2A2B25] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2A2B25]"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-num text-[11px] font-bold text-[#8A9080]">
                          {player.name.length}/{GAME_CONFIG.maxPlayerNameLength}
                        </span>
                      </div>

                      {/* Color Swatch Selector (10 distinct colors) */}
                      <div className="pt-0.5">
                        <div className="flex flex-wrap gap-1.5">
                          {PLAYER_COLORS.map((swatch) => {
                            const isActive = swatch.id === player.colorId;
                            const ownerIdx = ownerByColorId.get(swatch.id);
                            const usedByOther =
                              ownerIdx !== undefined && ownerIdx !== index;

                            return (
                              <button
                                key={swatch.id}
                                type="button"
                                onClick={() =>
                                  onSelectColorWithSwap(index, swatch.id)
                                }
                                title={
                                  usedByOther
                                    ? `${swatch.name}（${ownerIdx + 1}ばんめといれかえ）`
                                    : swatch.name
                                }
                                aria-label={swatch.name}
                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition-transform ${
                                  isActive
                                    ? 'scale-110 ring-[3px] ring-[#2A2B25] ring-offset-1'
                                    : usedByOther
                                    ? 'opacity-45 hover:opacity-85 hover:scale-105'
                                    : 'opacity-90 hover:opacity-100 hover:scale-105 border border-black/15'
                                }`}
                                style={{
                                  backgroundColor: swatch.hex,
                                  color: swatch.textOnHex,
                                }}
                              >
                                {isActive ? '✓' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Desktop Primary Start CTA */}
        <div className="hidden sm:flex justify-center pt-2">
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center justify-center gap-3 px-12 py-4 rounded-3xl toy-btn-primary text-xl font-extrabold whitespace-nowrap"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>ゲームを はじめる！</span>
          </button>
        </div>
      </main>

      {/* Mobile Sticky Bottom Start Button (stays well within 15% viewport cap) */}
      <div
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 pt-2.5 bg-[#F3F7EC]/95 backdrop-blur-sm border-t border-[#D5DEC6]"
        style={{
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        <button
          type="button"
          onClick={onStartGame}
          className="w-full inline-flex items-center justify-center gap-2.5 py-3 [@media(max-height:500px)]:py-2.5 rounded-2xl toy-btn-primary text-base sm:text-lg font-extrabold whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{players.length}にんで スタート！</span>
        </button>
      </div>

      {/* Character Picker Modal */}
      {editingPlayerIndex !== null && players[editingPlayerIndex] && (
        <CharacterPickerModal
          player={players[editingPlayerIndex]}
          playerIndex={editingPlayerIndex}
          usedCharacterIds={usedCharacterIds}
          onSelectCharacter={(characterId) =>
            onUpdatePlayer(editingPlayerIndex, { characterId })
          }
          onClose={() => setEditingPlayerIndex(null)}
        />
      )}

      {/* Win Records Modal */}
      {showRecords && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowRecords(false)}
        >
          <div
            className="w-full max-w-md max-h-[82dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2EBD4]">
              <h3 className="text-lg font-extrabold text-[#2A2B25] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>これまでの きろく</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowRecords(false)}
                aria-label="とじる"
                className="p-2 rounded-xl hover:bg-[#F3F7EC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto nice-scroll space-y-2.5">
              {winRecords.map((rec, i) => {
                const c = getColorById(rec.lastColorId);
                return (
                  <div
                    key={rec.name}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white border border-[#E2EBD4]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-num text-sm font-bold text-[#5C6154] w-5 text-center">
                        {i + 1}
                      </span>
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0"
                        style={{ backgroundColor: c.softBg, borderColor: c.hex }}
                      >
                        <CharacterAvatar characterId={rec.lastCharacterId} size={32} />
                      </div>
                      <span className="font-extrabold text-sm text-[#2A2B25] truncate">
                        {rec.name}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-num text-sm font-extrabold text-amber-600">
                        {rec.wins}かい 1位
                      </div>
                      <div className="text-[11px] font-bold text-[#7A7F72]">
                        {rec.plays}かいプレイ
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-3 bg-[#F8FAF3] border-t border-[#E2EBD4] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onClearRecords();
                  setShowRecords(false);
                }}
                className="text-xs font-bold text-rose-600 hover:underline"
              >
                きろくをリセット
              </button>
              <button
                type="button"
                onClick={() => setShowRecords(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#D5DEC6] text-xs font-extrabold"
              >
                とじる
              </button>
            </div>
          </div>
        </div>
      )}
      {/* More Settings Modal */}
      {showMoreSettings && (
        <MoreSettingsModal
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setShowMoreSettings(false)}
        />
      )}
    </div>
  );
};
