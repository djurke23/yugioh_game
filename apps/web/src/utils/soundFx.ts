import { useSettingsStore } from '../stores/settingsStore';

type SfxType =
  | 'draw'
  | 'set'
  | 'summon'
  | 'ace_summon'
  | 'link_summon'
  | 'pendulum_summon'
  | 'spell'
  | 'trap'
  | 'chain'
  | 'chain_gong'
  | 'phase_change'
  | 'pack_rip'
  | 'royal_pull'
  | 'attack'
  | 'direct_attack_boom'
  | 'damage'
  | 'heal'
  | 'destroy'
  | 'flip'
  | 'lp_tick'
  | 'lp_roll'
  | 'victory'
  | 'click';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!useSettingsStore.getState().sfxEnabled) return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.6);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function tone(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    duration: number;
    delay?: number;
    type?: OscillatorType;
    gain?: number;
    filterFreq?: number;
  },
) {
  const now = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();

  osc.type = opts.type ?? 'triangle';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.endFreq),
      now + opts.duration,
    );
  }

  const volume = useSettingsStore.getState().sfxVolume ?? 0.75;
  const peak = Math.max(0.0002, (opts.gain ?? 0.14) * volume);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  if (opts.filterFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterFreq, now);
    osc.connect(filter);
    filter.connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + opts.duration + 0.02);
}

/**
 * Filtered white-noise burst for authentic paper card flick, metallic clash, shatter & pack rip!
 */
