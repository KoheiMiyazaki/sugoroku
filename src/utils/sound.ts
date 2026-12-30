/**
 * Web Audio API を使ったオンメモリ効果音シンセサイザー
 * 外部音声ファイル（mp3/wav）を一切使わずに、やさしい木琴・おもちゃ風サウンドを生成します。
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.14,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export const soundFX = {
  tap(enabled: boolean) {
    if (!enabled) return;
    playTone(580, 0.07, 'sine', 0.1);
  },

  diceTick(enabled: boolean) {
    if (!enabled) return;
    const freq = 320 + Math.random() * 240;
    playTone(freq, 0.045, 'square', 0.045);
  },

  diceLand(enabled: boolean, value: number) {
    if (!enabled) return;
    const base = 360 + value * 45;
    playTone(base, 0.14, 'triangle', 0.15, 0);
    playTone(base * 1.25, 0.18, 'triangle', 0.12, 0.06);
  },

  hop(enabled: boolean, stepIndex: number) {
    if (!enabled) return;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = pentatonic[stepIndex % pentatonic.length];
    playTone(freq, 0.11, 'triangle', 0.14);
  },

  forward(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.12, 'triangle', 0.15, 0);
    playTone(659.25, 0.12, 'triangle', 0.15, 0.09);
    playTone(783.99, 0.22, 'triangle', 0.17, 0.18);
  },

  back(enabled: boolean) {
    if (!enabled) return;
    playTone(440, 0.13, 'sine', 0.13, 0);
    playTone(349.23, 0.15, 'sine', 0.13, 0.1);
    playTone(293.66, 0.22, 'sine', 0.12, 0.2);
  },

  bonus(enabled: boolean) {
    if (!enabled) return;
    playTone(659.25, 0.1, 'triangle', 0.14, 0);
    playTone(783.99, 0.1, 'triangle', 0.14, 0.08);
    playTone(987.77, 0.1, 'triangle', 0.15, 0.16);
    playTone(1318.5, 0.28, 'triangle', 0.16, 0.24);
  },

  turnStart(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.09, 'triangle', 0.14, 0);
    playTone(659.25, 0.09, 'triangle', 0.14, 0.07);
    playTone(1046.5, 0.22, 'triangle', 0.15, 0.14);
  },

  correct(enabled: boolean) {
    if (!enabled) return;
    playTone(659.25, 0.14, 'triangle', 0.16, 0);
    playTone(880.0, 0.26, 'triangle', 0.18, 0.12);
  },

  wrong(enabled: boolean) {
    if (!enabled) return;
    playTone(310, 0.14, 'triangle', 0.12, 0);
    playTone(260, 0.22, 'triangle', 0.12, 0.12);
  },

  goal(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.5, 0.62];
    const durs = [0.12, 0.12, 0.12, 0.22, 0.12, 0.48];
    notes.forEach((n, idx) => {
      playTone(n, durs[idx], 'triangle', 0.15, times[idx]);
    });
  },

  leadChange(enabled: boolean) {
    if (!enabled) return;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, idx) => {
      playTone(n, idx === 3 ? 0.32 : 0.11, 'triangle', 0.14, idx * 0.08);
    });
  },

  nearGoal(enabled: boolean) {
    if (!enabled) return;
    playTone(698.46, 0.12, 'triangle', 0.11, 0);
    playTone(880.0, 0.14, 'triangle', 0.11, 0.14);
    playTone(1046.5, 0.22, 'triangle', 0.12, 0.28);
  },

  bounce(enabled: boolean) {
    if (!enabled) return;
    playTone(520, 0.09, 'sine', 0.12, 0);
    playTone(360, 0.11, 'sine', 0.11, 0.08);
    playTone(460, 0.1, 'sine', 0.1, 0.17);
    playTone(290, 0.2, 'sine', 0.11, 0.26);
  },

  itemGet(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.09, 'triangle', 0.14, 0);
    playTone(880.0, 0.11, 'triangle', 0.14, 0.07);
    playTone(1174.66, 0.22, 'triangle', 0.15, 0.14);
  },

  whistle(enabled: boolean) {
    if (!enabled) return;
    playTone(1560, 0.16, 'sine', 0.11, 0);
    playTone(1860, 0.24, 'sine', 0.11, 0.13);
    playTone(1560, 0.12, 'sine', 0.09, 0.34);
  },

  warp(enabled: boolean) {
    if (!enabled) return;
    const notes = [330, 440, 587.33, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, 0.11, 'sine', 0.12, i * 0.05);
    });
  },

  charm(enabled: boolean) {
    if (!enabled) return;
    playTone(783.99, 0.12, 'sine', 0.14, 0);
    playTone(1046.5, 0.14, 'sine', 0.14, 0.08);
    playTone(1318.5, 0.28, 'triangle', 0.15, 0.16);
  },

  roadblockPlace(enabled: boolean) {
    if (!enabled) return;
    playTone(280, 0.09, 'square', 0.08, 0);
    playTone(210, 0.14, 'square', 0.09, 0.08);
  },

  roadblockStop(enabled: boolean) {
    if (!enabled) return;
    playTone(220, 0.12, 'sawtooth', 0.09, 0);
    playTone(146.83, 0.24, 'square', 0.09, 0.08);
  },

  gamble(enabled: boolean) {
    if (!enabled) return;
    playTone(659.25, 0.08, 'triangle', 0.14, 0);
    playTone(783.99, 0.08, 'triangle', 0.14, 0.06);
    playTone(659.25, 0.08, 'triangle', 0.14, 0.12);
    playTone(1046.5, 0.22, 'triangle', 0.16, 0.18);
  },

  rocketLaunch(enabled: boolean) {
    if (!enabled) return;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      playTone(n, 0.12, 'triangle', 0.13, i * 0.055);
    });
  },

  rocketLand(enabled: boolean) {
    if (!enabled) return;
    playTone(196, 0.18, 'triangle', 0.16, 0);
    playTone(392, 0.16, 'triangle', 0.15, 0.06);
    playTone(587.33, 0.16, 'triangle', 0.15, 0.14);
    playTone(783.99, 0.34, 'triangle', 0.16, 0.22);
  },

  reverseDice(enabled: boolean) {
    if (!enabled) return;
    playTone(698.46, 0.1, 'triangle', 0.13, 0);
    playTone(587.33, 0.1, 'triangle', 0.13, 0.08);
    playTone(466.16, 0.12, 'triangle', 0.13, 0.16);
    playTone(349.23, 0.24, 'sine', 0.14, 0.24);
  },

  sleepPillow(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.18, 'sine', 0.12, 0);
    playTone(392.0, 0.2, 'sine', 0.11, 0.15);
    playTone(329.63, 0.32, 'sine', 0.1, 0.32);
  },

  starPower(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((n, i) => {
      playTone(n, i === notes.length - 1 ? 0.32 : 0.1, 'triangle', 0.13, i * 0.05);
    });
  },

  starBump(enabled: boolean) {
    if (!enabled) return;
    playTone(720, 0.08, 'square', 0.09, 0);
    playTone(320, 0.14, 'sawtooth', 0.11, 0.05);
    playTone(180, 0.18, 'triangle', 0.14, 0.11);
  },

  bombPlant(enabled: boolean) {
    if (!enabled) return;
    playTone(480, 0.08, 'square', 0.09, 0);
    playTone(340, 0.1, 'square', 0.09, 0.11);
    playTone(260, 0.14, 'sawtooth', 0.08, 0.22);
  },

  bombExplode(enabled: boolean) {
    if (!enabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const startTime = ctx.currentTime;
    // White noise burst passed through low-pass filter for cartoon boom
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.85);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.26));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, startTime);
    filter.frequency.exponentialRampToValueAtTime(110, startTime + 0.78);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.82);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(startTime);

    // Deep sub-bass punch
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, startTime);
    sub.frequency.exponentialRampToValueAtTime(34, startTime + 0.55);
    subGain.gain.setValueAtTime(0.34, startTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(startTime);
    sub.stop(startTime + 0.62);
  },

  masterDiceGet(enabled: boolean) {
    if (!enabled) return;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, i) => {
      playTone(n, 0.35 + i * 0.05, 'triangle', 0.14, i * 0.075);
    });
    playTone(1567.98, 0.55, 'sine', 0.13, 0.42);
  },

  masterDiceRoll(enabled: boolean) {
    if (!enabled) return;
    playTone(783.99, 0.12, 'triangle', 0.15, 0);
    playTone(987.77, 0.12, 'triangle', 0.15, 0.07);
    playTone(1174.66, 0.14, 'triangle', 0.16, 0.14);
    playTone(1567.98, 0.4, 'triangle', 0.18, 0.22);
  },

  shuffleBag(enabled: boolean) {
    if (!enabled) return;
    const notes = [440, 554.37, 659.25, 587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      playTone(n, i === notes.length - 1 ? 0.28 : 0.08, 'triangle', 0.13, i * 0.055);
    });
  },

  puddlePlace(enabled: boolean) {
    if (!enabled) return;
    playTone(460, 0.09, 'sine', 0.13, 0);
    playTone(620, 0.11, 'sine', 0.12, 0.06);
    playTone(390, 0.14, 'sine', 0.1, 0.12);
  },

  puddleSplash(enabled: boolean) {
    if (!enabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const startTime = ctx.currentTime;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.11));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + 0.32);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.34);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(startTime);

    playTone(520, 0.09, 'sine', 0.12, 0.02);
    playTone(340, 0.13, 'sine', 0.12, 0.09);
    playTone(260, 0.2, 'sine', 0.1, 0.17);
  },

  ballLaunch(enabled: boolean) {
    if (!enabled) return;
    playTone(210, 0.11, 'triangle', 0.2, 0);
    playTone(420, 0.12, 'sine', 0.14, 0.04);
    playTone(760, 0.18, 'sine', 0.11, 0.1);
  },

  ballHit(enabled: boolean) {
    if (!enabled) return;
    playTone(260, 0.09, 'triangle', 0.2, 0);
    playTone(170, 0.14, 'square', 0.11, 0.04);
    playTone(520, 0.08, 'sine', 0.09, 0.09);
  },
};
