import { create } from 'zustand';
import {
  isExtraDeckCard,
  RETRO_FORMATS,
  rollSealedDraftPool,
  type RetroFormatId,
} from '@yugioh/shared';

const STORAGE_KEY = 'yugioh_sealed_draft_v1';

export interface SealedRunState {
  formatId: RetroFormatId;
  packs: number[][];
  pool: number[];
  mainDeck: number[];
  extraDeck: number[];
  roundIndex: number; // 0, 1, 2 -> 3 = Champion!
  completed: boolean;
}

interface PersistedSealed {
  run: SealedRunState | null;
  trophies: Record<RetroFormatId, number>;
}

function loadSealed(): PersistedSealed {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { run: null, trophies: { GOAT_2005: 0, EDISON_2010: 0 } };
    const parsed = JSON.parse(raw) as Partial<PersistedSealed>;
    return {
      run: parsed.run ?? null,
      trophies: {
        GOAT_2005: parsed.trophies?.GOAT_2005 ?? 0,
        EDISON_2010: parsed.trophies?.EDISON_2010 ?? 0,
      },
    };
  } catch {
    return { run: null, trophies: { GOAT_2005: 0, EDISON_2010: 0 } };
  }
}

function saveSealed(data: PersistedSealed): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

interface SealedStore extends PersistedSealed {
  startNewSealedRun: (formatId: RetroFormatId) => void;
  togglePoolCardInDeck: (cardId: number) => void;
  abandonRun: () => void;
  recordSealedWin: () => {
    isChampion: boolean;
    gold: number;
    gems: number;
    cp: number;
  } | null;
}

export const useSealedStore = create<SealedStore>((set, get) => {
  const persist = () => {
    const s = get();
    saveSealed({ run: s.run, trophies: s.trophies });
  };

  return {
    ...loadSealed(),

    startNewSealedRun: (formatId) => {
      const rolled = rollSealedDraftPool(formatId);
      set({
        run: {
          formatId,
          packs: rolled.packs,
          pool: rolled.allCards,
          mainDeck: rolled.autoMainDeck,
          extraDeck: rolled.autoExtraDeck,
          roundIndex: 0,
          completed: false,
        },
      });
      persist();
    },

    togglePoolCardInDeck: (cardId) => {
      const run = get().run;
      if (!run || run.completed || isExtraDeckCard(cardId)) return;

      const inPool = run.pool.filter((id) => id === cardId).length;
      const inDeck = run.mainDeck.filter((id) => id === cardId).length;

      if (inDeck > 0 && run.mainDeck.length > 20) {
        // Remove one copy
        const idx = run.mainDeck.indexOf(cardId);
        const next = [...run.mainDeck];
        next.splice(idx, 1);
        set({ run: { ...run, mainDeck: next } });
        persist();
      } else if (inDeck < Math.min(3, inPool) && run.mainDeck.length < 30) {
        set({ run: { ...run, mainDeck: [...run.mainDeck, cardId] } });
        persist();
      } else if (inDeck > 0) {
        const idx = run.mainDeck.indexOf(cardId);
        const next = [...run.mainDeck];
        next.splice(idx, 1);
        set({ run: { ...run, mainDeck: next } });
        persist();
      }
    },

    abandonRun: () => {
      set({ run: null });
      persist();
    },

    recordSealedWin: () => {
      const s = get();
      if (!s.run || s.run.completed) return null;
      const rules = RETRO_FORMATS[s.run.formatId];
      const nextRound = s.run.roundIndex + 1;
      const isChampion = nextRound >= rules.sealedOpponents.length;

      set({
        run: {
          ...s.run,
          roundIndex: nextRound,
          completed: isChampion,
        },
        trophies: isChampion
          ? {
              ...s.trophies,
              [s.run.formatId]: (s.trophies[s.run.formatId] ?? 0) + 1,
            }
          : s.trophies,
      });
      persist();

      return isChampion
        ? {
            isChampion: true,
            gold: rules.championRewards.gold,
            gems: rules.championRewards.gems,
            cp: rules.championRewards.cp,
          }
        : {
            isChampion: false,
            gold: 120,
            gems: 15,
            cp: 0,
          };
    },
  };
});
