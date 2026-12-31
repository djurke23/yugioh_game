import { useSettingsStore } from '../stores/settingsStore';

type SfxType =
  | 'draw'
  | 'set'
  | 'summon'
  | 'ace_summon'
  | 'link_summon'
  | 'spell'
  | 'trap'
  | 'chain'
  | 'chain_gong'
  | 'phase_change'
  | 'pack_rip'
  | 'attack'
  | 'direct_attack_boom'
  | 'damage'
  | 'heal'
  | 'destroy'
  | 'flip'
  | 'lp_tick'
  | 'victory'
  | 'click';

let audioCtx: AudioContext | null = null;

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

function tone(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    duration: number;
    delay?: number;
    type?: OscillatorType;
    gain?: number;
  },
) {
  const now = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();

  osc.type = opts.type ?? 'triangle';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + opts.duration);
  }

  const volume = useSettingsStore.getState().sfxVolume ?? 0.75;
  const peak = Math.max(0.0002, (opts.gain ?? 0.14) * volume);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + opts.duration + 0.02);
}

export function playSfx(type: SfxType): void {
  const ctx = getCtx();
  if (!ctx) return;

  switch (type) {
    case 'click':
      tone(ctx, { freq: 540, endFreq: 780, duration: 0.055, type: 'sine', gain: 0.075 });
      break;
    case 'phase_change':
      tone(ctx, { freq: 420, endFreq: 980, duration: 0.14, type: 'triangle', gain: 0.1 });
      tone(ctx, { freq: 840, endFreq: 1260, duration: 0.12, delay: 0.05, type: 'sine', gain: 0.08 });
      break;
    case 'pack_rip':
      tone(ctx, { freq: 240, endFreq: 1450, duration: 0.22, type: 'sawtooth', gain: 0.12 });
      tone(ctx, { freq: 880, endFreq: 1760, duration: 0.28, delay: 0.1, type: 'triangle', gain: 0.11 });
      break;
    case 'draw':
      tone(ctx, { freq: 380, endFreq: 680, duration: 0.11, type: 'triangle', gain: 0.09 });
      break;
    case 'set':
      tone(ctx, { freq: 180, endFreq: 95, duration: 0.14, type: 'square', gain: 0.1 });
      break;
    case 'flip':
      tone(ctx, { freq: 320, endFreq: 860, duration: 0.18, type: 'sawtooth', gain: 0.09 });
      break;
    case 'lp_tick':
      tone(ctx, { freq: 1180, endFreq: 1320, duration: 0.032, type: 'square', gain: 0.035 });
      break;
    case 'summon':
      tone(ctx, { freq: 260, endFreq: 520, duration: 0.18, type: 'triangle', gain: 0.14 });
      tone(ctx, { freq: 520, endFreq: 780, duration: 0.22, delay: 0.08, type: 'sine', gain: 0.12 });
      break;
    case 'link_summon':
      tone(ctx, { freq: 330, endFreq: 660, duration: 0.16, type: 'sine', gain: 0.12 });
      tone(ctx, { freq: 495, endFreq: 990, duration: 0.2, delay: 0.07, type: 'triangle', gain: 0.13 });
      tone(ctx, { freq: 660, endFreq: 1320, duration: 0.34, delay: 0.14, type: 'sawtooth', gain: 0.11 });
      break;
    case 'ace_summon':
      tone(ctx, { freq: 220, endFreq: 440, duration: 0.25, type: 'sawtooth', gain: 0.13 });
      tone(ctx, { freq: 330, endFreq: 660, duration: 0.3, delay: 0.09, type: 'triangle', gain: 0.14 });
      tone(ctx, { freq: 440, endFreq: 880, duration: 0.42, delay: 0.18, type: 'sine', gain: 0.15 });
      break;
    case 'spell':
      tone(ctx, { freq: 480, endFreq: 960, duration: 0.22, type: 'sine', gain: 0.12 });
      tone(ctx, { freq: 720, endFreq: 1280, duration: 0.26, delay: 0.07, type: 'triangle', gain: 0.1 });
      break;
    case 'trap':
      tone(ctx, { freq: 620, endFreq: 210, duration: 0.2, type: 'sawtooth', gain: 0.13 });
      tone(ctx, { freq: 880, endFreq: 310, duration: 0.24, delay: 0.08, type: 'square', gain: 0.1 });
      break;
    case 'chain':
      tone(ctx, { freq: 660, endFreq: 990, duration: 0.14, type: 'triangle', gain: 0.13 });
      tone(ctx, { freq: 880, endFreq: 1320, duration: 0.18, delay: 0.08, type: 'sine', gain: 0.11 });
      break;
    case 'chain_gong':
      tone(ctx, { freq: 293.66, endFreq: 220, duration: 0.42, type: 'triangle', gain: 0.16 });
      tone(ctx, { freq: 587.33, endFreq: 880, duration: 0.28, delay: 0.03, type: 'sine', gain: 0.12 });
      break;
    case 'attack':
      tone(ctx, { freq: 520, endFreq: 120, duration: 0.24, type: 'sawtooth', gain: 0.14 });
      break;
    case 'direct_attack_boom':
      tone(ctx, { freq: 180, endFreq: 42, duration: 0.36, type: 'sawtooth', gain: 0.19 });
      tone(ctx, { freq: 440, endFreq: 95, duration: 0.26, delay: 0.03, type: 'square', gain: 0.13 });
      break;
    case 'damage':
      tone(ctx, { freq: 150, endFreq: 48, duration: 0.28, type: 'sawtooth', gain: 0.17 });
      tone(ctx, { freq: 240, endFreq: 70, duration: 0.22, delay: 0.04, type: 'square', gain: 0.11 });
      break;
    case 'heal':
      tone(ctx, { freq: 440, endFreq: 660, duration: 0.18, type: 'sine', gain: 0.11 });
      tone(ctx, { freq: 660, endFreq: 880, duration: 0.24, delay: 0.1, type: 'sine', gain: 0.11 });
      break;
    case 'destroy':
      tone(ctx, { freq: 260, endFreq: 55, duration: 0.3, type: 'sawtooth', gain: 0.14 });
      break;
    case 'victory':
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        tone(ctx, { freq, duration: 0.26, delay: i * 0.11, type: 'triangle', gain: 0.13 });
      });
      break;
  }
}
