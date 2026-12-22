/**
 * 熱狂的スポーツ実況アナウンサー MP3 再生エンジン（完全排他・先勝ちロック制御）
 *
 * 設計指針:
 * 1. 先勝ち完全排他（音声重ね鳴り100%防止）:
 *    先に再生された音声が鳴り終わるまで（＋短い息継ぎ余韻の間）、
 *    次に再生対象になった音声は割り込みも予約もせず完全にスキップする。
 * 2. 画面遷移待機（isBlocking）:
 *    現在再生中の音声が 'critical' カテゴリのときのみ、完了まで画面遷移を待機する。
 *    （スキップされた音声は待機を発生させない）
 * 3. 重複防止シャッフルバッグ:
 *    各カテゴリの全バリエーションを使い切るまで同じ音声を繰り返さない。
 * 4. 自動再生制限やオフライン未取得時でも安全タイムアウトで進行を絶対に止めない。
 */

import {
  COMMENTARY_LINES,
  COMMENTARY_PRIORITY,
  COMMENTARY_SAMPLE_AUDIO,
  type CommentaryCategory,
  type CommentaryLine,
  type CommentaryPriority,
} from '../data/commentaryData';

export interface CommentaryVars {
  name?: string;
  target?: string;
  dice?: number;
  delta?: number;
  rank?: number;
}

const DEFAULT_VOLUME = 0.92;
const DEFAULT_SAFETY_TIMEOUT_MS = 5200;
const POST_CLIP_BREATH_MS = 220;

let currentAudio: HTMLAudioElement | null = null;
let currentPriority: CommentaryPriority | null = null;
let activeCleanup: (() => void) | null = null;
let activeIdlePromise: Promise<void> | null = null;
let isLocked = false;
let unlocked = false;

// 一度再生した音声インスタンスを保持（2回目以降の即時再生）
const audioCache = new Map<string, HTMLAudioElement>();

// カテゴリごとのシャッフルバッグ（同じセリフの連続・早期重複を防止）
const shuffleBags = new Map<CommentaryCategory, number[]>();
const lastSpokenIndex = new Map<CommentaryCategory, number>();

function isSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.Audio !== 'undefined';
}

function getOrCreateAudio(src: string): HTMLAudioElement {
  let el = audioCache.get(src);
  if (!el) {
    el = new window.Audio(src);
    el.preload = 'auto';
    el.volume = DEFAULT_VOLUME;
    audioCache.set(src, el);
  }
  return el;
}

function pickLine(category: CommentaryCategory): CommentaryLine | null {
  const pool = COMMENTARY_LINES[category];
  if (!pool || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];

  let bag = shuffleBags.get(category);
  if (!bag || bag.length === 0) {
    bag = Array.from({ length: pool.length }, (_, i) => i);
    // Fisher-Yates shuffle
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    // バッグの切れ目で直前と同じ音声が連続しないよう調整
    const lastIdx = lastSpokenIndex.get(category);
    if (lastIdx !== undefined && bag[bag.length - 1] === lastIdx && bag.length > 1) {
      [bag[bag.length - 1], bag[0]] = [bag[0], bag[bag.length - 1]];
    }
    shuffleBags.set(category, bag);
  }

  const nextIdx = bag.pop()!;
  lastSpokenIndex.set(category, nextIdx);
  return pool[nextIdx];
}

function isBusy(): boolean {
  if (isLocked || activeIdlePromise !== null) return true;
  if (currentAudio && !currentAudio.paused && !currentAudio.ended) return true;
  return false;
}

function stopCurrent() {
  if (activeCleanup) {
    const fn = activeCleanup;
    activeCleanup = null;
    fn();
  }
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  currentPriority = null;
  activeIdlePromise = null;
  isLocked = false;
}

/**
 * 先勝ち完全排他再生:
 * すでに他の音声が再生中（または終了直後の息継ぎ余韻中）であれば、
 * 割り込みも予約も一切行わず、即座にスキップする。
 */