function noiseBurst(
  ctx: AudioContext,
  opts: {
    duration: number;
    delay?: number;
    bandFreq: number;
    q?: number;
    gain?: number;
    filterType?: BiquadFilterType;
  },
) {
  const now = ctx.currentTime + (opts.delay ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType ?? 'bandpass';
  filter.frequency.setValueAtTime(opts.bandFreq, now);
  filter.Q.setValueAtTime(opts.q ?? 2.2, now);

  const g = ctx.createGain();
  const volume = useSettingsStore.getState().sfxVolume ?? 0.75;
  const peak = Math.max(0.0002, (opts.gain ?? 0.12) * volume);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(now);
  src.stop(now + opts.duration + 0.02);
}

export function playSfx(type: SfxType): void {
  const ctx = getCtx();
  if (!ctx) return;

  switch (type) {
    case 'click':
      tone(ctx, { freq: 620, endFreq: 920, duration: 0.048, type: 'sine', gain: 0.065 });
      noiseBurst(ctx, { duration: 0.025, bandFreq: 3200, q: 3.5, gain: 0.03 });
      break;
    case 'phase_change':
      tone(ctx, { freq: 440, endFreq: 1046, duration: 0.14, type: 'triangle', gain: 0.1 });
      tone(ctx, { freq: 880, endFreq: 1318, duration: 0.13, delay: 0.045, type: 'sine', gain: 0.08 });
      noiseBurst(ctx, { duration: 0.1, bandFreq: 2400, q: 1.5, gain: 0.045 });
      break;
    case 'pack_rip':
      // Foil tearing noise + shimmering harmonic burst
      noiseBurst(ctx, { duration: 0.28, bandFreq: 3600, q: 0.9, gain: 0.18, filterType: 'highpass' });
      tone(ctx, { freq: 260, endFreq: 1560, duration: 0.24, type: 'sawtooth', gain: 0.11, filterFreq: 2600 });
      tone(ctx, { freq: 880, endFreq: 1760, duration: 0.3, delay: 0.1, type: 'triangle', gain: 0.11 });
      break;
    case 'royal_pull':
      [587.33, 880, 1174.66, 1760, 2349.32].forEach((freq, i) => {
        tone(ctx, { freq, duration: 0.36, delay: i * 0.07, type: 'sine', gain: 0.11 });
      });
      noiseBurst(ctx, { duration: 0.2, delay: 0.06, bandFreq: 5200, q: 2, gain: 0.06 });
      break;
    case 'draw':
      // Authentic crisp paper card slide!
      noiseBurst(ctx, { duration: 0.095, bandFreq: 2600, q: 1.4, gain: 0.12 });
      tone(ctx, { freq: 420, endFreq: 760, duration: 0.09, type: 'triangle', gain: 0.06 });
      break;
    case 'set':
      // Heavy card slap onto Duel Disk
      noiseBurst(ctx, { duration: 0.08, bandFreq: 900, q: 1.2, gain: 0.15 });
      tone(ctx, { freq: 190, endFreq: 78, duration: 0.13, type: 'triangle', gain: 0.12 });
      break;
    case 'flip':
      noiseBurst(ctx, { duration: 0.09, bandFreq: 2100, q: 1.6, gain: 0.1 });
      tone(ctx, { freq: 340, endFreq: 940, duration: 0.18, type: 'sawtooth', gain: 0.08, filterFreq: 2200 });
      break;
    case 'lp_tick':
      // Iconic Yu-Gi-Oh! anime mechanical LP counter chirp!
      tone(ctx, { freq: 1480, endFreq: 1620, duration: 0.028, type: 'square', gain: 0.032, filterFreq: 2800 });
      break;
    case 'lp_roll':
      // Multi-tick burst for dramatic LP drops
      for (let i = 0; i < 6; i++) {
        tone(ctx, {
          freq: 1420 + (i % 2) * 140,
          duration: 0.024,
          delay: i * 0.042,
          type: 'square',
          gain: 0.03,
          filterFreq: 2600,
        });
      }
      break;
    case 'summon':
      noiseBurst(ctx, { duration: 0.12, bandFreq: 680, q: 1.1, gain: 0.14 });
      tone(ctx, { freq: 240, endFreq: 520, duration: 0.19, type: 'triangle', gain: 0.14 });
      tone(ctx, { freq: 520, endFreq: 784, duration: 0.24, delay: 0.07, type: 'sine', gain: 0.12 });
      break;
    case 'pendulum_summon':
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(ctx, { freq: f, duration: 0.28, delay: i * 0.06, type: 'sine', gain: 0.1 });
      });
      tone(ctx, { freq: 196, endFreq: 392, duration: 0.36, type: 'triangle', gain: 0.13 });
      break;
    case 'link_summon':
      tone(ctx, { freq: 330, endFreq: 660, duration: 0.16, type: 'sine', gain: 0.12 });
      tone(ctx, { freq: 495, endFreq: 990, duration: 0.2, delay: 0.07, type: 'triangle', gain: 0.13 });
      tone(ctx, { freq: 660, endFreq: 1320, duration: 0.34, delay: 0.14, type: 'sawtooth', gain: 0.1, filterFreq: 3000 });
      noiseBurst(ctx, { duration: 0.18, delay: 0.12, bandFreq: 4200, q: 2.5, gain: 0.08 });
      break;
    case 'ace_summon':
      // Sub-bass slam + brassy chord fanfare!
      tone(ctx, { freq: 130, endFreq: 44, duration: 0.36, type: 'sine', gain: 0.22 });
      noiseBurst(ctx, { duration: 0.22, bandFreq: 550, q: 0.8, gain: 0.18 });
      tone(ctx, { freq: 220, endFreq: 440, duration: 0.26, type: 'sawtooth', gain: 0.11, filterFreq: 2000 });
      tone(ctx, { freq: 330, endFreq: 660, duration: 0.32, delay: 0.09, type: 'triangle', gain: 0.13 });
      tone(ctx, { freq: 440, endFreq: 880, duration: 0.46, delay: 0.18, type: 'sine', gain: 0.15 });
      break;
    case 'spell':
      tone(ctx, { freq: 523, endFreq: 1046, duration: 0.22, type: 'sine', gain: 0.11 });
      tone(ctx, { freq: 784, endFreq: 1568, duration: 0.28, delay: 0.06, type: 'triangle', gain: 0.09 });
      noiseBurst(ctx, { duration: 0.16, delay: 0.04, bandFreq: 4800, q: 3, gain: 0.05 });
      break;
    case 'trap':
      // Sharp anime Trap Spring snap!
      noiseBurst(ctx, { duration: 0.1, bandFreq: 3400, q: 1.8, gain: 0.14 });
      tone(ctx, { freq: 740, endFreq: 220, duration: 0.2, type: 'sawtooth', gain: 0.12, filterFreq: 2400 });
      tone(ctx, { freq: 980, endFreq: 310, duration: 0.24, delay: 0.07, type: 'square', gain: 0.09, filterFreq: 2000 });
      break;
    case 'chain':
      tone(ctx, { freq: 660, endFreq: 990, duration: 0.14, type: 'triangle', gain: 0.13 });
      tone(ctx, { freq: 880, endFreq: 1320, duration: 0.18, delay: 0.07, type: 'sine', gain: 0.11 });
      break;
    case 'chain_gong':
      tone(ctx, { freq: 293.66, endFreq: 215, duration: 0.48, type: 'triangle', gain: 0.17 });
      tone(ctx, { freq: 587.33, endFreq: 880, duration: 0.3, delay: 0.03, type: 'sine', gain: 0.12 });
      noiseBurst(ctx, { duration: 0.18, bandFreq: 1800, q: 4, gain: 0.08 });
      break;
    case 'attack':
      // Metallic blade whoosh + energy slash!
      noiseBurst(ctx, { duration: 0.16, bandFreq: 2800, q: 1.2, gain: 0.17 });
      tone(ctx, { freq: 620, endFreq: 135, duration: 0.24, type: 'sawtooth', gain: 0.13, filterFreq: 2500 });
      break;
    case 'direct_attack_boom':
      // Massive sub-bass impact + debris crackle!
      tone(ctx, { freq: 150, endFreq: 34, duration: 0.45, type: 'sine', gain: 0.24 });
      tone(ctx, { freq: 220, endFreq: 48, duration: 0.38, type: 'sawtooth', gain: 0.16, filterFreq: 1400 });
      noiseBurst(ctx, { duration: 0.32, bandFreq: 720, q: 0.7, gain: 0.22 });
      break;
    case 'damage':
      tone(ctx, { freq: 160, endFreq: 46, duration: 0.3, type: 'sawtooth', gain: 0.16, filterFreq: 1200 });
      noiseBurst(ctx, { duration: 0.2, bandFreq: 950, q: 1, gain: 0.15 });
      break;
    case 'heal':
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        tone(ctx, { freq, duration: 0.22, delay: i * 0.06, type: 'sine', gain: 0.095 });
      });
      break;
    case 'destroy':
      // Glass/hologram shatter explosion!
      noiseBurst(ctx, { duration: 0.28, bandFreq: 2600, q: 0.8, gain: 0.18 });
      tone(ctx, { freq: 280, endFreq: 52, duration: 0.32, type: 'sawtooth', gain: 0.13, filterFreq: 1600 });
      break;
    case 'victory':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        tone(ctx, { freq, duration: 0.32, delay: i * 0.1, type: 'triangle', gain: 0.13 });
        tone(ctx, { freq: freq * 0.5, duration: 0.3, delay: i * 0.1, type: 'sine', gain: 0.08 });
      });
      break;
  }
}
