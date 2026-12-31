import { getCardDefinition } from '@yugioh/shared';
import {
  getAllMonstersOnField,
  getAllSpellTrapsOnField,
  getCardsInZone,
  getEffectiveStats,
  getFreeSlot,
  getFusionMaterialMatches,
  getOpponent,
  getSummonableFusionMonsters,
} from '../queries.js';
import { nextRandom } from '../rng.js';
import {
  banishCard,
  changeLP,
  drawCards,
  nextId,
  returnToHand,
  sendToGY,
} from '../stateChecks.js';
import { registerCardScript } from './registry.js';

let phase2Registered = false;

export function registerDmPhase2Effects(): void {
  if (phase2Registered) return;
  phase2Registered = true;

  // =========================================================================
  // PHASE 2 SPELLS
  // =========================================================================

  // 12580477: Raigeki — Destroy all monsters your opponent controls.
  registerCardScript(12580477, {
    effects: [
      {
        id: 'raigeki',
        label: 'Raigeki (Destroy All Opponent Monsters)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0,
        resolve: ({ state, playerId, events }) => {
          const oppMonsters = getCardsInZone(
            state,
            getOpponent(playerId),
            'MONSTER',
          ).map((c) => c.instanceId);
          for (const id of oppMonsters) {
            sendToGY(state, id, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 18144506: Harpie's Feather Duster — Destroy all Spells & Traps opponent controls.
  registerCardScript(18144506, {
    effects: [
      {
        id: 'harpies_feather_duster',
        label: "Harpie's Feather Duster",
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return (
            getCardsInZone(state, opp, 'SPELL_TRAP').length +
              getCardsInZone(state, opp, 'FIELD').length >
            0
          );
        },
        resolve: ({ state, playerId, events }) => {
          const opp = getOpponent(playerId);
          const targets = [
            ...getCardsInZone(state, opp, 'SPELL_TRAP'),
            ...getCardsInZone(state, opp, 'FIELD'),
          ].map((c) => c.instanceId);
          for (const id of targets) {
            sendToGY(state, id, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 19613556: Heavy Storm — Destroy all Spells & Traps on the field.
  registerCardScript(19613556, {
    effects: [
      {
        id: 'heavy_storm',
        label: 'Heavy Storm',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) =>
          getAllSpellTrapsOnField(state).some((c) => c.instanceId !== sourceId),
        resolve: ({ state, sourceId, events }) => {
          const targets = getAllSpellTrapsOnField(state)
            .filter((c) => c.instanceId !== sourceId)
            .map((c) => c.instanceId);
          for (const id of targets) {
            sendToGY(state, id, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 79571449: Graceful Charity — Draw 3 cards, then discard 2 cards.
  registerCardScript(79571449, {
    effects: [
      {
        id: 'graceful_charity',
        label: 'Graceful Charity (Draw 3, Discard 2)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          state.deckOrder[playerId].length >= 3,
        resolve: ({ state, playerId, events }) => {
          drawCards(state, playerId, 3, events);
          if (state.winnerId) return;
          const handIds = getCardsInZone(state, playerId, 'HAND').map(
            (c) => c.instanceId,
          );
          if (handIds.length >= 2) {
            state.pendingTriggers.unshift({
              cardInstanceId: '',
              effectId: 'graceful_discard',
              playerId,
              triggerEvent: { type: 'LOG', message: 'Graceful Charity discard' },
            });
          }
        },
      },
    ],
  });

  // 79759861: Tribute to the Doomed — Discard 1 card; target 1 monster; destroy it.
  registerCardScript(79759861, {
    effects: [
      {
        id: 'tribute_to_the_doomed',
        label: 'Tribute to the Doomed',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const otherHand = getCardsInZone(state, playerId, 'HAND').filter(
            (c) => c.instanceId !== sourceId,
          );
          return otherHand.length >= 1 && getAllMonstersOnField(state).length > 0;
        },
        payCost: ({ state, playerId, sourceId }) => ({
          type: 'DISCARD_HAND',
          amount: 1,
          title: 'Tribute to the Doomed — Odbaci 1 kartu (Cost)',
          description: 'Odbaci 1 kartu iz ruke da bi uništio 1 čudovište.',
          validCardIds: getCardsInZone(state, playerId, 'HAND')
            .filter((c) => c.instanceId !== sourceId)
            .map((c) => c.instanceId),
        }),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Tribute to the Doomed — Izaberi čudovište',
          description: 'Uništi izabrano čudovište na tabli.',
          validCardIds: getAllMonstersOnField(state).map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'MONSTER') return;
          sendToGY(state, target.instanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // 63102017: Stop Defense — Target 1 Defense Position opp monster -> face-up ATK.
  registerCardScript(63102017, {
    effects: [
      {
        id: 'stop_defense',
        label: 'Stop Defense',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.position === 'DEF',
          ),
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Stop Defense — Izaberi DEF čudovište protivnika',
          validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER')
            .filter((c) => c.position === 'DEF')
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'MONSTER') return;
          target.faceUp = true;
          target.position = 'ATK';
          events.push({
            type: 'POSITION_CHANGED',
            playerId: target.controllerId,
            cardInstanceId: target.instanceId,
            position: 'ATK',
          });
        },
      },
    ],
  });

  // 25880422: Block Attack — Target 1 ATK Position opp monster -> face-up DEF.
  registerCardScript(25880422, {
    effects: [
      {
        id: 'block_attack',
        label: 'Block Attack',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.position === 'ATK',
          ),
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Block Attack — Izaberi ATK čudovište protivnika',
          validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER')
            .filter((c) => c.position === 'ATK')
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'MONSTER') return;
          target.position = 'DEF';
          events.push({
            type: 'POSITION_CHANGED',
            playerId: target.controllerId,
            cardInstanceId: target.instanceId,
            position: 'DEF',
          });
        },
      },
    ],
  });

  // 19159413: De-Spell — Target 1 Spell on field; destroy it.
  registerCardScript(19159413, {
    effects: [
      {
        id: 'de_spell',
        label: 'De-Spell',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) =>
          getAllSpellTrapsOnField(state).some(
            (c) =>
              c.instanceId !== sourceId &&
              (!c.faceUp || getCardDefinition(c.cardId).cardType === 'SPELL'),
          ),
        selectTargets: ({ state, sourceId }) => ({
          min: 1,
          max: 1,
          title: 'De-Spell — Izaberi Spell kartu',
          validCardIds: getAllSpellTrapsOnField(state)
            .filter(
              (c) =>
                c.instanceId !== sourceId &&
                (!c.faceUp || getCardDefinition(c.cardId).cardType === 'SPELL'),
            )
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || (target.zone !== 'SPELL_TRAP' && target.zone !== 'FIELD')) return;
          if (getCardDefinition(target.cardId).cardType === 'SPELL') {
            sendToGY(state, target.instanceId, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 5183693: Remove Trap — Destroy 1 face-up Trap on field.
  registerCardScript(5183693, {
    effects: [
      {
        id: 'remove_trap',
        label: 'Remove Trap',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state }) =>
          getAllSpellTrapsOnField(state).some(
            (c) => c.faceUp && getCardDefinition(c.cardId).cardType === 'TRAP',
          ),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Remove Trap — Izaberi face-up Trap kartu',
          validCardIds: getAllSpellTrapsOnField(state)
            .filter(
              (c) => c.faceUp && getCardDefinition(c.cardId).cardType === 'TRAP',
            )
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'SPELL_TRAP') return;
          sendToGY(state, target.instanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // 70046172: Rush Recklessly (Quick-Play, SS2) — +700 ATK until End Phase.
  registerCardScript(70046172, {
    effects: [
      {
        id: 'rush_recklessly',
        label: 'Rush Recklessly (+700 ATK)',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some((c) => c.faceUp),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Rush Recklessly — Izaberi face-up čudovište',
          description: 'Izabrano čudovište dobija +700 ATK do kraja poteza.',
          validCardIds: getAllMonstersOnField(state)
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, sourceId, targetIds }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) return;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            sourceInstanceId: sourceId,
            targetInstanceId: target.instanceId,
            atkDelta: 700,
            expiresAt: 'END_OF_TURN',
          });
        },
      },
    ],
  });

  // Equip Spells: Black Pendant (+500 ATK + 500 burn on GY) & Malevolent Nuzzler (+700 ATK)
  for (const [id, name, bonus] of [
    [65169794, 'Black Pendant', '+500 ATK (i 500 štete pri odlasku u GY)'],
    [99597615, 'Malevolent Nuzzler', '+700 ATK'],
  ] as [number, string, string][]) {
    registerCardScript(id, {
      effects: [
        {
          id: `equip_${id}`,
          label: `${name} (${bonus})`,
          kind: 'ACTIVATION',
          spellSpeed: 1,
          staysOnField: true,
          canActivate: ({ state }) =>
            getAllMonstersOnField(state).some((c) => c.faceUp),
          selectTargets: ({ state }) => ({
            min: 1,
            max: 1,
            title: `${name} — Izaberi čudovište`,
            description: `Opremljeno čudovište dobija ${bonus}.`,
            validCardIds: getAllMonstersOnField(state)
              .filter((c) => c.faceUp)
              .map((c) => c.instanceId),
          }),
          resolve: ({ state, sourceId, targetIds, events }) => {
            const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
            const eq = state.cards[sourceId];
            if (!eq || eq.zone !== 'SPELL_TRAP') return;
            if (!target || target.zone !== 'MONSTER' || !target.faceUp) {
              sendToGY(state, sourceId, events, 'STATE_BASED');
              return;
            }
            eq.equippedToId = target.instanceId;
            events.push({
              type: 'CARD_EQUIPPED',
              equipInstanceId: sourceId,
              targetInstanceId: target.instanceId,
            });
          },
        },
      ],
    });
  }

  // Classic Field Spells: Wasteland, Forest, Umi, Sogen + GX Skyscraper
  for (const [id, name] of [
    [23424603, 'Wasteland'],
    [87430998, 'Forest'],
    [22702055, 'Umi'],
    [86318356, 'Sogen'],
    [63035430, 'Skyscraper'],
  ] as [number, string][]) {
    registerCardScript(id, {
      effects: [
        {
          id: `field_${id}`,
          label: `${name} (Field Spell)`,
          kind: 'ACTIVATION',
          spellSpeed: 1,
          staysOnField: true,
          canActivate: () => true,
          resolve: () => {},
        },
      ],
    });
  }

  // Burn & Heal Spells
  for (const [id, label, delta, self] of [
    [73134081, 'Final Flame (600 Burn)', -600, false],
    [46130346, 'Hinotama (500 Burn)', -500, false],
    [76103675, 'Sparks (200 Burn)', -200, false],
    [38199696, 'Red Medicine (+500 LP)', 500, true],
    [11868825, "Goblin's Secret Remedy (+600 LP)", 600, true],
  ] as [number, string, number, boolean][]) {
    registerCardScript(id, {
      effects: [
        {
          id: `lp_${id}`,
          label,
          kind: 'ACTIVATION',
          spellSpeed: 1,
          canActivate: () => true,
          resolve: ({ state, playerId, events }) => {
            changeLP(
              state,
              self ? playerId : getOpponent(playerId),
              delta,
              'EFFECT',
              events,
            );
          },
        },
      ],
    });
  }

  // =========================================================================
  // PHASE 2 TRAPS
  // =========================================================================

  // 62279055: Magic Cylinder — Negate attack & inflict attacker's ATK as damage!
  registerCardScript(62279055, {
    effects: [
      {
        id: 'magic_cylinder',
        label: 'Magic Cylinder (Negate Attack & Reflect ATK)',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ state, playerId, triggerEvent }) =>
          !!triggerEvent &&
          triggerEvent.type === 'ATTACK_DECLARED' &&
          triggerEvent.attackerPlayerId !== playerId &&
          state.cards[triggerEvent.attackerId]?.zone === 'MONSTER',
        selectTargets: ({ triggerEvent }) => {
          if (!triggerEvent || triggerEvent.type !== 'ATTACK_DECLARED') return null;
          return {
            min: 1,
            max: 1,
            title: 'Magic Cylinder',
            validCardIds: [triggerEvent.attackerId],
            autoTargets: [triggerEvent.attackerId],
          };
        },
        resolve: ({ state, playerId, targetIds, events }) => {
          const attackerId = targetIds[0];
          const attacker = attackerId ? state.cards[attackerId] : undefined;
          if (state.pendingBattle && state.pendingBattle.attackerId === attackerId) {
            state.pendingBattle = null;
            if (attacker) attacker.hasAttacked = true;
          }
          if (attacker && attacker.zone === 'MONSTER') {
            const dmg = getEffectiveStats(state, attacker.instanceId).atk;
            changeLP(state, getOpponent(playerId), -dmg, 'EFFECT', events);
          }
        },
      },
    ],
  });

  // 53582587: Torrential Tribute — When a monster is summoned: Destroy ALL monsters!
  registerCardScript(53582587, {
    effects: [
      {
        id: 'torrential_tribute',
        label: 'Torrential Tribute (Destroy All Monsters)',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['MONSTER_SUMMONED'],
        canActivate: ({ state, triggerEvent }) =>
          !!triggerEvent &&
          triggerEvent.type === 'MONSTER_SUMMONED' &&
          getAllMonstersOnField(state).length > 0,
        resolve: ({ state, events }) => {
          for (const m of getAllMonstersOnField(state).map((c) => c.instanceId)) {
            sendToGY(state, m, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 29401950: Bottomless Trap Hole — When opp summons 1500+ ATK: destroy & banish it!
  registerCardScript(29401950, {
    effects: [
      {
        id: 'bottomless_trap_hole',
        label: 'Bottomless Trap Hole (Destroy & Banish 1500+ ATK)',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['MONSTER_SUMMONED'],
        canActivate: ({ state, playerId, triggerEvent }) => {
          if (!triggerEvent || triggerEvent.type !== 'MONSTER_SUMMONED') return false;
          if (triggerEvent.playerId === playerId) return false;
          const m = state.cards[triggerEvent.cardInstanceId];
          if (!m || m.zone !== 'MONSTER' || !m.faceUp) return false;
          return getEffectiveStats(state, m.instanceId).atk >= 1500;
        },
        resolve: ({ state, triggerEvent, events }) => {
          if (!triggerEvent || triggerEvent.type !== 'MONSTER_SUMMONED') return;
          const m = state.cards[triggerEvent.cardInstanceId];
          if (!m || m.zone !== 'MONSTER' || !m.faceUp) return;
          if (getEffectiveStats(state, m.instanceId).atk >= 1500) {
            banishCard(state, m.instanceId, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 60082869: Dust Tornado (Normal Trap, SS2) — Destroy 1 Spell/Trap opponent controls.
  registerCardScript(60082869, {
    effects: [
      {
        id: 'dust_tornado',
        label: 'Dust Tornado',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return (
            getCardsInZone(state, opp, 'SPELL_TRAP').length +
              getCardsInZone(state, opp, 'FIELD').length >
            0
          );
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          return {
            min: 1,
            max: 1,
            title: 'Dust Tornado — Izaberi protivnički Spell/Trap',
            validCardIds: [
              ...getCardsInZone(state, opp, 'SPELL_TRAP'),
              ...getCardsInZone(state, opp, 'FIELD'),
            ].map((c) => c.instanceId),
          };
        },
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || (target.zone !== 'SPELL_TRAP' && target.zone !== 'FIELD')) return;
          sendToGY(state, target.instanceId, events, 'EFFECT');
        },
      },
    ],
  });

  // 83555666: Ring of Destruction — Destroy 1 face-up monster & burn BOTH players for its ATK.
  registerCardScript(83555666, {
    effects: [
      {
        id: 'ring_of_destruction',
        label: 'Ring of Destruction',
        kind: 'QUICK',
        spellSpeed: 2,
        canActivate: ({ state }) =>
          getAllMonstersOnField(state).some((c) => c.faceUp),
        selectTargets: ({ state }) => ({
          min: 1,
          max: 1,
          title: 'Ring of Destruction — Izaberi face-up čudovište',
          description: 'Uništava čudovište i nanosi njegov ATK kao štetu OBA igrača.',
          validCardIds: getAllMonstersOnField(state)
            .filter((c) => c.faceUp)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'MONSTER' || !target.faceUp) return;
          const dmg = getEffectiveStats(state, target.instanceId).atk;
          sendToGY(state, target.instanceId, events, 'EFFECT');
          changeLP(state, 'P1', -dmg, 'EFFECT', events);
          changeLP(state, 'P2', -dmg, 'EFFECT', events);
        },
      },
    ],
  });

  // 12607053: Waboku — Negate the current attack cleanly (protect LP & monster).
  registerCardScript(12607053, {
    effects: [
      {
        id: 'waboku',
        label: 'Waboku (Negate Battle Damage)',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ playerId, triggerEvent }) =>
          !!triggerEvent &&
          triggerEvent.type === 'ATTACK_DECLARED' &&
          triggerEvent.attackerPlayerId !== playerId,
        resolve: ({ state, events }) => {
          if (state.pendingBattle) {
            const attacker = state.cards[state.pendingBattle.attackerId];
            if (attacker) attacker.hasAttacked = true;
            state.pendingBattle = null;
            events.push({
              type: 'LOG',
              message: 'Waboku blokira napad i štiti tvoja čudovišta i LP!',
            });
          }
        },
      },
    ],
  });

  // 41420027: Solemn Judgment (Counter Trap, SS3) — Pay half LP; negate Spell/Trap activation!
  registerCardScript(41420027, {
    effects: [
      {
        id: 'solemn_judgment',
        label: 'Solemn Judgment (Pay Half LP — Negate Spell/Trap)',
        kind: 'QUICK',
        spellSpeed: 3,
        canActivate: ({ state, playerId }) => {
          if (state.players[playerId].lp <= 1) return false;
          const topLink = state.chain[state.chain.length - 1];
          if (!topLink) return false;
          const def = getCardDefinition(topLink.cardId);
          return def.cardType === 'SPELL' || def.cardType === 'TRAP';
        },
        payCost: ({ state, playerId }) => ({
          type: 'PAY_LP',
          amount: Math.ceil(state.players[playerId].lp / 2),
        }),
        resolve: ({ state, events }) => {
          const targetLink = [...state.chain]
            .reverse()
            .find((link) => link.cardId !== 41420027 && !link.negated);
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

  // =========================================================================
  // PHASE 2 FLIP & EFFECT MONSTERS
  // =========================================================================

  // 31560081: Magician of Faith — FLIP: Add 1 Spell from your GY to your Hand.
  registerCardScript(31560081, {
    effects: [
      {
        id: 'magician_of_faith_flip',
        label: 'Magician of Faith (FLIP: Recover 1 Spell from GY)',
        kind: 'FLIP',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          state.gyOrder[playerId].some(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'SPELL',
          ),
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Magician of Faith (FLIP) — Vrati Spell iz GY u ruku',
          validCardIds: state.gyOrder[playerId].filter(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'SPELL',
          ),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'GY') return;
          returnToHand(state, target.instanceId, events);
        },
      },
    ],
  });

  // 28933734: Mask of Darkness — FLIP: Add 1 Trap from your GY to your Hand.
  registerCardScript(28933734, {
    effects: [
      {
        id: 'mask_of_darkness_flip',
        label: 'Mask of Darkness (FLIP: Recover 1 Trap from GY)',
        kind: 'FLIP',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          state.gyOrder[playerId].some(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'TRAP',
          ),
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Mask of Darkness (FLIP) — Vrati Trap iz GY u ruku',
          validCardIds: state.gyOrder[playerId].filter(
            (id) => getCardDefinition(state.cards[id].cardId).cardType === 'TRAP',
          ),
        }),
        resolve: ({ state, targetIds, events }) => {
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!target || target.zone !== 'GY') return;
          returnToHand(state, target.instanceId, events);
        },
      },
    ],
  });

  // 93920745: Penguin Soldier — FLIP: Return up to 2 monsters on field to hand.
  registerCardScript(93920745, {
    effects: [
      {
        id: 'penguin_soldier_flip',
        label: 'Penguin Soldier (FLIP: Bounce up to 2 Monsters)',
        kind: 'FLIP',
        spellSpeed: 1,
        canActivate: ({ state }) => getAllMonstersOnField(state).length > 0,
        selectTargets: ({ state }) => ({
          min: 1,
          max: Math.min(2, getAllMonstersOnField(state).length),
          title: 'Penguin Soldier (FLIP) — Vrati do 2 čudovišta u ruku',
          validCardIds: getAllMonstersOnField(state).map((c) => c.instanceId),
        }),
        resolve: ({ state, targetIds, events }) => {
          for (const id of targetIds) {
            const t = state.cards[id];
            if (t && t.zone === 'MONSTER') returnToHand(state, id, events);
          }
        },
      },
    ],
  });

  // Type-Restricted Classic Equips: Dragon Treasure, Dark Energy, Beast Fangs (+300 ATK/DEF)
  for (const [id, name, race] of [
    [1435851, 'Dragon Treasure', 'Dragon'],
    [4614116, 'Dark Energy', 'Fiend'],
    [46009906, 'Beast Fangs', 'Beast'],
  ] as [number, string, string][]) {
    registerCardScript(id, {
      effects: [
        {
          id: `equip_type_${id}`,
          label: `${name} (${race} +300 ATK/DEF)`,
          kind: 'ACTIVATION',
          spellSpeed: 1,
          staysOnField: true,
          canActivate: ({ state }) =>
            getAllMonstersOnField(state).some(
              (c) => c.faceUp && getCardDefinition(c.cardId).race === race,
            ),
          selectTargets: ({ state }) => ({
            min: 1,
            max: 1,
            title: `${name} — Izaberi ${race} čudovište`,
            description: `Opremljeni ${race} dobija +300 ATK i DEF.`,
            validCardIds: getAllMonstersOnField(state)
              .filter(
                (c) => c.faceUp && getCardDefinition(c.cardId).race === race,
              )
              .map((c) => c.instanceId),
          }),
          resolve: ({ state, sourceId, targetIds, events }) => {
            const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
            const eq = state.cards[sourceId];
            if (!eq || eq.zone !== 'SPELL_TRAP') return;
            if (
              !target ||
              target.zone !== 'MONSTER' ||
              !target.faceUp ||
              getCardDefinition(target.cardId).race !== race
            ) {
              sendToGY(state, sourceId, events, 'STATE_BASED');
              return;
            }
            eq.equippedToId = target.instanceId;
            events.push({
              type: 'CARD_EQUIPPED',
              equipInstanceId: sourceId,
              targetInstanceId: target.instanceId,
            });
          },
        },
      ],
    });
  }

  // =========================================================================
  // EGYPTIAN GOD CARDS (DIVINE-BEAST — 3 TRIBUTES)
  // =========================================================================

  // 10000000: Obelisk the Tormentor — Ignition: Tribute 2 other monsters; destroy ALL opponent monsters!
  registerCardScript(10000000, {
    effects: [
      {
        id: 'obelisk_god_hand_impact',
        label: 'Obelisk: God Hand Impact (Tribute 2 — Wipe Opp Monsters)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const otherOwn = getCardsInZone(state, playerId, 'MONSTER').filter(
            (c) => c.instanceId !== sourceId,
          );
          const oppMonsters = getCardsInZone(
            state,
            getOpponent(playerId),
            'MONSTER',
          );
          return otherOwn.length >= 2 && oppMonsters.length > 0;
        },
        selectTargets: ({ state, playerId, sourceId }) => ({
          min: 2,
          max: 2,
          title: 'Obelisk — Žrtvuj 2 svoja čudovišta',
          description: 'Uništava SVA čudovišta protivnika na tabli!',
          validCardIds: getCardsInZone(state, playerId, 'MONSTER')
            .filter((c) => c.instanceId !== sourceId)
            .map((c) => c.instanceId),
        }),
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          for (const tId of targetIds) {
            sendToGY(state, tId, events);
          }
          const obelisk = state.cards[sourceId];
          if (obelisk) obelisk.hasAttacked = true;
          for (const oppM of getCardsInZone(
            state,
            getOpponent(playerId),
            'MONSTER',
          ).map((c) => c.instanceId)) {
            sendToGY(state, oppM, events, 'EFFECT');
          }
        },
      },
    ],
  });

  // 10000010: The Winged Dragon of Ra — Ignition: Pay LP down to 100; Ra gains that ATK/DEF!
  registerCardScript(10000010, {
    effects: [
      {
        id: 'ra_one_turn_kill',
        label: 'Winged Dragon of Ra: Absorb LP (Down to 100 LP)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const ra = state.cards[sourceId];
          return (
            !!ra &&
            ra.zone === 'MONSTER' &&
            ra.faceUp &&
            !ra.counters.raPower &&
            state.players[playerId].lp > 100
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const ra = state.cards[sourceId];
          if (!ra || ra.zone !== 'MONSTER') return;
          const paid = state.players[playerId].lp - 100;
          if (paid <= 0) return;
          changeLP(state, playerId, -paid, 'COST', events);
          ra.counters.raPower = paid;
          events.push({
            type: 'LOG',
            message: `The Winged Dragon of Ra apsorbuje ${paid} LP i dobija +${paid} ATK/DEF!`,
          });
        },
      },
    ],
  });

  // 71625222: Time Wizard — Ignition: Coin flip! Heads wipes opp board; tails wipes yours & deals half ATK burn!
  registerCardScript(71625222, {
    effects: [
      {
        id: 'time_wizard_ignition',
        label: 'Time Wizard (Coin Flip Roulette)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const card = state.cards[sourceId];
          return (
            !!card &&
            card.zone === 'MONSTER' &&
            card.faceUp &&
            (card.counters.usedTurn ?? 0) !== state.turnNumber
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const card = state.cards[sourceId];
          if (card) card.counters.usedTurn = state.turnNumber;
          const heads = nextRandom(state) >= 0.5;
          if (heads) {
            events.push({
              type: 'LOG',
              message: 'Time Wizard: POGODAK! Sva protivnička čudovišta su uništena!',
            });
            for (const m of getCardsInZone(
              state,
              getOpponent(playerId),
              'MONSTER',
            ).map((c) => c.instanceId)) {
              sendToGY(state, m, events, 'EFFECT');
            }
          } else {
            const own = getCardsInZone(state, playerId, 'MONSTER');
            const totalAtk = own.reduce(
              (acc, c) => acc + getEffectiveStats(state, c.instanceId).atk,
              0,
            );
            events.push({
              type: 'LOG',
              message: `Time Wizard: PROMAŠAJ! Tvoja čudovišta su uništena i primaš ${Math.floor(totalAtk / 2)} štete!`,
            });
            for (const m of own.map((c) => c.instanceId)) {
              sendToGY(state, m, events, 'EFFECT');
            }
            if (totalAtk > 0) {
              changeLP(state, playerId, -Math.floor(totalAtk / 2), 'EFFECT', events);
            }
          }
        },
      },
    ],
  });

  // =========================================================================
  // PHASE 5: RITUALS + GX CYBER DRAGONS + 5D's TUNERS & SYNCHROS
  // =========================================================================

  // 55761792: Black Luster Ritual — Tribute monsters from hand/field (total Lv >= 8) to Ritual Summon Black Luster Soldier!
  registerCardScript(55761792, {
    effects: [
      {
        id: 'black_luster_ritual',
        label: 'Black Luster Ritual (Ritual Summon Black Luster Soldier)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          const hand = getCardsInZone(state, playerId, 'HAND');
          const bls = hand.find((c) => c.cardId === 5405694);
          if (!bls) return false;
          const pool = [
            ...hand.filter((c) => c.instanceId !== bls.instanceId),
            ...getCardsInZone(state, playerId, 'MONSTER'),
          ].filter((c) => getCardDefinition(c.cardId).cardType === 'MONSTER');
          const totalLv = pool.reduce(
            (sum, c) => sum + (getCardDefinition(c.cardId).level ?? 0),
            0,
          );
          const hasSpace =
            getFreeSlot(state, playerId, 'MONSTER') !== null ||
            getCardsInZone(state, playerId, 'MONSTER').length > 0;
          return totalLv >= 8 && hasSpace;
        },
        resolve: ({ state, playerId, events }) => {
          const hand = getCardsInZone(state, playerId, 'HAND');
          const bls = hand.find((c) => c.cardId === 5405694);
          if (!bls) return;
          const pool = [
            ...getCardsInZone(state, playerId, 'MONSTER'),
            ...hand.filter((c) => c.instanceId !== bls.instanceId),
          ]
            .filter((c) => getCardDefinition(c.cardId).cardType === 'MONSTER')
            .sort(
              (a, b) =>
                (getCardDefinition(a.cardId).level ?? 0) -
                (getCardDefinition(b.cardId).level ?? 0),
            );
          let acc = 0;
          const toTribute: string[] = [];
          for (const c of pool) {
            toTribute.push(c.instanceId);
            acc += getCardDefinition(c.cardId).level ?? 0;
            if (acc >= 8) break;
          }
          if (acc < 8) return;
          for (const id of toTribute) sendToGY(state, id, events);
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          bls.zone = 'MONSTER';
          bls.slotIndex = slot;
          bls.position = 'ATK';
          bls.faceUp = true;
          bls.turnSummoned = state.turnNumber;
          bls.turnPlaced = state.turnNumber;
          bls.hasAttacked = false;
          bls.hasChangedPosition = false;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: bls.instanceId,
            cardId: bls.cardId,
            summonType: 'RITUAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // 41426869: Black Illusion Ritual — Tribute 1 monster (Lv >= 1) to Ritual Summon Relinquished!
  registerCardScript(41426869, {
    effects: [
      {
        id: 'black_illusion_ritual',
        label: 'Black Illusion Ritual (Ritual Summon Relinquished)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          const hand = getCardsInZone(state, playerId, 'HAND');
          const rel = hand.find((c) => c.cardId === 64631466);
          if (!rel) return false;
          const pool = [
            ...hand.filter((c) => c.instanceId !== rel.instanceId),
            ...getCardsInZone(state, playerId, 'MONSTER'),
          ].filter((c) => getCardDefinition(c.cardId).cardType === 'MONSTER');
          const hasSpace =
            getFreeSlot(state, playerId, 'MONSTER') !== null ||
            getCardsInZone(state, playerId, 'MONSTER').length > 0;
          return pool.length >= 1 && hasSpace;
        },
        selectTargets: ({ state, playerId }) => {
          const hand = getCardsInZone(state, playerId, 'HAND');
          const rel = hand.find((c) => c.cardId === 64631466);
          const pool = [
            ...hand.filter((c) => c.instanceId !== rel?.instanceId),
            ...getCardsInZone(state, playerId, 'MONSTER'),
          ].filter((c) => getCardDefinition(c.cardId).cardType === 'MONSTER');
          return {
            min: 1,
            max: 1,
            title: 'Black Illusion Ritual — Izaberi 1 čudovište kao žrtvu za Relinquished',
            validCardIds: pool.map((c) => c.instanceId),
          };
        },
        resolve: ({ state, playerId, targetIds, events }) => {
          const tribId = targetIds[0];
          const rel = getCardsInZone(state, playerId, 'HAND').find(
            (c) => c.cardId === 64631466,
          );
          if (!tribId || !rel) return;
          sendToGY(state, tribId, events);
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          rel.zone = 'MONSTER';
          rel.slotIndex = slot;
          rel.position = 'ATK';
          rel.faceUp = true;
          rel.turnSummoned = state.turnNumber;
          rel.turnPlaced = state.turnNumber;
          rel.hasAttacked = false;
          rel.hasChangedPosition = false;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: rel.instanceId,
            cardId: rel.cardId,
            summonType: 'RITUAL',
            position: 'ATK',
          });
        },
      },
    ],
  });

  // 5405694: Black Luster Soldier — Ritual Warrior (3000/2500)
  registerCardScript(5405694, { effects: [] });

  // 64631466: Relinquished — Ignition: Absorb 1 opponent monster to steal its ATK/DEF!
  registerCardScript(64631466, {
    effects: [
      {
        id: 'relinquished_absorb',
        label: 'Relinquished: Apsorbuj protivničko čudovište',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const rel = state.cards[sourceId];
          return (
            !!rel &&
            rel.zone === 'MONSTER' &&
            rel.faceUp &&
            (rel.counters.usedTurn ?? 0) !== state.turnNumber &&
            getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0
          );
        },
        selectTargets: ({ state, playerId }) => {
          const oppMon = getCardsInZone(state, getOpponent(playerId), 'MONSTER');
          return {
            min: 1,
            max: 1,
            title: 'Relinquished — Izaberi protivničko čudovište za apsorpciju',
            validCardIds: oppMon.map((c) => c.instanceId),
          };
        },
        resolve: ({ state, sourceId, targetIds, events }) => {
          const rel = state.cards[sourceId];
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!rel || !target || target.zone !== 'MONSTER') return;
          const tDef = getCardDefinition(target.cardId);
          rel.counters.usedTurn = state.turnNumber;
          rel.counters.absorbedAtk = target.faceUp ? (tDef.atk ?? 0) : 0;
          rel.counters.absorbedDef = target.faceUp ? (tDef.def ?? 0) : 0;
          banishCard(state, target.instanceId, events);
          events.push({
            type: 'LOG',
            message: `Relinquished apsorbuje ${tDef.name} (${rel.counters.absorbedAtk}/${rel.counters.absorbedDef})!`,
          });
        },
      },
    ],
  });

  // 70095154: Cyber Dragon (GX) — Special Summon from hand if opp controls a monster & you control none!
  registerCardScript(70095154, {
    effects: [
      {
        id: 'cyber_dragon_ss',
        label: 'Cyber Dragon (Specijalno prizovi iz ruke)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const card = state.cards[sourceId];
          if (!card || card.zone !== 'HAND') return false;
          const ownMon = getCardsInZone(state, playerId, 'MONSTER');
          const oppMon = getCardsInZone(state, getOpponent(playerId), 'MONSTER');
          return (
            ownMon.length === 0 &&
            oppMon.length > 0 &&
            getFreeSlot(state, playerId, 'MONSTER') !== null
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const card = state.cards[sourceId];
          if (!card || card.zone !== 'HAND') return;
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          card.zone = 'MONSTER';
          card.slotIndex = slot;
          card.position = 'ATK';
          card.faceUp = true;
          card.turnSummoned = state.turnNumber;
          card.turnPlaced = state.turnNumber;
          card.hasAttacked = false;
          card.hasChangedPosition = false;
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

  // 37630732: Power Bond (GX) — Fusion Summon a Machine Fusion Monster with DOUBLE ATK!
  registerCardScript(37630732, {
    effects: [
      {
        id: 'power_bond',
        label: 'Power Bond (Machine Fusion sa DUPLIM ATK!)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) =>
          getSummonableFusionMonsters(state, playerId).some(
            (f) => getCardDefinition(f.cardId).race === 'Machine',
          ),
        resolve: ({ state, playerId, events }) => {
          const machineFusions = getSummonableFusionMonsters(
            state,
            playerId,
          ).filter((f) => getCardDefinition(f.cardId).race === 'Machine');
          const fusion = machineFusions.sort(
            (a, b) =>
              (getCardDefinition(b.cardId).atk ?? 0) -
              (getCardDefinition(a.cardId).atk ?? 0),
          )[0];
          if (!fusion) return;
          const mats = getFusionMaterialMatches(state, playerId, fusion.cardId);
          if (!mats) return;
          for (const mId of mats) sendToGY(state, mId, events);
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const fDef = getCardDefinition(fusion.cardId);
          const baseAtk = fDef.atk ?? 0;
          fusion.zone = 'MONSTER';
          fusion.slotIndex = slot;
          fusion.position = 'ATK';
          fusion.faceUp = true;
          fusion.turnSummoned = state.turnNumber;
          fusion.turnPlaced = state.turnNumber;
          fusion.hasAttacked = false;
          fusion.hasChangedPosition = false;
          fusion.counters.bonusAtk = (fusion.counters.bonusAtk ?? 0) + baseAtk;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: fusion.instanceId,
            cardId: fusion.cardId,
            summonType: 'FUSION',
            position: 'ATK',
          });
          events.push({
            type: 'LOG',
            message: `Power Bond! ${fDef.name} dobija DUPLI ATK (+${baseAtk})!`,
          });
        },
      },
    ],
  });

  // 63977008: Junk Synchron (5D's Tuner) — Ignition on summon turn: Revive 1 Level <= 2 monster from GY!
  registerCardScript(63977008, {
    effects: [
      {
        id: 'junk_synchron_revive',
        label: 'Junk Synchron: Oživi Lv ≤ 2 čudovište iz GY',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const card = state.cards[sourceId];
          if (
            !card ||
            card.zone !== 'MONSTER' ||
            !card.faceUp ||
            card.turnSummoned !== state.turnNumber ||
            card.counters.usedRevive
          ) {
            return false;
          }
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return getCardsInZone(state, playerId, 'GY').some((c) => {
            const d = getCardDefinition(c.cardId);
            return d.cardType === 'MONSTER' && (d.level ?? 99) <= 2;
          });
        },
        selectTargets: ({ state, playerId }) => {
          const valid = getCardsInZone(state, playerId, 'GY').filter((c) => {
            const d = getCardDefinition(c.cardId);
            return d.cardType === 'MONSTER' && (d.level ?? 99) <= 2;
          });
          return {
            min: 1,
            max: 1,
            title: 'Junk Synchron — Izaberi Lv ≤ 2 čudovište iz GY za oživljavanje',
            validCardIds: valid.map((c) => c.instanceId),
          };
        },
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          const src = state.cards[sourceId];
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!src || !target || target.zone !== 'GY') return;
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          src.counters.usedRevive = 1;
          state.gyOrder[target.ownerId] = state.gyOrder[target.ownerId].filter(
            (id) => id !== target.instanceId,
          );
          target.controllerId = playerId;
          target.zone = 'MONSTER';
          target.slotIndex = slot;
          target.position = 'DEF';
          target.faceUp = true;
          target.turnSummoned = state.turnNumber;
          target.turnPlaced = state.turnNumber;
          target.hasAttacked = false;
          target.hasChangedPosition = false;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: target.instanceId,
            cardId: target.cardId,
            summonType: 'SPECIAL',
            position: 'DEF',
          });
        },
      },
    ],
  });

  // 20932152: Quickdraw Synchron (5D's Lv5 Tuner) — Discard 1 monster from hand to Special Summon!
  registerCardScript(20932152, {
    effects: [
      {
        id: 'quickdraw_ss',
        label: 'Quickdraw Synchron: Odbaci 1 čudovište za Specijalno prizivanje',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const card = state.cards[sourceId];
          if (!card || card.zone !== 'HAND') return false;
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return getCardsInZone(state, playerId, 'HAND').some(
            (c) =>
              c.instanceId !== sourceId &&
              getCardDefinition(c.cardId).cardType === 'MONSTER',
          );
        },
        selectTargets: ({ state, playerId, sourceId }) => {
          const valid = getCardsInZone(state, playerId, 'HAND').filter(
            (c) =>
              c.instanceId !== sourceId &&
              getCardDefinition(c.cardId).cardType === 'MONSTER',
          );
          return {
            min: 1,
            max: 1,
            title: 'Quickdraw Synchron — Odbaci 1 čudovište iz ruke',
            validCardIds: valid.map((c) => c.instanceId),
          };
        },
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          const card = state.cards[sourceId];
          const disc = targetIds[0];
          if (!card || card.zone !== 'HAND' || !disc) return;
          sendToGY(state, disc, events);
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          card.zone = 'MONSTER';
          card.slotIndex = slot;
          card.position = 'ATK';
          card.faceUp = true;
          card.turnSummoned = state.turnNumber;
          card.turnPlaced = state.turnNumber;
          card.hasAttacked = false;
          card.hasChangedPosition = false;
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

  // 71971554: Speed Warrior (5D's Lv2) — Doubles ATK on summon turn (computed in queries.ts)
  registerCardScript(71971554, { effects: [] });

  // 62125438: Synchron Explorer (5D's Lv2) — Ignition on summon turn: Revive 1 Tuner from GY!
  registerCardScript(62125438, {
    effects: [
      {
        id: 'synchron_explorer_revive',
        label: 'Synchron Explorer: Oživi Tuner iz GY',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const card = state.cards[sourceId];
          if (
            !card ||
            card.zone !== 'MONSTER' ||
            !card.faceUp ||
            card.turnSummoned !== state.turnNumber ||
            card.counters.usedRevive
          ) {
            return false;
          }
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return getCardsInZone(state, playerId, 'GY').some((c) =>
            getCardDefinition(c.cardId).subtypes?.includes('Tuner'),
          );
        },
        selectTargets: ({ state, playerId }) => {
          const valid = getCardsInZone(state, playerId, 'GY').filter((c) =>
            getCardDefinition(c.cardId).subtypes?.includes('Tuner'),
          );
          return {
            min: 1,
            max: 1,
            title: 'Synchron Explorer — Izaberi Tuner iz GY za oživljavanje',
            validCardIds: valid.map((c) => c.instanceId),
          };
        },
        resolve: ({ state, playerId, sourceId, targetIds, events }) => {
          const src = state.cards[sourceId];
          const target = targetIds[0] ? state.cards[targetIds[0]] : undefined;
          if (!src || !target || target.zone !== 'GY') return;
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          src.counters.usedRevive = 1;
          state.gyOrder[target.ownerId] = state.gyOrder[target.ownerId].filter(
            (id) => id !== target.instanceId,
          );
          target.controllerId = playerId;
          target.zone = 'MONSTER';
          target.slotIndex = slot;
          target.position = 'ATK';
          target.faceUp = true;
          target.turnSummoned = state.turnNumber;
          target.turnPlaced = state.turnNumber;
          target.hasAttacked = false;
          target.hasChangedPosition = false;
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

  // 60800381: Junk Warrior (5D's Lv5 Synchro) — Bonus ATK applied on Synchro Summon
  registerCardScript(60800381, { effects: [] });

  // 44508094: Stardust Dragon (5D's Lv8 Synchro Ace) — Ignition: Stardust Aura (+500 ATK & destroy 1 enemy S/T once per duel!)
  registerCardScript(44508094, {
    effects: [
      {
        id: 'stardust_starlight',
        label: 'Stardust Dragon: Starlight Blast (Uništi 1 protivnički Spell/Trap)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const card = state.cards[sourceId];
          if (
            !card ||
            card.zone !== 'MONSTER' ||
            !card.faceUp ||
            (card.counters.usedTurn ?? 0) === state.turnNumber
          ) {
            return false;
          }
          const opp = getOpponent(playerId);
          return (
            getCardsInZone(state, opp, 'SPELL_TRAP').length +
              getCardsInZone(state, opp, 'FIELD').length >
            0
          );
        },
        selectTargets: ({ state, playerId }) => {
          const opp = getOpponent(playerId);
          const targets = [
            ...getCardsInZone(state, opp, 'SPELL_TRAP'),
            ...getCardsInZone(state, opp, 'FIELD'),
          ];
          return {
            min: 1,
            max: 1,
            title: 'Stardust Dragon — Uništi 1 protivnički Spell/Trap',
            validCardIds: targets.map((c) => c.instanceId),
          };
        },
        resolve: ({ state, sourceId, targetIds, events }) => {
          const card = state.cards[sourceId];
          if (card) card.counters.usedTurn = state.turnNumber;
          if (targetIds[0]) {
            sendToGY(state, targetIds[0], events, 'EFFECT');
          }
        },
      },
    ],
  });

  // =========================================================================
  // PHASE 6: SWORDS OF REVEALING LIGHT, KURIBOH & ZEXAL XYZ (UTOPIA, COWBOY)
  // =========================================================================

  // 72302403: Swords of Revealing Light — Flips all opp monsters face-up & blocks attacks for 3 opp turns!
  registerCardScript(72302403, {
    effects: [
      {
        id: 'swords_of_revealing_light',
        label: 'Swords of Revealing Light (Blokira napade 3 poteza)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        staysOnField: true,
        canActivate: () => true,
        resolve: ({ state, playerId, sourceId, events }) => {
          const card = state.cards[sourceId];
          if (card) card.counters.swordsTurns = 3;
          const opp = getOpponent(playerId);
          for (const m of getCardsInZone(state, opp, 'MONSTER')) {
            if (!m.faceUp) {
              m.faceUp = true;
              events.push({
                type: 'MONSTER_FLIPPED',
                playerId: opp,
                cardInstanceId: m.instanceId,
                cardId: m.cardId,
              });
            }
          }
          events.push({
            type: 'LOG',
            message: 'Swords of Revealing Light! Protivnik ne može da napada naredna 3 poteza!',
          });
        },
      },
    ],
  });

  // 40640057: Kuriboh — Discard from HAND on opponent attack to negate battle damage!
  registerCardScript(40640057, {
    effects: [
      {
        id: 'kuriboh_guard',
        label: 'Kuriboh (Odbaci iz ruke — blokira napad i štetu!)',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ state, playerId, sourceId, triggerEvent }) => {
          const card = state.cards[sourceId];
          return (
            !!card &&
            card.zone === 'HAND' &&
            !!triggerEvent &&
            triggerEvent.type === 'ATTACK_DECLARED' &&
            triggerEvent.attackerPlayerId !== playerId
          );
        },
        resolve: ({ state, sourceId, events }) => {
          sendToGY(state, sourceId, events);
          if (state.pendingBattle) {
            const atkCard = state.cards[state.pendingBattle.attackerId];
            if (atkCard) atkCard.hasAttacked = true;
            state.pendingBattle = null;
          }
          events.push({
            type: 'LOG',
            message: 'Kuriboh je odbačen iz ruke — napad i šteta su potpuno blokirani!',
          });
        },
      },
    ],
  });

  // 26082117: Gagaga Magician (ZEXAL Lv4) — Ignition once per turn: +400 ATK boost!
  registerCardScript(26082117, {
    effects: [
      {
        id: 'gagaga_boost',
        label: 'Gagaga Magician: Arcane Boost (+400 ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const card = state.cards[sourceId];
          return (
            !!card &&
            card.zone === 'MONSTER' &&
            card.faceUp &&
            (card.counters.usedTurn ?? 0) !== state.turnNumber
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const card = state.cards[sourceId];
          if (!card) return;
          card.counters.usedTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: card.instanceId,
            atkDelta: 400,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: 'Gagaga Magician dobija +400 ATK do kraja poteza!',
          });
        },
      },
    ],
  });

  // 84013237: Number 39: Utopia (ZEXAL Rank 4 Xyz) — Detach 1 Overlay Unit to NEGATE any attack!
  registerCardScript(84013237, {
    effects: [
      {
        id: 'utopia_negate_attack',
        label: 'Number 39: Utopia (Odvoji 1 Xyz materijal — Poništi napad!)',
        kind: 'TRIGGER',
        spellSpeed: 2,
        triggers: ['ATTACK_DECLARED'],
        canActivate: ({ state, playerId, sourceId, triggerEvent }) => {
          const utopia = state.cards[sourceId];
          return (
            !!utopia &&
            utopia.zone === 'MONSTER' &&
            utopia.faceUp &&
            utopia.attachedMaterialIds.length > 0 &&
            !!triggerEvent &&
            triggerEvent.type === 'ATTACK_DECLARED' &&
            triggerEvent.attackerPlayerId !== playerId
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const utopia = state.cards[sourceId];
          if (!utopia || utopia.attachedMaterialIds.length === 0) return;
          const detached = utopia.attachedMaterialIds.pop()!;
          sendToGY(state, detached, events);
          if (state.pendingBattle) {
            const atkCard = state.cards[state.pendingBattle.attackerId];
            if (atkCard) atkCard.hasAttacked = true;
            state.pendingBattle = null;
          }
          events.push({
            type: 'LOG',
            message: `Number 39: Utopia odvaja 1 Overlay Unit (${utopia.attachedMaterialIds.length} preostalo) i poništava napad!`,
          });
        },
      },
    ],
  });

  // 12014404: Gagaga Cowboy (ZEXAL Rank 4 Xyz) — Ignition once per turn: Detach 1 Overlay Unit for 800 Burn!
  registerCardScript(12014404, {
    effects: [
      {
        id: 'gagaga_cowboy_burn',
        label: 'Gagaga Cowboy: Odvoji 1 Xyz materijal (800 štete protivniku!)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const card = state.cards[sourceId];
          return (
            !!card &&
            card.zone === 'MONSTER' &&
            card.faceUp &&
            card.attachedMaterialIds.length > 0 &&
            (card.counters.usedTurn ?? 0) !== state.turnNumber
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const card = state.cards[sourceId];
          if (!card || card.attachedMaterialIds.length === 0) return;
          card.counters.usedTurn = state.turnNumber;
          const detached = card.attachedMaterialIds.pop()!;
          sendToGY(state, detached, events);
          changeLP(state, getOpponent(playerId), -800, 'EFFECT', events);
          events.push({
            type: 'LOG',
            message: `Gagaga Cowboy odvaja 1 Overlay Unit i nanosi 800 štete protivniku!`,
          });
        },
      },
    ],
  });

  // =========================================================================
  // PHASE 7: GOAT & EDISON FORMAT LEGENDS
  // =========================================================================

  // 73915051: Scapegoat (Quick-Play Spell) — Special Summon up to 4 Sheep Tokens in DEF!
  registerCardScript(73915051, {
    effects: [
      {
        id: 'scapegoat_tokens',
        label: 'Scapegoat (Prizovi do 4 Sheep Token-a u DEF)',
        kind: 'ACTIVATION',
        spellSpeed: 2,
        canActivate: ({ state, playerId }) =>
          getFreeSlot(state, playerId, 'MONSTER') !== null,
        resolve: ({ state, playerId, events }) => {
          let summoned = 0;
          for (let i = 0; i < 4; i++) {
            const slot = getFreeSlot(state, playerId, 'MONSTER');
            if (slot === null) break;
            const tokId = nextId(state, `${playerId}_sheep`);
            state.cards[tokId] = {
              instanceId: tokId,
              cardId: 73915052,
              ownerId: playerId,
              controllerId: playerId,
              zone: 'MONSTER',
              slotIndex: slot,
              position: 'DEF',
              faceUp: true,
              turnPlaced: state.turnNumber,
              hasAttacked: false,
              hasChangedPosition: false,
              attachedMaterialIds: [],
              counters: {},
            };
            summoned++;
            events.push({
              type: 'MONSTER_SUMMONED',
              playerId,
              cardInstanceId: tokId,
              cardId: 73915052,
              summonType: 'SPECIAL',
              position: 'DEF',
            });
          }
          events.push({
            type: 'LOG',
            message: `Scapegoat priziva ${summoned} Sheep Token-a (0/0 DEF)!`,
          });
        },
      },
    ],
  });

  // 40044918: Elemental HERO Stratos (GX/Edison Lv4) — On Summon: Search 1 "Elemental HERO" monster!
  registerCardScript(40044918, {
    effects: [
      {
        id: 'stratos_hero_search',
        label: 'Elemental HERO Stratos (Traži Elemental HERO iz špila)',
        kind: 'TRIGGER',
        spellSpeed: 1,
        triggers: ['MONSTER_SUMMONED'],
        canActivate: ({ state, playerId, sourceId, triggerEvent }) => {
          if (
            !triggerEvent ||
            triggerEvent.type !== 'MONSTER_SUMMONED' ||
            triggerEvent.cardInstanceId !== sourceId
          ) {
            return false;
          }
          return state.deckOrder[playerId].some((id) =>
            getCardDefinition(state.cards[id].cardId).name.includes(
              'Elemental HERO',
            ),
          );
        },
        selectTargets: ({ state, playerId }) => ({
          min: 1,
          max: 1,
          title: 'Elemental HERO Stratos — Izaberi HERO čudovište',
          description: 'Dodaj 1 "Elemental HERO" čudovište iz špila u ruku.',
          validCardIds: state.deckOrder[playerId].filter((id) =>
            getCardDefinition(state.cards[id].cardId).name.includes(
              'Elemental HERO',
            ),
          ),
        }),
        resolve: ({ state, playerId, targetIds, events }) => {
          const pickedId = targetIds[0];
          if (!pickedId) return;
          const card = state.cards[pickedId];
          if (!card || card.zone !== 'DECK') return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter(
            (id) => id !== pickedId,
          );
          card.zone = 'HAND';
          card.faceUp = true;
          events.push({
            type: 'LOG',
            message: `Elemental HERO Stratos dodaje ${getCardDefinition(card.cardId).name} u ruku!`,
          });
        },
      },
    ],
  });

  // 73580471: Black Rose Dragon (5D's/Edison Lv7 Synchro) — On Synchro Summon: Destroy ALL cards on field!
  registerCardScript(73580471, {
    effects: [
      {
        id: 'black_rose_nuke',
        label: 'Black Rose Dragon (Uništi SVE karte na tabli!)',
        kind: 'TRIGGER',
        spellSpeed: 1,
        triggers: ['MONSTER_SUMMONED'],
        canActivate: ({ sourceId, triggerEvent }) =>
          !!triggerEvent &&
          triggerEvent.type === 'MONSTER_SUMMONED' &&
          triggerEvent.cardInstanceId === sourceId &&
          triggerEvent.summonType === 'SYNCHRO',
        resolve: ({ state, events }) => {
          const allField = Object.values(state.cards)
            .filter(
              (c) =>
                c.zone === 'MONSTER' ||
                c.zone === 'SPELL_TRAP' ||
                c.zone === 'FIELD',
            )
            .map((c) => c.instanceId);
          for (const id of allField) {
            sendToGY(state, id, events, 'EFFECT');
          }
          events.push({
            type: 'LOG',
            message: `Black Rose Dragon briše SVE karte sa table (${allField.length} uništeno)!`,
          });
        },
      },
    ],
  });

  // 7391448: Goyo Guardian (5D's/Edison Lv6 Synchro) — Battle Steal handled in resolveBattleDamage
  registerCardScript(7391448, {
    effects: [
      {
        id: 'goyo_guardian_passive',
        label: 'Goyo Guardian (Preuzima čudovišta uništena u borbi u DEF)',
        kind: 'CONTINUOUS',
        spellSpeed: 1,
        canActivate: () => false,
        resolve: () => {},
      },
    ],
  });

  // 53208660: Pendulum Call (ARC-V) — Special Summon 1 Pendulum Monster from hand or Deck!
  registerCardScript(53208660, {
    effects: [
      {
        id: 'pendulum_call_summon',
        label: 'Pendulum Call (Specijalno prizovi Pendulum čudovište!)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId }) => {
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          const handPend = getCardsInZone(state, playerId, 'HAND').some(
            (c) => getCardDefinition(c.cardId).frameType === 'pendulum',
          );
          const deckPend = state.deckOrder[playerId].some((id) => {
            const c = state.cards[id];
            return c && getCardDefinition(c.cardId).frameType === 'pendulum';
          });
          return handPend || deckPend;
        },
        resolve: ({ state, playerId, events }) => {
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const handPends = getCardsInZone(state, playerId, 'HAND')
            .filter((c) => getCardDefinition(c.cardId).frameType === 'pendulum')
            .sort(
              (a, b) =>
                (getCardDefinition(b.cardId).atk ?? 0) -
                (getCardDefinition(a.cardId).atk ?? 0),
            );
          let chosen = handPends[0];
          if (!chosen) {
            const deckId = state.deckOrder[playerId].find((id) => {
              const c = state.cards[id];
              return c && getCardDefinition(c.cardId).frameType === 'pendulum';
            });
            if (deckId) {
              chosen = state.cards[deckId];
              state.deckOrder[playerId] = state.deckOrder[playerId].filter(
                (id) => id !== deckId,
              );
            }
          }
          if (!chosen) return;
          chosen.zone = 'MONSTER';
          chosen.slotIndex = slot;
          chosen.position = 'ATK';
          chosen.faceUp = true;
          chosen.turnSummoned = state.turnNumber;
          chosen.turnPlaced = state.turnNumber;
          chosen.hasAttacked = false;
          chosen.hasChangedPosition = false;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: chosen.instanceId,
            cardId: chosen.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
          events.push({
            type: 'LOG',
            message: `PENDULUM CALL! Specijalno prizvano: ${getCardDefinition(chosen.cardId).name}!`,
          });
        },
      },
    ],
  });

  // 5043010: Firewall Dragon (VRAINS Link-4) — Bounce 1 opponent monster to hand once per turn!
  registerCardScript(5043010, {
    effects: [
      {
        id: 'firewall_bounce',
        label: 'Firewall Dragon (Vrati 1 protivničko čudovište u ruku)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          if (!src || src.zone !== 'MONSTER' || !src.faceUp) return false;
          if (src.counters.firewallUsedTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').length > 0;
        },
        selectTargets: ({ state, playerId }) => ({
          title: 'Firewall Dragon — Vrati čudovište u ruku',
          description: 'Izaberi 1 protivničko čudovište koje vraćaš u ruku.',
          min: 1,
          max: 1,
          validCardIds: getCardsInZone(state, getOpponent(playerId), 'MONSTER').map(
            (c) => c.instanceId,
          ),
        }),
        resolve: ({ state, sourceId, targetIds, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.firewallUsedTurn = state.turnNumber;
          for (const tid of targetIds) {
            returnToHand(state, tid, events);
          }
          events.push({
            type: 'LOG',
            message: 'Firewall Dragon vraća protivničko čudovište u ruku!',
          });
        },
      },
    ],
  });

  // 61583217: Cynet Universe (VRAINS Field Spell)
  registerCardScript(61583217, {
    effects: [
      {
        id: 'cynet_universe_field',
        label: 'Aktiviraj Field Spell: Cynet Universe (+300 ATK Cyberse)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: () => true,
        resolve: ({ events }) => {
          events.push({
            type: 'LOG',
            message: 'Field Spell "Cynet Universe" je aktivan! Cyberse čudovišta dobijaju +300 ATK!',
          });
        },
      },
    ],
  });

  // 98555327: Galaxy Wizard (GO RUSH!!)
  registerCardScript(98555327, {
    effects: [
      {
        id: 'galaxy_wizard_search',
        label: 'Galaxy Wizard (Žrtvuj da dodaš Galaxy-Eyes u ruku)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src &&
              src.zone === 'MONSTER' &&
              src.faceUp &&
              state.deckOrder[playerId].some((id) => state.cards[id]?.cardId === 93717133),
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          sendToGY(state, sourceId, events);
          const geId = state.deckOrder[playerId].find(
            (id) => state.cards[id]?.cardId === 93717133,
          );
          if (!geId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter(
            (id) => id !== geId,
          );
          const ge = state.cards[geId];
          if (ge) {
            ge.zone = 'HAND';
            ge.faceUp = true;
            events.push({
              type: 'CARD_DRAWN',
              playerId,
              cardInstanceId: ge.instanceId,
              cardId: ge.cardId,
            });
            events.push({
              type: 'LOG',
              message: 'Galaxy Wizard dodaje Galaxy-Eyes Photon Dragon direktno u ruku!',
            });
          }
        },
      },
    ],
  });

  // 65367484: Photon Thrasher (GO RUSH!!)
  registerCardScript(65367484, {
    effects: [
      {
        id: 'photon_thrasher_ss',
        label: 'Photon Thrasher (Specijalno prizovi ako nemaš čudovišta)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src &&
              src.zone === 'HAND' &&
              getCardsInZone(state, playerId, 'MONSTER').length === 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (!src || slot === null) return;
          src.zone = 'MONSTER';
          src.slotIndex = slot;
          src.position = 'ATK';
          src.faceUp = true;
          src.turnSummoned = state.turnNumber;
          src.turnPlaced = state.turnNumber;
          src.hasAttacked = false;
          src.hasChangedPosition = false;
          events.push({
            type: 'MONSTER_SUMMONED',
            playerId,
            cardInstanceId: src.instanceId,
            cardId: src.cardId,
            summonType: 'SPECIAL',
            position: 'ATK',
          });
          events.push({
            type: 'LOG',
            message: 'Photon Thrasher (2100 ATK) se specijalno priziva na praznu tablu!',
          });
        },
      },
    ],
  });

  // 16178681: Odd-Eyes Pendulum Dragon (ARC-V) — Pendulum Surge (+500 ATK once per turn)
  registerCardScript(16178681, {
    effects: [
      {
        id: 'oddeyes_surge',
        label: 'Odd-Eyes Pendulum Surge (+500 ATK do kraja poteza)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src &&
              src.zone === 'MONSTER' &&
              src.faceUp &&
              src.counters.oddeyesUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (!src) return;
          src.counters.oddeyesUsedTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: 'Odd-Eyes Pendulum Dragon pali Pendulum energiju (+500 ATK)!',
          });
        },
      },
    ],
  });

  // 40318957: Performapal Skullcrobat Joker (ARC-V) — Search 1 Pendulum monster from Deck!
  registerCardScript(40318957, {
    effects: [
      {
        id: 'joker_search',
        label: 'Skullcrobat Joker (Dodaj Pendulum čudovište iz špila)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src &&
              src.zone === 'MONSTER' &&
              src.faceUp &&
              !src.counters.jokerSearched &&
              state.deckOrder[playerId].some((id) => {
                const c = state.cards[id];
                return c && getCardDefinition(c.cardId).frameType === 'pendulum';
              }),
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.jokerSearched = 1;
          const foundId = state.deckOrder[playerId].find((id) => {
            const c = state.cards[id];
            return c && getCardDefinition(c.cardId).frameType === 'pendulum';
          });
          if (!foundId) return;
          state.deckOrder[playerId] = state.deckOrder[playerId].filter((id) => id !== foundId);
          const card = state.cards[foundId];
          if (card) {
            card.zone = 'HAND';
            card.faceUp = true;
            events.push({ type: 'CARD_DRAWN', playerId, cardInstanceId: card.instanceId, cardId: card.cardId });
            events.push({
              type: 'LOG',
              message: `Skullcrobat Joker dodaje ${getCardDefinition(card.cardId).name} u ruku!`,
            });
          }
        },
      },
    ],
  });

  // 94415058: Stargazer Magician (ARC-V) — Boost +400 ATK to all face-up monsters once per turn
  registerCardScript(94415058, {
    effects: [
      {
        id: 'stargazer_boost',
        label: 'Stargazer Scale (+400 ATK svim tvojim čudovištima)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src && src.zone === 'MONSTER' && src.faceUp && src.counters.sgUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.sgUsedTurn = state.turnNumber;
          for (const m of getCardsInZone(state, playerId, 'MONSTER').filter((c) => c.faceUp)) {
            state.continuousModifiers.push({
              id: nextId(state, 'mod'),
              targetInstanceId: m.instanceId,
              atkDelta: 400,
              expiresAt: 'END_OF_TURN',
            });
          }
          events.push({ type: 'LOG', message: 'Stargazer Magician pojačava tvoja čudovišta (+400 ATK)!' });
        },
      },
    ],
  });

  // 20409757: Timegazer Magician (ARC-V) — Draw 1 card once while face-up
  registerCardScript(20409757, {
    effects: [
      {
        id: 'timegazer_draw',
        label: 'Timegazer Scale (Vuci 1 kartu)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src && src.zone === 'MONSTER' && src.faceUp && !src.counters.tgUsed && state.deckOrder[playerId].length > 0,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.tgUsed = 1;
          drawCards(state, playerId, 1, events);
          events.push({ type: 'LOG', message: 'Timegazer Magician ti daje 1 dodatnu kartu!' });
        },
      },
    ],
  });

  // 1861629: Decode Talker (VRAINS Link-3) — Continuous +500 ATK per other monster (in queries.ts)
  registerCardScript(1861629, {
    effects: [
      {
        id: 'decode_talker_passive',
        label: 'Decode Talker (+500 ATK za svako drugo tvoje čudovište)',
        kind: 'CONTINUOUS',
        spellSpeed: 1,
        canActivate: () => false,
        resolve: () => {},
      },
    ],
  });

  // 98978921: Link Spider (VRAINS Link-1) — Special Summon 1 Lv4 or lower monster from hand!
  registerCardScript(98978921, {
    effects: [
      {
        id: 'link_spider_ss',
        label: 'Link Spider (Specijalno prizovi ★1–4 čudovište iz ruke)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          if (!src || src.zone !== 'MONSTER' || !src.faceUp) return false;
          if (src.counters.spiderUsedTurn === state.turnNumber) return false;
          if (getFreeSlot(state, playerId, 'MONSTER') === null) return false;
          return getCardsInZone(state, playerId, 'HAND').some((c) => {
            const d = getCardDefinition(c.cardId);
            return d.cardType === 'MONSTER' && (d.level ?? 9) <= 4;
          });
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.spiderUsedTurn = state.turnNumber;
          const slot = getFreeSlot(state, playerId, 'MONSTER');
          if (slot === null) return;
          const target = getCardsInZone(state, playerId, 'HAND').find((c) => {
            const d = getCardDefinition(c.cardId);
            return d.cardType === 'MONSTER' && (d.level ?? 9) <= 4;
          });
          if (!target) return;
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
          events.push({
            type: 'LOG',
            message: `Link Spider specijalno priziva ${getCardDefinition(target.cardId).name}!`,
          });
        },
      },
    ],
  });

  // 36033786: Cyberse Wizard (VRAINS) — Switch 1 opponent ATK monster to DEF once per turn
  registerCardScript(36033786, {
    effects: [
      {
        id: 'cyberse_wizard_def',
        label: 'Cyberse Wizard (Prebaci 1 protivničko čudovište u DEF)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          if (!src || src.zone !== 'MONSTER' || !src.faceUp) return false;
          if (src.counters.cwUsedTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.faceUp && c.position === 'ATK',
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.cwUsedTurn = state.turnNumber;
          const target = getCardsInZone(state, getOpponent(playerId), 'MONSTER').find(
            (c) => c.faceUp && c.position === 'ATK',
          );
          if (!target) return;
          target.position = 'DEF';
          events.push({
            type: 'LOG',
            message: `Cyberse Wizard prebacuje ${getCardDefinition(target.cardId).name} u DEF poziciju!`,
          });
        },
      },
    ],
  });

  // 93717133: Galaxy-Eyes Photon Dragon (GO RUSH!!) — Photon Stream (+500 ATK once per turn)
  registerCardScript(93717133, {
    effects: [
      {
        id: 'galaxy_eyes_photon_burst',
        label: 'Galaxy-Eyes Photon Stream (+500 ATK do kraja poteza)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src && src.zone === 'MONSTER' && src.faceUp && src.counters.geUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.geUsedTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: 'Galaxy-Eyes Photon Dragon oslobađa Photon Stream (+500 ATK -> 3500 ATK)!',
          });
        },
      },
    ],
  });

  // 70902743: Red Dragon Archfiend (5D's Jack Atlas Synchro Ace) — Destroy all opponent DEF monsters!
  registerCardScript(70902743, {
    effects: [
      {
        id: 'rda_crimson_nova',
        label: 'Red Dragon Archfiend (Uništi sva protivnička DEF čudovišta!)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          if (!src || src.zone !== 'MONSTER' || !src.faceUp) return false;
          if (src.counters.rdaUsedTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some(
            (c) => c.position === 'DEF',
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.rdaUsedTurn = state.turnNumber;
          const defs = getCardsInZone(state, getOpponent(playerId), 'MONSTER').filter(
            (c) => c.position === 'DEF',
          );
          for (const d of defs) sendToGY(state, d.instanceId, events, 'EFFECT');
          events.push({
            type: 'LOG',
            message: `Red Dragon Archfiend spaljuje sva protivnička DEF čudovišta (${defs.length} uništeno)!`,
          });
        },
      },
    ],
  });

  // 97021916: Dark Resonator (5D's Jack Atlas ★3 Tuner) — Boost +300 ATK once per turn
  registerCardScript(97021916, {
    effects: [
      {
        id: 'dark_resonator_tune',
        label: 'Dark Resonator (Zaštitna rezonanca +300 DEF/ATK)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(src && src.zone === 'MONSTER' && src.faceUp && src.counters.drUsedTurn !== state.turnNumber);
        },
        resolve: ({ state, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.drUsedTurn = state.turnNumber;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: sourceId,
            atkDelta: 300,
            defDelta: 300,
            expiresAt: 'END_OF_TURN',
          });
          events.push({ type: 'LOG', message: 'Dark Resonator rezonuje (+300 ATK/DEF)!' });
        },
      },
    ],
  });

  // 39272762: Neo Galaxy-Eyes Photon Dragon (ZEXAL Kite Rank 8 Xyz) — Detach 1 OU: +500 ATK & -500 enemy ATK!
  registerCardScript(39272762, {
    effects: [
      {
        id: 'neo_galaxy_photon_howl',
        label: 'Neo Galaxy-Eyes (Skini 1 OU: +500 ATK i -500 svim protivnicima)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src &&
              src.zone === 'MONSTER' &&
              src.faceUp &&
              src.attachedMaterialIds.length > 0 &&
              src.counters.neoUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (!src || src.attachedMaterialIds.length === 0) return;
          src.counters.neoUsedTurn = state.turnNumber;
          const detached = src.attachedMaterialIds.pop();
          if (detached) sendToGY(state, detached, events);
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: sourceId,
            atkDelta: 500,
            expiresAt: 'END_OF_TURN',
          });
          for (const em of getCardsInZone(state, getOpponent(playerId), 'MONSTER')) {
            state.continuousModifiers.push({
              id: nextId(state, 'mod'),
              targetInstanceId: em.instanceId,
              atkDelta: -500,
              expiresAt: 'END_OF_TURN',
            });
          }
          events.push({
            type: 'LOG',
            message: 'Neo Galaxy-Eyes Photon Dragon skida Overlay jedinicu (+500 ATK -> 5000 ATK)!',
          });
        },
      },
    ],
  });

  // 31833038: Borreload Dragon (VRAINS Revolver Link-4) — Lower 1 enemy monster by -500 ATK/DEF!
  registerCardScript(31833038, {
    effects: [
      {
        id: 'borreload_weaken',
        label: 'Borreload Dragon (-500 ATK/DEF protivničkom čudovištu)',
        kind: 'ACTIVATION',
        spellSpeed: 2,
        canActivate: ({ state, playerId, sourceId }) => {
          const src = state.cards[sourceId];
          if (!src || src.zone !== 'MONSTER' || !src.faceUp) return false;
          if (src.counters.borrelUsedTurn === state.turnNumber) return false;
          return getCardsInZone(state, getOpponent(playerId), 'MONSTER').some((c) => c.faceUp);
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.borrelUsedTurn = state.turnNumber;
          const strongest = getCardsInZone(state, getOpponent(playerId), 'MONSTER')
            .filter((c) => c.faceUp)
            .sort((a, b) => getEffectiveStats(state, b.instanceId).atk - getEffectiveStats(state, a.instanceId).atk)[0];
          if (!strongest) return;
          state.continuousModifiers.push({
            id: nextId(state, 'mod'),
            targetInstanceId: strongest.instanceId,
            atkDelta: -500,
            defDelta: -500,
            expiresAt: 'END_OF_TURN',
          });
          events.push({
            type: 'LOG',
            message: `Borreload Dragon puca: ${getCardDefinition(strongest.cardId).name} gubi -500 ATK/DEF!`,
          });
        },
      },
    ],
  });

  // 31829185: Dark Necrofear (DM Bakura Ace) — Special Summon from hand if >=1 Fiend in GY, or steal/weaken!
  registerCardScript(31829185, {
    effects: [
      {
        id: 'dark_necrofear_curse',
        label: 'Dark Necrofear (Okultna kletva: -600 ATK protivniku & +600 LP)',
        kind: 'ACTIVATION',
        spellSpeed: 1,
        canActivate: ({ state, sourceId }) => {
          const src = state.cards[sourceId];
          return Boolean(
            src && src.zone === 'MONSTER' && src.faceUp && src.counters.necroUsedTurn !== state.turnNumber,
          );
        },
        resolve: ({ state, playerId, sourceId, events }) => {
          const src = state.cards[sourceId];
          if (src) src.counters.necroUsedTurn = state.turnNumber;
          changeLP(state, playerId, 600, 'EFFECT', events);
          const enemy = getCardsInZone(state, getOpponent(playerId), 'MONSTER').find((c) => c.faceUp);
          if (enemy) {
            state.continuousModifiers.push({
              id: nextId(state, 'mod'),
              targetInstanceId: enemy.instanceId,
              atkDelta: -600,
              expiresAt: 'END_OF_TURN',
            });
          }
          events.push({
            type: 'LOG',
            message: 'Dark Necrofear isisava životnu energiju (+600 LP, -600 ATK protivniku)!',
          });
        },
      },
    ],
  });
}
