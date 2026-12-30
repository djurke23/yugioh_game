import { getCardDefinition } from '@yugioh/shared';
import {
  getAllMonstersOnField,
  getAllSpellTrapsOnField,
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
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
}
