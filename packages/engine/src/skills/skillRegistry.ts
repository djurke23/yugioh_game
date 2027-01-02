import {
  CHARACTERS,
  getCardDefinition,
  type CharacterId,
  type SkillId,
} from '@yugioh/shared';
import {
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
} from '../queries.js';
import { nextRandom, shuffleWithState } from '../rng.js';
import {
  changeLP,
  drawCards,
  nextId,
  runStateBasedChecks,
  sendToGY,
} from '../stateChecks.js';
import type { GameEvent, GameState, PlayerId } from '../types.js';

export interface SkillDefinition {
  id: SkillId;
  name: string;
  kind: 'PASSIVE_START_OF_DUEL' | 'ACTIVATED_MAIN_PHASE';
  maxUsesPerDuel: number;
  canActivate: (state: GameState, playerId: PlayerId) => boolean;
  execute: (state: GameState, playerId: PlayerId, events: GameEvent[]) => void;
}

function spawnFieldSpell(
  state: GameState,
  playerId: PlayerId,
  cardId: number,
  events: GameEvent[],
): void {
  const existing = getCardsInZone(state, playerId, 'FIELD');
  for (const f of existing) {
    sendToGY(state, f.instanceId, events);
  }
  const instId = nextId(state, `${playerId}_skill_fld`);
  state.cards[instId] = {
    instanceId: instId,
    cardId,
    ownerId: playerId,
    controllerId: playerId,
    zone: 'FIELD',
    slotIndex: 0,
    faceUp: true,
    turnPlaced: state.turnNumber,
    hasAttacked: false,
    hasChangedPosition: false,
    attachedMaterialIds: [],
    counters: {},
  };
  events.push({
    type: 'LOG',
    message: `Veština postavlja Field Spell "${getCardDefinition(cardId).name}" na tablu!`,
  });
}

function spawnCardToHand(
  state: GameState,
  playerId: PlayerId,
  cardId: number,
  events: GameEvent[],
): void {
  const instId = nextId(state, `${playerId}_skill_card`);
  state.cards[instId] = {
    instanceId: instId,
    cardId,
    ownerId: playerId,
    controllerId: playerId,
    zone: 'HAND',
    faceUp: true,
    turnPlaced: state.turnNumber,
    hasAttacked: false,
    hasChangedPosition: false,
    attachedMaterialIds: [],
    counters: {},
  };
  events.push({
    type: 'CARD_DRAWN',
    playerId,
    cardInstanceId: instId,
    cardId,
  });
}

