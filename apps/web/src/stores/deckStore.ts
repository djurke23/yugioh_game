import { create } from 'zustand';
import {
  getStarterDecks,
  type CustomDeck,
  type FormatId,
} from '@yugioh/shared';

const STORAGE_KEY = 'yugioh_dm_custom_decks_v1';

interface DeckStore {
  decks: CustomDeck[];
  createDeck: (opts: {
    name: string;
    formatId: FormatId;
    character: 'YUGI' | 'KAIBA';
    fromStarter?: 'YUGI' | 'KAIBA' | 'EMPTY';
  }) => CustomDeck;
  updateDeck: (deck: CustomDeck) => void;
  deleteDeck: (deckId: string) => void;
  replaceAllDecks: (decks: CustomDeck[]) => void;
}

function loadDecks(): CustomDeck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomDeck[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveDecks(decks: CustomDeck[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  } catch {
    // ignore storage errors
  }
}

export const useDeckStore = create<DeckStore>((set, get) => ({
  decks: loadDecks(),

  createDeck: ({ name, formatId, character, fromStarter = 'EMPTY' }) => {
    const starters = getStarterDecks(formatId);
    const seed =
      fromStarter === 'YUGI'
        ? starters.yugi
        : fromStarter === 'KAIBA'
          ? starters.kaiba
          : null;

    const newDeck: CustomDeck = {
      id: `deck_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: name.trim() || 'Moj Špil',
      formatId,
      character,
      mainDeck: seed ? [...seed.mainDeck] : [],
      extraDeck: seed ? [...seed.extraDeck] : [],
      updatedAt: Date.now(),
    };

    const next = [newDeck, ...get().decks];
    saveDecks(next);
    set({ decks: next });
    return newDeck;
  },

  updateDeck: (deck) => {
    const next = get().decks.map((d) =>
      d.id === deck.id ? { ...deck, updatedAt: Date.now() } : d,
    );
    saveDecks(next);
    set({ decks: next });
  },

  deleteDeck: (deckId) => {
    const next = get().decks.filter((d) => d.id !== deckId);
    saveDecks(next);
    set({ decks: next });
  },

  replaceAllDecks: (decks) => {
    saveDecks(decks);
    set({ decks });
  },
}));
