import { getCardDefinition } from '@yugioh/shared';
import type { CardInstance, GameState, PlayerId, ZoneType } from './types.js';

export function getOpponent(playerId: PlayerId): PlayerId {
  return playerId === 'P1' ? 'P2' : 'P1';
}

export function getCardsInZone(
  state: GameState,
  playerId: PlayerId,
  zone: ZoneType,
): CardInstance[] {
  const cards = Object.values(state.cards).filter(
    (c) => c.controllerId === playerId && c.zone === zone,
  );
  if (zone === 'MONSTER' || zone === 'SPELL_TRAP') {
    cards.sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  }
  return cards;
}

export function getAllMonstersOnField(state: GameState): CardInstance[] {
  return Object.values(state.cards).filter((c) => c.zone === 'MONSTER');
}

export function getAllSpellTrapsOnField(state: GameState): CardInstance[] {
  return Object.values(state.cards).filter(
    (c) => c.zone === 'SPELL_TRAP' || c.zone === 'FIELD',
  );
}

/**
 * Jinzo (77585513): While face-up on the field, Trap cards cannot be activated.
 */
export function isJinzoActive(state: GameState): boolean {
  return Object.values(state.cards).some(
    (c) => c.cardId === 77585513 && c.zone === 'MONSTER' && c.faceUp,
  );
}

export function getFreeSlot(
  state: GameState,
  playerId: PlayerId,
  zone: 'MONSTER' | 'SPELL_TRAP',
): number | null {
  const maxSlots =
    zone === 'MONSTER'
      ? state.format.monsterZoneCount
      : state.format.spellTrapZoneCount;
  const occupied = new Set(
    getCardsInZone(state, playerId, zone).map((c) => c.slotIndex),
  );
  for (let i = 0; i < maxSlots; i++) {
    if (!occupied.has(i)) return i;
  }
  return null;
}

const EGYPTIAN_GOD_IDS = new Set([10000000, 10000010, 10000020]);

export function getTributeRequirement(cardId: number): number {
  if (EGYPTIAN_GOD_IDS.has(cardId)) return 3;
  const def = getCardDefinition(cardId);
  if (def.cardType !== 'MONSTER') return 0;
  const level = def.level ?? 1;
  if (level >= 7) return 2;
  if (level >= 5) return 1;
  return 0;
}

export interface EffectiveStats {
  atk: number;
  def: number;
  baseAtk: number;
  baseDef: number;
}

/**
 * Derived Stats Pipeline:
 * Base ATK/DEF -> Original ATK multipliers (e.g. Shrink) ->
 * Continuous Monster Effects (Buster Blader, Dark Magician Girl) ->
 * Continuous Field/Spell/Equip bonuses -> Temporary Modifiers.
 */