export const SKILL_REGISTRY: Record<SkillId, SkillDefinition> = {
  // === YUGI ===
  destiny_draw: {
    id: 'destiny_draw',
    name: 'Destiny Draw',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => {
      const lp = state.players[playerId].lp;
      return (
        lp <= Math.floor(state.format.startingLP * 0.7) &&
        state.deckOrder[playerId].length > 0
      );
    },
    execute: (state, playerId) => {
      state.pendingPrompt = {
        id: nextId(state, 'prompt'),
        playerId,
        kind: 'SELECT_CARDS',
        title: 'Destiny Draw — Izaberi kartu iz špila!',
        description: 'Dodaj bilo koju kartu iz svog špila direktno u ruku.',
        min: 1,
        max: 1,
        validCardIds: [...state.deckOrder[playerId]],
        context: {
          type: 'SKILL_DESTINY_DRAW',
          playerId,
        },
      };
    },
  },

  power_of_dark: {
    id: 'power_of_dark',
    name: 'Power of Dark',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 59197169, events); // Yami
    },
  },

  // === KAIBA ===
  peak_performance: {
    id: 'peak_performance',
    name: 'Peak Performance',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 50913601, events); // Mountain
    },
  },

  beatdown: {
    id: 'beatdown',
    name: 'Beatdown!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      const ownFaceUp = getCardsInZone(state, playerId, 'MONSTER').filter(
        (c) => c.faceUp,
      );
      for (const m of ownFaceUp) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: m.instanceId,
          atkDelta: 300,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({
        type: 'LOG',
        message: `Beatdown! Sva čudovišta igrača ${state.players[playerId].name} dobijaju +300 ATK do kraja poteza!`,
      });
    },
  },

  // === JOEY ===
  last_gamble: {
    id: 'last_gamble',
    name: 'Last Gamble',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      state.turnNumber >= 4 &&
      state.players[playerId].lp > 100 &&
      state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      const currentLp = state.players[playerId].lp;
      changeLP(state, playerId, -(currentLp - 100), 'COST', events);
      const roll = Math.floor(nextRandom(state) * 6) + 1;
      const drawCount = Math.min(roll, state.deckOrder[playerId].length);
      events.push({
        type: 'LOG',
        message: `Last Gamble! Kockica je pokazala ${roll} — ${state.players[playerId].name} vuče ${drawCount} karata!`,
      });
      drawCards(state, playerId, drawCount, events);
    },
  },

  field_of_warriors: {
    id: 'field_of_warriors',
    name: 'Field of the Warriors',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 86318356, events); // Sogen
    },
  },

  // === MAI ===
  harpies_hunting_ground: {
    id: 'harpies_hunting_ground',
    name: "Harpies' Hunting Ground",
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => {
      const opp = getOpponent(playerId);
      return (
        getCardsInZone(state, opp, 'SPELL_TRAP').length +
          getCardsInZone(state, opp, 'FIELD').length >
        0
      );
    },
    execute: (state, playerId) => {
      const opp = getOpponent(playerId);
      const validIds = [
        ...getCardsInZone(state, opp, 'SPELL_TRAP'),
        ...getCardsInZone(state, opp, 'FIELD'),
      ].map((c) => c.instanceId);
      state.pendingPrompt = {
        id: nextId(state, 'prompt'),
        playerId,
        kind: 'SELECT_CARDS',
        title: "Harpies' Hunting Ground — Uništi protivnički Spell/Trap",
        description: 'Izaberi 1 Spell/Trap kartu protivnika za uništenje.',
        min: 1,
        max: 1,
        validCardIds: validIds,
        context: {
          type: 'SKILL_DESTROY_ST',
          playerId,
        },
      };
    },
  },

  aroma_strategy: {
    id: 'aroma_strategy',
    name: 'Aroma Strategy',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'HAND').length <= 3 &&
      state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
    },
  },

  // === PEGASUS ===
  creator: {
    id: 'creator',
    name: 'Creator',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      state.turnNumber >= 3 &&
      state.players[playerId].lp <= Math.floor(state.format.startingLP * 0.7),
    execute: (state, playerId, events) => {
      const pool = [83764718, 55144522, 12580477]; // Monster Reborn, Pot of Greed, Raigeki
      const picked = pool[Math.floor(nextRandom(state) * pool.length)];
      spawnCardToHand(state, playerId, picked, events);
      events.push({
        type: 'LOG',
        message: `Creator! ${state.players[playerId].name} stvara "${getCardDefinition(picked).name}" u svojoj ruci!`,
      });
    },
  },

  draw_sense_spell: {
    id: 'draw_sense_spell',
    name: 'Draw Sense: Spell',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      state.players[playerId].lp <= Math.floor(state.format.startingLP * 0.75) &&
      state.deckOrder[playerId].some(
        (id) => getCardDefinition(state.cards[id].cardId).cardType === 'SPELL',
      ),
    execute: (state, playerId, events) => {
      const spellId = state.deckOrder[playerId].find(
        (id) => getCardDefinition(state.cards[id].cardId).cardType === 'SPELL',
      );
      if (!spellId) return;
      state.deckOrder[playerId] = state.deckOrder[playerId].filter(
        (id) => id !== spellId,
      );
      const card = state.cards[spellId];
      card.zone = 'HAND';
      card.faceUp = true;
      state.deckOrder[playerId] = shuffleWithState(
        state.deckOrder[playerId],
        state,
      );
      events.push({
        type: 'CARD_DRAWN',
        playerId,
        cardInstanceId: spellId,
        cardId: card.cardId,
      });
    },
  },

  // === MARIK ===
  shadow_game: {
    id: 'shadow_game',
    name: 'Shadow Game',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
      runStateBasedChecks(state, events);
    },
  },

  power_of_tributed: {
    id: 'power_of_tributed',
    name: 'Power of the Tributed',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      const ownFaceUp = getCardsInZone(state, playerId, 'MONSTER')
        .filter((c) => c.faceUp)
        .sort(
          (a, b) =>
            getEffectiveStats(state, b.instanceId).atk -
            getEffectiveStats(state, a.instanceId).atk,
        );
      const best = ownFaceUp[0];
      if (!best) return;
      state.continuousModifiers.push({
        id: nextId(state, 'mod'),
        targetInstanceId: best.instanceId,
        atkDelta: 800,
        expiresAt: 'END_OF_TURN',
      });
      events.push({
        type: 'LOG',
        message: `Power of the Tributed! ${getCardDefinition(best.cardId).name} dobija +800 ATK do kraja poteza!`,
      });
    },
  },

  // === JADEN YUKI (GX) ===
  hero_skyscraper: {
    id: 'hero_skyscraper',
    name: 'Skyscraper!',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 63035430, events); // Skyscraper
    },
  },

  miracle_draw: {
    id: 'miracle_draw',
    name: 'Fusion Time!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 24094653, events); // Polymerization
      events.push({
        type: 'LOG',
        message: `Fusion Time! ${state.players[playerId].name} dodaje "Polymerization" direktno u ruku!`,
      });
    },
  },

  // === ZANE TRUESDALE (GX — CYBER DRAGON) ===
  cyber_style: {
    id: 'cyber_style',
    name: 'Cyber Style!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      state.players[playerId].lp <=
      Math.floor(state.format.startingLP * 0.75),
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 70095154, events); // Cyber Dragon
      events.push({
        type: 'LOG',
        message: `Cyber Style! ${state.players[playerId].name} dodaje "Cyber Dragon" u ruku!`,
      });
    },
  },

  fusion_reserve_cyber: {
    id: 'fusion_reserve_cyber',
    name: 'Power Bond Overdrive',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 37630732, events); // Power Bond
      events.push({
        type: 'LOG',
        message: `Power Bond Overdrive! ${state.players[playerId].name} dodaje "Power Bond" u ruku!`,
      });
    },
  },

  // === YUSEI FUDO (5D's — SYNCHRO) ===
  mark_of_the_dragon: {
    id: 'mark_of_the_dragon',
    name: 'Mark of the Dragon',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 63977008, events); // Junk Synchron
      events.push({
        type: 'LOG',
        message: `Mark of the Dragon! ${state.players[playerId].name} dodaje "Junk Synchron" (Tuner) u ruku!`,
      });
    },
  },

  tuning_accel: {
    id: 'tuning_accel',
    name: 'Accel Tuning (+400)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      const own = getCardsInZone(state, playerId, 'MONSTER').filter(
        (c) => c.faceUp,
      );
      for (const m of own) {
        const def = getCardDefinition(m.cardId);
        if (def.frameType === 'synchro' || def.race === 'Warrior') {
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({
        type: 'LOG',
        message: `Accel Tuning! Sva Synchro i Warrior čudovišta igrača ${state.players[playerId].name} dobijaju +400 ATK!`,
      });
    },
  },

  // === YUMA TSUKUMO (ZEXAL — XYZ OVERLAY) ===
  overlay_network: {
    id: 'overlay_network',
    name: 'Overlay Network!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 26082117, events); // Gagaga Magician (Lv4)
      events.push({
        type: 'LOG',
        message: `Overlay Network! ${state.players[playerId].name} dodaje "Gagaga Magician" (Lv4) u ruku!`,
      });
    },
  },

  zexal_weapon: {
    id: 'zexal_weapon',
    name: 'ZEXAL Weapon (+1000)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some(
        (c) => c.faceUp && getCardDefinition(c.cardId).frameType === 'xyz',
      ),
    execute: (state, playerId, events) => {
      const xyzs = getCardsInZone(state, playerId, 'MONSTER')
        .filter((c) => c.faceUp && getCardDefinition(c.cardId).frameType === 'xyz')
        .sort(
          (a, b) =>
            getEffectiveStats(state, b.instanceId).atk -
            getEffectiveStats(state, a.instanceId).atk,
        );
      const best = xyzs[0];
      if (!best) return;
      state.continuousModifiers.push({
        id: nextId(state, 'mod'),
        targetInstanceId: best.instanceId,
        atkDelta: 1000,
        expiresAt: 'END_OF_TURN',
      });
      events.push({
        type: 'LOG',
        message: `ZEXAL Weapon! ${getCardDefinition(best.cardId).name} dobija +1000 ATK do kraja poteza!`,
      });
    },
  },

  pendulum_showtime: {
    id: 'pendulum_showtime',
    name: 'Pendulum Showtime!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 53208660, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER').filter((c) => c.faceUp)) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: m.instanceId,
          atkDelta: 300,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({
        type: 'LOG',
        message: `Pendulum Showtime! ${state.players[playerId].name} dodaje "Pendulum Call" u ruku (+300 ATK)!`,
      });
    },
  },

  swing_of_pendulum: {
    id: 'swing_of_pendulum',
    name: 'Swing of Pendulum',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      state.players[playerId].lp <= Math.floor(state.format.startingLP * 0.7) &&
      getCardsInZone(state, playerId, 'MONSTER').length < state.format.monsterZoneCount,
    execute: (state, playerId, events) => {
      const slot = Array.from({ length: state.format.monsterZoneCount }, (_, i) => i).find(
        (s) => !getCardsInZone(state, playerId, 'MONSTER').some((c) => c.slotIndex === s),
      );
      if (slot === undefined) return;
      const instId = nextId(state, `${playerId}_skill_oddeyes`);
      state.cards[instId] = {
        instanceId: instId,
        cardId: 16178681,
        ownerId: playerId,
        controllerId: playerId,
        zone: 'MONSTER',
        slotIndex: slot,
        position: 'ATK',
        faceUp: true,
        turnPlaced: state.turnNumber,
        turnSummoned: state.turnNumber,
        hasAttacked: false,
        hasChangedPosition: false,
        attachedMaterialIds: [],
        counters: {},
      };
      events.push({
        type: 'MONSTER_SUMMONED',
        playerId,
        cardInstanceId: instId,
        cardId: 16178681,
        summonType: 'SPECIAL',
        position: 'ATK',
      });
      events.push({
        type: 'LOG',
        message: `Swing of Pendulum! ${state.players[playerId].name} priziva Odd-Eyes Pendulum Dragon pravo na tablu!`,
      });
    },
  },

  cynet_field: {
    id: 'cynet_field',
    name: 'Cynet Universe',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 61583217, events);
    },
  },

  storm_access: {
    id: 'storm_access',
    name: 'Storm Access!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      state.players[playerId].lp <= Math.floor(state.format.startingLP * 0.7),
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 36033786, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER').filter(
        (c) => c.faceUp && getCardDefinition(c.cardId).race === 'Cyberse',
      )) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: m.instanceId,
          atkDelta: 500,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({
        type: 'LOG',
        message: `Storm Access! ${state.players[playerId].name} povlači Cyberse Wizard i pojačava Cyberse mrežu (+500 ATK)!`,
      });
    },
  },

  sevens_road_rush: {
    id: 'sevens_road_rush',
    name: 'Sevens Road Rush!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER').filter((c) => {
        if (!c.faceUp) return false;
        const r = getCardDefinition(c.cardId).race;
        return r === 'Spellcaster' || r === 'Dragon';
      })) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: m.instanceId,
          atkDelta: 300,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({
        type: 'LOG',
        message: `Sevens Road Rush! ${state.players[playerId].name} vuče 1 kartu (+300 ATK Spellcaster/Dragon)!`,
      });
    },
  },

  rush_draw_spirit: {
    id: 'rush_draw_spirit',
    name: 'Road of Magic (+600)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((c) => c.faceUp)
        .sort(
          (a, b) =>
            getEffectiveStats(state, b.instanceId).atk -
            getEffectiveStats(state, a.instanceId).atk,
        )[0];
      if (!best) return;
      state.continuousModifiers.push({
        id: nextId(state, 'mod'),
        targetInstanceId: best.instanceId,
        atkDelta: 600,
        expiresAt: 'END_OF_TURN',
      });
      events.push({
        type: 'LOG',
        message: `Road of Magic! ${getCardDefinition(best.cardId).name} dobija +600 ATK do kraja poteza!`,
      });
    },
  },

  galactica_force: {
    id: 'galactica_force',
    name: 'Galactica Force (+400)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER').filter((c) => {
        if (!c.faceUp) return false;
        const d = getCardDefinition(c.cardId);
        return d.attribute === 'LIGHT' || d.race === 'Dragon';
      })) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: m.instanceId,
          atkDelta: 400,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({
        type: 'LOG',
        message: `Galactica Force! Sva LIGHT i Dragon čudovišta dobijaju +400 ATK!`,
      });
    },
  },

  velgear_photon_surge: {
    id: 'velgear_photon_surge',
    name: 'Velgear Photon Surge',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 65367484, events);
      events.push({
        type: 'LOG',
        message: `Velgear Photon Surge! ${state.players[playerId].name} dodaje "Photon Thrasher" (2100 ATK) u ruku!`,
      });
    },
  },

  // === JACK ATLAS (5D's) ===
  resonator_tuning: {
    id: 'resonator_tuning',
    name: 'Resonator Tuning!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 97021916, events);
      events.push({ type: 'LOG', message: 'Resonator Tuning! Dark Resonator (★3 Tuner) dodat u ruku!' });
    },
  },

  king_crimson_burn: {
    id: 'king_crimson_burn',
    name: 'King Crimson (+500 ATK)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((c) => c.faceUp)
        .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
      if (best) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: best.instanceId,
          atkDelta: 500,
          expiresAt: 'END_OF_TURN',
        });
      }
      changeLP(state, getOpponent(playerId), -400, 'EFFECT', events);
      events.push({ type: 'LOG', message: 'King Crimson! +500 ATK i -400 Burn štete protivniku!' });
    },
  },

  // === KITE TENJO (ZEXAL) ===
  photon_shift: {
    id: 'photon_shift',
    name: 'Photon Shift!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 93717133, events);
      events.push({ type: 'LOG', message: 'Photon Shift! Galaxy-Eyes Photon Dragon dodat u ruku!' });
    },
  },

  galaxy_photon_burst: {
    id: 'galaxy_photon_burst',
    name: 'Photon Stream (+700)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((c) => c.faceUp)
        .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
      if (best) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: best.instanceId,
          atkDelta: 700,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({ type: 'LOG', message: 'Photon Stream! Najjače čudovište dobija +700 ATK!' });
    },
  },

  // === REVOLVER / VARIS (VRAINS) ===
  rokket_launch: {
    id: 'rokket_launch',
    name: 'Rokket Launch!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 73915051, events); // Scapegoat
      events.push({ type: 'LOG', message: 'Rokket Launch! Scapegoat dodat u ruku za brzi Link-4 Summon!' });
    },
  },

  borrel_overclock: {
    id: 'borrel_overclock',
    name: 'Borrel Overclock (-500)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0,
    execute: (state, playerId, events) => {
      for (const em of getCardsInZone(state, getOpponent(playerId), 'MONSTER')) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: em.instanceId,
          atkDelta: -500,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({ type: 'LOG', message: 'Borrel Overclock! Sva protivnička čudovišta gube -500 ATK!' });
    },
  },

  // === YAMI BAKURA (DM) ===
  destiny_board_curse: {
    id: 'destiny_board_curse',
    name: 'Destiny Board Curse',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, getOpponent(playerId), -600, 'EFFECT', events);
      spawnCardToHand(state, playerId, 4031928, events); // Change of Heart
      events.push({ type: 'LOG', message: 'Destiny Board Curse! -600 LP protivniku i Change of Heart u ruku!' });
    },
  },

  dark_sanctuary_boost: {
    id: 'dark_sanctuary_boost',
    name: 'Dark Sanctuary (+400)',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => getCardsInZone(state, playerId, 'MONSTER').some((c) => c.faceUp),
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER').filter((c) => c.faceUp)) {
        state.continuousModifiers.push({
          id: nextId(state, 'mod'),
          targetInstanceId: m.instanceId,
          atkDelta: 400,
          expiresAt: 'END_OF_TURN',
        });
      }
      events.push({ type: 'LOG', message: 'Dark Sanctuary! Sva tvoja čudovišta dobijaju +400 ATK!' });
    },
  },

  // === DARTZ (ORICHALCOS) ===
  seal_of_orichalcos_skill: {
    id: 'seal_of_orichalcos_skill',
    name: 'The Seal of Orichalcos',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 48179391, events);
    },
  },
  orichalcos_wrath: {
    id: 'orichalcos_wrath',
    name: 'Orichalcos Wrath',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((m) => m.faceUp)
        .sort(
          (a, b) =>
            getEffectiveStats(state, b.instanceId).atk -
            getEffectiveStats(state, a.instanceId).atk,
        )[0];
      if (best) {
        best.counters.bonusAtk = (best.counters.bonusAtk ?? 0) + 500;
      }
      events.push({
        type: 'LOG',
        message: '🟢 Orichalcos Wrath! 500 štete protivniku i +500 ATK najjačem čudovištu!',
      });
      runStateBasedChecks(state, events);
    },
  },

  // === ISHIZU ISHTAR (NECROVALLEY) ===
  necrovalley_tomb: {
    id: 'necrovalley_tomb',
    name: 'Tomb of Necrovalley',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 47355498, events);
    },
  },
  millennium_foresight: {
    id: 'millennium_foresight',
    name: 'Millennium Foresight',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
      changeLP(state, playerId, 600, 'EFFECT', events);
      events.push({
        type: 'LOG',
        message: '🔮 Millennium Foresight! Vučeš 1 kartu i vraćaš +600 LP!',
      });
    },
  },

  // === JESSE ANDERSEN (CRYSTAL BEASTS) ===
  crystal_transcendence: {
    id: 'crystal_transcendence',
    name: 'Crystal Transcendence',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 10202894, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'crys_tr'),
            targetInstanceId: m.instanceId,
            atkDelta: 300,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({
        type: 'LOG',
        message: '💎 Crystal Transcendence! Dodat Crystal Beacon i +300 ATK!',
      });
    },
  },
  rainbow_overdrive: {
    id: 'rainbow_overdrive',
    name: 'Rainbow Overdrive',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state) => state.turnNumber >= 2,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 79856792, events);
      events.push({
        type: 'LOG',
        message: '🌈 Rainbow Overdrive! Legendarni Rainbow Dragon (4000 ATK) ulazi u tvoju ruku!',
      });
    },
  },

  // === AKIZA IZINSKI (BLACK ROSE PLANT SYNCHRO) ===
  black_rose_garden: {
    id: 'black_rose_garden',
    name: 'Black Rose Garden',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 691925, events);
      events.push({
        type: 'LOG',
        message: '🌹 Black Rose Garden! Dodat Spore (★1 Plant Tuner) u tvoju ruku!',
      });
    },
  },
  thorn_bloom_synchro: {
    id: 'thorn_bloom_synchro',
    name: 'Thorn Bloom',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'thorn_bloom'),
            targetInstanceId: m.instanceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({
        type: 'LOG',
        message: '🌹 Thorn Bloom! Sva tvoja čudovišta dobijaju +500 ATK!',
      });
    },
  },

  // === COMPLETE DUEL LINKS DM ROSTER SKILLS (32 SKILLS) ===
  holy_guard: {
    id: 'holy_guard',
    name: 'Holy Guard',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, playerId, 900, 'EFFECT', events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'holy_g'),
            targetInstanceId: m.instanceId,
            atkDelta: 300,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '✨ Holy Guard! +900 LP i +300 ATK tvojim čudovištima!' });
    },
  },
  duel_standby: {
    id: 'duel_standby',
    name: 'Duel, Standby!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
      changeLP(state, playerId, 400, 'EFFECT', events);
      events.push({ type: 'LOG', message: '💖 Duel, Standby! Vučeš 1 kartu i dobijaš +400 LP!' });
    },
  },
  parasite_infestation: {
    id: 'parasite_infestation',
    name: 'Parasite Infestation',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, getOpponent(playerId), -600, 'EFFECT', events);
      spawnCardToHand(state, playerId, 87430998, events);
      events.push({ type: 'LOG', message: '🐛 Parasite Infestation! 600 štete protivniku i Forest u ruci!' });
    },
  },
  insect_uprising: {
    id: 'insect_uprising',
    name: 'Insect Uprising',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'ins_up'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      for (const m of getCardsInZone(state, getOpponent(playerId), 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'ins_dn'),
            targetInstanceId: m.instanceId,
            atkDelta: -300,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '🦟 Insect Uprising! Tvoja čudovišta +400 ATK, protivnikova -300 ATK!' });
    },
  },
  dinosaur_kingdom: {
    id: 'dinosaur_kingdom',
    name: 'Dinosaur Kingdom',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 23424603, events);
    },
  },
  titan_showdown: {
    id: 'titan_showdown',
    name: 'Titan Showdown',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((m) => m.faceUp)
        .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
      if (!best) return;
      state.continuousModifiers.push({
        id: nextId(state, 'titan_sh'),
        targetInstanceId: best.instanceId,
        atkDelta: 1000,
        expiresAt: 'END_OF_TURN',
      });
      events.push({ type: 'LOG', message: `🦖 Titan Showdown! ${getCardDefinition(best.cardId).name} dobija +1000 ATK!` });
    },
  },
  mythic_depths: {
    id: 'mythic_depths',
    name: 'Mythic Depths',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 22702055, events);
    },
  },
  menace_from_the_deep: {
    id: 'menace_from_the_deep',
    name: 'Menace from the Deep',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp && getCardDefinition(m.cardId).attribute === 'WATER') {
          state.continuousModifiers.push({
            id: nextId(state, 'menace'),
            targetInstanceId: m.instanceId,
            atkDelta: 600,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      changeLP(state, getOpponent(playerId), -300, 'EFFECT', events);
      events.push({ type: 'LOG', message: '🌊 Menace from the Deep! WATER +600 ATK i 300 talasne štete!' });
    },
  },
  switcheroo: {
    id: 'switcheroo',
    name: 'Switcheroo',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
      events.push({ type: 'LOG', message: '🃏 Switcheroo! Bandit Keith vuče svežu kartu iz špila!' });
    },
  },
  sleight_of_hand: {
    id: 'sleight_of_hand',
    name: 'Sleight of Hand',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((m) => m.faceUp)
        .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
      if (!best) return;
      state.continuousModifiers.push({
        id: nextId(state, 'sleight'),
        sourceInstanceId: best.instanceId,
        targetInstanceId: best.instanceId,
        atkDelta: 700,
        expiresAt: 'WHILE_SOURCE_ON_FIELD',
      });
      events.push({ type: 'LOG', message: `🔫 Sleight of Hand! ${getCardDefinition(best.cardId).name} trajno dobija +700 ATK!` });
    },
  },
  chain_reaction: {
    id: 'chain_reaction',
    name: 'Chain Reaction',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
      spawnCardToHand(state, playerId, 28649820, events);
      events.push({ type: 'LOG', message: '🦂 Chain Reaction! 500 štete i Embodiment of Apophis u ruci!' });
    },
  },
  endless_trap_hell: {
    id: 'endless_trap_hell',
    name: 'Endless Trap Hell',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'GY').some((c) => getCardDefinition(c.cardId).cardType === 'TRAP'),
    execute: (state, playerId, events) => {
      const trap = getCardsInZone(state, playerId, 'GY').find(
        (c) => getCardDefinition(c.cardId).cardType === 'TRAP',
      );
      if (!trap) return;
      trap.zone = 'HAND';
      trap.slotIndex = undefined;
      trap.faceUp = true;
      events.push({ type: 'LOG', message: `🕳️ Endless Trap Hell! ${getCardDefinition(trap.cardId).name} se vraća iz Groblja u ruku!` });
    },
  },
  labyrinth_builder: {
    id: 'labyrinth_builder',
    name: 'Labyrinth Builder',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').length < state.format.monsterZoneCount,
    execute: (state, playerId, events) => {
      const slot = Array.from({ length: state.format.monsterZoneCount }, (_, i) => i).find(
        (s) => !getCardsInZone(state, playerId, 'MONSTER').some((c) => c.slotIndex === s),
      );
      if (slot === undefined) return;
      const instId = nextId(state, `${playerId}_labwall`);
      state.cards[instId] = {
        instanceId: instId,
        cardId: 67284908,
        ownerId: playerId,
        controllerId: playerId,
        zone: 'MONSTER',
        slotIndex: slot,
        position: 'DEF',
        faceUp: true,
        turnPlaced: state.turnNumber,
        turnSummoned: state.turnNumber,
        hasAttacked: false,
        hasChangedPosition: false,
        attachedMaterialIds: [],
        counters: {},
      };
      events.push({
        type: 'MONSTER_SUMMONED',
        playerId,
        cardInstanceId: instId,
        cardId: 67284908,
        summonType: 'SPECIAL',
        position: 'DEF',
      });
      events.push({ type: 'LOG', message: '🧱 Labyrinth Builder! Labyrinth Wall (3000 DEF) niče iz zemlje!' });
    },
  },
  elements_unite: {
    id: 'elements_unite',
    name: 'Elements Unite!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 25833572, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'elem_u'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '⚡ Elements Unite! Gate Guardian (3750 ATK) ulazi u tvoju ruku!' });
    },
  },
  see_you_later: {
    id: 'see_you_later',
    name: 'See You Later!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      changeLP(state, playerId, 600, 'EFFECT', events);
      drawCards(state, playerId, 1, events);
      events.push({ type: 'LOG', message: '👋 See You Later! +600 LP i 1 sveža karta!' });
    },
  },
  monstermorph_evolution: {
    id: 'monstermorph_evolution',
    name: 'Monstermorph: Evolution',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'morph'),
            targetInstanceId: m.instanceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '🧬 Monstermorph: Evolution! Sva tvoja čudovišta +500 ATK!' });
    },
  },
  cyber_energy_shock: {
    id: 'cyber_energy_shock',
    name: 'Cyber Energy Shock',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      const opp = getOpponent(playerId);
      const backrow = getCardsInZone(state, opp, 'SPELL_TRAP')[0];
      if (backrow) {
        backrow.zone = 'GY';
        backrow.slotIndex = undefined;
        backrow.faceUp = true;
        events.push({
          type: 'LOG',
          message: `⚡ Cyber Energy Shock uništava protivničku kartu ${getCardDefinition(backrow.cardId).name}!`,
        });
      }
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'ces'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
    },
  },
  psychic_onslaught: {
    id: 'psychic_onslaught',
    name: 'Psychic Onslaught',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 77585513, events);
      events.push({ type: 'LOG', message: '🔮 Psychic Onslaught! Jinzo (2400 ATK) ulazi u tvoju ruku!' });
    },
  },
  super_strength: {
    id: 'super_strength',
    name: 'Super Strength!',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'super_s'),
            targetInstanceId: m.instanceId,
            atkDelta: 600,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '💪 Super Strength! Sva tvoja čudovišta dobijaju +600 ATK!' });
    },
  },
  battleguard_echo: {
    id: 'battleguard_echo',
    name: 'Battleguard Echo',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'bg_echo'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '🛡️ Battleguard Echo! Vučeš 1 kartu i dobijaš +400 ATK!' });
    },
  },
  grandpas_cards: {
    id: 'grandpas_cards',
    name: "Grandpa's Cards",
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length >= 1,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, Math.min(2, state.deckOrder[playerId].length), events);
      events.push({ type: 'LOG', message: "📜 Grandpa's Cards! Solomon vuče 2 karte — korak bliže Exodiji!" });
    },
  },
  ancient_rules_skill: {
    id: 'ancient_rules_skill',
    name: 'Ancient Rules',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, playerId, 500, 'EFFECT', events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'anc_r'),
            targetInstanceId: m.instanceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '🏛️ Ancient Rules! +500 LP i +500 ATK tvojim čudovištima!' });
    },
  },
  dice_dimension: {
    id: 'dice_dimension',
    name: 'Dice Dimension',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 2,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').some((m) => m.faceUp),
    execute: (state, playerId, events) => {
      const roll = Math.floor(Math.random() * 6) + 1;
      const boost = roll * 200;
      const best = getCardsInZone(state, playerId, 'MONSTER')
        .filter((m) => m.faceUp)
        .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
      if (!best) return;
      state.continuousModifiers.push({
        id: nextId(state, 'dice_d'),
        targetInstanceId: best.instanceId,
        atkDelta: boost,
        expiresAt: 'END_OF_TURN',
      });
      events.push({ type: 'LOG', message: `🎲 Dice Dimension! Kockica pokazuje ${roll} → +${boost} ATK!` });
    },
  },
  summon_dice: {
    id: 'summon_dice',
    name: 'Summon Dice',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      changeLP(state, playerId, 500, 'EFFECT', events);
      drawCards(state, playerId, 1, events);
      events.push({ type: 'LOG', message: '🎲 Summon Dice! +500 LP i 1 dodatna karta!' });
    },
  },
  straight_to_the_grave: {
    id: 'straight_to_the_grave',
    name: 'Straight to the Grave',
    kind: 'PASSIVE_START_OF_DUEL',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnFieldSpell(state, playerId, 23424603, events);
    },
  },
  posthumous_army: {
    id: 'posthumous_army',
    name: 'Posthumous Army',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) =>
      getCardsInZone(state, playerId, 'MONSTER').length < state.format.monsterZoneCount &&
      getCardsInZone(state, playerId, 'GY').some((c) => getCardDefinition(c.cardId).cardType === 'MONSTER'),
    execute: (state, playerId, events) => {
      const slot = Array.from({ length: state.format.monsterZoneCount }, (_, i) => i).find(
        (s) => !getCardsInZone(state, playerId, 'MONSTER').some((c) => c.slotIndex === s),
      );
      if (slot === undefined) return;
      const mon = getCardsInZone(state, playerId, 'GY')
        .filter((c) => getCardDefinition(c.cardId).cardType === 'MONSTER')
        .sort((a, b) => (getCardDefinition(b.cardId).atk ?? 0) - (getCardDefinition(a.cardId).atk ?? 0))[0];
      if (!mon) return;
      mon.zone = 'MONSTER';
      mon.slotIndex = slot;
      mon.position = 'ATK';
      mon.faceUp = true;
      mon.turnPlaced = state.turnNumber;
      mon.turnSummoned = state.turnNumber;
      events.push({
        type: 'MONSTER_SUMMONED',
        playerId,
        cardInstanceId: mon.instanceId,
        cardId: mon.cardId,
        summonType: 'SPECIAL',
        position: 'ATK',
      });
      events.push({ type: 'LOG', message: `🎃 Posthumous Army oživljava ${getCardDefinition(mon.cardId).name} iz Groblja!` });
    },
  },
  trick_up_the_sleeve: {
    id: 'trick_up_the_sleeve',
    name: 'A Trick up the Sleeve',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 36996508, events);
      events.push({ type: 'LOG', message: '🎩 A Trick up the Sleeve! Crveni Dark Magician ulazi u tvoju ruku!' });
    },
  },
  master_of_magicians: {
    id: 'master_of_magicians',
    name: 'Master of Magicians',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 12580477, events);
      events.push({ type: 'LOG', message: '🪄 Master of Magicians! Arkana izvlači razornu magiju iz rukava!' });
    },
  },
  light_and_dark: {
    id: 'light_and_dark',
    name: 'Light and Dark',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: (state, playerId) => state.deckOrder[playerId].length > 0,
    execute: (state, playerId, events) => {
      drawCards(state, playerId, 1, events);
      changeLP(state, getOpponent(playerId), -400, 'EFFECT', events);
      events.push({ type: 'LOG', message: '🎭 Light and Dark! Vučeš 1 kartu i nanosiš 400 štete senki!' });
    },
  },
  masked_tribute: {
    id: 'masked_tribute',
    name: 'Masked Tribute',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      spawnCardToHand(state, playerId, 49064413, events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'mask_t'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '🎭 Masked Tribute! The Masked Beast (3200 ATK) ulazi u ruku (+400 ATK)!' });
    },
  },
  child_prodigy: {
    id: 'child_prodigy',
    name: 'Child Prodigy',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, playerId, 800, 'EFFECT', events);
      changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
      events.push({ type: 'LOG', message: '🔥 Child Prodigy! +800 LP za tebe i 500 vatrene štete protivniku!' });
    },
  },
  emerald_cure: {
    id: 'emerald_cure',
    name: 'Emerald Cure',
    kind: 'ACTIVATED_MAIN_PHASE',
    maxUsesPerDuel: 1,
    canActivate: () => true,
    execute: (state, playerId, events) => {
      changeLP(state, playerId, 1200, 'EFFECT', events);
      for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
        if (m.faceUp) {
          state.continuousModifiers.push({
            id: nextId(state, 'em_cure'),
            targetInstanceId: m.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
        }
      }
      events.push({ type: 'LOG', message: '💎 Emerald Cure! +1200 LP i +400 ATK tvojim čudovištima!' });
    },
  },
};

export function getSkillDefinition(skillId: SkillId): SkillDefinition {
  return SKILL_REGISTRY[skillId];
}

export function canActivatePlayerSkill(
  state: GameState,
  playerId: PlayerId,
): boolean {
  if (state.winnerId || state.pendingPrompt) return false;
  if (state.activePlayerId !== playerId) return false;
  if (state.phase !== 'MAIN1' && state.phase !== 'MAIN2') return false;

  const p = state.players[playerId];
  if (!p.skillId) return false;
  const def = SKILL_REGISTRY[p.skillId];
  if (!def || def.kind !== 'ACTIVATED_MAIN_PHASE') return false;
  if (p.skillUsesRemaining <= 0) return false;

  return def.canActivate(state, playerId);
}

export function getSkillDialogue(characterId?: CharacterId): string {
  if (!characterId) return 'Aktivirana veština!';
  return CHARACTERS[characterId]?.skillDialogue ?? 'Aktivirana veština!';
}
