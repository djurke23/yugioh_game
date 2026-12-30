import catalogJson from './dmCardsCatalog.json' with { type: 'json' };
import type { CardDefinition } from '../types/cards.js';

const catalogArray = catalogJson as CardDefinition[];

export const DM_CARDS: Record<number, CardDefinition> = {};

for (const card of catalogArray) {
  DM_CARDS[card.id] = card;
}

export const DM_CARDS_LIST: CardDefinition[] = catalogArray;

export function getCardDefinition(cardId: number): CardDefinition {
  const def = DM_CARDS[cardId];
  if (!def) {
    throw new Error(`Card definition not found for passcode: ${cardId}`);
  }
  return def;
}

export function isExtraDeckCard(cardId: number): boolean {
  const def = DM_CARDS[cardId];
  if (!def) return false;
  return (
    def.frameType === 'fusion' ||
    def.frameType === 'synchro' ||
    def.frameType === 'xyz' ||
    def.frameType === 'link' ||
    Boolean(def.subtypes?.includes('Fusion'))
  );
}
