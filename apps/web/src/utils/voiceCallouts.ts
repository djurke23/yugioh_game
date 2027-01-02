import type { CharacterId } from '@yugioh/shared';
import { useSettingsStore } from '../stores/settingsStore';

interface VoiceProfile {
  pitch: number;
  rate: number;
}

const CHARACTER_VOICES: Partial<Record<CharacterId, VoiceProfile>> = {
  yugi: { pitch: 0.92, rate: 1.05 },
  kaiba: { pitch: 0.82, rate: 1.08 },
  joey: { pitch: 1.04, rate: 1.12 },
  mai: { pitch: 1.24, rate: 1.06 },
  ishizu: { pitch: 1.18, rate: 0.96 },
  akiza: { pitch: 1.2, rate: 1.02 },
  marik: { pitch: 0.78, rate: 1.0 },
  bakura: { pitch: 0.85, rate: 1.04 },
  dartz: { pitch: 0.74, rate: 0.94 },
  jaden: { pitch: 1.08, rate: 1.14 },
  jesse: { pitch: 1.06, rate: 1.1 },
  yusei: { pitch: 0.88, rate: 1.05 },
  jack: { pitch: 0.8, rate: 1.1 },
  yuma: { pitch: 1.14, rate: 1.16 },
  yuya: { pitch: 1.1, rate: 1.14 },
  yusaku: { pitch: 0.9, rate: 1.06 },
  tea: { pitch: 1.28, rate: 1.06 },
  rebecca: { pitch: 1.32, rate: 1.1 },
  mokuba: { pitch: 1.24, rate: 1.12 },
  weevil: { pitch: 1.18, rate: 1.16 },
  rex: { pitch: 0.94, rate: 1.12 },
  mako: { pitch: 0.88, rate: 1.04 },
  keith: { pitch: 0.8, rate: 1.06 },
  odion: { pitch: 0.72, rate: 0.94 },
  paradox: { pitch: 0.9, rate: 1.02 },
  espa: { pitch: 1.02, rate: 1.08 },
  tristan: { pitch: 0.92, rate: 1.1 },
  solomon: { pitch: 0.76, rate: 0.92 },
  duke: { pitch: 0.98, rate: 1.08 },
  bonz: { pitch: 1.14, rate: 0.98 },
  arkana: { pitch: 0.84, rate: 1.04 },
  lumis_umbra: { pitch: 0.78, rate: 1.0 },
};

let lastSpokenAt = 0;

/**
 * Anime Character Voice Callouts (maps to native Apple AVSpeechSynthesizer on iOS!).
 * Plays dramatic character lines on Ace Summon, Skill Activation, Mirror Force & Climax Draw.
 */
export function speakVoiceCallout(
  text: string,
  characterId?: CharacterId,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const settings = useSettingsStore.getState();
  if (!settings.voiceCalloutsEnabled || !settings.sfxEnabled) return;

  const now = Date.now();
  if (now - lastSpokenAt < 900) return;
  lastSpokenAt = now;

  try {
    const clean = text.replace(/[⚡🔥🐉🌈🔮🛡️👁️🟢🌹💎★]/g, '').trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const prof = (characterId && CHARACTER_VOICES[characterId]) || {
      pitch: 0.96,
      rate: 1.06,
    };
    utter.pitch = prof.pitch;
    utter.rate = prof.rate;
    utter.volume = Math.max(0.25, Math.min(1, settings.sfxVolume ?? 0.75));
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis restrictions
  }
}
