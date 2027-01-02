import { useSettingsStore } from '../stores/settingsStore';

export type BgmMode = 'LOBBY' | 'DUEL' | 'CLIMAX' | 'VICTORY';

interface WorldThemePattern {
  stepMs: number;
  bass: number[];
  lead: number[];
  bassType: OscillatorType;
  leadType: OscillatorType;
  kickEvery: number;
}

/**
 * Audio Engine 2.0 — World-Specific BGM Themes across all 8 Yu-Gi-Oh! Eras!
 * - DM: Egyptian Phrygian dramatic strings & brass
 * - GX: Upbeat Academy rock-pop anthem
 * - 5D's: High-speed Turbo Synthwave
 * - ZEXAL: Heroic astral overlay fanfare
 * - ARC-V: Circus/Entertainment swinging arpeggio
 * - VRAINS: Cyberpunk neon bassline
 * - SEVENS / GO RUSH: Fast arcade Rush-beat!
 */
const WORLD_PATTERNS: Record<string, WorldThemePattern> = {
  DM: {
    stepMs: 240,
    bass: [146.83, 146.83, 155.56, 146.83, 130.81, 130.81, 116.54, 130.81, 146.83, 146.83, 174.61, 155.56, 196.0, 174.61, 155.56, 146.83],
    lead: [293.66, 311.13, 392.0, 311.13, 293.66, 349.23, 440.0, 392.0, 293.66, 311.13, 466.16, 440.0, 587.33, 466.16, 440.0, 392.0],
    bassType: 'triangle',
    leadType: 'sine',
    kickEvery: 4,
  },
  GX: {
    stepMs: 225,
    bass: [164.81, 164.81, 196.0, 220.0, 146.83, 146.83, 174.61, 196.0, 164.81, 196.0, 220.0, 246.94, 196.0, 174.61, 164.81, 146.83],
    lead: [329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0, 587.33, 523.25, 493.88, 392.0],
    bassType: 'sawtooth',
    leadType: 'triangle',
    kickEvery: 2,
  },
  '5DS': {
    stepMs: 195,
    bass: [110.0, 220.0, 110.0, 220.0, 130.81, 261.63, 146.83, 293.66, 110.0, 220.0, 164.81, 329.63, 146.83, 293.66, 130.81, 261.63],
    lead: [440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 659.25, 587.33, 523.25, 659.25, 880.0, 783.99, 659.25, 523.25],
    bassType: 'sawtooth',
    leadType: 'sawtooth',
    kickEvery: 2,
  },
  ZEXAL: {
    stepMs: 220,
    bass: [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 196.0, 220.0, 130.81, 164.81, 196.0, 261.63, 196.0, 174.61, 164.81, 146.83],
    lead: [523.25, 659.25, 783.99, 659.25, 698.46, 587.33, 523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 1046.5, 880.0, 783.99, 659.25],
    bassType: 'triangle',
    leadType: 'triangle',
    kickEvery: 4,
  },
  ARCV: {
    stepMs: 215,
    bass: [146.83, 220.0, 174.61, 220.0, 130.81, 196.0, 164.81, 196.0, 146.83, 220.0, 196.0, 261.63, 174.61, 220.0, 164.81, 146.83],
    lead: [587.33, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 523.25, 587.33, 698.46, 659.25, 587.33, 523.25, 440.0],
    bassType: 'triangle',
    leadType: 'sine',
    kickEvery: 2,
  },
  VRAINS: {
    stepMs: 190,
    bass: [98.0, 98.0, 196.0, 98.0, 116.54, 116.54, 233.08, 116.54, 130.81, 130.81, 261.63, 130.81, 146.83, 130.81, 116.54, 98.0],
    lead: [392.0, 466.16, 587.33, 466.16, 523.25, 587.33, 698.46, 587.33, 783.99, 698.46, 587.33, 523.25, 466.16, 523.25, 587.33, 392.0],
    bassType: 'sawtooth',
    leadType: 'square',
    kickEvery: 2,
  },
  SEVENS: {
    stepMs: 185,
    bass: [196.0, 196.0, 246.94, 293.66, 164.81, 164.81, 196.0, 246.94, 220.0, 220.0, 261.63, 329.63, 293.66, 261.63, 246.94, 196.0],
    lead: [783.99, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 987.77, 880.0, 783.99, 659.25],
    bassType: 'square',
    leadType: 'triangle',
    kickEvery: 2,
  },
  GORUSH: {
    stepMs: 185,
    bass: [164.81, 329.63, 196.0, 392.0, 220.0, 440.0, 196.0, 392.0, 164.81, 329.63, 246.94, 493.88, 220.0, 196.0, 164.81, 146.83],
    lead: [659.25, 783.99, 987.77, 783.99, 880.0, 987.77, 1174.66, 987.77, 1318.5, 1174.66, 987.77, 880.0, 783.99, 880.0, 987.77, 659.25],
    bassType: 'sawtooth',
    leadType: 'sine',
    kickEvery: 2,
  },
};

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
  cutoff = 1800,
) {
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const filter = audio.createBiquadFilter();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(220, cutoff * 0.45), now + dur);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(filter);
  filter.connect(g);
  g.connect(audio.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function playKick(audio: AudioContext, gainVal: number) {
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(125, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
  g.gain.setValueAtTime(Math.max(0.0002, gainVal), now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

function getWorldTheme(): WorldThemePattern {
  const w = useSettingsStore.getState().activeWorld ?? 'DM';
  return WORLD_PATTERNS[w] ?? WORLD_PATTERNS.DM;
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
      playNote(audio, LOBBY_PAD[idx], 0.56, 'sine', 0.042 * vol, 1200);
    }
    playNote(audio, LOBBY_ARP[idx], 0.3, 'triangle', 0.026 * vol, 2200);
  } else if (currentMode === 'CLIMAX') {
    playNote(audio, CLIMAX_BASS[idx], 0.16, 'sawtooth', 0.044 * vol, 1400);
    playNote(audio, CLIMAX_LEAD[idx], 0.18, 'triangle', 0.052 * vol, 2600);
    if (idx % 2 === 0) {
      playKick(audio, 0.09 * vol);
    }
  } else if (currentMode === 'VICTORY') {
    if (idx % 2 === 0) {
      playNote(audio, 261.63, 0.34, 'triangle', 0.038 * vol, 1500);
    }
    playNote(audio, VICTORY_LEAD[idx], 0.24, 'sine', 0.048 * vol, 2600);
  } else {
    const theme = getWorldTheme();
    if (idx % 2 === 0) {
      playNote(audio, theme.bass[idx], 0.26, theme.bassType, 0.042 * vol, 1100);
    }
    playNote(audio, theme.lead[idx], 0.21, theme.leadType, 0.036 * vol, 2400);
    if (idx % theme.kickEvery === 0) {
      playKick(audio, 0.075 * vol);
    }
  }
  step += 1;
}

function restartInterval() {
  if (timer) clearInterval(timer);
  const worldStep = getWorldTheme().stepMs;
  const stepMs =
    currentMode === 'CLIMAX'
      ? 182
      : currentMode === 'LOBBY'
        ? 320
        : currentMode === 'VICTORY'
          ? 240
          : worldStep;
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
