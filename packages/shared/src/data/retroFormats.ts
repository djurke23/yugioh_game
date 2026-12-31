import type { Era } from '../types/cards.js';
import { DM_CARDS_LIST, getCardDefinition, isExtraDeckCard } from './dmCards.js';
import type { CharacterId } from './characters.js';

export type RetroFormatId = 'GOAT_2005' | 'EDISON_2010';

export interface RetroFormatRules {
  id: RetroFormatId;
  name: string;
  year: number;
  subtitle: string;
  allowedEras: Era[];
  forbiddenIds: number[];
  limitedIds: number[]; // Max 1 copy
  sealedOpponents: {
    round: number;
    title: string;
    characterId: CharacterId;
  }[];
  championRewards: {
    gold: number;
    gems: number;
    cp: number;
  };
}

export const RETRO_FORMATS: Record<RetroFormatId, RetroFormatRules> = {
  GOAT_2005: {
    id: 'GOAT_2005',
    name: 'GOAT Format',
    year: 2005,
    subtitle: 'Klasični DM taktički format (april 2005) — bez GX/Synchro/Xyz',
    allowedEras: ['DM'],
    forbiddenIds: [
      12580477, // Raigeki
      18144506, // Harpie's Feather Duster
      83764718, // Monster Reborn
      4031928,  // Change of Heart
      53129443, // Dark Hole
    ],
    limitedIds: [
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      44095762, // Mirror Force
      19613556, // Heavy Storm
      5318639,  // Mystical Space Typhoon
      26202165, // Sangan
      77585513, // Jinzo
      53582587, // Torrential Tribute
      97077563, // Call of the Haunted
      45986603, // Snatch Steal
      5405694,  // Black Luster Soldier
    ],
    sealedOpponents: [
      { round: 1, title: 'Runda 1 — Četvrtfinale', characterId: 'joey' },
      { round: 2, title: 'Runda 2 — Polufinale', characterId: 'kaiba' },
      { round: 3, title: 'Finale GOAT Turnira', characterId: 'yugi' },
    ],
    championRewards: { gold: 500, gems: 100, cp: 60 },
  },
  EDISON_2010: {
    id: 'EDISON_2010',
    name: 'Edison Format',
    year: 2010,
    subtitle: 'Zlatno doba Synchro ere (april 2010) — DM + GX + 5D\'s Synchro',
    allowedEras: ['DM', 'GX', '5DS'],
    forbiddenIds: [
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      12580477, // Raigeki
      18144506, // Harpie's Feather Duster
      83764718, // Monster Reborn
      4031928,  // Change of Heart
      45986603, // Snatch Steal
    ],
    limitedIds: [
      44095762, // Mirror Force
      19613556, // Heavy Storm
      5318639,  // Mystical Space Typhoon
      53129443, // Dark Hole
      26202165, // Sangan
      53582587, // Torrential Tribute
      97077563, // Call of the Haunted
      87910978, // Brain Control
    ],
    sealedOpponents: [
      { round: 1, title: 'Runda 1 — Četvrtfinale', characterId: 'jaden' },
      { round: 2, title: 'Runda 2 — Polufinale', characterId: 'zane' },
      { round: 3, title: 'Finale Edison Turnira', characterId: 'yusei' },
    ],
    championRewards: { gold: 600, gems: 120, cp: 75 },
  },
};

export interface RetroBanlistReport {
  valid: boolean;
  violations: string[];
}

export function validateRetroBanlist(
  mainDeck: number[],
  extraDeck: number[],
  formatId: RetroFormatId,
): RetroBanlistReport {
  const rules = RETRO_FORMATS[formatId];
  const forbidden = new Set(rules.forbiddenIds);
  const limited = new Set(rules.limitedIds);
  const counts = new Map<number, number>();
  const violations: string[] = [];

  for (const id of [...mainDeck, ...extraDeck]) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  for (const [id, count] of counts.entries()) {
    const def = getCardDefinition(id);
    if (!rules.allowedEras.includes(def.era)) {
      violations.push(`${def.name} (${def.era}) nije dozvoljena u ${rules.name}.`);
      continue;
    }
    if (forbidden.has(id)) {
      violations.push(`ZABRANJENA (${rules.name}): ${def.name}`);
      continue;
    }
    if (limited.has(id) && count > 1) {
      violations.push(`LIMITED (max 1): ${def.name} (imaš ${count})`);
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}

export interface SealedPoolResult {
  formatId: RetroFormatId;
  packs: number[][]; // 6 packs x 5 cards = 30 cards
  allCards: number[];
  autoMainDeck: number[]; // 20-card playable Speed Sealed Deck
  autoExtraDeck: number[];
}

/**
 * Roll 6 retro Sealed Draft packs (30 cards) following GOAT 2005 or Edison 2010 pools,
 * plus automatically assemble an optimal 20-card playable Speed Sealed deck.
 */
export function rollSealedDraftPool(formatId: RetroFormatId): SealedPoolResult {
  const rules = RETRO_FORMATS[formatId];
  const forbidden = new Set(rules.forbiddenIds);

  const eligible = DM_CARDS_LIST.filter(
    (c) => rules.allowedEras.includes(c.era) && !forbidden.has(c.id),
  );
  const lowMonsters = eligible.filter(
    (c) => c.cardType === 'MONSTER' && !isExtraDeckCard(c.id) && (c.level ?? 4) <= 4,
  );
  const highMonsters = eligible.filter(
    (c) => c.cardType === 'MONSTER' && !isExtraDeckCard(c.id) && (c.level ?? 4) >= 5,
  );
  const spells = eligible.filter((c) => c.cardType === 'SPELL');
  const traps = eligible.filter((c) => c.cardType === 'TRAP');
  const extras = eligible.filter((c) => isExtraDeckCard(c.id));

  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

  const packs: number[][] = [];
  const allCards: number[] = [];

  for (let p = 0; p < 6; p++) {
    const pack: number[] = [
      pick(lowMonsters).id,
      pick(lowMonsters).id,
      p % 2 === 0 && highMonsters.length > 0 ? pick(highMonsters).id : pick(lowMonsters).id,
      pick(spells).id,
      p === 5 && extras.length > 0 ? pick(extras).id : pick(traps).id,
    ];
    packs.push(pack);
    allCards.push(...pack);
  }

  const autoExtraDeck = allCards.filter((id) => isExtraDeckCard(id)).slice(0, 5);
  const mainCandidates = allCards.filter((id) => !isExtraDeckCard(id));
  // Sort main candidates so low-level high-ATK beaters & staple spells/traps make the 20-card deck
  const sorted = [...mainCandidates].sort((a, b) => {
    const da = getCardDefinition(a);
    const db = getCardDefinition(b);
    const score = (d: typeof da) => {
      if (d.cardType === 'SPELL') return 2100;
      if (d.cardType === 'TRAP') return 1950;
      if ((d.level ?? 4) <= 4) return (d.atk ?? 1000) + 400;
      if ((d.level ?? 4) <= 6) return (d.atk ?? 1800) - 200;
      return (d.atk ?? 2000) - 700;
    };
    return score(db) - score(da);
  });

  // Respect max 3 copies in auto-built 20-card deck
  const autoMainDeck: number[] = [];
  const counts = new Map<number, number>();
  for (const id of sorted) {
    if (autoMainDeck.length >= 20) break;
    const c = counts.get(id) ?? 0;
    if (c < 3) {
      counts.set(id, c + 1);
      autoMainDeck.push(id);
    }
  }

  return {
    formatId,
    packs,
    allCards,
    autoMainDeck,
    autoExtraDeck,
  };
}
