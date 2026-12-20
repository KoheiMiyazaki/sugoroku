/**
 * 熱狂的スポーツ実況アナウンサー MP3 再生エンジン
 *
 * 設計指針（jikkyou-reversi 準拠）:
 * 1. 全95本のモノラル 24kHz / 64kbps MP3 を EBU R128 基準（-16.0 LUFS / TP制限済み）に均一化。
 * 2. 単一チャンネル管理: 新しい実況が入るときは再生中の音声を即座に停止して重ね鳴りを防止。
 * 3. 再生完了待機 (`waitUntilIdle`): 実況が途中で切れて次の人の番へ切り替わるのを防止。
 * 4. 重複防止シャッフルバッグ: 各カテゴリの全バリエーションを使い切るまで同じ音声を繰り返さない。
 * 5. 自動再生ポリシーやオフライン未取得時でも安全タイムアウトでゲーム進行を絶対に止めない。
 */

import {
  COMMENTARY_LINES,
  COMMENTARY_SAMPLE_AUDIO,
  type CommentaryCategory,
  type CommentaryLine,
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
const POST_CLIP_BREATH_MS = 180;

let currentAudio: HTMLAudioElement | null = null;
let activeCleanup: (() => void) | null = null;
let activeIdlePromise: Promise<void> | null = null;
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
  activeIdlePromise = null;
}

function playSrc(src: string): Promise<void> {
  if (!isSupported() || !src) return Promise.resolve();
  stopCurrent();

  let audio: HTMLAudioElement;
  try {
    audio = getOrCreateAudio(src);
    audio.volume = DEFAULT_VOLUME;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore if metadata not yet loaded
    }
  } catch {
    return Promise.resolve();
  }

  currentAudio = audio;

  let resolved = false;
  let safetyTimer: number | null = null;
  let breathTimer: number | null = null;
  let resolveIdle!: () => void;

  const done = (withBreath: boolean) => {
    if (resolved) return;
    resolved = true;
    audio.removeEventListener('ended', handleEnded);
    audio.removeEventListener('error', handleError);
    audio.removeEventListener('loadedmetadata', handleMeta);
    if (safetyTimer !== null) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (currentAudio === audio) {
      currentAudio = null;
    }
    if (activeCleanup === cancelWait) {
      activeCleanup = null;
    }
    if (withBreath) {
      breathTimer = window.setTimeout(() => {
        breathTimer = null;
        if (activeIdlePromise === promise) {
          activeIdlePromise = null;
        }
        resolveIdle();
      }, POST_CLIP_BREATH_MS);
    } else {
      if (breathTimer !== null) {
        window.clearTimeout(breathTimer);
        breathTimer = null;
      }
      if (activeIdlePromise === promise) {
        activeIdlePromise = null;
      }
      resolveIdle();
    }
  };

  const handleEnded = () => done(true);
  const handleError = () => done(false);
  const handleMeta = () => {
    if (resolved || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    if (safetyTimer !== null) window.clearTimeout(safetyTimer);
    const ms = Math.min(7000, Math.max(1200, (audio.duration + 0.7) * 1000));
    safetyTimer = window.setTimeout(() => done(false), ms);
  };
  const cancelWait = () => {
    if (breathTimer !== null) {
      window.clearTimeout(breathTimer);
      breathTimer = null;
    }
    done(false);
  };

  const promise = new Promise<void>((resolve) => {
    resolveIdle = resolve;
  });

  activeIdlePromise = promise;
  activeCleanup = cancelWait;

  audio.addEventListener('ended', handleEnded);
  audio.addEventListener('error', handleError);
  audio.addEventListener('loadedmetadata', handleMeta);

  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    handleMeta();
  } else {
    safetyTimer = window.setTimeout(() => done(false), DEFAULT_SAFETY_TIMEOUT_MS);
  }

  try {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // 自動再生制限・オフライン未取得時は即座に完了扱いにして進行を妨げない
        done(false);
      });
    }
  } catch {
    done(false);
  }

  return promise;
}

export const commentary = {
  isSupported,

  /** 現在実況音声が再生中（または直後の余韻待機中）か */
  isPlaying(): boolean {
    return activeIdlePromise !== null;
  },

  /** 現在再生中の実況音声が終わるまで待機（未再生なら即解決） */
  waitUntilIdle(maxWaitMs = 5800): Promise<void> {
    const pending = activeIdlePromise;
    if (!pending) return Promise.resolve();
    return Promise.race([
      pending,
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, maxWaitMs);
      }),
    ]);
  },

  /** ユーザー操作時に呼び出し、iOS Safari等のオーディオ再生権限を解放 */
  warmup() {
    if (!isSupported() || unlocked) return;
    unlocked = true;
    try {
      const pre = getOrCreateAudio(COMMENTARY_SAMPLE_AUDIO);
      pre.load();
    } catch {
      // ignore
    }
  },

  /** 現在の実況を即座に停止 */
  stop() {
    stopCurrent();
  },

  /** イベントカテゴリに応じた熱狂的アナウンサーMP3を再生（重複なし・重なりなし） */
  say(enabled: boolean, category: CommentaryCategory, _vars?: CommentaryVars): Promise<void> {
    if (!enabled || !isSupported()) return Promise.resolve();
    const line = pickLine(category);
    if (!line?.audio) return Promise.resolve();
    return playSrc(line.audio);
  },

  /** 設定画面などでオンに切り替えた際のサンプル実況再生 */
  saySample(enabled: boolean): Promise<void> {
    if (!enabled || !isSupported()) return Promise.resolve();
    return playSrc(COMMENTARY_SAMPLE_AUDIO);
  },
};
