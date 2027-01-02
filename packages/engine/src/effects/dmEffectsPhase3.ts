import { getCardDefinition } from '@yugioh/shared';
import {
  getCardsInZone,
  getEffectiveStats,
  getFreeSlot,
  getOpponent,
} from '../queries.js';
import {
  banishCard,
  changeLP,
  drawCards,
  nextId,
  returnToHand,
  sendToGY,
} from '../stateChecks.js';
import { registerCardScript } from './registry.js';

let registeredPhase3 = false;

export function registerDmPhase3Effects(): void {
  if (registeredPhase3) return;
  registeredPhase3 = true;

  // =========================================================================
  // GX ERA: E - Emergency Call, Miracle Fusion, Cyber Dragon Infinity
  // =========================================================================

  // E - Emergency Call (213326): Add 1 "Elemental HERO" monster from Deck to hand
  registerCardScript(213326, {
    effects: [
      {
        id: 'e_emergency_call',
        label: 'Dodaj Elemental HERO iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          state.deckOrder[playerId].some((id) => {
            const def = getCardDefinition(state.cards[id].cardId);
            return (
              def.cardType === 'MONSTER' &&
              (def.name.includes('HERO') || def.race === 'Warrior')
            );
          }),
        resolve: ({ state, playerId, events }) => {
          const foundId =
            state.deckOrder[playerId].find((id) =>
              getCardDefinition(state.cards[id].cardId).name.includes('HERO'),
            ) ??
            state.deckOrder[playerId].find(
              (id) =>
                getCardDefinition(state.cards[id].cardId).cardType === 'MONSTER' &&
                getCardDefinition(state.cards[id].cardId).race === 'Warrior',
            );
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter(
            (id) => id !== foundId,
          );
          const card = state.cards[foundId];
          card.zone = 'HAND';
          card.controllerId = playerId;
          card.faceUp = true;
          events.push({
            type: 'LOG',
            message: `E - Emergency Call! Dodat ${getCardDefinition(card.cardId).name} u ruku!`,
          });
        },
      },
    ],
  });

  // Miracle Fusion (45906428): Fusion Summon an Elemental HERO from Extra Deck by banishing 2 Warriors/HEROes from field/GY
  registerCardScript(45906428, {
    effects: [
      {
        id: 'miracle_fusion',
        label: 'Miracle Fusion (iz GY/Table)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          const extraHero = getCardsInZone(state, playerId, 'EXTRA').some((c) => {
            const d = getCardDefinition(c.cardId);
            return d.frameType === 'fusion';
          });
          if (!extraHero) return false;
          const mats = Object.values(state.cards).filter(
            (c) =>
              c.ownerId === playerId &&
              (c.zone === 'GY' || (c.zone === 'MONSTER' && c.controllerId === playerId)) &&
              getCardDefinition(c.cardId).cardType === 'MONSTER',
          );
          return mats.length >= 2;
        },
        resolve: ({ state, playerId, events }) => {
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const extraFusions = getCardsInZone(state, playerId, 'EXTRA')
            .filter((c) => getCardDefinition(c.cardId).frameType === 'fusion')
            .sort(
              (a, b) =>
                (getCardDefinition(b.cardId).atk ?? 0) -
                (getCardDefinition(a.cardId).atk ?? 0),
            );
          const chosenFusion =
            extraFusions.find((c) =>
              getCardDefinition(c.cardId).name.includes('HERO'),
            ) ?? extraFusions[0];
          if (!chosenFusion) return;

          const mats = Object.values(state.cards)
            .filter(
              (c) =>
                c.ownerId === playerId &&
                (c.zone === 'GY' ||
                  (c.zone === 'MONSTER' && c.controllerId === playerId)) &&
                getCardDefinition(c.cardId).cardType === 'MONSTER',
            )
            .sort((a, b) => (a.zone === 'GY' ? -1 : 1) - (b.zone === 'GY' ? -1 : 1))
            .slice(0, 2);
          if (mats.length < 2) return;

          for (const m of mats) banishCard(state, m.instanceId, events);

          chosenFusion.zone = 'MONSTER';
          chosenFusion.slotIndex = slot;
          chosenFusion.position = 'ATK';
          chosenFusion.faceUp = true;
          chosenFusion.turnSummoned = state.turnNumber;
          chosenFusion.turnPlaced = state.turnNumber;
          chosenFusion.hasAttacked = false;
          chosenFusion.hasChangedPosition = false;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: chosenFusion.instanceId,
            cardId: chosenFusion.cardId,
            summonType: 'FUSION',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Cyber Dragon Infinity (10443957): Detach 1 material to destroy 1 face-up enemy ATK monster
  registerCardScript(10443957, {
    effects: [
      {
        id: 'cyber_infinity_absorb',
        label: 'Odvoji 1 OU: Uništi neprijatelja',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || self.attachedMaterialIds.length < 1)
            return false;
          if (self.counters.infinityUsedTurn === state.turnNumber) return false;
          const opp = getOpponent(playerId);
          return getCardsInZone(state, opp, 'MONSTER').some(
            (c) => c.faceUp && c.position === 'ATK',
          );
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          const valid = getCardsInZone(state, opp, 'MONSTER')
            .filter((c) => c.faceUp && c.position === 'ATK')
            .map((c) => c.instanceId);
          return {
            min: 1,
            max: 1,
            title: 'Cyber Dragon Infinity — Izaberi metu',
            description: 'Izaberi protivničko čudovište u ATK za uništenje.',
            validCardIds: valid,
          };
        },
        resolve: ({ state, sourceId, targetIds, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 1) return;
          const matId = self.attachedMaterialIds.pop()!;
          sendToGY(state, matId, events);
          self.counters.infinityUsedTurn = state.turnNumber;
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            sendToGY(state, tid, events, 'EFFECT');
            events.push({
              type: 'LOG',
              message: `⚡ Cyber Dragon Infinity apsorbuje i uništava ${getCardDefinition(state.cards[tid].cardId).name}!`,
            });
          }
        },
      },
    ],
  });

  // =========================================================================
  // 5D's ERA: Tuning, Effect Veiler, Battle Fader, Maxx "C"
  // =========================================================================

  // Tuning (27551): Add 1 Tuner monster from Deck to hand + mill 1
  registerCardScript(27551, {
    effects: [
      {
        id: 'tuning_search',
        label: 'Dodaj Tuner iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          state.deckOrder[playerId].some((id) =>
            Boolean(getCardDefinition(state.cards[id].cardId).subtypes?.includes('Tuner')),
          ),
        resolve: ({ state, playerId, events }) => {
          const foundId = state.deckOrder[playerId].find((id) =>
            Boolean(getCardDefinition(state.cards[id].cardId).subtypes?.includes('Tuner')),
          );
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter(
            (id) => id !== foundId,
          );
          const card = state.cards[foundId];
          card.zone = 'HAND';
          card.controllerId = playerId;
          card.faceUp = true;
          const topMill = state.deckOrder[playerId].shift();
          if (topMill) sendToGY(state, topMill, events);
          events.push({
            type: 'LOG',
            message: `Tuning! Dodat Tuner ${getCardDefinition(card.cardId).name} u ruku!`,
          });
        },
      },
    ],
  });

  // Effect Veiler (97268402): Hand Trap — discard to halve 1 opponent monster's ATK until End Phase
  registerCardScript(97268402, {
    effects: [
      {
        id: 'effect_veiler_negate',
        label: 'Hand Trap: Prepolovi ATK neprijatelja',
        kind: 'ACTIVATION',
        spellSpeed: 2,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'HAND') return false;
          const opp = getOpponent(playerId);
          return getCardsInZone(state, opp, 'MONSTER').some((c) => c.faceUp);
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return {
            min: 1,
            max: 1,
            title: 'Effect Veiler — Meta',
            description: 'Izaberi protivničko čudovište kome ćeš prepoloviti ATK do kraja poteza.',
            validCardIds: getCardsInZone(state, opp, 'MONSTER')
              .filter((c) => c.faceUp)
              .map((c) => c.instanceId),
          };
        },
        resolve: ({ state, sourceId, targetIds, events }) => {
          sendToGY(state, sourceId, events);
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            state.continuousModifiers.push({
              id: nextId(state, 'veiler'),
              sourceInstanceId: sourceId,
              targetInstanceId: tid,
              originalAtkMultiplier: 0.5,
              expiresAt: 'END_OF_TURN',
            });
            events.push({
              type: 'LOG',
              message: `✨ Effect Veiler neutralizuje ${getCardDefinition(state.cards[tid].cardId).name} (ATK prepolovljen)!`,
            });
          }
        },
      },
    ],
  });

  // Maxx "C" (23434538): Hand Trap — send from hand to GY to draw 1 card immediately
  registerCardScript(23434538, {
    effects: [
      {
        id: 'maxx_c_draw',
        label: 'Hand Trap: Odbaci i vuci 1 kartu',
        kind: 'ACTIVATION',
        spellSpeed: 2,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'HAND' && state.deckOrder[playerId].length > 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          sendToGY(state, sourceId, events);
          drawCards(state, playerId, 1, events);
          events.push({
            type: 'LOG',
            message: `🪳 Maxx "C" aktiviran! ${state.players[playerId].name} vuče 1 kartu!`,
          });
        },
      },
    ],
  });

  // Battle Fader (19665973): Hand Trap on Attack Declaration — SS in DEF & cancel attack!
  registerCardScript(19665973, {
    effects: [
      {
        id: 'battle_fader_stop',
        label: 'Hand Trap: Blokiraj napad!',
        kind: 'QUICK',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ state, playerId, sourceId, triggerEvent }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'HAND') return false;
          if (!triggerEvent || triggerEvent.type !== 'ATTACK_DECLARED') return false;
          if (triggerEvent.attackerPlayerId === playerId) return false;
          return getFreeSlot(state, playerId, 'MONSTER') !== null;
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          const self = state.cards[sourceId];
          if (!self || slot === null) return;
          self.zone = 'MONSTER';
          self.slotIndex = slot;
          self.position = 'DEF';
          self.faceUp = true;
          self.turnSummoned = state.turnNumber;
          self.turnPlaced = state.turnNumber;
          state.pendingBattle = null;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: self.instanceId,
            cardId: self.cardId,
            summonType: 'SPECIAL',
            position: 'DEF',
          });
          events.push({
            type: 'LOG',
            message: `🛡️ Battle Fader iskače iz ruke u odbranu i zaustavlja napad!`,
          });
        },
      },
    ],
  });

  // =========================================================================
  // ZEXAL ERA: Utopia the Lightning, Number 101, Castel, Prime Photon, Lavalval Chain, RUM
  // =========================================================================

  // Number S39: Utopia the Lightning (56832966): Detach 1 -> +2500 ATK (5000 ATK) this turn!
  registerCardScript(56832966, {
    effects: [
      {
        id: 'utopia_lightning_5000',
        label: 'Odvoji 1 OU: 5000 ATK!',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.attachedMaterialIds.length >= 1 &&
              self.counters.lightningUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 1) return;
          const mat = self.attachedMaterialIds.pop()!;
          sendToGY(state, mat, events);
          self.counters.lightningUsedTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'lightning'),
            sourceInstanceId: sourceId,
            targetInstanceId: sourceId,
            atkDelta: 2500,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: `⚡ NUMBER S39: UTOPIA THE LIGHTNING! ATK skače na 5000!`,
          });
        },
      },
    ],
  });

  // Number 101: Silent Honor ARK (48739166): Detach 2 -> banish 1 opp face-up ATK monster
  registerCardScript(48739166, {
    effects: [
      {
        id: 'ark_banish',
        label: 'Odvoji 2 OU: Prognaj neprijatelja',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || self.attachedMaterialIds.length < 2)
            return false;
          const opp = getOpponent(playerId);
          return getCardsInZone(state, opp, 'MONSTER').some(
            (c) => c.faceUp && c.position === 'ATK',
          );
        },
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Number 101: Silent Honor ARK',
          description: 'Izaberi protivničko ATK čudovište koje ćeš ukloniti (Banish).',
          validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER')
            .filter((c) => c.faceUp && c.position === 'ATK')
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 2) return;
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            banishCard(state, tid, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // Castel, the Skyblaster Musketeer (82633039): Detach 2 -> bounce 1 face-up opp card
  registerCardScript(82633039, {
    effects: [
      {
        id: 'castel_bounce',
        label: 'Odvoji 2 OU: Vrati kartu u ruku',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || self.attachedMaterialIds.length < 2)
            return false;
          const opp = getOpponent(playerId);
          return [
            ...getCardsInZone(state, opp, 'MONSTER'),
            ...getCardsInZone(state, opp, 'SPELL_TRAP'),
          ].some((c) => c.faceUp);
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          const valid = [
            ...getCardsInZone(state, opp, 'MONSTER'),
            ...getCardsInZone(state, opp, 'SPELL_TRAP'),
          ]
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId);
          return {
            min: 1,
            max: 1,
            title: 'Castel — Vrati metu u ruku',
            validCardIds: valid,
          };
        },
        resolve: ({ state, sourceId, targetIds, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 2) return;
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          const tid = targetIds[0];
          if (tid && state.cards[tid]) {
            returnToHand(state, tid, events);
          }
        },
      },
    ],
  });

  // Number 62: Galaxy-Eyes Prime Photon Dragon (31801517): Detach 1 -> +1600 ATK this turn
  registerCardScript(31801517, {
    effects: [
      {
        id: 'prime_photon_boost',
        label: 'Odvoji 1 OU: +1600 ATK!',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.attachedMaterialIds.length >= 1 &&
              self.counters.primeUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 1) return;
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          self.counters.primeUsedTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'prime_photon'),
            sourceInstanceId: sourceId,
            targetInstanceId: sourceId,
            atkDelta: 1600,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: `🌌 Number 62: Prime Photon Dragon oslobađa galaktičku energiju (+1600 ATK)!`,
          });
        },
      },
    ],
  });

  // Lavalval Chain (34086406): Detach 1 -> Draw 1 card
  registerCardScript(34086406, {
    effects: [
      {
        id: 'lavalval_draw',
        label: 'Odvoji 1 OU: Vuci 1 kartu',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.attachedMaterialIds.length >= 1 &&
              self.counters.lavalUsedTurn !== state.turnNumber &&
              state.deckOrder[playerId].length > 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 1) return;
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          self.counters.lavalUsedTurn = state.turnNumber;
          drawCards(state, playerId, 1, events);
        },
      },
    ],
  });

  // Rank-Up-Magic Barian's Force (73347079): Target your Xyz -> +1000 ATK + 500 burn
  registerCardScript(73347079, {
    effects: [
      {
        id: 'rum_barians_force',
        label: 'Pojačaj Xyz (+1000 ATK & 500 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getCardsInZone(state, playerId, 'MONSTER').some(
            (c) => c.faceUp && getCardDefinition(c.cardId).frameType === 'xyz',
          ),
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Rank-Up-Magic Barian\'s Force',
          validCardIds: getCardsInZone(state, playerId, 'MONSTER')
            .filter(
              (c) => c.faceUp && getCardDefinition(c.cardId).frameType === 'xyz',
            )
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, playerId, targetIds, events }) => {
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            state.cards[tid].counters.bonusAtk =
              (state.cards[tid].counters.bonusAtk ?? 0) + 1000;
            changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
            events.push({
              type: 'LOG',
              message: `🔥 Rank-Up-Magic Barian's Force! ${getCardDefinition(state.cards[tid].cardId).name} dobija +1000 ATK i nanosi 500 štete!`,
            });
          }
        },
      },
    ],
  });

  // =========================================================================
  // ARC-V & VRAINS: Dark Rebellion, Ash Blossom, Ghost Ogre, Cynet Mining, Impermanence, Alternative Dragon
  // =========================================================================

  // Dark Rebellion Xyz Dragon (19474136): Detach 2 -> halve 1 opp monster ATK and gain it!
  registerCardScript(19474136, {
    effects: [
      {
        id: 'dark_rebellion_drain',
        label: 'Odvoji 2 OU: Ukradi pola ATK',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || self.attachedMaterialIds.length < 2)
            return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.faceUp,
          );
        },
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Dark Rebellion Xyz Dragon — Meta',
          description: 'Prepolovi ATK protivnika i dodaj sebi trajno!',
          validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER')
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds, events }) => {
          const self = state.cards[sourceId];
          if (!self || self.attachedMaterialIds.length < 2) return;
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          sendToGY(state, self.attachedMaterialIds.pop()!, events);
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            const half = Math.floor(getEffectiveStats(state, tid).atk / 2);
            state.continuousModifiers.push({
              id: nextId(state, 'rebellion_debuff'),
              sourceInstanceId: sourceId,
              targetInstanceId: tid,
              atkDelta: -half,
              expiresAt: 'WHILE_SOURCE_ON_FIELD',
            });
            self.counters.bonusAtk = (self.counters.bonusAtk ?? 0) + half;
            events.push({
              type: 'LOG',
              message: `🐉 Dark Rebellion Xyz Dragon krade ${half} ATK!`,
            });
          }
        },
      },
    ],
  });

  // Ash Blossom & Joyous Spring (14558127): Hand Trap Spell Speed 2 — negate top enemy Chain Link!
  registerCardScript(14558127, {
    effects: [
      {
        id: 'ash_blossom_negate',
        label: 'Hand Trap: Poništi efekat u lancu!',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'HAND') return false;
          const topLink = state.chain[state.chain.length - 1];
          return Boolean(topLink && topLink.playerId !== playerId && !topLink.negated);
        },
        resolve: ({ state, sourceId, events }) => {
          sendToGY(state, sourceId, events);
          const targetLink = [...state.chain]
            .reverse()
            .find((l) => l.cardInstanceId !== sourceId && !l.negated);
          if (targetLink) {
            targetLink.negated = true;
            events.push({
              type: 'CHAIN_LINK_NEGATED',
              linkNumber: targetLink.linkNumber,
              cardInstanceId: targetLink.cardInstanceId,
              cardId: targetLink.cardId,
            });
            events.push({
              type: 'LOG',
              message: `🌸 Ash Blossom & Joyous Spring PONIŠTAVA ${getCardDefinition(targetLink.cardId).name}!`,
            });
          }
        },
      },
    ],
  });

  // Ghost Ogre & Snow Rabbit (59438930): Hand Trap — discard to destroy 1 face-up enemy card!
  registerCardScript(59438930, {
    effects: [
      {
        id: 'ghost_ogre_pop',
        label: 'Hand Trap: Uništi 1 otvorenu kartu',
        kind: 'ACTIVATION',
        spellSpeed: 2,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'HAND') return false;
          const opp = getOpponent(playerId);
          return [
            ...getCardsInZone(state, opp, 'MONSTER'),
            ...getCardsInZone(state, opp, 'SPELL_TRAP'),
          ].some((c) => c.faceUp);
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return {
            min: 1,
            max: 1,
            title: 'Ghost Ogre & Snow Rabbit',
            description: 'Izaberi otvorenu protivničku kartu za uništenje.',
            validCardIds: [
              ...getCardsInZone(state, opp, 'MONSTER'),
              ...getCardsInZone(state, opp, 'SPELL_TRAP'),
            ]
              .filter((c) => c.faceUp)
              .map((c) => c.instanceId),
          };
        },
        resolve: ({ state, sourceId, targetIds, events }) => {
          sendToGY(state, sourceId, events);
          const tid = targetIds[0];
          if (tid && state.cards[tid]) {
            sendToGY(state, tid, events, 'EFFECT');
            events.push({
              type: 'LOG',
              message: `❄️ Ghost Ogre & Snow Rabbit uništava ${getCardDefinition(state.cards[tid].cardId).name}!`,
            });
          }
        },
      },
    ],
  });

  // Cynet Mining (57160136): Discard 1 card -> add 1 Cyberse (or Lv<=4 Monster) from Deck to hand
  registerCardScript(57160136, {
    effects: [
      {
        id: 'cynet_mining_search',
        label: 'Odbaci 1 kartu → Dodaj Cyberse iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const otherHand = getCardsInZone(state, playerId, 'HAND').filter(
            (c) => c.instanceId !== sourceId,
          );
          if (otherHand.length === 0) return false;
          return state.deckOrder[playerId].some((id) => {
            const d = getCardDefinition(state.cards[id].cardId);
            return d.cardType === 'MONSTER' && (d.race === 'Cyberse' || (d.level ?? 9) <= 4);
          });
        },
        payCost: ({ state, playerId, sourceId }) => ({
          type: 'DISCARD_HAND',
          amount: 1,
          title: 'Cynet Mining — Odbaci 1 kartu',
          validCardIds: getCardsInZone(state, playerId, 'HAND')
            .filter((c) => c.instanceId !== sourceId)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, playerId, events }) => {
          const foundId =
            state.deckOrder[playerId].find(
              (id) => getCardDefinition(state.cards[id].cardId).race === 'Cyberse',
            ) ??
            state.deckOrder[playerId].find((id) => {
              const d = getCardDefinition(state.cards[id].cardId);
              return d.cardType === 'MONSTER' && (d.level ?? 9) <= 4;
            });
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter(
            (id) => id !== foundId,
          );
          const card = state.cards[foundId];
          card.zone = 'HAND';
          card.controllerId = playerId;
          card.faceUp = true;
          events.push({
            type: 'LOG',
            message: `💻 Cynet Mining! Dodat ${getCardDefinition(card.cardId).name} u ruku!`,
          });
        },
      },
    ],
  });

  // Infinite Impermanence (10045474): Halve 1 opp monster's ATK until End Phase (playable from hand if you control no cards!)
  registerCardScript(10045474, {
    effects: [
      {
        id: 'infinite_impermanence',
        label: 'Neutrališi metu (ATK / 2)',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return false;
          if (self.zone === 'HAND') {
            const myFieldCount =
              getCardsInZone(state, playerId, 'MONSTER').length +
              getCardsInZone(state, playerId, 'SPELL_TRAP').length;
            if (myFieldCount > 0) return false;
          }
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.faceUp,
          );
        },
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Infinite Impermanence — Izaberi metu',
          validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER')
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            state.continuousModifiers.push({
              id: nextId(state, 'imperm'),
              targetInstanceId: tid,
              originalAtkMultiplier: 0.5,
              expiresAt: 'END_OF_TURN',
            });
            events.push({
              type: 'LOG',
              message: `⚡ Infinite Impermanence! ${getCardDefinition(state.cards[tid].cardId).name} je neutralisan (ATK prepolovljen)!`,
            });
          }
        },
      },
    ],
  });

  // Blue-Eyes Alternative White Dragon (38517737): SS from hand if you have a Dragon, or destroy 1 opp monster on field!
  registerCardScript(38517737, {
    effects: [
      {
        id: 'be_alternative_effect',
        label: 'Specijalni priziv / Uništi čudovište',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return false;
          if (self.zone === 'HAND') {
            if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
            return [...getCardsInZone(state, playerId, 'HAND'), ...getCardsInZone(state, playerId, 'MONSTER')].some(
              (c) =>
                c.instanceId !== sourceId &&
                getCardDefinition(c.cardId).race === 'Dragon',
            );
          }
          if (self.zone === 'MONSTER' && self.faceUp) {
            if (self.counters.altPopTurn === state.turnNumber) return false;
            return getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0;
          }
          return false;
        },
        selectTargets: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER') return null;
          return {
            min: 1,
            max: 1,
            title: 'Blue-Eyes Alternative — Uništi čudovište',
            validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER').map(
              (c) => c.instanceId,
            ),
          };
        },
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          if (self.zone === 'HAND') {
            const slot = getFreeSlot(state, playerId, 'MONSTER');
            if (slot === null) return;
            self.zone = 'MONSTER';
            self.slotIndex = slot;
            self.position = 'ATK';
            self.faceUp = true;
            self.turnSummoned = state.turnNumber;
            self.turnPlaced = state.turnNumber;
            events.push({
              type: 'MONSTER_SUMMONED',
              playerId,
              cardInstanceId: self.instanceId,
              cardId: self.cardId,
              summonType: 'SPECIAL',
              position: 'ATK',
            });
            return;
          }
          const tid = targetIds[0];
          if (tid && state.cards[tid]?.zone === 'MONSTER') {
            self.counters.altPopTurn = state.turnNumber;
            self.hasAttacked = true;
            sendToGY(state, tid, events, 'EFFECT');
            events.push({
              type: 'LOG',
              message: `⚡ Blue-Eyes Alternative White Dragon uništava ${getCardDefinition(state.cards[tid].cardId).name}!`,
            });
          }
        },
      },
    ],
  });

  // Cyber Dragon Core (23893227): Ignition — search Power Bond or Spell from Deck
  registerCardScript(23893227, {
    effects: [
      {
        id: 'cyber_core_search',
        label: 'Dodaj Power Bond / Cyber Spell iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          if (self.counters.coreUsed) return false;
          return state.deckOrder[playerId].some(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'SPELL',
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.coreUsed = 1;
          const foundId =
            state.deckOrder[playerId].find((id) =>
              [37630732, 24094653].includes(state.cards[id].cardId),
            ) ??
            state.deckOrder[playerId].find(
              (id) => getCardDefinition(state.cards[id].cardId).cardType === 'SPELL',
            );
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          card.zone = 'HAND';
          card.controllerId = playerId;
          card.faceUp = true;
          events.push({
            type: 'LOG',
            message: `⚙️ Cyber Dragon Core dodaje ${getCardDefinition(card.cardId).name} u ruku!`,
          });
        },
      },
    ],
  });

  // Shooting Quasar Dragon (35952884)
  registerCardScript(35952884, {
    effects: [
      {
        id: 'quasar_cosmic_strike',
        label: 'Cosmic Overdrive (+1000 ATK & 500 Burn)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.quasarTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.quasarTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'quasar'),
            sourceInstanceId: sourceId,
            targetInstanceId: sourceId,
            atkDelta: 1000,
            expiresAt: 'END_OF_TURN',
          });
          changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🌟 Shooting Quasar Dragon oslobađa Limit Over Accel udar!' });
        },
      },
    ],
  });

  // Shooting Star Dragon (24696097)
  registerCardScript(24696097, {
    effects: [
      {
        id: 'shooting_star_barrage',
        label: 'Uništi 1 protivničku Spell/Trap kartu',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          if (self.counters.starTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'SPELL_TRAP').length > 0;
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.starTurn = state.turnNumber;
          const st = getCardsInZone(state, getOpponent(playerId), 'SPELL_TRAP')[0];
          if (st) sendToGY(state, st.instanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // Majestic Star Dragon (21159309)
  registerCardScript(21159309, {
    effects: [
      {
        id: 'majestic_star_flare',
        label: 'Prepolovi ATK protivnika',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          if (self.counters.majTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some((c) => c.faceUp);
        },
        resolve: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.majTurn = state.turnNumber;
          const oppMon = getCardsInZone(state, getOpponent(playerId), 'MONSTER').find((c) => c.faceUp);
          if (oppMon) {
            state.continuousModifiers.push({
              id: nextId(state, 'majestic'),
              targetInstanceId: oppMon.instanceId,
              originalAtkMultiplier: 0.5,
              expiresAt: 'END_OF_TURN',
            });
          }
        },
      },
    ],
  });

  // Clear Wing Synchro Dragon (82044279)
  registerCardScript(82044279, {
    effects: [
      {
        id: 'clear_wing_surge',
        label: 'Synchro Surge (+500 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.cwTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.cwTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'clearwing'),
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '🌪️ Clear Wing Synchro Dragon ubrzava (+500 ATK)!' });
        },
      },
    ],
  });

  // Starving Venom Fusion Dragon (41209827)
  registerCardScript(41209827, {
    effects: [
      {
        id: 'starving_venom_absorb',
        label: 'Apsorbuj snagu (+700 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          if (self.counters.svTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0;
        },
        resolve: ({ state, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.svTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'starving'),
            targetInstanceId: sourceId,
            atkDelta: 700,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '🐍 Starving Venom Fusion Dragon upija +700 ATK!' });
        },
      },
    ],
  });

  // Astrograph Sorcerer (73941492), Wisdom-Eye Magician (75672051), Nobledragon Magician (1498130)
  for (const [cid, label, boost] of [
    [73941492, 'Cosmic Pendulum Surge (+400 ATK)', 400],
    [75672051, 'Wisdom Resonance (+300 ATK)', 300],
    [1498130, 'Noble Tuner Flame (+300 ATK)', 300],
  ] as const) {
    registerCardScript(cid, {
      effects: [
        {
          id: `pend_mag_${cid}`,
          label,
          kind: 'ACTIVATION',
          spellSpeed: 1,
          canActivate: ({ state, sourceId }) => {
            const self = state.cards[sourceId];
            return Boolean(
              self && self.zone === 'MONSTER' && self.faceUp && self.counters.pmTurn !== state.turnNumber,
            );
          },
          resolve: ({ state, sourceId }) => {
            const self = state.cards[sourceId];
            if (!self) return;
            self.counters.pmTurn = state.turnNumber;
            state.continuousModifiers.push({
              id: nextId(state, `pm_${cid}`),
              targetInstanceId: sourceId,
              atkDelta: boost,
              expiresAt: 'END_OF_TURN',
            });
          },
        },
      ],
    });
  }

  // Accesscode Talker (86066372)
  registerCardScript(86066372, {
    effects: [
      {
        id: 'accesscode_destroy',
        label: 'Prognaj iz GY: Uništi kartu protivnika!',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          if (self.counters.acTurn === state.turnNumber) return false;
          const gyMon = state.gyOrder[playerId].some(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'MONSTER',
          );
          const opp = getOpponent(playerId);
          const oppAny =
            getCardsInZone(state, opp, 'MONSTER').length +
            getCardsInZone(state, opp, 'SPELL_TRAP').length > 0;
          return gyMon && oppAny;
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return {
            min: 1,
            max: 1,
            title: 'Accesscode Talker — Uništi metu',
            validCardIds: [
              ...getCardsInZone(state, opp, 'MONSTER'),
              ...getCardsInZone(state, opp, 'SPELL_TRAP'),
            ].map((c) => c.instanceId),
          };
        },
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          const gyMon = state.gyOrder[playerId].find(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'MONSTER',
          );
          if (!gyMon) return;
          banishCard(state, gyMon, events);
          self.counters.acTurn = state.turnNumber;
          const tid = targetIds[0];
          if (tid && state.cards[tid]) {
            sendToGY(state, tid, events, 'EFFECT');
            events.push({ type: 'LOG', message: '⚡ Accesscode Talker razara protivničku kartu!' });
          }
        },
      },
    ],
  });

  // Borrelsword Dragon (85289965)
  registerCardScript(85289965, {
    effects: [
      {
        id: 'borrelsword_slash',
        label: 'Okreni neprijatelja u DEF & +500 ATK',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          if (self.counters.bsTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.faceUp && c.position === 'ATK',
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.bsTurn = state.turnNumber;
          const oppAtk = getCardsInZone(state, getOpponent(playerId), 'MONSTER').find(
            (c) => c.faceUp && c.position === 'ATK',
          );
          if (oppAtk) oppAtk.position = 'DEF';
          state.continuousModifiers.push({
            id: nextId(state, 'borrelsword'),
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '⚔️ Borrelsword Dragon okreće metu u DEF i pojačava udar!' });
        },
      },
    ],
  });

  // Knightmare Phoenix (2857636) & Knightmare Unicorn (38342335)
  registerCardScript(2857636, {
    effects: [
      {
        id: 'knightmare_phoenix_burn',
        label: 'Uništi 1 Spell/Trap protivnika',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.faceUp &&
              !self.counters.kpUsed &&
              getCardsInZone(state, getOpponent(playerId), 'SPELL_TRAP').length > 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.kpUsed = 1;
          const st = getCardsInZone(state, getOpponent(playerId), 'SPELL_TRAP')[0];
          if (st) sendToGY(state, st.instanceId, events, 'EFFECT');
        },
      },
    ],
  });

  registerCardScript(38342335, {
    effects: [
      {
        id: 'knightmare_unicorn_spin',
        label: 'Vrati 1 protivničku kartu u ruku',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.faceUp &&
              !self.counters.kuUsed &&
              getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.kuUsed = 1;
          const mon = getCardsInZone(state, getOpponent(playerId), 'MONSTER')[0];
          if (mon) returnToHand(state, mon.instanceId, events);
        },
      },
    ],
  });

  // Blue-Eyes Chaos MAX Dragon (55410871)
  registerCardScript(55410871, {
    effects: [
      {
        id: 'chaos_max_blast',
        label: 'Chaos MAX Breath (800 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.cmTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.cmTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -800, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🐉 BLUE-EYES CHAOS MAX DRAGON! 800 Chaos štete!' });
        },
      },
    ],
  });
}
