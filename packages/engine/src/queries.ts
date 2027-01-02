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
 * Jinzo (77585513) OR Daily Rule Twist "NO_TRAPS": Traps cannot be activated!
 */
export function isJinzoActive(state: GameState): boolean {
  if (state.ruleTwist === 'NO_TRAPS') return true;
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

    // Relinquished (64631466): gains absorbed enemy monster's ATK/DEF!
    if (card.cardId === 64631466 && card.counters.absorbedAtk !== undefined) {
      atk = card.counters.absorbedAtk;
      defense = card.counters.absorbedDef ?? 0;
    }

    // Speed Warrior (71971554): doubles original ATK on the turn it was summoned!
    if (card.cardId === 71971554 && card.turnSummoned === state.turnNumber) {
      atk = baseAtk * 2;
    }

    // Junk Warrior (60800381) / Power Bond (37630732): permanent summon ATK bonus!
    if (card.counters.bonusAtk) {
      atk += card.counters.bonusAtk;
    }

    // Dark Magician Girl (38033121): +300 ATK for each Dark Magician in either GY
    if (card.cardId === 38033121) {
      const dmInGy = Object.values(state.cards).filter(
        (c) => c.zone === 'GY' && c.cardId === 46986414,
      ).length;
      atk += dmInGy * 300;
    }

    // Decode Talker (1861629): +500 ATK for each other face-up monster you control!
    if (card.cardId === 1861629) {
      const otherMonsters = getCardsInZone(state, card.controllerId, 'MONSTER').filter(
        (c) => c.instanceId !== card.instanceId,
      ).length;
      atk += otherMonsters * 500;
    }

    // Elemental HERO Shining Flare Wingman (25366484): +300 ATK per Elemental HERO in your GY
    if (card.cardId === 25366484) {
      const heroesInGy = Object.values(state.cards).filter(
        (c) =>
          c.zone === 'GY' &&
          c.ownerId === card.controllerId &&
          getCardDefinition(c.cardId).name.includes('HERO'),
      ).length;
      atk += heroesInGy * 300;
    }

    // Cyber Dragon Infinity (10443957): +200 ATK per attached Xyz material
    if (card.cardId === 10443957) {
      atk += card.attachedMaterialIds.length * 200;
    }

    // Dark Paladin (46986421): +500 ATK per Dragon on field or in either GY
    if (card.cardId === 46986421) {
      const dragons = Object.values(state.cards).filter(
        (c) =>
          ((c.zone === 'MONSTER' && c.faceUp) || c.zone === 'GY') &&
          getCardDefinition(c.cardId).race === 'Dragon',
      ).length;
      atk += dragons * 500;
    }

    // Clear Wing Synchro Dragon (82044279): +500 ATK if opponent controls a Lv5+ monster
    if (card.cardId === 82044279) {
      const oppHasBig = getCardsInZone(
        state,
        getOpponent(card.controllerId),
        'MONSTER',
      ).some((c) => c.faceUp && (getCardDefinition(c.cardId).level ?? 0) >= 5);
      if (oppHasBig) atk += 500;
    }

    // Orichalcos Shunoros (7634581): +500 ATK per monster opponent controls
    if (card.cardId === 7634581) {
      const oppCount = getCardsInZone(
        state,
        getOpponent(card.controllerId),
        'MONSTER',
      ).length;
      atk += oppCount * 500;
    }

    // Gravekeeper's Visionary (3825890): +200 ATK per Gravekeeper in your GY
    if (card.cardId === 3825890) {
      const gkGy = Object.values(state.cards).filter(
        (c) =>
          c.zone === 'GY' &&
          c.ownerId === card.controllerId &&
          getCardDefinition(c.cardId).name.includes("Gravekeeper's"),
      ).length;
      atk += gkGy * 200;
    }

    // Rainbow Dragon (79856792): +300 ATK per Crystal Beast on field or in GY
    if (card.cardId === 79856792) {
      const cbCount = Object.values(state.cards).filter(
        (c) =>
          (c.zone === 'MONSTER' || c.zone === 'GY') &&
          c.ownerId === card.controllerId &&
          getCardDefinition(c.cardId).name.includes('Crystal Beast'),
      ).length;
      atk += cbCount * 300;
    }
  }

  // Daily Rule Twist Global Stat Modifiers
  if (card.faceUp) {
    if (state.ruleTwist === 'TITAN_ARENA') {
      atk += 1000;
    } else if (state.ruleTwist === 'LOW_STAR_CLASH' && (def.level ?? 4) <= 4) {
      atk += 600;
    }
  }

  // 2b. Duel Tower Millennium Relic Passive Modifiers
  const controllerRelics = state.players[card.controllerId]?.relics ?? [];
  if (controllerRelics.length > 0 && card.faceUp) {
    if (controllerRelics.includes('eye_of_anubis')) {
      atk += 300;
    }
    if (
      controllerRelics.includes('dragons_heart') &&
      (def.race === 'Dragon' || def.race === 'Spellcaster' || def.race === 'Warrior')
    ) {
      atk += 450;
    }
    if (controllerRelics.includes('spell_mastery')) {
      const spellsInGy = Object.values(state.cards).filter(
        (c) =>
          c.zone === 'GY' &&
          c.ownerId === card.controllerId &&
          getCardDefinition(c.cardId).cardType === 'SPELL',
      ).length;
      atk += spellsInGy * 150;
    }
    if (controllerRelics.includes('iron_fortress')) {
      defense += 500;
    }
  }

  // 3. Field Spells (face-up on either player's Field Zone)
  const fieldSpells = Object.values(state.cards).filter(
    (c) => c.zone === 'FIELD' && c.faceUp,
  );
  for (const fs of fieldSpells) {
    if (fs.cardId === 48179391) {
      // The Seal of Orichalcos: +500 ATK to all monsters controlled by the Seal's controller!
      if (fs.controllerId === card.controllerId) {
        atk += 500;
      }
    } else if (fs.cardId === 47355498) {
      // Necrovalley: +500 ATK/DEF to all Gravekeeper's monsters!
      if (def.name.includes("Gravekeeper's")) {
        atk += 500;
        defense += 500;
      }
    } else if (fs.cardId === 61583217) {
      if (def.race === 'Cyberse') {
        atk += 300;
      }
    } else if (fs.cardId === 59197169) {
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

/**
 * 5D's Synchro Summon Helper:
 * Finds 1 face-up Tuner + 1 or more face-up non-Tuner monsters on player's field
 * whose Levels sum EXACTLY to the Synchro Monster's Level!
 */
export function getSynchroMaterialCombo(
  state: GameState,
  playerId: PlayerId,
  synchroCardId: number,
): string[] | null {
  const def = getCardDefinition(synchroCardId);
  if (def.frameType !== 'synchro' || !def.level) return null;
  const targetLv = def.level;

  const faceUpMonsters = getCardsInZone(state, playerId, 'MONSTER').filter(
    (c) => c.faceUp,
  );
  const tuners = faceUpMonsters.filter((c) =>
    getCardDefinition(c.cardId).subtypes?.includes('Tuner'),
  );
  const nonTuners = faceUpMonsters.filter(
    (c) => !getCardDefinition(c.cardId).subtypes?.includes('Tuner'),
  );
  if (tuners.length === 0 || nonTuners.length === 0) return null;

  for (const tuner of tuners) {
    const tunerLv = getCardDefinition(tuner.cardId).level ?? 0;
    const rem = targetLv - tunerLv;
    if (rem <= 0) continue;

    // Subset sum over non-tuners (max 5 slots -> at most 31 subsets, instant!)
    const n = nonTuners.length;
    for (let mask = 1; mask < 1 << n; mask++) {
      let sum = 0;
      const chosen: string[] = [tuner.instanceId];
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i)) {
          const m = nonTuners[i];
          sum += getCardDefinition(m.cardId).level ?? 0;
          chosen.push(m.instanceId);
        }
      }
      if (sum === rem) return chosen;
    }
  }
  return null;
}

