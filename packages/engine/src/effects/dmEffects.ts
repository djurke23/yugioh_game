import { getCardDefinition } from '@yugioh/shared';
import {
  getAllMonstersOnField,
  getAllSpellTrapsOnField,
  getCardsInZone,
  getEffectiveStats,
  getFreeSlot,
  getOpponent,
  getSummonableFusionMonsters,
} from '../queries.js';
import {
  changeLP,
  drawCards,
  nextId,
  returnToHand,
  sendToGY,
  specialSummon,
  takeControl,
} from '../stateChecks.js';
import { registerCardScript } from './registry.js';

let dmEffectsRegistered = false;

export function registerDmCardEffects(): void {
  if (dmEffectsRegistered) return;
  dmEffectsRegistered = true;

  // =========================================================================
  // SPELLS
  // =========================================================================

  // 55144522: Pot of Greed — Draw 2 cards.
  registerCardScript(55144522, {
    effects: [
      {
        id: 'pot_of_greed',
        label: 'Pot of Greed (Draw 2)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          state.deckOrder[playerId].length >= 2,
        resolve: ({ state, playerId, events }) => {
          drawCards(state, playerId, 2, events);
        },
      },
    ],
  });

  // 53129443: Dark Hole — Destroy all monsters on the field.
  registerCardScript(53129443, {
    effects: [
      {
        id: 'dark_hole',
        label: 'Dark Hole (Destroy All Monsters)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state }) => getAllMonstersOnField(state).length > 0,
        resolve: ({ state, events }) => {
          const monsters = getAllMonstersOnField(state).map((c) => c.instanceId);
          for (const id of monsters) {
            sendToGY(state, id, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 83764718: Monster Reborn — Target 1 monster in either GY; Special Summon it.
  registerCardScript(83764718, {
    effects: [
      {
        id: 'monster_reborn',
        label: 'Monster Reborn',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return Object.values(state.cards).some(
            (c) =>
              c.zone === 'GY' && getCardDefinition(c.cardId).cardType === 'MONSTER',
          );
        },
        selectTargets: ({ state }) => {
          const gyMonsters = Object.values(state.cards)
            .filter(
              (c) =>
                c.zone === 'GY' &&
                getCardDefinition(c.cardId).cardType === 'MONSTER',
            )
            .map((c) => c.instanceId);
          return {
            min: 1,
            max: 1,
            title: 'Monster Reborn — Izaberi čudovište iz Graveyard-a',
            description: 'Izaberi 1 čudovište iz bilo kog Graveyard-a za Special Summon.',
            validCardIds: gyMonsters,
          };
        },
        resolve: ({ state, playerId, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'GY') return;
          specialSummon(state, playerId, targetId, 'ATK', 'SPECIAL', events);
        },
      },
    ],
  });

  // 66788016: Fissure — Destroy opponent's face-up monster with lowest ATK.
  registerCardScript(66788016, {
    effects: [
      {
        id: 'fissure',
        label: 'Fissure',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return getCardsInZone(state, opp, 'MONSTER').some((c) => c.faceUp);
        },
        resolve: ({ state, playerId, events }) => {
          const opp = getOpponent(playerId);
          const faceUpOpp = getCardsInZone(state, opp, 'MONSTER').filter(
            (c) => c.faceUp,
          );
          if (faceUpOpp.length === 0) return;
          let lowest = faceUpOpp[0];
          let lowestAtk = getEffectiveStats(state, lowest.instanceId).atk;
          for (const m of faceUpOpp.slice(1)) {
            const atk = getEffectiveStats(state, m.instanceId).atk;
            if (atk < lowestAtk) {
              lowest = m;
              lowestAtk = atk;
            }
          }
          sendToGY(state, lowest.instanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // 4031928: Change of Heart — Target 1 opponent monster; take control until End Phase.
  registerCardScript(4031928, {
    effects: [
      {
        id: 'change_of_heart',
        label: 'Change of Heart',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return (
            getFreeSlot(state, playerId, 'MONSTER') !== null &&
            getCardsInZone(state, opp, 'MONSTER').length > 0
          );
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return {
            min: 1,
            max: 1,
            title: 'Change of Heart — Izaberi protivničko čudovište',
            description: 'Preuzmi kontrolu nad izabranim čudovištem do End Phase.',
            validCardIds: getCardsInZone(state, opp, 'MONSTER').map(
              (c) => c.instanceId,
            ),
          };
        },
        resolve: ({ state, playerId, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER' || target.controllerId === playerId) {
            return;
          }
          takeControl(state, playerId, targetId, true, events);
        },
      },
    ],
  });

  // 24094653: Polymerization — Fusion Summon from Extra Deck using hand/field materials.
  registerCardScript(24094653, {
    effects: [
      {
        id: 'polymerization',
        label: 'Polymerization (Fusion Summon)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getSummonableFusionMonsters(state, playerId).length > 0,
        resolve: ({ state, playerId, extraData, events }) => {
          const fusionInstanceId = extraData?.fusionInstanceId as
            | string
            | undefined;
          const materialIds = extraData?.materialIds as string[] | undefined;
          if (!fusionInstanceId || !materialIds || materialIds.length === 0) return;

          const fusionCard = state.cards[fusionInstanceId];
          if (!fusionCard || fusionCard.zone !== 'EXTRA') return;

          // Verify materials are still in hand or monster zone
          for (const matId of materialIds) {
            const mat = state.cards[matId];
            if (
              !mat ||
              mat.controllerId !== playerId ||
              (mat.zone !== 'HAND' && mat.zone !== 'MONSTER')
            ) {
              return;
            }
          }

          // Send materials to GY, then Fusion Summon!
          for (const matId of materialIds) {
            sendToGY(state, matId, events);
          }
          specialSummon(state, playerId, fusionInstanceId, 'ATK', 'FUSION', events);
        },
      },
    ],
  });

  // 59197169: Yami (Field Spell)
  registerCardScript(59197169, {
    effects: [
      {
        id: 'yami_activate',
        label: 'Yami (Field Spell)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: () => true,
        resolve: () => {
          // Derived stats pipeline automatically applies Yami's +/-200 ATK/DEF!
        },
      },
    ],
  });

  // 50913601: Mountain (Field Spell)
  registerCardScript(50913601, {
    effects: [
      {
        id: 'mountain_activate',
        label: 'Mountain (Field Spell)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: () => true,
        resolve: () => {
          // Derived stats pipeline automatically applies Mountain's +200 ATK/DEF!
        },
      },
    ],
  });

  // 10012614: Banner of Courage (Continuous Spell)
  registerCardScript(10012614, {
    effects: [
      {
        id: 'banner_of_courage',
        label: 'Banner of Courage (+200 ATK in Battle Phase)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: () => true,
        resolve: () => {
          // Derived stats pipeline automatically applies +200 ATK during controller's Battle Phase.
        },
      },
    ],
  });

  // 40619825: Axe of Despair (Equip Spell — +1000 ATK)
  registerCardScript(40619825, {
    effects: [
      {
        id: 'axe_of_despair',
        label: 'Axe of Despair (+1000 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some((c) => c.faceUp),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Axe of Despair — Izaberi metu za Equip',
          description: 'Opremljeno čudovište dobija +1000 ATK.',
          validCardIds: getAllMonstersOnField(state)
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          const equipCard = state.cards[sourceId];
          if (!equipCard || equipCard.zone !== 'SPELL_TRAP') return;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) {
            sendToGY(state, sourceId, events, 'STATE_BASED');
            return;
          }
          equipCard.equippedToId = targetId;
          events.push({
            type: 'CARD_EQUIPPED',
            equipInstanceId: sourceId,
            targetInstanceId: targetId,
          });
        },
      },
    ],
  });

  // 91595718: Book of Secret Arts (Equip Spell — Spellcaster +300 ATK/DEF)
  registerCardScript(91595718, {
    effects: [
      {
        id: 'book_of_secret_arts',
        label: 'Book of Secret Arts (Spellcaster +300)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some(
            (c) =>
              c.faceUp && getCardDefinition(c.cardId).race === 'Spellcaster',
          ),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Book of Secret Arts — Izaberi Spellcaster čudovište',
          description: 'Opremljeni Spellcaster dobija +300 ATK i DEF.',
          validCardIds: getAllMonstersOnField(state)
            .filter(
              (c) =>
                c.faceUp && getCardDefinition(c.cardId).race === 'Spellcaster',
            )
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          const equipCard = state.cards[sourceId];
          if (!equipCard || equipCard.zone !== 'SPELL_TRAP') return;
          if (
            !target ||
            target.zone !== 'MONSTER' ||
            !target.faceUp ||
            getCardDefinition(target.cardId).race !== 'Spellcaster'
          ) {
            sendToGY(state, sourceId, events, 'STATE_BASED');
            return;
          }
          equipCard.equippedToId = targetId;
          events.push({
            type: 'CARD_EQUIPPED',
            equipInstanceId: sourceId,
            targetInstanceId: targetId,
          });
        },
      },
    ],
  });

  // 5318639: Mystical Space Typhoon (Quick-Play Spell — Spell Speed 2)
  registerCardScript(5318639, {
    effects: [
      {
        id: 'mst',
        label: 'Mystical Space Typhoon',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state, sourceId }) =>
          getAllSpellTrapsOnField(state).some((c) => c.instanceId !== sourceId),
        selectTargets: ({ state, sourceId }) => ({
          min: 1,
          max: 1,
          title: 'Mystical Space Typhoon — Izaberi Spell/Trap na tabli',
          description: 'Uništi izabranu Spell ili Trap kartu.',
          validCardIds: getAllSpellTrapsOnField(state)
            .filter((c) => c.instanceId !== sourceId)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (
            !target ||
            (target.zone !== 'SPELL_TRAP' && target.zone !== 'FIELD')
          ) {
            return;
          }
          sendToGY(state, targetId, events, 'EFFECT');
        },
      },
    ],
  });

  // 14087893: Book of Moon (Quick-Play Spell — Spell Speed 2)
  registerCardScript(14087893, {
    effects: [
      {
        id: 'book_of_moon',
        label: 'Book of Moon',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some((c) => c.faceUp),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Book of Moon — Izaberi face-up čudovište',
          description: 'Okreni izabrano čudovište u face-down Defense Position.',
          validCardIds: getAllMonstersOnField(state)
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) return;
          target.faceUp = false;
          target.position = 'DEF';
          events.push({
            type: 'POSITION_CHANGED',
            playerId: target.controllerId,
            cardInstanceId: targetId,
            position: 'DEF',
          });
        },
      },
    ],
  });

  // 55713623: Shrink (Quick-Play Spell — Spell Speed 2)
  registerCardScript(55713623, {
    effects: [
      {
        id: 'shrink',
        label: 'Shrink (Halve Original ATK)',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some((c) => c.faceUp),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Shrink — Izaberi face-up čudovište',
          description: 'Prepolovi originalni ATK izabranog čudovišta do kraja poteza.',
          validCardIds: getAllMonstersOnField(state)
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) return;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            sourceInstanceId: sourceId,
            targetInstanceId: targetId,
            originalAtkMultiplier: 0.5,
            expiresAt: 'END_OF_TURN',
          });
        },
      },
    ],
  });

  // 84257639: Dian Keto the Cure Master — Gain 1000 LP
  registerCardScript(84257639, {
    effects: [
      {
        id: 'dian_keto',
        label: 'Dian Keto (+1000 LP)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: () => true,
        resolve: ({ state, playerId, events }) => {
          changeLP(state, playerId, 1000, 'EFFECT', events);
        },
      },
    ],
  });

  // 19523799: Ookazi — Inflict 800 damage to opponent
  registerCardScript(19523799, {
    effects: [
      {
        id: 'ookazi',
        label: 'Ookazi (800 Burn)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: () => true,
        resolve: ({ state, playerId, events }) => {
          changeLP(state, getOpponent(playerId), -800, 'EFFECT', events);
        },
      },
    ],
  });

  // =========================================================================
  // TRAPS
  // =========================================================================

  // 4206964: Trap Hole (Normal Trap, Spell Speed 2)
  registerCardScript(4206964, {
    effects: [
      {
        id: 'trap_hole',
        label: 'Trap Hole',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['MONSTER_SUMMONED'],
        canActivate: ({ state, playerId, triggerEvent }) => {
          if (!triggerEvent || triggerEvent.type !== 'MONSTER_SUMMONED') {
            return false;
          }
          if (triggerEvent.playerId === playerId) return false;
          if (
            triggerEvent.summonType !== 'NORMAL' &&
            triggerEvent.summonType !== 'TRIBUTE' &&
            triggerEvent.summonType !== 'FLIP'
          ) {
            return false;
          }
          const summoned = state.cards[triggerEvent.cardInstanceId];
          if (!summoned || summoned.zone !== 'MONSTER' || !summoned.faceUp) {
            return false;
          }
          return getEffectiveStats(state, summoned.instanceId).atk >= 1000;
        },
        selectTargets: ({ triggerEvent }) => {
          if (!triggerEvent || triggerEvent.type !== 'MONSTER_SUMMONED') {
            return null;
          }
          return {
            min: 1,
            max: 1,
            title: 'Trap Hole',
            validCardIds: [triggerEvent.cardInstanceId],
            autoTargets: [triggerEvent.cardInstanceId],
          };
        },
        resolve: ({ state, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) return;
          sendToGY(state, targetId, events, 'EFFECT');
        },
      },
    ],
  });

  // 44095762: Mirror Force (Normal Trap, Spell Speed 2)
  registerCardScript(44095762, {
    effects: [
      {
        id: 'mirror_force',
        label: 'Mirror Force',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ playerId, triggerEvent }) =>
          !!triggerEvent &&
          triggerEvent.type === 'ATTACK_DECLARED' &&
          triggerEvent.attackerPlayerId !== playerId,
        resolve: ({ state, playerId, events }) => {
          const opp = getOpponent(playerId);
          const oppAtkMonsters = getCardsInZone(state, opp, 'MONSTER').filter(
            (c) => c.position === 'ATK',
          );
          for (const m of oppAtkMonsters) {
            sendToGY(state, m.instanceId, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 56120475: Sakuretsu Armor (Normal Trap, Spell Speed 2)
  registerCardScript(56120475, {
    effects: [
      {
        id: 'sakuretsu_armor',
        label: 'Sakuretsu Armor',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ state, playerId, triggerEvent }) => {
          if (
            !triggerEvent ||
            triggerEvent.type !== 'ATTACK_DECLARED' ||
            triggerEvent.attackerPlayerId === playerId
          ) {
            return false;
          }
          const attacker = state.cards[triggerEvent.attackerId];
          return !!attacker && attacker.zone === 'MONSTER';
        },
        selectTargets: ({ triggerEvent }) => {
          if (!triggerEvent || triggerEvent.type !== 'ATTACK_DECLARED') {
            return null;
          }
          return {
            min: 1,
            max: 1,
            title: 'Sakuretsu Armor',
            validCardIds: [triggerEvent.attackerId],
            autoTargets: [triggerEvent.attackerId],
          };
        },
        resolve: ({ state, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER') return;
          sendToGY(state, targetId, events, 'EFFECT');
        },
      },
    ],
  });

  // 51482758: Reinforcements (Normal Trap, Spell Speed 2 — +500 ATK until End Phase)
  registerCardScript(51482758, {
    effects: [
      {
        id: 'reinforcements',
        label: 'Reinforcements (+500 ATK)',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some((c) => c.faceUp),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Reinforcements — Izaberi face-up čudovište',
          description: 'Izabrano čudovište dobija +500 ATK do kraja poteza.',
          validCardIds: getAllMonstersOnField(state)
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) return;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            sourceInstanceId: sourceId,
            targetInstanceId: targetId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
        },
      },
    ],
  });

  // 3819470: Seven Tools of the Bandit (Counter Trap, Spell Speed 3)
  registerCardScript(3819470, {
    effects: [
      {
        id: 'seven_tools',
        label: 'Seven Tools of the Bandit (Negate Trap — Pay 1000 LP)',
        kind: 'QUICK',
        spellSpeed: 3,
        canActivate: ({ state, playerId }) => {
          if (state.players[playerId].lp < 1000) return false;
          const topLink = state.chain[state.chain.length - 1];
          if (!topLink) return false;
          const def = getCardDefinition(topLink.cardId);
          return def.cardType === 'TRAP';
        },
        payCost: () => ({
          type: 'PAY_LP',
          amount: 1000,
        }),
        resolve: ({ state, events }) => {
          // Negate the link immediately preceding this Counter Trap
          // Find the latest non-negated Trap link in the chain before this link
          const targetLink = [...state.chain]
            .reverse()
            .find((link) => {
              const def = getCardDefinition(link.cardId);
              return (
                def.cardType === 'TRAP' &&
                link.cardId !== 3819470 &&
                !link.negated
              );
            });
          if (!targetLink) return;
          targetLink.negated = true;
          events.push({
            type: 'CHAIN_LINK_NEGATED',
            linkNumber: targetLink.linkNumber,
            cardInstanceId: targetLink.cardInstanceId,
            cardId: targetLink.cardId,
          });
          sendToGY(state, targetLink.cardInstanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // 77414722: Magic Jammer (Counter Trap, Spell Speed 3 — Discard 1 card; negate Spell)
  registerCardScript(77414722, {
    effects: [
      {
        id: 'magic_jammer',
        label: 'Magic Jammer (Discard 1 — Negate Spell)',
        kind: 'QUICK',
        spellSpeed: 3,
        canActivate: ({ state, playerId }) => {
          if (getCardsInZone(state, playerId, 'HAND').length < 1) return false;
          const topLink = state.chain[state.chain.length - 1];
          if (!topLink) return false;
          const def = getCardDefinition(topLink.cardId);
          return def.cardType === 'SPELL';
        },
        payCost: ({ state, playerId }) => ({
          type: 'DISCARD_HAND',
          amount: 1,
          title: 'Magic Jammer — Odbaci 1 kartu iz ruke (Cost)',
          description: 'Odbaci 1 kartu da bi negirao aktivaciju Spell karte.',
          validCardIds: getCardsInZone(state, playerId, 'HAND').map(
            (c) => c.instanceId,
          ),
        }),
        resolve: ({ state, events }) => {
          const targetLink = [...state.chain]
            .reverse()
            .find((link) => {
              const def = getCardDefinition(link.cardId);
              return def.cardType === 'SPELL' && !link.negated;
            });
          if (!targetLink) return;
          targetLink.negated = true;
          events.push({
            type: 'CHAIN_LINK_NEGATED',
            linkNumber: targetLink.linkNumber,
            cardInstanceId: targetLink.cardInstanceId,
            cardId: targetLink.cardId,
          });
          sendToGY(state, targetLink.cardInstanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // 97077563: Call of the Haunted (Continuous Trap, Spell Speed 2)
  registerCardScript(97077563, {
    effects: [
      {
        id: 'call_of_the_haunted',
        label: 'Call of the Haunted',
        kind: 'QUICK',
        spellSpeed: 2,
        staysOnField: true,
        canActivate: ({ state, playerId }) => {
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return state.gyOrder[playerId].some(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'MONSTER',
          );
        },
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Call of the Haunted — Izaberi čudovište iz svog GY',
          description: 'Special Summon u Attack Position. Ako ova zamka ode sa table, uništava ga.',
          validCardIds: state.gyOrder[playerId].filter(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'MONSTER',
          ),
        }),
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          const trap = state.cards[sourceId];
          // Continuous Trap must still be face-up on field at resolution!
          if (!trap || trap.zone !== 'SPELL_TRAP' || !trap.faceUp) return;
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'GY') return;
          const ok = specialSummon(state, playerId, targetId, 'ATK', 'SPECIAL', events);
          if (ok) {
            trap.linkedTargetId = targetId;
          }
        },
      },
    ],
  });

  // =========================================================================
  // FLIP & TRIGGER MONSTERS
  // =========================================================================

  // 54652250: Man-Eater Bug — FLIP: Target 1 monster on the field; destroy it.
  registerCardScript(54652250, {
    effects: [
      {
        id: 'man_eater_bug_flip',
        label: 'Man-Eater Bug (FLIP: Destroy 1 Monster)',
        kind: 'FLIP',
        spellSpeed: 1,
        canActivate: ({ state }) => getAllMonstersOnField(state).length > 0,
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Man-Eater Bug (FLIP) — Izaberi čudovište za uništenje',
          description: 'Ciljaj 1 čudovište na tabli i uništi ga.',
          validCardIds: getAllMonstersOnField(state).map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER') return;
          sendToGY(state, targetId, events, 'EFFECT');
        },
      },
    ],
  });

  // 7089711: Hane-Hane — FLIP: Target 1 monster on the field; return it to hand.
  registerCardScript(7089711, {
    effects: [
      {
        id: 'hane_hane_flip',
        label: 'Hane-Hane (FLIP: Return 1 Monster to Hand)',
        kind: 'FLIP',
        spellSpeed: 1,
        canActivate: ({ state }) => getAllMonstersOnField(state).length > 0,
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Hane-Hane (FLIP) — Vrati čudovište u ruku',
          description: 'Ciljaj 1 čudovište na tabli i vrati ga u ruku vlasnika.',
          validCardIds: getAllMonstersOnField(state).map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const targetId = targetIds[0];
          const target = targetId ? state.cards[targetId] : undefined;
          if (!target || target.zone !== 'MONSTER') return;
          returnToHand(state, targetId, events);
        },
      },
    ],
  });
}
