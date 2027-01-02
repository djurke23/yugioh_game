import { create } from 'zustand';
import type { RuleTwistId } from '@yugioh/engine';
import type { CharacterId } from '@yugioh/shared';

export interface DailyChallengeDef {
  dateKey: string;
  twist: RuleTwistId;
  title: string;
  subtitle: string;
  opponentId: CharacterId;
  rewardGold: number;
  rewardGems: number;
  rewardCp: number;
  accentColor: string;
}

const TWIST_ROTATION: {
  twist: RuleTwistId;
  title: string;
  subtitle: string;
  opponentId: CharacterId;
  accentColor: string;
}[] = [
  {
    twist: 'DOUBLE_DRAW',
    title: 'Turbo Draw Frenzy',
    subtitle: 'Oba dueliste vuku po 2 KARTE svakog poteza — eksplozivni komboi!',
    opponentId: 'yusei',
    accentColor: '#10b981',
  },
  {
    twist: 'TITAN_ARENA',
    title: 'Titan Arena (+1000 ATK!)',
    subtitle: 'Sva čudovišta na tabli dobijaju +1000 ATK! Čista kolosalna moć!',
    opponentId: 'kaiba',
    accentColor: '#f59e0b',
  },
  {
    twist: 'NO_TRAPS',
    title: 'Jinzo Arena (Bez Zamki!)',
    subtitle: 'Trap karte su trajno zabranjene — čista borba čudovišta i magija!',
    opponentId: 'dartz',
    accentColor: '#38bdf8',
  },
  {
    twist: 'LOW_STAR_CLASH',
    title: 'Low-Star Clash (★1–4 +600 ATK)',
    subtitle: 'Čudovišta nivoa ★1–4 dobijaju +600 ATK i vladaju arenom!',
    opponentId: 'jesse',
    accentColor: '#ec4899',
  },
];

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTodayChallenge(): DailyChallengeDef {
  const dateKey = getTodayKey();
  const hash = dateKey
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const pick = TWIST_ROTATION[hash % TWIST_ROTATION.length];
  return {
    dateKey,
    ...pick,
    rewardGold: 420,
    rewardGems: 65,
    rewardCp: 25,
  };
}

const STORAGE_KEY = 'yugioh_daily_challenge_v1';

interface PersistedDaily {
  completedDates: string[];
  streak: number;
}

function loadDaily(): PersistedDaily {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completedDates: [], streak: 0 };
    return JSON.parse(raw) as PersistedDaily;
  } catch {
    return { completedDates: [], streak: 0 };
  }
}

function saveDaily(d: PersistedDaily): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    // ignore
  }
}

interface DailyChallengeStore extends PersistedDaily {
  isTodayCompleted: () => boolean;
  completeToday: () => { gold: number; gems: number; cp: number } | null;
}

export const useDailyChallengeStore = create<DailyChallengeStore>((set, get) => {
  const init = loadDaily();
  return {
    ...init,
    isTodayCompleted: () => get().completedDates.includes(getTodayKey()),
    completeToday: () => {
      const today = getTodayKey();
      const s = get();
      if (s.completedDates.includes(today)) return null;
      const ch = getTodayChallenge();
      const next: PersistedDaily = {
        completedDates: [today, ...s.completedDates].slice(0, 30),
        streak: s.streak + 1,
      };
      saveDaily(next);
      set(next);
      return {
        gold: ch.rewardGold,
        gems: ch.rewardGems,
        cp: ch.rewardCp,
      };
    },
  };
});