export function getEffectiveStats(
  state: GameState,
  instanceId: string,
): EffectiveStats {
  const card = state.cards[instanceId];
  if (!card) {
    return { atk: 0, def: 0, baseAtk: 0, baseDef: 0 };
  }
  const def = getCardDefinition(card.cardId);
  const baseAtk = def.atk ?? 0;
  const baseDef = def.def ?? 0;

  if (card.zone !== 'MONSTER') {
    return { atk: baseAtk, def: baseDef, baseAtk, baseDef };
  }

  let atk = baseAtk;
  let defense = baseDef;

  // 1. Original ATK multipliers (e.g., Shrink)
  for (const mod of state.continuousModifiers) {
    if (
      mod.targetInstanceId === instanceId &&
      mod.originalAtkMultiplier !== undefined
    ) {
      atk = Math.floor(baseAtk * mod.originalAtkMultiplier);
    }
  }

  // 2. Continuous Monster Effects
  if (card.faceUp) {
    // Buster Blader (78193831): +500 ATK for each Dragon opponent controls or has in GY
    if (card.cardId === 78193831) {
      const opp = getOpponent(card.controllerId);
      const oppDragons = Object.values(state.cards).filter((c) => {
        if (c.zone === 'MONSTER' && c.controllerId === opp && c.faceUp) {
          return getCardDefinition(c.cardId).race === 'Dragon';
        }
        if (c.zone === 'GY' && c.ownerId === opp) {
          return getCardDefinition(c.cardId).race === 'Dragon';
        }
        return false;
      }).length;
      atk += oppDragons * 500;
    }

    // Slifer the Sky Dragon (10000020): 1000 ATK/DEF for each card in controller's hand!
    if (card.cardId === 10000020) {
      const handCount = getCardsInZone(state, card.controllerId, 'HAND').length;
      atk = handCount * 1000;
      defense = handCount * 1000;
    }

    // The Winged Dragon of Ra (10000010): stores absorbed LP in counters.raPower
    if (card.cardId === 10000010 && card.counters.raPower) {
      atk += card.counters.raPower;
      defense += card.counters.raPower;
    }

    // Dark Magician Girl (38033121): +300 ATK for each Dark Magician in either GY
    if (card.cardId === 38033121) {
      const dmInGy = Object.values(state.cards).filter(
        (c) => c.zone === 'GY' && c.cardId === 46986414,
      ).length;
      atk += dmInGy * 300;
    }
  }

  // 3. Field Spells (face-up on either player's Field Zone)
  const fieldSpells = Object.values(state.cards).filter(
    (c) => c.zone === 'FIELD' && c.faceUp,
  );
  for (const fs of fieldSpells) {
    if (fs.cardId === 59197169) {
      // Yami: Fiend & Spellcaster +200, Fairy -200
      if (def.race === 'Fiend' || def.race === 'Spellcaster') {
        atk += 200;
        defense += 200;
      } else if (def.race === 'Fairy') {
        atk -= 200;
        defense -= 200;
      }
    } else if (fs.cardId === 50913601) {
      // Mountain: Dragon, Winged Beast, Thunder +200
      if (
        def.race === 'Dragon' ||
        def.race === 'Winged Beast' ||
        def.race === 'Thunder'
      ) {
        atk += 200;
        defense += 200;
      }
    } else if (fs.cardId === 23424603) {
      // Wasteland: Dinosaur, Zombie, Rock +200
      if (
        def.race === 'Dinosaur' ||
        def.race === 'Zombie' ||
        def.race === 'Rock'
      ) {
        atk += 200;
        defense += 200;
      }
    } else if (fs.cardId === 87430998) {
      // Forest: Insect, Beast, Plant, Beast-Warrior +200
      if (
        def.race === 'Insect' ||
        def.race === 'Beast' ||
        def.race === 'Plant' ||
        def.race === 'Beast-Warrior'
      ) {
        atk += 200;
        defense += 200;
      }
    } else if (fs.cardId === 22702055) {
      // Umi: Fish, Sea Serpent, Thunder, Aqua +200; Machine, Pyro -200
      if (
        def.race === 'Fish' ||
        def.race === 'Sea Serpent' ||
        def.race === 'Thunder' ||
        def.race === 'Aqua'
      ) {
        atk += 200;
        defense += 200;
      } else if (def.race === 'Machine' || def.race === 'Pyro') {
        atk -= 200;
        defense -= 200;
      }
    } else if (fs.cardId === 86318356) {
      // Sogen: Warrior, Beast-Warrior +200
      if (def.race === 'Warrior' || def.race === 'Beast-Warrior') {
        atk += 200;
        defense += 200;
      }
    } else if (fs.cardId === 63035430) {
      // Skyscraper (GX): Elemental HERO monsters gain +1000 ATK during controller's Battle Phase!
      if (
        def.name.startsWith('Elemental HERO') &&
        state.activePlayerId === card.controllerId &&
        state.phase === 'BATTLE'
      ) {
        atk += 1000;
      }
    }
  }

  // 4. Continuous Spells & Equip Spells
  const continuousSpells = Object.values(state.cards).filter(
    (c) => c.zone === 'SPELL_TRAP' && c.faceUp,
  );
  for (const cs of continuousSpells) {
    if (
      cs.cardId === 10012614 &&
      cs.controllerId === card.controllerId &&
      state.activePlayerId === cs.controllerId &&
      state.phase === 'BATTLE'
    ) {
      atk += 200;
    }

    if (cs.equippedToId === instanceId) {
      if (cs.cardId === 40619825) {
        // Axe of Despair: +1000 ATK
        atk += 1000;
      } else if (cs.cardId === 91595718) {
        // Book of Secret Arts: +300 ATK/DEF
        atk += 300;
        defense += 300;
      } else if (cs.cardId === 65169794) {
        // Black Pendant: +500 ATK
        atk += 500;
      } else if (cs.cardId === 99597615) {
        // Malevolent Nuzzler: +700 ATK
        atk += 700;
      } else if (
        cs.cardId === 1435851 ||
        cs.cardId === 4614116 ||
        cs.cardId === 46009906
      ) {
        // Dragon Treasure / Dark Energy / Beast Fangs: +300 ATK/DEF
        atk += 300;
        defense += 300;
      }
    }
  }

  // 5. Temporary / explicit additive modifiers
  for (const mod of state.continuousModifiers) {
    if (mod.targetInstanceId === instanceId) {
      if (mod.atkDelta) atk += mod.atkDelta;
      if (mod.defDelta) defense += mod.defDelta;
    }
  }

  return {
    atk: Math.max(0, atk),
    def: Math.max(0, defense),
    baseAtk,
    baseDef,
  };
}

export function getFusionMaterialMatches(
  state: GameState,
  playerId: PlayerId,
  fusionCardId: number,
): string[] | null {
  const def = getCardDefinition(fusionCardId);
  if (!def.fusionMaterials || def.fusionMaterials.length === 0) return null;

  const pool = Object.values(state.cards).filter(
    (c) =>
      c.controllerId === playerId &&
      (c.zone === 'HAND' || c.zone === 'MONSTER'),
  );

  const used = new Set<string>();
  const matched: string[] = [];

  for (const reqId of def.fusionMaterials) {
    const candidate = pool.find(
      (c) => c.cardId === reqId && !used.has(c.instanceId),
    );
    if (!candidate) return null;
    used.add(candidate.instanceId);
    matched.push(candidate.instanceId);
  }
  return matched;
}

export function getSummonableFusionMonsters(
  state: GameState,
  playerId: PlayerId,
): CardInstance[] {
  const extraMonsters = getCardsInZone(state, playerId, 'EXTRA');
  return extraMonsters.filter((fusion) => {
    const matches = getFusionMaterialMatches(state, playerId, fusion.cardId);
    if (!matches) return false;
    const hasFree = getFreeSlot(state, playerId, 'MONSTER') !== null;
    const materialOnField = matches.some(
      (id) => state.cards[id]?.zone === 'MONSTER',
    );
    return hasFree || materialOnField;
  });
}
