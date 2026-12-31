import type { FormatId } from '../types/formats.js';
import { DM_CARDS, isExtraDeckCard } from './dmCards.js';

export interface DeckLimits {
  minMain: number;
  maxMain: number;
  maxExtra: number;
  maxCopies: number;
}

export const DECK_LIMITS: Record<FormatId, DeckLimits> = {
  CLASSIC_DM: {
    minMain: 40,
    maxMain: 60,
    maxExtra: 15,
    maxCopies: 3,
  },
  SPEED_DUEL: {
    minMain: 20,
    maxMain: 30,
    maxExtra: 5,
    maxCopies: 3,
  },
  RUSH_DUEL: {
    minMain: 20,
    maxMain: 40,
    maxExtra: 10,
    maxCopies: 3,
  },
};

export interface DeckValidationResult {
  valid: boolean;
  errors: string[];
  counts: {
    main: number;
    extra: number;
    monsters: number;
    spells: number;
    traps: number;
  };
}

export function validateDeck(
  mainDeck: number[],
  extraDeck: number[],
  formatId: FormatId,
): DeckValidationResult {
  const limits = DECK_LIMITS[formatId];
  const errors: string[] = [];

  let monsters = 0;
  let spells = 0;
  let traps = 0;

  if (mainDeck.length < limits.minMain) {
    errors.push(
      `Main Deck mora imati najmanje ${limits.minMain} karata (trenutno ${mainDeck.length}).`,
    );
  }
  if (mainDeck.length > limits.maxMain) {
    errors.push(
      `Main Deck može imati najviše ${limits.maxMain} karata (trenutno ${mainDeck.length}).`,
    );
  }
  if (extraDeck.length > limits.maxExtra) {
    errors.push(
      `Extra Deck može imati najviše ${limits.maxExtra} karata (trenutno ${extraDeck.length}).`,
    );
  }

  const copyCounts = new Map<number, number>();

  for (const id of mainDeck) {
    const def = DM_CARDS[id];
    if (!def) {
      errors.push(`Nepoznata karta u Main Deck-u: #${id}`);
      continue;
    }
    if (isExtraDeckCard(id)) {
      errors.push(`${def.name} pripada Extra Deck-u, ne Main Deck-u.`);
    }
    if (def.cardType === 'MONSTER') monsters++;
    else if (def.cardType === 'SPELL') spells++;
    else traps++;
    copyCounts.set(id, (copyCounts.get(id) ?? 0) + 1);
  }

  for (const id of extraDeck) {
    const def = DM_CARDS[id];
    if (!def) {
      errors.push(`Nepoznata karta u Extra Deck-u: #${id}`);
      continue;
    }
    if (!isExtraDeckCard(id)) {
      errors.push(`${def.name} ne može biti u Extra Deck-u.`);
    }
    copyCounts.set(id, (copyCounts.get(id) ?? 0) + 1);
  }

  for (const [id, count] of copyCounts.entries()) {
    if (count > limits.maxCopies) {
      const name = DM_CARDS[id]?.name ?? `#${id}`;
      errors.push(
        `Prekoračen limit kopija za "${name}" (${count}/${limits.maxCopies}).`,
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      main: mainDeck.length,
      extra: extraDeck.length,
      monsters,
      spells,
      traps,
    },
  };
}