function playFirstWins(src: string, priority: CommentaryPriority): Promise<void> {
  if (!isSupported() || !src) {
    return Promise.resolve();
  }

  if (isBusy()) {
    return Promise.resolve();
  }

  let audio: HTMLAudioElement;
  try {
    audio = getOrCreateAudio(src);
    if (!audio.paused && !audio.ended) {
      return Promise.resolve();
    }
    audio.volume = DEFAULT_VOLUME;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore if metadata not yet loaded
    }
  } catch {
    return Promise.resolve();
  }

  // audio.play() を呼ぶ前に同期ロックを取得し、同一フレーム内の二重再生も100%防ぐ
  isLocked = true;
  currentAudio = audio;
  currentPriority = priority;

  let resolved = false;
  let safetyTimer: number | null = null;
  let breathTimer: number | null = null;
  let resolveIdle!: () => void;

  const promise = new Promise<void>((resolve) => {
    resolveIdle = resolve;
  });
  activeIdlePromise = promise;

  const finalize = () => {
    if (activeIdlePromise === promise) {
      activeIdlePromise = null;
      currentPriority = null;
      isLocked = false;
    }
    if (currentAudio === audio) {
      currentAudio = null;
    }
    resolveIdle();
  };

  const finishPlayback = (withBreath: boolean) => {
    if (resolved) return;
    resolved = true;

    audio.removeEventListener('ended', handleEnded);
    audio.removeEventListener('error', handleError);
    audio.removeEventListener('loadedmetadata', handleMeta);

    if (safetyTimer !== null) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }

    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // ignore
    }

    if (activeCleanup === cancelWait) {
      activeCleanup = null;
    }

    if (withBreath) {
      breathTimer = window.setTimeout(() => {
        breathTimer = null;
        finalize();
      }, POST_CLIP_BREATH_MS);
    } else {
      if (breathTimer !== null) {
        window.clearTimeout(breathTimer);
        breathTimer = null;
      }
      finalize();
    }
  };

  const handleEnded = () => finishPlayback(true);
  const handleError = () => finishPlayback(true);
  const handleMeta = () => {
    if (resolved || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    if (safetyTimer !== null) window.clearTimeout(safetyTimer);
    const ms = Math.min(6200, Math.max(1200, (audio.duration + 0.65) * 1000));
    safetyTimer = window.setTimeout(() => finishPlayback(true), ms);
  };
  const cancelWait = () => {
    if (breathTimer !== null) {
      window.clearTimeout(breathTimer);
      breathTimer = null;
    }
    finishPlayback(false);
  };

  activeCleanup = cancelWait;

  audio.addEventListener('ended', handleEnded);
  audio.addEventListener('error', handleError);
  audio.addEventListener('loadedmetadata', handleMeta);

  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    handleMeta();
  } else {
    safetyTimer = window.setTimeout(() => finishPlayback(true), DEFAULT_SAFETY_TIMEOUT_MS);
  }

  try {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // 自動再生制限・オフライン未取得時は進行を妨げずロック解放
        finishPlayback(false);
      });
    }
  } catch {
    finishPlayback(false);
  }

  return promise;
}

export const commentary = {
  isSupported,

  /** 現在何らかの実況音声が再生中（または終了直後の余韻ロック中）か */
  isPlaying(): boolean {
    return isBusy();
  },

  /** 画面遷移を待つべき高優先度（critical）音声が現在再生中か */
  isBlocking(): boolean {
    return isLocked && currentPriority === 'critical';
  },

  /** 現在再生中の実況音声が終わるまで待機 */
  waitUntilIdle(maxWaitMs = 6800): Promise<void> {
    const pending = activeIdlePromise;
    if (!pending) return Promise.resolve();
    return Promise.race([
      pending,
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, maxWaitMs);
      }),
    ]);
  },

  /** 現在再生中の音声が 'critical' の場合のみ完了まで待機 */
  waitForBlocking(maxWaitMs = 6800): Promise<void> {
    if (!commentary.isBlocking()) return Promise.resolve();
    const target = activeIdlePromise;
    if (!target) return Promise.resolve();
    return Promise.race([
      target,
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, maxWaitMs);
      }),
    ]);
  },

  /** ユーザー操作時に呼び出し、iOS Safari等のオーディオ再生権限を解放 */
  warmup() {
    if (!isSupported() || unlocked || isBusy()) return;
    unlocked = true;
    try {
      const pre = getOrCreateAudio(COMMENTARY_SAMPLE_AUDIO);
      pre.load();
    } catch {
      // ignore
    }
  },

  /** 現在の実況を即座に停止（設定オフ・ホーム復帰時など） */
  stop() {
    stopCurrent();
  },

  /** 先勝ち排他で実況MP3を再生（既に他の音声が再生中なら再生しない） */
  say(enabled: boolean, category: CommentaryCategory, _vars?: CommentaryVars): Promise<void> {
    if (!enabled || !isSupported()) return Promise.resolve();
    if (isBusy()) return Promise.resolve();
    const line = pickLine(category);
    if (!line?.audio) return Promise.resolve();
    const priority = COMMENTARY_PRIORITY[category] ?? 'skip';
    return playFirstWins(line.audio, priority);
  },

  /** 設定画面などでオンに切り替えた際のサンプル実況再生 */
  saySample(enabled: boolean): Promise<void> {
    if (!enabled || !isSupported()) return Promise.resolve();
    if (isBusy()) return Promise.resolve();
    return playFirstWins(COMMENTARY_SAMPLE_AUDIO, 'critical');
  },
};
