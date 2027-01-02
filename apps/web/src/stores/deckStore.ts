import { create } from 'zustand';
import {
  DECK_LIMITS,
  DM_CARDS,
  getCharacter,
  getCharacterDeckForFormat,
  getStarterDecks,
  isExtraDeckCard,
  type CharacterId,
  type CustomDeck,
  type FormatId,
} from '@yugioh/shared';

const STORAGE_KEY = 'yugioh_dm_custom_decks_v1';

export function exportDeckCode(deck: CustomDeck): string {
  const payload = {
    n: deck.name,
    f: deck.formatId === 'SPEED_DUEL' ? 'S' : 'C',
    c: deck.characterId ?? (deck.character === 'KAIBA' ? 'kaiba' : 'yugi'),
    cv: deck.coverCardId,
    m: deck.mainDeck,
    e: deck.extraDeck,
    s: deck.sideDeck ?? [],
  };
  return `YGO1:${btoa(unescape(encodeURIComponent(JSON.stringify(payload))))}`;
}

export function parseDeckCode(
  raw: string,
): {
  name: string;
  formatId: FormatId;
  characterId: CharacterId;
  coverCardId?: number;
  mainDeck: number[];
  extraDeck: number[];
  sideDeck: number[];
} | null {
  const text = raw.trim();
  if (!text) return null;

  // Format 1: Compact YGO1:... share code
  if (text.startsWith('YGO1:')) {
    try {
      const json = decodeURIComponent(escape(atob(text.slice(5).trim())));
      const parsed = JSON.parse(json) as {
        n?: string;
        f?: string;
        c?: string;
        cv?: number;
        m?: number[];
        e?: number[];
        s?: number[];
      };
      const mainDeck = (parsed.m ?? []).filter((id) => Boolean(DM_CARDS[id]) && !isExtraDeckCard(id));
      const extraDeck = (parsed.e ?? []).filter((id) => Boolean(DM_CARDS[id]) && isExtraDeckCard(id));
      const sideDeck = (parsed.s ?? []).filter((id) => Boolean(DM_CARDS[id])).slice(0, 15);
      if (mainDeck.length === 0 && extraDeck.length === 0) return null;
      const validChars: CharacterId[] = [
        'yugi',
        'kaiba',
        'joey',
        'mai',
        'pegasus',
        'marik',
        'jaden',
        'zane',
        'yusei',
        'yuma',
        'yuya',
        'yusaku',
        'yuga',
        'yudias',
        'jack',
        'kite',
        'revolver',
        'bakura',
        'dartz',
        'ishizu',
        'jesse',
        'akiza',
        'tea',
        'weevil',
        'rex',
        'mako',
        'keith',
        'odion',
        'paradox',
        'mokuba',
        'espa',
        'tristan',
        'solomon',
        'duke',
        'bonz',
        'arkana',
        'lumis_umbra',
        'rebecca',
      ];
      const charId = validChars.includes(parsed.c as CharacterId)
        ? (parsed.c as CharacterId)
        : 'yugi';
      return {
        name: (parsed.n || 'Uvezeni Špil').slice(0, 32),
        formatId: parsed.f === 'S' ? 'SPEED_DUEL' : 'CLASSIC_DM',
        characterId: charId,
        coverCardId: parsed.cv && DM_CARDS[parsed.cv] ? parsed.cv : mainDeck[0],
        mainDeck,
        extraDeck,
        sideDeck,
      };
    } catch {
      return null;
    }
  }

  // Format 2: Standard .ydk text (#main / #extra / numeric IDs)
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const mainDeck: number[] = [];
  const extraDeck: number[] = [];
  const sideDeck: number[] = [];
  let section: 'MAIN' | 'EXTRA' | 'SIDE' = 'MAIN';
  for (const line of lines) {
    if (!line) continue;
    if (line.toLowerCase() === '#main') {
      section = 'MAIN';
      continue;
    }
    if (line.toLowerCase() === '#extra') {
      section = 'EXTRA';
      continue;
    }
    if (line.toLowerCase().startsWith('!side')) {
      section = 'SIDE';
      continue;
    }
    const id = Number(line);
    if (!Number.isInteger(id) || !DM_CARDS[id]) continue;
    if (section === 'SIDE') {
      if (sideDeck.length < 15) sideDeck.push(id);
    } else if (isExtraDeckCard(id) || section === 'EXTRA') {
      if (isExtraDeckCard(id)) extraDeck.push(id);
    } else {
      mainDeck.push(id);
    }
  }
  if (mainDeck.length === 0 && extraDeck.length === 0) return null;
  const formatId: FormatId = mainDeck.length <= 30 ? 'SPEED_DUEL' : 'CLASSIC_DM';
  return {
    name: 'Uvezeni YDK Špil',
    formatId,
    characterId: 'yugi',
    coverCardId: mainDeck[0],
    mainDeck: mainDeck.slice(0, DECK_LIMITS[formatId].maxMain),
    extraDeck: extraDeck.slice(0, DECK_LIMITS[formatId].maxExtra),
    sideDeck,
  };
}

