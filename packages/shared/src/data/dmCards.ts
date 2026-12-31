import catalogJson from './dmCardsCatalog.json' with { type: 'json' };
import type { CardDefinition } from '../types/cards.js';

const catalogArray = catalogJson as CardDefinition[];

export const DM_CARDS: Record<number, CardDefinition> = {};

for (const card of catalogArray) {
  DM_CARDS[card.id] = card;
}

export const DM_CARDS_LIST: CardDefinition[] = catalogArray;

const VIRTUAL_TOKENS: Record<number, CardDefinition> = {
  73915052: {
    id: 73915052,
    name: 'Sheep Token',
    cardType: 'MONSTER',
    frameType: 'normal',
    era: 'DM',
    description: 'Special Summoned with the effect of "Scapegoat". Cannot be Tributed for a Tribute Summon.',
    race: 'Beast',
    attribute: 'EARTH',
    level: 1,
    atk: 0,
    def: 0,
    imageUrl: 'https://images.ygoprodeck.com/images/cards_small/73915052.jpg',
    imageUrlFull: 'https://images.ygoprodeck.com/images/cards/73915052.jpg',
    accentColor: '#eab308',
  },
};

export function getCardDefinition(cardId: number): CardDefinition {
  const def = DM_CARDS[cardId] ?? VIRTUAL_TOKENS[cardId];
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
