import { useSettingsStore } from '../stores/settingsStore';

export type BgmMode = 'LOBBY' | 'DUEL' | 'CLIMAX' | 'VICTORY';

let ctx: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let running = false;
let currentMode: BgmMode = 'DUEL';
let step = 0;

const LOBBY_PAD = [
  146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 164.81, 164.81,
  116.54, 116.54, 130.81, 130.81, 146.83, 146.83, 220.0, 196.0,
];
const LOBBY_ARP = [
  440.0, 523.25, 587.33, 440.0, 392.0, 440.0, 523.25, 392.0,
  349.23, 440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 440.0,
];

const NORMAL_BASS = [
  146.83, 146.83, 146.83, 174.61, 130.81, 130.81, 116.54, 130.81,
  146.83, 146.83, 164.81, 174.61, 196.0, 174.61, 164.81, 130.81,
];
const NORMAL_LEAD = [
  293.66, 349.23, 440.0, 349.23, 261.63, 329.63, 392.0, 329.63,
  293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0,
];

const CLIMAX_BASS = [
  146.83, 293.66, 146.83, 293.66, 116.54, 233.08, 130.81, 261.63,
  146.83, 293.66, 174.61, 349.23, 196.0, 392.0, 220.0, 440.0,
];
const CLIMAX_LEAD = [
  587.33, 523.25, 440.0, 523.25, 587.33, 659.25, 698.46, 659.25,
  587.33, 698.46, 880.0, 783.99, 698.46, 659.25, 587.33, 523.25,
];

const VICTORY_LEAD = [
  523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99,
  659.25, 783.99, 880.0, 1046.5, 1174.66, 1046.5, 783.99, 659.25,
];

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return ctx;
  } catch {
    return null;
  }
}

function playNote(
  audio: AudioContext,
  freq: number,
  dur: number,
  type: OscillatorType,
  gainVal: number,
) {
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), now + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function tick() {
  const settings = useSettingsStore.getState();
  if (!settings.bgmEnabled) return;
  const audio = ensureCtx();
  if (!audio || audio.state !== 'running') return;

  const vol = Math.max(0.05, Math.min(1, settings.bgmVolume ?? 0.35));
  const idx = step % 16;

  if (currentMode === 'LOBBY') {
    if (idx % 2 === 0) {
      playNote(audio, LOBBY_PAD[idx], 0.52, 'sine', 0.042 * vol);
    }
    playNote(audio, LOBBY_ARP[idx], 0.28, 'triangle', 0.026 * vol);
  } else if (currentMode === 'CLIMAX') {
    playNote(audio, CLIMAX_BASS[idx], 0.16, 'sawtooth', 0.045 * vol);
    playNote(audio, CLIMAX_LEAD[idx], 0.18, 'triangle', 0.055 * vol);
    if (idx % 2 === 0) {
      playNote(audio, 92, 0.06, 'square', 0.03 * vol);
    }
  } else if (currentMode === 'VICTORY') {
    if (idx % 2 === 0) {
      playNote(audio, 261.63, 0.34, 'triangle', 0.038 * vol);
    }
    playNote(audio, VICTORY_LEAD[idx], 0.24, 'sine', 0.048 * vol);
  } else {
    if (idx % 2 === 0) {
      playNote(audio, NORMAL_BASS[idx], 0.28, 'triangle', 0.05 * vol);
    }
    playNote(audio, NORMAL_LEAD[idx], 0.22, 'sine', 0.042 * vol);
  }
  step += 1;
}

function restartInterval() {
  if (timer) clearInterval(timer);
  const stepMs =
    currentMode === 'CLIMAX'
      ? 192
      : currentMode === 'LOBBY'
        ? 330
        : currentMode === 'VICTORY'
          ? 250
          : 245;
  timer = setInterval(tick, stepMs);
}

export function startBgmMode(mode: BgmMode): void {
  const settings = useSettingsStore.getState();
  currentMode = mode;
  if (!settings.bgmEnabled) {
    stopDuelBgm();
    return;
  }
  ensureCtx();
  if (running) {
    restartInterval();
    return;
  }
  running = true;
  step = 0;
  restartInterval();
}

export function startDuelBgm(climax = false): void {
  startBgmMode(climax ? 'CLIMAX' : 'DUEL');
}

export function setDuelBgmClimax(climax: boolean): void {
  const next: BgmMode = climax ? 'CLIMAX' : 'DUEL';
  if (currentMode === next) return;
  currentMode = next;
  if (running) {
    restartInterval();
  }
}

export function stopDuelBgm(): void {
  running = false;
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