export function getSummonableSynchroMonsters(
  state: GameState,
  playerId: PlayerId,
): CardInstance[] {
  if (state.winnerId || state.pendingPrompt) return [];
  if (state.activePlayerId !== playerId) return [];
  if (state.phase !== 'MAIN1' && state.phase !== 'MAIN2') return [];
  return getCardsInZone(state, playerId, 'EXTRA').filter(
    (c) => getSynchroMaterialCombo(state, playerId, c.cardId) !== null,
  );
}

/**
 * ZEXAL Xyz Summon Helper:
 * Finds 2 face-up non-Xyz monsters on player's field whose Level equals the Xyz Monster's Rank!
 */
export function getXyzMaterialCombo(
  state: GameState,
  playerId: PlayerId,
  xyzCardId: number,
): string[] | null {
  const def = getCardDefinition(xyzCardId);
  if (def.frameType !== 'xyz' || !def.level) return null;
  const rank = def.level;

  const matches = getCardsInZone(state, playerId, 'MONSTER').filter((c) => {
    if (!c.faceUp) return false;
    const md = getCardDefinition(c.cardId);
    return md.frameType !== 'xyz' && md.level === rank;
  });

  if (matches.length < 2) return null;
  return [matches[0].instanceId, matches[1].instanceId];
}

