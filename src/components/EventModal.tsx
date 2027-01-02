import React from 'react';
import {
  QUIZ_DIFFICULTIES,
  SQUARE_VISUAL_MAP,
  getCharacterById,
  getColorById,
  getItemById,
} from '../data/gameData';
import { JAPAN_GENRE_META, JAPAN_PREFECTURE_MAP } from '../data/japanTourData';
import type { ActiveEventModal, PlayerState, QuizDifficulty } from '../types/game';
import { withInlineKana } from '../utils/furigana';
import { CharacterAvatar } from './CharacterAvatar';
import { RubyText } from './RubyText';

interface EventModalProps {
  event: ActiveEventModal;
  player: PlayerState;
  otherPlayers: PlayerState[];
  onSelectQuizDifficulty: (difficulty: QuizDifficulty) => void;
  onAnswerQuiz: (choiceIndex: number) => void;
  onSelectSwapTarget: (targetId: string) => void;
  onSkipSwap: () => void;
  onConfirmEvent: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  event,
  player,
  otherPlayers,
  onSelectQuizDifficulty,
  onAnswerQuiz,
  onSelectSwapTarget,
  onSkipSwap,
  onConfirmEvent,
}) => {
  const color = getColorById(player.colorId);
  const char = getCharacterById(player.characterId);
  const vis = SQUARE_VISUAL_MAP[event.square.type];
  const activePlayersToSwap = otherPlayers.filter(
    (p) => p.finishedRank === null && p.id !== player.id
  );
  const activeDiff = event.quizDifficulty
    ? QUIZ_DIFFICULTIES.find((d) => d.id === event.quizDifficulty)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md lg:max-w-lg max-h-[92dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
        style={{ borderColor: vis.border }}
      >
        {/* Colored Player Header */}
        <div
          className="px-4 sm:px-5 py-3 sm:py-4 [@media(max-height:500px)]:py-2.5 flex items-center gap-3 border-b-2 shrink-0"
          style={{ backgroundColor: color.softBg, borderColor: vis.border }}
        >
          <div
            className="w-14 h-14 rounded-2xl bg-white border-[3px] flex items-center justify-center shrink-0"
            style={{ borderColor: color.hex }}
          >
            <CharacterAvatar characterId={char.id} size={46} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#5C6154]">
              {player.name || 'プレイヤー'} のイベント
            </p>
            <h2 className="text-xl font-extrabold text-[#2A2B25] flex items-center gap-1.5">
              <span aria-hidden="true">{event.square.emoji}</span>
              <span>
                {event.square.type === 'prefecture' ? (
                  <RubyText
                    text={withInlineKana(
                      event.square.prefectureName ?? event.square.title,
                      event.square.prefectureCode !== undefined
                        ? JAPAN_PREFECTURE_MAP[event.square.prefectureCode]?.kana
                        : undefined
                    )}
                  />
                ) : (
                  event.square.title
                )}
              </span>
              {activeDiff && (
                <span
                  className="ml-1 text-xs font-extrabold px-2 py-0.5 rounded-lg border"
                  style={{
                    backgroundColor: activeDiff.bg,
                    borderColor: activeDiff.border,
                    color: activeDiff.text,
                  }}
                >
                  {activeDiff.label}
                </span>
              )}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 [@media(max-height:500px)]:p-3.5 space-y-4 sm:space-y-5 [@media(max-height:500px)]:space-y-3 bg-[#FFFDF7] overflow-y-auto nice-scroll flex-1">
          {/* GOTOUCHI PREFECTURE QUIZ EVENT (Japan Tour) */}
          {event.square.type === 'prefecture' && event.quiz ? (
            (() => {
              const genreMeta = event.quiz.genre
                ? JAPAN_GENRE_META[event.quiz.genre]
                : null;
              const prefMeta =
                event.square.prefectureCode !== undefined
                  ? JAPAN_PREFECTURE_MAP[event.square.prefectureCode]
                  : undefined;
              const prefLabel = withInlineKana(
                event.square.prefectureName ?? event.square.title,
                prefMeta?.kana
              );
              const capLabel = event.square.capitalName
                ? withInlineKana(event.square.capitalName, prefMeta?.capitalKana)
                : '';
              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E0F2FE] border-2 border-[#38BDF8] text-xs sm:text-sm font-extrabold text-[#0C4A6E]">
                      <span>🗾</span>
                      <span>
                        <RubyText text={prefLabel} />
                        {capLabel ? (
                          <>
                            {'（'}
                            <RubyText text={capLabel} />
                            {'）'}
                          </>
                        ) : null}
                      </span>
                    </span>
                    {genreMeta && (
                      <span
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full border-2 text-xs font-extrabold"
                        style={{
                          backgroundColor: genreMeta.bg,
                          borderColor: genreMeta.border,
                          color: genreMeta.text,
                        }}
                      >
                        <span>{genreMeta.emoji}</span>
                        <RubyText text={genreMeta.label} />
                      </span>
                    )}
                  </div>

                  <p className="text-base sm:text-lg font-extrabold text-[#2A2B25] leading-relaxed text-center">
                    <RubyText text={event.quiz.question} />
                  </p>

                  {!event.quizResult ? (
                    <div className="space-y-2.5">
                      {event.quiz.choices.map((choice, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onAnswerQuiz(idx)}
                          className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-[#E0F2FE] border-2 border-[#38BDF8] shadow-[0_3px_0_#0284C7] text-base font-extrabold text-[#0C4A6E] active:translate-y-0.5 transition-all"
                        >
                          <RubyText text={choice} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center space-y-4">
                      <div
                        className={`relative overflow-hidden rounded-2xl p-4 border-2 animate-modal-pop space-y-2 ${
                          event.quizResult === 'correct'
                            ? 'bg-gradient-to-br from-[#DCFCE7] via-[#FEF9C3] to-[#E0F2FE] border-[#22C55E] text-[#14532D] shadow-[0_6px_18px_rgba(34,197,94,0.25)]'
                            : 'bg-[#FFEDD5] border-[#FB923C] text-[#7C2D12]'
                        }`}
                      >
                        {event.quizResult === 'correct' && (
                          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                            <span className="absolute left-3 bottom-2 text-lg animate-float-sparkle">✨</span>
                            <span
                              className="absolute right-4 bottom-2 text-lg animate-float-sparkle"
                              style={{ animationDelay: '0.18s' }}
                            >
                              ⭐
                            </span>
                            <span
                              className="absolute left-1/4 top-2 text-base animate-float-sparkle"
                              style={{ animationDelay: '0.32s' }}
                            >
                              🎊
                            </span>
                          </div>
                        )}
                        <p className="relative text-2xl font-extrabold">
                          {event.quizResult === 'correct'
                            ? '🎉 だいせいかい！'
                            : '😊 おしい！'}
                        </p>
                        <p className="relative text-sm sm:text-base font-extrabold">
                          {event.quizResult === 'correct' ? (
                            'つぎの ターンは ＋3マス すすめるよ！'
                          ) : (
                            <>
                              {'こたえは「'}
                              <RubyText text={event.quiz.choices[event.quiz.answerIndex]} />
                              {'」だったよ！'}
                            </>
                          )}
                        </p>
                        {event.quiz.explanation && (
                          <p className="relative text-xs sm:text-sm font-bold leading-relaxed bg-white/80 rounded-xl px-3 py-2 border border-black/10 text-[#2A2B25]">
                            {'💡 '}
                            <RubyText text={event.quiz.explanation} />
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={onConfirmEvent}
                        className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
                      >
                        {event.quizResult === 'correct'
                          ? 'やったー！（つぎ ＋3マス）'
                          : 'つぎへ'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          ) : event.square.type === 'quiz' ? (
            !event.quiz ? (
              /* Step 1: Choose difficulty */
              <div className="space-y-4">
                <div className="text-center space-y-1">
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#2A2B25]">
                    むずかしさを えらぼう！
                  </h3>
                  <p className="text-xs sm:text-sm font-bold text-[#5C6154]">
                    むずかしいほど たくさん まえに すすめるよ
                  </p>
                </div>

                <div className="space-y-2.5">
                  {QUIZ_DIFFICULTIES.map((diff) => (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => onSelectQuizDifficulty(diff.id)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border-2 active:translate-y-0.5 transition-all text-left"
                      style={{
                        backgroundColor: diff.bg,
                        borderColor: diff.border,
                        boxShadow: `0 4px 0 ${diff.lip}`,
                        color: diff.text,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl leading-none" aria-hidden="true">
                          {diff.emoji}
                        </span>
                        <div>
                          <div className="text-base sm:text-lg font-extrabold leading-tight">
                            {diff.label}
                          </div>
                          <div className="text-xs font-bold opacity-90">
                            {diff.description}
                          </div>
                        </div>
                      </div>
                      <span className="font-num text-xl font-extrabold shrink-0">
                        +{diff.reward}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Step 2: Riddle Question & Answer */
              <>
                <p className="text-base sm:text-lg font-extrabold text-[#2A2B25] leading-relaxed text-center">
                  {event.quiz.question}
                </p>

                {!event.quizResult ? (
                  <div className="space-y-2.5">
                    {event.quiz.choices.map((choice, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onAnswerQuiz(idx)}
                        className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-[#E0F2FE] border-2 border-[#38BDF8] shadow-[0_3px_0_#0284C7] text-base font-extrabold text-[#0C4A6E] active:translate-y-0.5 transition-all"
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <div
                      className={`relative overflow-hidden rounded-2xl p-4 border-2 animate-modal-pop ${
                        event.quizResult === 'correct'
                          ? event.quiz.difficulty === 'hard'
                            ? 'bg-gradient-to-br from-[#FEF3C7] via-[#FDE68A] to-[#DCFCE7] border-[#D97706] text-[#78350F] shadow-[0_6px_20px_rgba(217,119,6,0.28)]'
                            : 'bg-[#DCFCE7] border-[#22C55E] text-[#14532D]'
                          : 'bg-[#FFEDD5] border-[#FB923C] text-[#7C2D12]'
                      }`}
                    >
                      {event.quizResult === 'correct' && (
                        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                          <span className="absolute left-3 bottom-2 text-lg animate-float-sparkle">✨</span>
                          <span
                            className="absolute right-4 bottom-2 text-lg animate-float-sparkle"
                            style={{ animationDelay: '0.18s' }}
                          >
                            ⭐
                          </span>
                          <span
                            className="absolute left-1/4 top-3 text-base animate-float-sparkle"
                            style={{ animationDelay: '0.32s' }}
                          >
                            🎊
                          </span>
                        </div>
                      )}
                      <p className="relative text-2xl font-extrabold">
                        {event.quizResult === 'correct'
                          ? event.quiz.difficulty === 'hard'
                            ? '👑 ちょうだいせいかい！'
                            : '🎉 だいせいかい！'
                          : '😊 おしい！'}
                      </p>
                      <p className="relative mt-1 text-sm font-bold">
                        {event.quizResult === 'correct'
                          ? `すごい！${event.quiz.reward}マス すすむよ！`
                          : `こたえは「${event.quiz.choices[event.quiz.answerIndex]}」だったよ。つぎ がんばろう！`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onConfirmEvent}
                      className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
                    >
                      {event.quizResult === 'correct'
                        ? `${event.quiz.reward}マス すすむ！`
                        : 'つぎへ'}
                    </button>
                  </div>
                )}
              </>
            )
          ) : event.square.type === 'swap' ? (
            /* SWAP EVENT */
            <div className="space-y-4">
              <p className="text-sm sm:text-base font-bold text-[#3F4636] text-center leading-relaxed">
                {activePlayersToSwap.length > 0
                  ? 'いれかわりたい おともだちを えらぼう！（そのままでもOK）'
                  : 'ひとりあそびだから ラッキー！2マス すすめるよ。'}
              </p>
              {activePlayersToSwap.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto nice-scroll pr-1">
                  {activePlayersToSwap.map((target) => {
                    const tc = getColorById(target.colorId);
                    return (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => onSelectSwapTarget(target.id)}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white hover:bg-[#F3EEFF] border-2 transition-colors"
                        style={{ borderColor: tc.hex }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-9 h-9 rounded-full flex items-center justify-center border-2 shrink-0"
                            style={{ backgroundColor: tc.softBg, borderColor: tc.hex }}
                          >
                            <CharacterAvatar characterId={target.characterId} size={28} />
                          </span>
                          <span className="font-extrabold text-sm text-[#2A2B25] truncate">
                            {target.name}
                          </span>
                          {target.items.includes('charm') && (
                            <span className="text-xs font-extrabold text-emerald-700 shrink-0" title="おまもり">
                              🧿
                            </span>
                          )}
                        </div>
                        <span className="font-num text-xs font-extrabold text-[#5C6154] whitespace-nowrap">
                          {target.position}マス
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={onSkipSwap}
                    className="w-full py-2.5 rounded-2xl bg-[#F3F7EC] hover:bg-[#E2EBD4] border border-[#D5DEC6] text-sm font-bold text-[#3F4636]"
                  >
                    いれかわらない
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onConfirmEvent}
                  className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
                >
                  2マス すすむ！
                </button>
              )}
            </div>
          ) : event.square.type === 'item' ? (
            /* ITEM GET EVENT */
            (() => {
              const item = getItemById(event.grantedItemId ?? 'silver_dice');
              return (
                <div className="text-center space-y-4">
                  <div
                    className="relative overflow-hidden rounded-3xl p-5 border-[3px] space-y-2.5 animate-modal-pop"
                    style={{
                      backgroundColor: item.bg,
                      borderColor: item.border,
                      boxShadow: `0 6px 0 ${item.lip}33`,
                    }}
                  >
                    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                      <span className="absolute left-4 top-3 text-lg animate-float-sparkle">✨</span>
                      <span
                        className="absolute right-4 top-4 text-lg animate-float-sparkle"
                        style={{ animationDelay: '0.2s' }}
                      >
                        ⭐
                      </span>
                    </div>
                    <div className="relative text-6xl leading-none animate-fx-emoji-pop" aria-hidden="true">
                      {item.emoji}
                    </div>
                    <div className="relative inline-block px-3 py-0.5 rounded-full bg-white/90 border border-black/10 text-xs font-extrabold text-pink-700">
                      アイテム ゲット！
                    </div>
                    <h3
                      className="relative text-xl sm:text-2xl font-extrabold leading-tight"
                      style={{ color: item.text }}
                    >
                      {item.name}
                    </h3>
                    <p
                      className="relative text-xs sm:text-sm font-bold leading-relaxed opacity-90"
                      style={{ color: item.text }}
                    >
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onConfirmEvent}
                    className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
                  >
                    もらう！
                  </button>
                </div>
              );
            })()
          ) : event.square.type === 'master_dice' ? (
            /* MASTER DICE GET EVENT */
            <div className="text-center space-y-4">
              <div className="relative overflow-hidden rounded-3xl p-5 border-[3px] border-[#0891B2] square-master-dice shadow-[0_6px_0_#0E7490] space-y-2.5 animate-modal-pop">
                <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                  <span className="absolute left-4 top-3 text-lg animate-float-sparkle">✨</span>
                  <span
                    className="absolute right-4 top-4 text-lg animate-float-sparkle"
                    style={{ animationDelay: '0.2s' }}
                  >
                    ⭐
                  </span>
                </div>
                <div className="relative text-6xl leading-none animate-fx-emoji-pop" aria-hidden="true">
                  💎
                </div>
                <div className="relative inline-block px-3 py-0.5 rounded-full bg-white/90 border border-cyan-500 text-xs font-extrabold text-cyan-800">
                  でんせつの マス！
                </div>
                <h3 className="relative text-xl sm:text-2xl font-extrabold text-[#164E63] leading-tight">
                  マスターさいころ ゲット！
                </h3>
                <p className="relative text-xs sm:text-sm font-bold text-[#155E75] leading-relaxed">
                  うけとるために <strong>1ターン おやすみ</strong> に なるよ！
                  <br />
                  でも つぎの ターンは <strong>でめの 5ばい</strong> すすめるぞ！
                </p>
              </div>
              <button
                type="button"
                onClick={onConfirmEvent}
                className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
              >
                うけとる！（1回おやすみ）
              </button>
            </div>
          ) : (
            /* STANDARD FORWARD / BACK / BONUS ROLL / REST */
            <div className="text-center space-y-5">
              <div className="relative inline-flex items-center justify-center">
                {(event.square.type === 'forward' || event.square.type === 'bonus_roll') && (
                  <span
                    className="pointer-events-none absolute -top-2 -right-5 text-xl animate-fx-twinkle"
                    aria-hidden="true"
                  >
                    ✨
                  </span>
                )}
                <div
                  className={`text-5xl leading-none ${
                    event.square.type === 'forward' || event.square.type === 'bonus_roll'
                      ? 'animate-fx-emoji-pop'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  {event.square.emoji}
                </div>
              </div>
              <p className="text-base sm:text-lg font-extrabold text-[#2A2B25] leading-relaxed">
                {event.square.description}
              </p>
              {player.items.includes('charm') &&
                ((event.square.type === 'back' && player.position > 0) ||
                  event.square.type === 'rest') && (
                  <p className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border-2 border-emerald-400 text-xs font-extrabold text-emerald-800">
                    <span>🧿</span>
                    <span>おまもりで ふせげるよ！</span>
                  </p>
                )}
              <button
                type="button"
                onClick={onConfirmEvent}
                className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
              >
                {player.items.includes('charm') &&
                ((event.square.type === 'back' && player.position > 0) ||
                  event.square.type === 'rest')
                  ? '🧿 おまもりで ふせぐ！'
                  : event.square.type === 'forward'
                  ? `${event.square.delta ?? 1}マス すすむ！`
                  : event.square.type === 'back'
                  ? `${Math.abs(event.square.delta ?? 1)}マス もどる`
                  : event.square.type === 'bonus_roll'
                  ? 'もう1かい ふる！'
                  : 'わかった！'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
