import { create } from 'zustand';
import {
  CHARACTER_LIST,
  type CharacterId,
  type FormatId,
} from '@yugioh/shared';

const STORAGE_KEY = 'yugioh_battle_city_cup_v1';

export interface CupBracketState {
  formatId: FormatId;
  playerCharacterId: CharacterId;
  /** 7 randomized AI opponents: [QF_opp, SF_candidate_A, SF_candidate_B, F_A, F_B, F_C, F_D] */
  opponents: [CharacterId, CharacterId, CharacterId];
  roundIndex: number; // 0 = QF, 1 = SF, 2 = Final, 3 = Champion!
  completed: boolean;
  eliminated: boolean;
}

interface PersistedCup {
  cup: CupBracketState | null;
  championships: number;
}

function loadCup(): PersistedCup {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { cup: null, championships: 0 };
    const parsed = JSON.parse(raw) as Partial<PersistedCup>;
    return {
      cup: parsed.cup ?? null,
      championships: parsed.championships ?? 0,
    };
  } catch {
    return { cup: null, championships: 0 };
  }
}

function saveCup(data: PersistedCup): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

interface CupStore extends PersistedCup {
  startNewCup: (playerCharacterId: CharacterId, formatId: FormatId) => void;
  resetCup: () => void;
  recordCupResult: (
    won: boolean,
  ) => { isChampion: boolean; gold: number; gems: number; cp: number } | null;
}

export const useCupStore = create<CupStore>((set, get) => {
  const persist = () => {
    const s = get();
    saveCup({ cup: s.cup, championships: s.championships });
  };

  return {
    ...loadCup(),

    startNewCup: (playerCharacterId, formatId) => {
      const pool = CHARACTER_LIST.filter((c) => c.id !== playerCharacterId).map(
        (c) => c.id,
      );
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const opponents: [CharacterId, CharacterId, CharacterId] = [
        pool[0] ?? 'joey',
        pool[1] ?? 'kaiba',
        pool[2] ?? 'marik',
      ];
      set({
        cup: {
          formatId,
          playerCharacterId,
          opponents,
          roundIndex: 0,
          completed: false,
          eliminated: false,
        },
      });
      persist();
    },

    resetCup: () => {
      set({ cup: null });
      persist();
    },

    recordCupResult: (won) => {
      const s = get();
      if (!s.cup || s.cup.completed || s.cup.eliminated) return null;
      if (!won) {
        set({ cup: { ...s.cup, eliminated: true } });
        persist();
        return null;
      }
      const nextRound = s.cup.roundIndex + 1;
      const isChampion = nextRound >= 3;
      set({
        cup: {
          ...s.cup,
          roundIndex: nextRound,
          completed: isChampion,
        },
        championships: isChampion ? s.championships + 1 : s.championships,
      });
      persist();
      return isChampion
        ? { isChampion: true, gold: 750, gems: 150, cp: 80 }
        : { isChampion: false, gold: 180, gems: 25, cp: 15 };
    },
  };
});