export function getSummonableXyzMonsters(
  state: GameState,
  playerId: PlayerId,
): CardInstance[] {
  if (state.winnerId || state.pendingPrompt) return [];
  if (state.activePlayerId !== playerId) return [];
  if (state.phase !== 'MAIN1' && state.phase !== 'MAIN2') return [];
  return getCardsInZone(state, playerId, 'EXTRA').filter(
    (c) => getXyzMaterialCombo(state, playerId, c.cardId) !== null,
  );
}

export function getLinkMaterialCombo(
  state: GameState,
  playerId: PlayerId,
  linkCardId: number,
): string[] | null {
  const def = getCardDefinition(linkCardId);
  if (def.frameType !== 'link') return null;
  const reqCount = Math.max(1, def.linkVal ?? 2);
  const candidates = getCardsInZone(state, playerId, 'MONSTER')
    .filter((c) => c.faceUp)
    .sort(
      (a, b) =>
        (getCardDefinition(a.cardId).atk ?? 0) -
        (getCardDefinition(b.cardId).atk ?? 0),
    );
  if (candidates.length < reqCount) return null;
  return candidates.slice(0, reqCount).map((c) => c.instanceId);
}

export function getSummonableLinkMonsters(
  state: GameState,
  playerId: PlayerId,
): CardInstance[] {
  if (state.winnerId || state.pendingPrompt) return [];
  if (state.activePlayerId !== playerId) return [];
  if (state.phase !== 'MAIN1' && state.phase !== 'MAIN2') return [];
  return getCardsInZone(state, playerId, 'EXTRA').filter(
    (c) => getLinkMaterialCombo(state, playerId, c.cardId) !== null,
  );
}

/**
 * Swords of Revealing Light (72302403): blocks opponent from declaring attacks while face-up!
 */
export function isSwordsBlockingAttacks(
  state: GameState,
  attackerPlayerId: PlayerId,
): boolean {
  const opp = getOpponent(attackerPlayerId);
  return getCardsInZone(state, opp, 'SPELL_TRAP').some(
    (c) => c.cardId === 72302403 && c.faceUp,
  );
}

/**
 * ARC-V Authentic Pendulum Scale Query:
 * Returns Left/Right Pendulum Zone cards and the inclusive summonable Level range (strictly between scales).
 */
export function getPendulumScales(
  state: GameState,
  playerId: PlayerId,
): {
  left: CardInstance | null;
  right: CardInstance | null;
  leftScale: number | null;
  rightScale: number | null;
  minLevel: number | null;
  maxLevel: number | null;
} {
  const left = getCardsInZone(state, playerId, 'PENDULUM_L')[0] ?? null;
  const right = getCardsInZone(state, playerId, 'PENDULUM_R')[0] ?? null;
  const leftScale = left ? (getCardDefinition(left.cardId).pendulumScale ?? null) : null;
  const rightScale = right ? (getCardDefinition(right.cardId).pendulumScale ?? null) : null;

  if (leftScale === null || rightScale === null) {
    return { left, right, leftScale, rightScale, minLevel: null, maxLevel: null };
  }
  const lo = Math.min(leftScale, rightScale) + 1;
  const hi = Math.max(leftScale, rightScale) - 1;
  if (lo > hi) {
    return { left, right, leftScale, rightScale, minLevel: null, maxLevel: null };
  }
  return { left, right, leftScale, rightScale, minLevel: lo, maxLevel: hi };
}

/**
 * Returns all monsters in Hand or face-up Extra Deck eligible for Pendulum Summon right now!
 */
export function getPendulumSummonableCards(
  state: GameState,
  playerId: PlayerId,
): CardInstance[] {
  if (state.winnerId || state.pendingPrompt) return [];
  if (state.activePlayerId !== playerId) return [];
  if (state.phase !== 'MAIN1' && state.phase !== 'MAIN2') return [];
  if (state.players[playerId].pendulumSummonUsed) return [];
  if (getFreeSlot(state, playerId, 'MONSTER') === null) return [];

  const scales = getPendulumScales(state, playerId);
  if (scales.minLevel === null || scales.maxLevel === null) return [];

  const handCandidates = getCardsInZone(state, playerId, 'HAND').filter((c) => {
    const def = getCardDefinition(c.cardId);
    if (def.cardType !== 'MONSTER' || def.frameType === 'ritual') return false;
    const lv = def.level ?? 0;
    return lv >= scales.minLevel! && lv <= scales.maxLevel!;
  });

  const extraPendulums = getCardsInZone(state, playerId, 'EXTRA').filter((c) => {
    if (!c.faceUp) return false;
    const def = getCardDefinition(c.cardId);
    if (def.frameType !== 'pendulum') return false;
    const lv = def.level ?? 0;
    return lv >= scales.minLevel! && lv <= scales.maxLevel!;
  });

  return [...handCandidates, ...extraPendulums];
}
