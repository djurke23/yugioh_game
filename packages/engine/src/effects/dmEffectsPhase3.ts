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

  // =========================================================================
  // PAKET G: ORICHALCOS, NECROVALLEY GRAVEKEEPERS, CRYSTAL BEASTS & BLACK ROSE PLANTS
  // =========================================================================

  // The Seal of Orichalcos (48179391): Field Spell (+500 ATK continuous + 300 shadow pressure)
  registerCardScript(48179391, {
    effects: [
      {
        id: 'seal_of_orichalcos',
        label: 'Aktiviraj The Seal of Orichalcos',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: () => true,
        resolve: ({ state, playerId, events }) => {
          changeLP(state, getOpponent(playerId), -300, 'EFFECT', events);
          events.push({
            type: 'LOG',
            message: '🟢 THE SEAL OF ORICHALCOS! Tvoja čudovišta dobijaju +500 ATK!',
          });
        },
      },
    ],
  });

  // Orichalcos Shunoros (7634581): Ignition — 600 Atlantean blast once per turn
  registerCardScript(7634581, {
    effects: [
      {
        id: 'shunoros_blast',
        label: 'Orichalcos Impact (600 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.shunTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.shunTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -600, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🟢 Orichalcos Shunoros oslobađa 600 Atlantean štete!' });
        },
      },
    ],
  });

  // Giant Rex (97017120): Ignition — +300 ATK roar once per turn
  registerCardScript(97017120, {
    effects: [
      {
        id: 'giant_rex_roar',
        label: 'Dino Roar (+300 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.rexTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.rexTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'giant_rex'),
            targetInstanceId: sourceId,
            atkDelta: 300,
            expiresAt: 'END_OF_TURN',
          });
        },
      },
    ],
  });

  // Mirror Knight Calling (75380687): Draw 1 + boost strongest monster +400 ATK
  registerCardScript(75380687, {
    effects: [
      {
        id: 'mirror_knight_calling',
        label: 'Vuci 1 kartu & +400 ATK',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => state.deckOrder[playerId].length > 0,
        resolve: ({ state, playerId, events }) => {
          drawCards(state, playerId, 1, events);
          const best = getCardsInZone(state, playerId, 'MONSTER')
            .filter((m) => m.faceUp)
            .sort(
              (a, b) =>
                getEffectiveStats(state, b.instanceId).atk -
                getEffectiveStats(state, a.instanceId).atk,
            )[0];
          if (best) {
            best.counters.bonusAtk = (best.counters.bonusAtk ?? 0) + 400;
          }
          events.push({ type: 'LOG', message: '🟢 Mirror Knight Calling! +1 karta i +400 ATK!' });
        },
      },
    ],
  });

  // Necrovalley (47355498): Field Spell (+500 ATK/DEF to Gravekeepers)
  registerCardScript(47355498, {
    effects: [
      {
        id: 'necrovalley_field',
        label: 'Aktiviraj Necrovalley',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: () => true,
        resolve: ({ events }) => {
          events.push({
            type: 'LOG',
            message: '🏜️ NECROVALLEY! Sva Gravekeeper\'s čudovišta dobijaju +500 ATK/DEF!',
          });
        },
      },
    ],
  });

  // Gravekeeper's Spy (24317029): Flip / Ignition — SS 1 Gravekeeper from Deck
  registerCardScript(24317029, {
    effects: [
      {
        id: 'gk_spy_summon',
        label: 'Prizovi Gravekeeper-a iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp || self.counters.spyUsed)
            return false;
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return state.deckOrder[playerId].some((id) =>
            getCardDefinition(state.cards[id].cardId).name.includes("Gravekeeper's"),
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (!self || slot === null) return;
          const foundId = state.deckOrder[playerId].find((id) =>
            getCardDefinition(state.cards[id].cardId).name.includes("Gravekeeper's"),
          );
          if (!foundId) return;
          self.counters.spyUsed = 1;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          card.zone = 'MONSTER';
          card.slotIndex = slot;
          card.position = 'ATK';
          card.faceUp = true;
          card.turnSummoned = state.turnNumber;
          card.turnPlaced = state.turnNumber;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: card.instanceId,
            cardId: card.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Gravekeeper's Commandant (17393207): Discard from hand to search Necrovalley!
  registerCardScript(17393207, {
    effects: [
      {
        id: 'gk_commandant_search',
        label: 'Odbaci: Dodaj Necrovalley iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'HAND') return false;
          return state.deckOrder[playerId].some(
            (id) => state.cards[id].cardId === 47355498,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          sendToGY(state, sourceId, events);
          const foundId = state.deckOrder[playerId].find(
            (id) => state.cards[id].cardId === 47355498,
          );
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          card.zone = 'HAND';
          card.controllerId = playerId;
          card.faceUp = true;
          events.push({ type: 'LOG', message: "🏜️ Gravekeeper's Commandant dodaje Necrovalley u ruku!" });
        },
      },
    ],
  });

  // Gravekeeper's Visionary (3825890): 400 ancient tomb burn once per turn
  registerCardScript(3825890, {
    effects: [
      {
        id: 'gk_visionary_burn',
        label: 'Ancient Tomb Strike (400 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.visTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.visTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -400, 'EFFECT', events);
          events.push({ type: 'LOG', message: "🔮 Gravekeeper's Visionary nanosi 400 drevne štete!" });
        },
      },
    ],
  });

  // Rite of Spirit (30450531): Trap — revive 1 Gravekeeper or Spellcaster from GY!
  registerCardScript(30450531, {
    effects: [
      {
        id: 'rite_of_spirit',
        label: 'Oživi Gravekeeper / Spellcaster iz GY',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state, playerId }) => {
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return state.gyOrder[playerId].some((id) => {
            const d = getCardDefinition(state.cards[id].cardId);
            return d.cardType === 'MONSTER' && (d.name.includes("Gravekeeper's") || d.race === 'Spellcaster');
          });
        },
        resolve: ({ state, playerId, events }) => {
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const foundId = [...state.gyOrder[playerId]].reverse().find((id) => {
            const d = getCardDefinition(state.cards[id].cardId);
            return d.cardType === 'MONSTER' && (d.name.includes("Gravekeeper's") || d.race === 'Spellcaster');
          });
          if (!foundId) return;
          state.gyOrder[playerId] = state.gyOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          card.zone = 'MONSTER';
          card.controllerId = playerId;
          card.slotIndex = slot;
          card.position = 'ATK';
          card.faceUp = true;
          card.turnSummoned = state.turnNumber;
          card.turnPlaced = state.turnNumber;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: card.instanceId,
            cardId: card.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Rainbow Dragon (79856792): SS from hand if you have 2+ Crystal Beast/Dragon cards on field/GY!
  registerCardScript(79856792, {
    effects: [
      {
        id: 'rainbow_dragon_summon',
        label: 'Specijalni Priziv: Rainbow Dragon (4000 ATK)!',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return false;
          if (self.zone === 'HAND') {
            if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
            const crystalOrDragon = Object.values(state.cards).filter((c) => {
              if (c.ownerId !== playerId || c.instanceId === sourceId) return false;
              if (c.zone !== 'MONSTER' && c.zone !== 'GY') return false;
              const d = getCardDefinition(c.cardId);
              return d.name.includes('Crystal Beast') || d.race === 'Dragon';
            }).length;
            return crystalOrDragon >= 2;
          }
          if (self.zone === 'MONSTER' && self.faceUp) {
            return self.counters.rbTurn !== state.turnNumber;
          }
          return false;
        },
        resolve: ({ state, playerId, sourceId, events }) => {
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
          self.counters.rbTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'rainbow_boost'),
            targetInstanceId: sourceId,
            atkDelta: 1000,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '🌈 RAINBOW DRAGON OVERDRIVE! +1000 ATK!' });
        },
      },
    ],
  });

  // Crystal Beast Sapphire Pegasus (7093411): +300 ATK crystal surge once per turn
  registerCardScript(7093411, {
    effects: [
      {
        id: 'sapphire_pegasus_shine',
        label: 'Crystal Shine (+300 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.pegTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.pegTurn = state.turnNumber;
          for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
            if (m.faceUp) {
              state.continuousModifiers.push({
                id: nextId(state, 'sapphire'),
                targetInstanceId: m.instanceId,
                atkDelta: 300,
                expiresAt: 'END_OF_TURN',
              });
            }
          }
        },
      },
    ],
  });

  // Crystal Beast Ruby Carbuncle (32710364): SS 1 Crystal Beast from hand or GY!
  registerCardScript(32710364, {
    effects: [
      {
        id: 'ruby_carbuncle_call',
        label: 'Prizovi Crystal Beast iz ruke/GY',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp || self.counters.rubyUsed)
            return false;
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return [...getCardsInZone(state, playerId, 'HAND'), ...getCardsInZone(state, playerId, 'GY')].some(
            (c) => getCardDefinition(c.cardId).name.includes('Crystal Beast'),
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (!self || slot === null) return;
          const target = [...getCardsInZone(state, playerId, 'HAND'), ...getCardsInZone(state, playerId, 'GY')].find(
            (c) => getCardDefinition(c.cardId).name.includes('Crystal Beast'),
          );
          if (!target) return;
          self.counters.rubyUsed = 1;
          state.gyOrder[playerId] = state.gyOrder[playerId].filter((id) => id !== target.instanceId);
          target.zone = 'MONSTER';
          target.slotIndex = slot;
          target.position = 'ATK';
          target.faceUp = true;
          target.turnSummoned = state.turnNumber;
          target.turnPlaced = state.turnNumber;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: target.instanceId,
            cardId: target.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Crystal Beacon (10202894): SS 1 Crystal Beast directly from Deck!
  registerCardScript(10202894, {
    effects: [
      {
        id: 'crystal_beacon',
        label: 'Prizovi Crystal Beast iz špila',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getFreeSlot(state, playerId, 'MONSTER') !== null &&
          state.deckOrder[playerId].some((id) =>
            getCardDefinition(state.cards[id].cardId).name.includes('Crystal Beast'),
          ),
        resolve: ({ state, playerId, events }) => {
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const foundId = state.deckOrder[playerId].find((id) =>
            getCardDefinition(state.cards[id].cardId).name.includes('Crystal Beast'),
          );
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          card.zone = 'MONSTER';
          card.slotIndex = slot;
          card.position = 'ATK';
          card.faceUp = true;
          card.turnSummoned = state.turnNumber;
          card.turnPlaced = state.turnNumber;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: card.instanceId,
            cardId: card.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Lonefire Blossom (48686504): Tribute self -> SS 1 Plant from Deck!
  registerCardScript(48686504, {
    effects: [
      {
        id: 'lonefire_blossom',
        label: 'Žrtvuj: Prizovi Plant iz špila!',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp) return false;
          return state.deckOrder[playerId].some(
            (id) => getCardDefinition(state.cards[id].cardId).race === 'Plant',
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          sendToGY(state, sourceId, events);
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const plants = state.deckOrder[playerId]
            .filter((id) => getCardDefinition(state.cards[id].cardId).race === 'Plant')
            .sort(
              (a, b) =>
                (getCardDefinition(state.cards[b].cardId).atk ?? 0) -
                (getCardDefinition(state.cards[a].cardId).atk ?? 0),
            );
          const foundId = plants[0];
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          card.zone = 'MONSTER';
          card.slotIndex = slot;
          card.position = 'ATK';
          card.faceUp = true;
          card.turnSummoned = state.turnNumber;
          card.turnPlaced = state.turnNumber;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: card.instanceId,
            cardId: card.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Gigaplant (53257892): SS 1 Plant from hand or GY!
  registerCardScript(53257892, {
    effects: [
      {
        id: 'gigaplant_summon',
        label: 'Prizovi Plant iz ruke/GY',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self || self.zone !== 'MONSTER' || !self.faceUp || self.counters.gigaTurn === state.turnNumber)
            return false;
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return [...getCardsInZone(state, playerId, 'HAND'), ...getCardsInZone(state, playerId, 'GY')].some(
            (c) => getCardDefinition(c.cardId).race === 'Plant',
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (!self || slot === null) return;
          const target = [...getCardsInZone(state, playerId, 'HAND'), ...getCardsInZone(state, playerId, 'GY')].find(
            (c) => getCardDefinition(c.cardId).race === 'Plant',
          );
          if (!target) return;
          self.counters.gigaTurn = state.turnNumber;
          state.gyOrder[playerId] = state.gyOrder[playerId].filter((id) => id !== target.instanceId);
          target.zone = 'MONSTER';
          target.slotIndex = slot;
          target.position = 'ATK';
          target.faceUp = true;
          target.turnSummoned = state.turnNumber;
          target.turnPlaced = state.turnNumber;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: target.instanceId,
            cardId: target.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // Spore (691925): Plant Tuner +200 ATK sprout
  registerCardScript(691925, {
    effects: [
      {
        id: 'spore_sprout',
        label: 'Plant Tuner Surge (+200 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.spTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.spTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'spore'),
            targetInstanceId: sourceId,
            atkDelta: 200,
            expiresAt: 'END_OF_TURN',
          });
        },
      },
    ],
  });

  // Tytannial, Princess of Camellias (52645235): 500 thorn burn + 400 ATK boost
  registerCardScript(52645235, {
    effects: [
      {
        id: 'tytannial_thorns',
        label: 'Camellia Thorns (500 štete & +400 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self && self.zone === 'MONSTER' && self.faceUp && self.counters.tytTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.tytTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
          state.continuousModifiers.push({
            id: nextId(state, 'tytannial'),
            targetInstanceId: sourceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '🌹 Tytannial, Princess of Camellias nanosi 500 štete trnjem!' });
        },
      },
    ],
  });

  // === DUEL LINKS DM ROSTER SIGNATURE CARDS ===
  // Insect Queen (91512835): +400 ATK Insect Swarm boost
  registerCardScript(91512835, {
    effects: [
      {
        id: 'insect_queen_swarm',
        label: 'Insect Swarm (+400 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.iqTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.iqTurn = state.turnNumber;
          const insectCount = Object.values(state.cards).filter(
            (c) => c.zone === 'MONSTER' && c.faceUp && getCardDefinition(c.cardId).race === 'Insect',
          ).length;
          const bonus = 200 + insectCount * 200;
          state.continuousModifiers.push({
            id: nextId(state, 'insect_q'),
            targetInstanceId: sourceId,
            atkDelta: bonus,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: `🦟 Insect Queen okuplja roj (+${bonus} ATK) za ${state.players[playerId].name}!` });
        },
      },
    ],
  });

  // The Legendary Fisherman (3643300): +500 ATK + 400 wave burn if Umi is active
  registerCardScript(3643300, {
    effects: [
      {
        id: 'fisherman_wave',
        label: 'Ocean Harpoon (+500 ATK & 400 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.lfTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.lfTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'fisherman'),
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
          changeLP(state, getOpponent(playerId), -400, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🌊 The Legendary Fisherman pogađa talasom (+500 ATK, 400 štete)!' });
        },
      },
    ],
  });

  // Barrel Dragon (81480460): Flip 3 coins -> if 2+ heads destroy strongest enemy monster!
  registerCardScript(81480460, {
    effects: [
      {
        id: 'barrel_dragon_cannon',
        label: 'Triple Barrel Shot (3 Novčića → Uništi 1 čudovište)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          const opp = getOpponent(playerId);
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.faceUp &&
              self.counters.bdTurn !== state.turnNumber &&
              getCardsInZone(state, opp, 'MONSTER').length > 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.bdTurn = state.turnNumber;
          const flips = [0, 1, 2].map(() => (Math.random() < 0.55 ? 'HEADS' : 'TAILS'));
          const heads = flips.filter((f) => f === 'HEADS').length;
          if (heads >= 2) {
            const opp = getOpponent(playerId);
            const target = getCardsInZone(state, opp, 'MONSTER').sort(
              (a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk,
            )[0];
            if (target) {
              sendToGY(state, target.instanceId, events);
              events.push({
                type: 'LOG',
                message: `🔫 Barrel Dragon baca novčiće (${heads}/3 Glava) i raznosi ${getCardDefinition(target.cardId).name}!`,
              });
            }
          } else {
            events.push({
              type: 'LOG',
              message: `🔫 Barrel Dragon baca novčiće (${heads}/3 Glava) — promašaj!`,
            });
          }
        },
      },
    ],
  });

  // Mystical Beast of Serket (89194033): +500 ATK & 400 burn
  registerCardScript(89194033, {
    effects: [
      {
        id: 'serket_devour',
        label: 'Sacred Venom (+500 ATK & 400 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.skTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.skTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'serket'),
            sourceInstanceId: sourceId,
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'WHILE_SOURCE_ON_FIELD',
          });
          changeLP(state, getOpponent(playerId), -400, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🦂 Mystical Beast of Serket dobija trajno +500 ATK i nanosi 400 štete!' });
        },
      },
    ],
  });

  // Gate Guardian (25833572): 800 elemental blast
  registerCardScript(25833572, {
    effects: [
      {
        id: 'gate_guardian_blast',
        label: 'Elemental Cataclysm (800 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.ggTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.ggTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -800, 'EFFECT', events);
          events.push({ type: 'LOG', message: '⚡ Gate Guardian ispaljuje trostruki elementalni udar (800 štete)!' });
        },
      },
    ],
  });

  // Sanga (25955164), Suijin (98434877), Kazejin (62340868): Drop enemy strongest monster ATK by -1000
  for (const guardianId of [25955164, 98434877, 62340868]) {
    registerCardScript(guardianId, {
      effects: [
        {
          id: `guardian_weaken_${guardianId}`,
          label: 'Elemental Barrier (-1000 ATK protivniku)',
          kind: 'ACTIVATION',
          spellSpeed: 1,
          canActivate: ({ state, playerId, sourceId }) => {
            const self = state.cards[sourceId];
            return Boolean(
              self &&
                self.zone === 'MONSTER' &&
                self.faceUp &&
                self.counters.gdTurn !== state.turnNumber &&
                getCardsInZone(state, getOpponent(playerId), 'MONSTER').some((c) => c.faceUp),
            );
          },
          resolve: ({ state, playerId, sourceId, events }) => {
            const self = state.cards[sourceId];
            if (!self) return;
            self.counters.gdTurn = state.turnNumber;
            const target = getCardsInZone(state, getOpponent(playerId), 'MONSTER')
              .filter((c) => c.faceUp)
              .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
            if (target) {
              state.continuousModifiers.push({
                id: nextId(state, 'guard_drop'),
                targetInstanceId: target.instanceId,
                atkDelta: -1000,
                expiresAt: 'END_OF_TURN',
              });
              events.push({
                type: 'LOG',
                message: `🌀 ${getCardDefinition(guardianId).name} spušta ATK karte ${getCardDefinition(target.cardId).name} za -1000!`,
              });
            }
          },
        },
      ],
    });
  }

  // Hungry Burger (30243636): +500 LP & +400 ATK
  registerCardScript(30243636, {
    effects: [
      {
        id: 'hungry_burger_bite',
        label: 'Gourmet Bite (+500 LP & +400 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.hbTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.hbTurn = state.turnNumber;
          changeLP(state, playerId, 500, 'EFFECT', events);
          state.continuousModifiers.push({
            id: nextId(state, 'burger'),
            targetInstanceId: sourceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '🍔 Hungry Burger daje +500 LP i +400 ATK!' });
        },
      },
    ],
  });

  // Orgoth the Relentless (15744417): Roll 3 dice, gain total*100 ATK
  registerCardScript(15744417, {
    effects: [
      {
        id: 'orgoth_dice',
        label: 'Dungeon Dice Roll (+300..+1800 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.ogTurn !== state.turnNumber);
        },
        resolve: ({ state, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.ogTurn = state.turnNumber;
          const d1 = Math.floor(Math.random() * 6) + 1;
          const d2 = Math.floor(Math.random() * 6) + 1;
          const d3 = Math.floor(Math.random() * 6) + 1;
          const boost = (d1 + d2 + d3) * 100;
          state.continuousModifiers.push({
            id: nextId(state, 'orgoth'),
            targetInstanceId: sourceId,
            atkDelta: boost,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: `🎲 Orgoth the Relentless baca kockice (${d1}+${d2}+${d3}) i dobija +${boost} ATK!`,
          });
        },
      },
    ],
  });

  // Pumpking the King of Ghosts (29155212): +400 ATK to all your Zombies
  registerCardScript(29155212, {
    effects: [
      {
        id: 'pumpking_aura',
        label: 'Ghostly Aura (+400 ATK Zombijima)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.pkTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.pkTurn = state.turnNumber;
          for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
            if (m.faceUp && getCardDefinition(m.cardId).race === 'Zombie') {
              state.continuousModifiers.push({
                id: nextId(state, 'pumpking'),
                targetInstanceId: m.instanceId,
                atkDelta: 400,
                expiresAt: 'END_OF_TURN',
              });
            }
          }
          events.push({ type: 'LOG', message: '🎃 Pumpking pojačava sve tvoje Zombie karte za +400 ATK!' });
        },
      },
    ],
  });

  // The Masked Beast (49064413): 500 shadow burn
  registerCardScript(49064413, {
    effects: [
      {
        id: 'masked_beast_curse',
        label: 'Curse of the Mask (500 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.mbTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.mbTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🎭 The Masked Beast oslobađa kletvu maske (500 štete)!' });
        },
      },
    ],
  });

  // Fire Princess (64752646): +500 LP & 500 burn damage
  registerCardScript(64752646, {
    effects: [
      {
        id: 'fire_princess_burn',
        label: 'Emerald Flame (+500 LP & 500 štete)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.fpTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.fpTurn = state.turnNumber;
          changeLP(state, playerId, 500, 'EFFECT', events);
          changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
          events.push({ type: 'LOG', message: '🔥 Fire Princess leči +500 LP i prži protivnika za 500 štete!' });
        },
      },
    ],
  });

  // Machine King (46700124): +300 ATK to all your Machines
  registerCardScript(46700124, {
    effects: [
      {
        id: 'machine_king_boost',
        label: 'Mechanical Overclock (+300 ATK Mašinama)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.mkTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.mkTurn = state.turnNumber;
          for (const m of getCardsInZone(state, playerId, 'MONSTER')) {
            if (m.faceUp && getCardDefinition(m.cardId).race === 'Machine') {
              state.continuousModifiers.push({
                id: nextId(state, 'mach_k'),
                targetInstanceId: m.instanceId,
                atkDelta: 300,
                expiresAt: 'END_OF_TURN',
              });
            }
          }
          events.push({ type: 'LOG', message: '🤖 Machine King pojačava sve tvoje Machine karte za +300 ATK!' });
        },
      },
    ],
  });

  // Embodiment of Apophis (28649820): Trap Monster — summons a 1600/1800 Serpent Warrior!
  registerCardScript(28649820, {
    effects: [
      {
        id: 'apophis_summon',
        label: 'Summon Apophis Trap Monster (1600 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 2,
        canActivate: ({ state, playerId }) =>
          getCardsInZone(state, playerId, 'MONSTER').length < state.format.monsterZoneCount,
        resolve: ({ state, playerId, events }) => {
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const instId = nextId(state, `${playerId}_apophis`);
          state.cards[instId] = {
            instanceId: instId,
            cardId: 94119974, // 1600 ATK reptilian avatar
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
            cardId: 94119974,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
          events.push({ type: 'LOG', message: '🐍 Embodiment of Apophis se pretvara u 1600 ATK čudovište na tabli!' });
        },
      },
    ],
  });

  // Vampire Lord (2204038): Drain 500 LP & +300 ATK
  registerCardScript(2204038, {
    effects: [
      {
        id: 'vampire_drain',
        label: 'Crimson Drain (500 štete & +300 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(self && self.zone === 'MONSTER' && self.faceUp && self.counters.vlTurn !== state.turnNumber);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.vlTurn = state.turnNumber;
          changeLP(state, getOpponent(playerId), -500, 'EFFECT', events);
          state.continuousModifiers.push({
            id: nextId(state, 'vamp'),
            targetInstanceId: sourceId,
            atkDelta: 300,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: '🧛 Vampire Lord crpi 500 LP protivniku i dobija +300 ATK!' });
        },
      },
    ],
  });

  // Pyramid Turtle (77044671): Summon Zombie reinforcement from Deck/Hand
  registerCardScript(77044671, {
    effects: [
      {
        id: 'pyramid_turtle_call',
        label: 'Summon Zombie iz Špila/Ruke',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const self = state.cards[sourceId];
          return Boolean(
            self &&
              self.zone === 'MONSTER' &&
              self.faceUp &&
              self.counters.ptTurn !== state.turnNumber &&
              getCardsInZone(state, playerId, 'MONSTER').length < state.format.monsterZoneCount,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const self = state.cards[sourceId];
          if (!self) return;
          self.counters.ptTurn = state.turnNumber;
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const deck = state.deckOrder[playerId];
          const foundIdx = deck.findIndex((cid) => {
            const c = state.cards[cid];
            if (!c) return false;
            const d = getCardDefinition(c.cardId);
            return d.cardType === 'MONSTER' && d.race === 'Zombie' && (d.def ?? 0) <= 2000;
          });
          if (foundIdx >= 0) {
            const [instId] = deck.splice(foundIdx, 1);
            const card = state.cards[instId];
            card.zone = 'MONSTER';
            card.slotIndex = slot;
            card.position = 'ATK';
            card.faceUp = true;
            card.turnPlaced = state.turnNumber;
            card.turnSummoned = state.turnNumber;
            events.push({
              type: 'MONSTER_SUMMONED',
              playerId,
              cardInstanceId: instId,
              cardId: card.cardId,
              summonType: 'SPECIAL',
              position: 'ATK',
            });
            events.push({
              type: 'LOG',
              message: `🐢 Pyramid Turtle priziva ${getCardDefinition(card.cardId).name} pravo iz špila!`,
            });
          }
        },
      },
    ],
  });
}
