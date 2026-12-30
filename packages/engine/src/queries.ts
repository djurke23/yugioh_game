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

export function getTributeRequirement(cardId: number): number {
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
 * Continuous Field/Spell/Equip bonuses -> Temporary Modifiers.
 * Because stats are derived on read, destroying a Field/Equip Spell
 * automatically reverts bonuses with zero stale-state bugs.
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
    if (mod.targetInstanceId === instanceId && mod.originalAtkMultiplier !== undefined) {
      atk = Math.floor(baseAtk * mod.originalAtkMultiplier);
    }
  }

  // 2. Field Spells (face-up on either player's Field Zone)
  const fieldSpells = Object.values(state.cards).filter(
    (c) => c.zone === 'FIELD' && c.faceUp,
  );
  for (const fs of fieldSpells) {
    if (fs.cardId === 59197169) {
      // Yami: Fiend & Spellcaster +200 ATK/DEF, Fairy -200 ATK/DEF
      if (def.race === 'Fiend' || def.race === 'Spellcaster') {
        atk += 200;
        defense += 200;
      } else if (def.race === 'Fairy') {
        atk -= 200;
        defense -= 200;
      }
    } else if (fs.cardId === 50913601) {
      // Mountain: Dragon, Winged Beast, Thunder +200 ATK/DEF
      if (
        def.race === 'Dragon' ||
        def.race === 'Winged Beast' ||
        def.race === 'Thunder'
      ) {
        atk += 200;
        defense += 200;
      }
    }
  }

  // 3. Continuous Spells (Banner of Courage: +200 ATK to controller's monsters during own Battle Phase)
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
  }

  // 4. Equip Spells attached to this monster
  for (const eq of continuousSpells) {
    if (eq.equippedToId === instanceId) {
      if (eq.cardId === 40619825) {
        // Axe of Despair: +1000 ATK
        atk += 1000;
      } else if (eq.cardId === 91595718) {
        // Book of Secret Arts: +300 ATK/DEF
        atk += 300;
        defense += 300;
      }
    }
  }

  // 5. Temporary / explicit additive modifiers (e.g., Reinforcements)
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

/**
 * Checks whether player has the exact Fusion Materials in Hand or Monster Zone
 * for a given Fusion Monster in their Extra Deck.
 */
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
    // Need a free monster zone OR at least one material is on the Monster Zone
    const hasFree = getFreeSlot(state, playerId, 'MONSTER') !== null;
    const materialOnField = matches.some(
      (id) => state.cards[id]?.zone === 'MONSTER',
    );
    return hasFree || materialOnField;
  });
}