interface DeckStore {
  decks: CustomDeck[];
  createDeck: (opts: {
    name: string;
    formatId: FormatId;
    character: 'YUGI' | 'KAIBA';
    characterId?: CharacterId;
    fromStarter?: 'YUGI' | 'KAIBA' | 'EMPTY';
  }) => CustomDeck;
  createFromCharacter: (
    characterId: CharacterId,
    formatId: FormatId,
  ) => CustomDeck;
  savePresetDeck: (opts: {
    name: string;
    formatId: FormatId;
    characterId: CharacterId;
    coverCardId?: number;
    mainDeck: number[];
    extraDeck: number[];
  }) => CustomDeck;
  importDeck: (code: string) => CustomDeck | null;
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

  createDeck: ({
    name,
    formatId,
    character,
    characterId,
    fromStarter = 'EMPTY',
  }) => {
    const starters = getStarterDecks(formatId);
    const seed =
      fromStarter === 'YUGI'
        ? starters.yugi
        : fromStarter === 'KAIBA'
          ? starters.kaiba
          : null;

    const resolvedCharId: CharacterId =
      characterId ?? (character === 'KAIBA' ? 'kaiba' : 'yugi');
    const newDeck: CustomDeck = {
      id: `deck_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: name.trim() || 'Moj Špil',
      formatId,
      character,
      characterId: resolvedCharId,
      coverCardId: seed?.aceCardId,
      mainDeck: seed ? [...seed.mainDeck] : [],
      extraDeck: seed ? [...seed.extraDeck] : [],
      updatedAt: Date.now(),
    };

    const next = [newDeck, ...get().decks];
    saveDecks(next);
    set({ decks: next });
    return newDeck;
  },

  createFromCharacter: (characterId, formatId) => {
    const profile = getCharacter(characterId);
    const preset = getCharacterDeckForFormat(profile, formatId);
    const newDeck: CustomDeck = {
      id: `deck_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: `${profile.name.split(' ')[0]} ${formatId === 'RUSH_DUEL' ? 'Rush' : formatId === 'SPEED_DUEL' ? 'Speed' : 'Classic'}`,
      formatId,
      character: characterId === 'kaiba' ? 'KAIBA' : 'YUGI',
      characterId,
      coverCardId: profile.aceCardId,
      mainDeck: [...preset.mainDeck],
      extraDeck: [...preset.extraDeck],
      updatedAt: Date.now(),
    };
    const next = [newDeck, ...get().decks];
    saveDecks(next);
    set({ decks: next });
    return newDeck;
  },

  savePresetDeck: ({
    name,
    formatId,
    characterId,
    coverCardId,
    mainDeck,
    extraDeck,
  }) => {
    const newDeck: CustomDeck = {
      id: `deck_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: name.slice(0, 32),
      formatId,
      character: characterId === 'kaiba' ? 'KAIBA' : 'YUGI',
      characterId,
      coverCardId: coverCardId ?? mainDeck[0],
      mainDeck: [...mainDeck],
      extraDeck: [...extraDeck],
      updatedAt: Date.now(),
    };
    const next = [newDeck, ...get().decks];
    saveDecks(next);
    set({ decks: next });
    return newDeck;
  },

  importDeck: (code) => {
    const parsed = parseDeckCode(code);
    if (!parsed) return null;
    const newDeck: CustomDeck = {
      id: `deck_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: parsed.name,
      formatId: parsed.formatId,
      character: parsed.characterId === 'kaiba' ? 'KAIBA' : 'YUGI',
      characterId: parsed.characterId,
      coverCardId: parsed.coverCardId,
      mainDeck: parsed.mainDeck,
      extraDeck: parsed.extraDeck,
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
