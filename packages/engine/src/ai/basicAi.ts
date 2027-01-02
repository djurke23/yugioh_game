import { getCardDefinition } from '@yugioh/shared';
import { getCardActions } from '../engine.js';
import { canActivatePlayerSkill } from '../skills/skillRegistry.js';
import {
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
  getPendulumScales,
  getPendulumSummonableCards,
  getSummonableLinkMonsters,
  getSummonableSynchroMonsters,
  getSummonableXyzMonsters,
  getTributeRequirement,
} from '../queries.js';
import type { GameAction, GameState, PlayerId } from '../types.js';

export type AiDifficulty = 'NORMAL' | 'PRO' | 'LEGEND';

type AiPersonality = 'BEATDOWN' | 'CONTROL' | 'COMBO' | 'BALANCED';

function getAiPersonality(characterId?: string): AiPersonality {
  if (!characterId) return 'BALANCED';
  if (['kaiba', 'jack', 'zane', 'kite'].includes(characterId)) return 'BEATDOWN';
  if (['marik', 'bakura', 'pegasus', 'mai'].includes(characterId)) return 'CONTROL';
  if (['yusei', 'yusaku', 'yuya', 'yuma', 'jaden', 'revolver'].includes(characterId)) return 'COMBO';
  return 'BALANCED';
}

/**
 * Phase 2 Tactical AI:
 * - Evaluates board power, lethal combos, Spell/Trap advantage, and smart Chain timing
 * - Handles all 45+ DM card scripts cleanly including Graceful Charity, Raigeki,
 *   Harpie's Feather Duster, Heavy Storm, Magic Cylinder, Torrential Tribute, Bottomless,
 *   Solemn Judgment, Magician of Faith, Penguin Soldier, and Main Phase 2 defensive stances.
 */
export function chooseAiAction(
  state: GameState,
  aiPlayerId: PlayerId,
  difficulty: AiDifficulty = 'PRO',
): GameAction | null {
  if (state.winnerId) return null;

  if (state.pendingPrompt) {
    if (state.pendingPrompt.playerId !== aiPlayerId) return null;
    return choosePromptAction(state, aiPlayerId, difficulty);
  }

  if (state.activePlayerId !== aiPlayerId) return null;

  const opp = getOpponent(aiPlayerId);
  const myMonsters = getCardsInZone(state, aiPlayerId, 'MONSTER');
  const oppMonsters = getCardsInZone(state, opp, 'MONSTER');
  const hand = getCardsInZone(state, aiPlayerId, 'HAND');
  const myST = getCardsInZone(state, aiPlayerId, 'SPELL_TRAP');
  const oppST = [
    ...getCardsInZone(state, opp, 'SPELL_TRAP'),
    ...getCardsInZone(state, opp, 'FIELD'),
  ];
  const setST = myST.filter((c) => !c.faceUp);
  const isAdvancedAi = difficulty === 'PRO' || difficulty === 'LEGEND';
  const personality = getAiPersonality(state.players[aiPlayerId].characterId);

  // =========================================================================
  // MAIN PHASE 1
  // =========================================================================
  if (state.phase === 'MAIN1') {
    // 0. Activate Duel Links Skill when ready and advantageous!
    if (canActivatePlayerSkill(state, aiPlayerId)) {
      const skillId = state.players[aiPlayerId].skillId;
      const shouldUseSkill =
        skillId === 'shadow_game' ||
        skillId === 'creator' ||
        skillId === 'aroma_strategy' ||
        skillId === 'harpies_hunting_ground' ||
        skillId === 'draw_sense_spell' ||
        skillId === 'destiny_draw' ||
        skillId === 'cyber_style' ||
        skillId === 'fusion_reserve_cyber' ||
        skillId === 'mark_of_the_dragon' ||
        skillId === 'miracle_draw' ||
        skillId === 'overlay_network' ||
        skillId === 'pendulum_showtime' ||
        skillId === 'swing_of_pendulum' ||
        skillId === 'storm_access' ||
        skillId === 'sevens_road_rush' ||
        skillId === 'velgear_photon_surge' ||
        skillId === 'resonator_tuning' ||
        skillId === 'photon_shift' ||
        skillId === 'rokket_launch' ||
        skillId === 'destiny_board_curse' ||
        ((skillId === 'beatdown' ||
          skillId === 'power_of_tributed' ||
          skillId === 'tuning_accel' ||
          skillId === 'zexal_weapon' ||
          skillId === 'rush_draw_spirit' ||
          skillId === 'galactica_force' ||
          skillId === 'king_crimson_burn' ||
          skillId === 'galaxy_photon_burst' ||
          skillId === 'borrel_overclock' ||
          skillId === 'dark_sanctuary_boost') &&
          myMonsters.some((m) => m.faceUp && m.position === 'ATK') &&
          state.turnNumber > 1) ||
        (skillId === 'last_gamble' &&
          hand.length <= 2 &&
          state.players[aiPlayerId].lp <= 1500);
      if (shouldUseSkill) {
        return { type: 'ACTIVATE_SKILL', playerId: aiPlayerId };
      }
    }

    // 0b. Synchro Summon whenever a Synchro Monster (Stardust Dragon / Junk Warrior) is available!
    const synchros = getSummonableSynchroMonsters(state, aiPlayerId);
    if (synchros.length > 0) {
      const best = [...synchros].sort(
        (a, b) =>
          (getCardDefinition(b.cardId).atk ?? 0) -
          (getCardDefinition(a.cardId).atk ?? 0),
      )[0];
      return {
        type: 'SYNCHRO_SUMMON',
        playerId: aiPlayerId,
        synchroInstanceId: best.instanceId,
      };
    }

    // 0b2. Xyz Summon (Number 39: Utopia / Gagaga Cowboy / Neo Galaxy-Eyes) when materials ready!
    const xyzs = getSummonableXyzMonsters(state, aiPlayerId);
    if (xyzs.length > 0) {
      const bestXyz = [...xyzs].sort(
        (a, b) =>
          (getCardDefinition(b.cardId).atk ?? 0) -
          (getCardDefinition(a.cardId).atk ?? 0),
      )[0];
      return {
        type: 'XYZ_SUMMON',
        playerId: aiPlayerId,
        xyzInstanceId: bestXyz.instanceId,
      };
    }

    // 0b3. Pro / Legend AI Link Summon (Accesscode / Borrelsword / Decode / Firewall / Borreload)
    if (isAdvancedAi) {
      const links = getSummonableLinkMonsters(state, aiPlayerId).filter(
        (c) => (getCardDefinition(c.cardId).linkVal ?? 1) >= 2,
      );
      if (links.length > 0) {
        const bestLink = [...links].sort(
          (a, b) =>
            (getCardDefinition(b.cardId).atk ?? 0) -
            (getCardDefinition(a.cardId).atk ?? 0),
        )[0];
        const totalCurAtk = myMonsters.reduce(
          (sum, m) => sum + getEffectiveStats(state, m.instanceId).atk,
          0,
        );
        const linkThreshold =
          difficulty === 'LEGEND' || personality === 'COMBO' ? 0.45 : 0.55;
        if ((getCardDefinition(bestLink.cardId).atk ?? 0) >= totalCurAtk * linkThreshold) {
          return {
            type: 'LINK_SUMMON',
            playerId: aiPlayerId,
            linkInstanceId: bestLink.instanceId,
          };
        }
      }
    }

    // 0b4. AI 3.0 Authentic Pendulum Scale Setup & Mass Pendulum Summon!
    if (isAdvancedAi) {
      const pendReady = getPendulumSummonableCards(state, aiPlayerId);
      if (pendReady.length > 0) {
        return { type: 'PENDULUM_SUMMON', playerId: aiPlayerId };
      }
      const scales = getPendulumScales(state, aiPlayerId);
      if (!scales.left || !scales.right) {
        const pendInHand = hand
          .filter((c) => {
            const d = getCardDefinition(c.cardId);
            return d.frameType === 'pendulum' && d.pendulumScale !== undefined;
          })
          .sort(
            (a, b) =>
              (getCardDefinition(a.cardId).pendulumScale ?? 4) -
              (getCardDefinition(b.cardId).pendulumScale ?? 4),
          );
        const neededScales = (!scales.left ? 1 : 0) + (!scales.right ? 1 : 0);
        if (pendInHand.length >= neededScales && hand.length >= 2) {
          const pickCard = !scales.left
            ? pendInHand[0]
            : pendInHand[pendInHand.length - 1];
          if (pickCard && getCardActions(state, aiPlayerId, pickCard.instanceId).canSetPendulumScale) {
            return {
              type: 'SET_PENDULUM_SCALE',
              playerId: aiPlayerId,
              cardInstanceId: pickCard.instanceId,
            };
          }
        }
      }
    }

    // 0c. Hand Special Summons, Searchers, Hand Traps (proactive), Pendulum Call & Ritual/Fusion Spells!
    for (const specialId of [
      23434538, // Maxx "C"
      213326,   // E - Emergency Call
      27551,    // Tuning
      57160136, // Cynet Mining
      45906428, // Miracle Fusion
      73347079, // Rank-Up-Magic Barian's Force
      53208660, // Pendulum Call
      38517737, // Blue-Eyes Alternative White Dragon
      65367484, // Photon Thrasher
      70095154, // Cyber Dragon
      37630732, // Power Bond
      55761792, // Black Luster Ritual
      41426869, // Black Illusion Ritual
      72302403, // Swords of Revealing Light
      61583217, // Cynet Universe
      73915051, // Scapegoat (Link fodder!)
      10045474, // Infinite Impermanence (from hand if empty field!)
      59438930, // Ghost Ogre (proactive pop on Legend!)
      97268402, // Effect Veiler (proactive halve ATK on Legend!)
    ]) {
      if (
        (specialId === 59438930 || specialId === 97268402) &&
        difficulty !== 'LEGEND'
      ) {
        continue;
      }
      const card = hand.find(
        (c) =>
          c.cardId === specialId &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (card) {
        return {
          type: 'ACTIVATE_CARD',
          playerId: aiPlayerId,
          cardInstanceId: card.instanceId,
        };
      }
    }

    // 0d. Pro & Legend AI Field Monster Ignition Effects (Accesscode, Utopia Lightning, ARK, Dark Rebellion, Castel, Quasar...)
    if (isAdvancedAi) {
      for (const fieldMon of myMonsters) {
        if (
          fieldMon.faceUp &&
          getCardActions(state, aiPlayerId, fieldMon.instanceId).canActivate
        ) {
          return {
            type: 'ACTIVATE_CARD',
            playerId: aiPlayerId,
            cardInstanceId: fieldMon.instanceId,
          };
        }
      }
    }

    // 1. Draw power first (Pot of Greed, Graceful Charity)
    for (const drawId of [55144522, 79571449]) {
      const card = hand.find(
        (c) =>
          c.cardId === drawId &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (card) {
        return {
          type: 'ACTIVATE_CARD',
          playerId: aiPlayerId,
          cardInstanceId: card.instanceId,
        };
      }
    }

    // 2. Backrow removal before committing monsters (Harpie's Feather Duster / Heavy Storm)
    const duster = hand.find(
      (c) =>
        c.cardId === 18144506 &&
        getCardActions(state, aiPlayerId, c.instanceId).canActivate,
    );
    if (duster && oppST.length > 0) {
      return {
        type: 'ACTIVATE_CARD',
        playerId: aiPlayerId,
        cardInstanceId: duster.instanceId,
      };
    }

    const heavy = hand.find(
      (c) =>
        c.cardId === 19613556 &&
        getCardActions(state, aiPlayerId, c.instanceId).canActivate,
    );
    if (heavy && oppST.length > myST.length) {
      return {
        type: 'ACTIVATE_CARD',
        playerId: aiPlayerId,
        cardInstanceId: heavy.instanceId,
      };
    }

    // 3. Raigeki whenever opponent has >= 1 monster
    const raigeki = hand.find(
      (c) =>
        c.cardId === 12580477 &&
        getCardActions(state, aiPlayerId, c.instanceId).canActivate,
    );
    if (raigeki && (difficulty === 'NORMAL' || oppMonsters.length >= 1)) {
      return {
        type: 'ACTIVATE_CARD',
        playerId: aiPlayerId,
        cardInstanceId: raigeki.instanceId,
      };
    }

    // 4. Field Spell (Yami / Mountain / Wasteland / Forest / Umi / Sogen) if none active
    const myField = getCardsInZone(state, aiPlayerId, 'FIELD');
    if (myField.length === 0) {
      const fieldIds = new Set([59197169, 50913601, 23424603, 87430998, 22702055, 86318356]);
      const fieldSpell = hand.find(
        (c) =>
          fieldIds.has(c.cardId) &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (fieldSpell) {
        return {
          type: 'ACTIVATE_CARD',
          playerId: aiPlayerId,
          cardInstanceId: fieldSpell.instanceId,
        };
      }
    }

    // 5. Polymerization if Fusion materials available
    const poly = hand.find(
      (c) =>
        c.cardId === 24094653 &&
        getCardActions(state, aiPlayerId, c.instanceId).canActivate,
    );
    if (poly) {
      return {
        type: 'ACTIVATE_CARD',
        playerId: aiPlayerId,
        cardInstanceId: poly.instanceId,
      };
    }

    // 6. Dark Hole if losing on board
    const myBestAtk = Math.max(
      0,
      ...myMonsters.map((m) => getEffectiveStats(state, m.instanceId).atk),
    );
    const oppBestAtk = Math.max(
      0,
      ...oppMonsters
        .filter((m) => m.faceUp)
        .map((m) => getEffectiveStats(state, m.instanceId).atk),
    );
    if (oppMonsters.length > myMonsters.length && oppBestAtk >= myBestAtk) {
      const darkHole = hand.find(
        (c) =>
          c.cardId === 53129443 &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (darkHole) {
        return {
          type: 'ACTIVATE_CARD',
          playerId: aiPlayerId,
          cardInstanceId: darkHole.instanceId,
        };
      }
    }

    // 7. Utility Normal Spells (Monster Reborn, Fissure, Change of Heart, Burn/Heal, Banner, Stop Defense)
    const utilitySpells = [
      83764718, 66788016, 4031928, 19523799, 46130346, 76103675, 84257639,
      38199696, 11868825, 10012614, 63102017,
    ];
    for (const id of utilitySpells) {
      const spell = hand.find(
        (c) =>
          c.cardId === id &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (spell) {
        return {
          type: 'ACTIVATE_CARD',
          playerId: aiPlayerId,
          cardInstanceId: spell.instanceId,
        };
      }
    }

    // 8. Flip Summon Flip monsters when advantageous
    const flippable = myMonsters.find(
      (m) =>
        !m.faceUp &&
        getCardActions(state, aiPlayerId, m.instanceId).canFlipSummon,
    );
    if (flippable) {
      const def = getCardDefinition(flippable.cardId);
      const isRemovalFlip =
        flippable.cardId === 54652250 ||
        flippable.cardId === 7089711 ||
        flippable.cardId === 93920745;
      if (!isRemovalFlip || oppMonsters.length > 0 || (def.atk ?? 0) >= 1400) {
        return {
          type: 'FLIP_SUMMON',
          playerId: aiPlayerId,
          cardInstanceId: flippable.instanceId,
        };
      }
    }

    // 9. Normal / Tribute Summon
    if (!state.players[aiPlayerId].normalSummonUsed) {
      const summonableHand = hand.filter(
        (c) => getCardActions(state, aiPlayerId, c.instanceId).canNormalSummon,
      );

      if (summonableHand.length > 0) {
        const tributeCandidates = summonableHand
          .filter((c) => getTributeRequirement(c.cardId) > 0)
          .sort(
            (a, b) =>
              (getCardDefinition(b.cardId).atk ?? 0) -
              (getCardDefinition(a.cardId).atk ?? 0),
          );

        if (tributeCandidates.length > 0) {
          const bestTrib = tributeCandidates[0];
          const bestTribAtk = getCardDefinition(bestTrib.cardId).atk ?? 0;
          if (bestTribAtk > myBestAtk || bestTrib.cardId === 77585513) {
            return {
              type: 'NORMAL_SUMMON',
              playerId: aiPlayerId,
              cardInstanceId: bestTrib.instanceId,
              position: 'ATK',
              faceUp: true,
            };
          }
        }

        const lv4 = summonableHand.filter(
          (c) => getTributeRequirement(c.cardId) === 0,
        );
        if (lv4.length > 0) {
          const sortedByAtk = [...lv4].sort(
            (a, b) =>
              (getCardDefinition(b.cardId).atk ?? 0) -
              (getCardDefinition(a.cardId).atk ?? 0),
          );
          const strongest = sortedByAtk[0];
          const strongestDef = getCardDefinition(strongest.cardId);
          const isFlip = strongestDef.subtypes?.includes('Flip');
          const strongDefWall =
            (strongestDef.def ?? 0) >= 1800 && (strongestDef.atk ?? 0) <= 1300;

          if (
            isFlip ||
            (strongDefWall && (oppBestAtk >= (strongestDef.atk ?? 0) || state.turnNumber === 1))
          ) {
            return {
              type: 'NORMAL_SUMMON',
              playerId: aiPlayerId,
              cardInstanceId: strongest.instanceId,
              position: 'DEF',
              faceUp: false,
            };
          }

          return {
            type: 'NORMAL_SUMMON',
            playerId: aiPlayerId,
            cardInstanceId: strongest.instanceId,
            position: 'ATK',
            faceUp: true,
          };
        }
      }
    }

    // 10. Equip Spells onto own face-up monster
    if (myMonsters.some((m) => m.faceUp)) {
      const equipIds = new Set([40619825, 91595718, 65169794, 99597615]);
      const equip = hand.find(
        (c) =>
          equipIds.has(c.cardId) &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (equip) {
        const validOwnTarget = myMonsters.some((m) => {
          if (!m.faceUp) return false;
          if (equip.cardId === 91595718) {
            return getCardDefinition(m.cardId).race === 'Spellcaster';
          }
          return true;
        });
        if (validOwnTarget) {
          return {
            type: 'ACTIVATE_CARD',
            playerId: aiPlayerId,
            cardInstanceId: equip.instanceId,
          };
        }
      }
    }

    // 11. Activate Set Call of the Haunted
    const callSet = setST.find(
      (c) =>
        c.cardId === 97077563 &&
        getCardActions(state, aiPlayerId, c.instanceId).canActivate,
    );
    if (callSet) {
      return {
        type: 'ACTIVATE_CARD',
        playerId: aiPlayerId,
        cardInstanceId: callSet.instanceId,
      };
    }

    // 12. Set Traps & Quick-Play Spells (up to 3 in Pro mode, 2 in Normal)
    const maxSet = difficulty === 'PRO' ? 3 : 2;
    if (setST.length < maxSet) {
      const settable = hand.find((c) => {
        const def = getCardDefinition(c.cardId);
        return (
          (def.cardType === 'TRAP' || def.spellType === 'Quick-Play') &&
          getCardActions(state, aiPlayerId, c.instanceId).canSetSpellTrap
        );
      });
      if (settable) {
        return {
          type: 'SET_SPELL_TRAP',
          playerId: aiPlayerId,
          cardInstanceId: settable.instanceId,
        };
      }
    }

    // 13. Enter Battle Phase if we have an attacker
    const canEnterBattle =
      !(state.turnNumber === 1 && !state.format.firstTurnCanAttack) &&
      myMonsters.some((m) => m.faceUp && m.position === 'ATK' && !m.hasAttacked);

    return {
      type: 'CHANGE_PHASE',
      playerId: aiPlayerId,
      nextPhase: canEnterBattle ? 'BATTLE' : 'END',
    };
  }

  // =========================================================================
  // BATTLE PHASE
  // =========================================================================
  if (state.phase === 'BATTLE') {
    const attackers = myMonsters
      .filter((m) => m.faceUp && m.position === 'ATK' && !m.hasAttacked)
      .sort(
        (a, b) =>
          getEffectiveStats(state, b.instanceId).atk -
          getEffectiveStats(state, a.instanceId).atk,
      );

    for (const attacker of attackers) {
      const atk = getEffectiveStats(state, attacker.instanceId).atk;

      if (oppMonsters.length === 0) {
        return {
          type: 'DECLARE_ATTACK',
          playerId: aiPlayerId,
          attackerId: attacker.instanceId,
          targetId: null,
        };
      }

      // Attack beatable face-up monster (prioritize highest ATK threat)
      const beatableFaceUp = oppMonsters
        .filter((d) => {
          if (!d.faceUp) return false;
          const stats = getEffectiveStats(state, d.instanceId);
          return d.position === 'ATK' ? atk > stats.atk : atk > stats.def;
        })
        .sort((a, b) => {
          const sa = getEffectiveStats(state, a.instanceId);
          const sb = getEffectiveStats(state, b.instanceId);
          return (
            (b.position === 'ATK' ? sb.atk : sb.def) -
            (a.position === 'ATK' ? sa.atk : sa.def)
          );
        });

      if (beatableFaceUp.length > 0) {
        return {
          type: 'DECLARE_ATTACK',
          playerId: aiPlayerId,
          attackerId: attacker.instanceId,
          targetId: beatableFaceUp[0].instanceId,
        };
      }

      // Attack face-down monster if our ATK >= 1500
      const faceDown = oppMonsters.find((d) => !d.faceUp);
      if (faceDown && atk >= 1500) {
        return {
          type: 'DECLARE_ATTACK',
          playerId: aiPlayerId,
          attackerId: attacker.instanceId,
          targetId: faceDown.instanceId,
        };
      }
    }

    // Pro AI uses Main Phase 2 in Classic format to defend weak monsters
    if (difficulty === 'PRO' && state.format.hasMainPhase2) {
      return {
        type: 'CHANGE_PHASE',
        playerId: aiPlayerId,
        nextPhase: 'MAIN2',
      };
    }

    return {
      type: 'CHANGE_PHASE',
      playerId: aiPlayerId,
      nextPhase: 'END',
    };
  }

  // =========================================================================
  // MAIN PHASE 2 (PRO & LEGEND AI defensive adjustments)
  // =========================================================================
  if (state.phase === 'MAIN2' && isAdvancedAi && personality !== 'BEATDOWN') {
    const oppBestAtk = Math.max(
      0,
      ...oppMonsters
        .filter((m) => m.faceUp)
        .map((m) => getEffectiveStats(state, m.instanceId).atk),
    );
    const vulnerable = myMonsters.find((m) => {
      if (!m.faceUp || m.position !== 'ATK') return false;
      const stats = getEffectiveStats(state, m.instanceId);
      return (
        stats.def > stats.atk &&
        oppBestAtk > stats.atk &&
        getCardActions(state, aiPlayerId, m.instanceId).canChangePosition
      );
    });
    if (vulnerable) {
      return {
        type: 'CHANGE_POSITION',
        playerId: aiPlayerId,
        cardInstanceId: vulnerable.instanceId,
      };
    }
  }

  return {
    type: 'CHANGE_PHASE',
    playerId: aiPlayerId,
    nextPhase: 'END',
  };
}

function choosePromptAction(
  state: GameState,
  aiPlayerId: PlayerId,
  difficulty: AiDifficulty,
): GameAction {
  const prompt = state.pendingPrompt!;
  const opp = getOpponent(aiPlayerId);

  if (prompt.kind === 'CHAIN_RESPONSE') {
    const options = prompt.chainOptions ?? [];
    const priorityOrder = [
      14558127, // Ash Blossom & Joyous Spring (Hand Trap!)
      3819470,  // Seven Tools
      77414722, // Magic Jammer
      41420027, // Solemn Judgment
      19665973, // Battle Fader (Hand Trap!)
      84013237, // Number 39: Utopia (Detach to negate attack!)
      40640057, // Kuriboh (Hand Trap!)
      10045474, // Infinite Impermanence
      97268402, // Effect Veiler
      59438930, // Ghost Ogre
      62279055, // Magic Cylinder
      44095762, // Mirror Force
      56120475, // Sakuretsu Armor
      29401950, // Bottomless Trap Hole
      4206964,  // Trap Hole
      53582587, // Torrential Tribute
      12607053, // Waboku
      83555666, // Ring of Destruction
      5318639,  // MST
      60082869, // Dust Tornado
      70046172, // Rush Recklessly
      55713623, // Shrink
    ];

    for (const cardId of priorityOrder) {
      const idx = options.findIndex((o) => o.cardId === cardId);
      if (idx === -1) continue;

      if (cardId === 5318639) {
        const oppST = [
          ...getCardsInZone(state, opp, 'SPELL_TRAP'),
          ...getCardsInZone(state, opp, 'FIELD'),
        ];
        if (oppST.length === 0) continue;
      }

      if (cardId === 53582587 && (difficulty === 'PRO' || difficulty === 'LEGEND')) {
        // Only Torrential Tribute if opponent has strictly more monsters
        const myCount = getCardsInZone(state, aiPlayerId, 'MONSTER').length;
        const oppCount = getCardsInZone(state, opp, 'MONSTER').length;
        if (myCount >= oppCount) continue;
      }

      if (cardId === 41420027 && state.players[aiPlayerId].lp <= 1200) {
        continue;
      }

      return {
        type: 'SUBMIT_CHOICE',
        playerId: aiPlayerId,
        promptId: prompt.id,
        chainOptionIndex: idx,
      };
    }

    return {
      type: 'SUBMIT_CHOICE',
      playerId: aiPlayerId,
      promptId: prompt.id,
      chainOptionIndex: null,
    };
  }

  const valid = prompt.validCardIds ?? [];
  const count = prompt.min ?? 1;
  const ctx = prompt.context;

  if (ctx.type === 'PENDULUM_SUMMON_SELECT') {
    const maxPick = prompt.max ?? valid.length;
    const sorted = [...valid].sort((a, b) => {
      const da = getCardDefinition(state.cards[a].cardId);
      const db = getCardDefinition(state.cards[b].cardId);
      return (db.atk ?? 0) - (da.atk ?? 0);
    });
    return {
      type: 'SUBMIT_CHOICE',
      playerId: aiPlayerId,
      promptId: prompt.id,
      selectedCardIds: sorted.slice(0, maxPick),
    };
  }

  if (
    ctx.type === 'TRIBUTE_SUMMON' ||
    ctx.type === 'ACTIVATION_COST' ||
    ctx.type === 'GRACEFUL_DISCARD'
  ) {
    const sorted = [...valid].sort((a, b) => {
      const da = getCardDefinition(state.cards[a].cardId);
      const db = getCardDefinition(state.cards[b].cardId);
      return (da.atk ?? 500) - (db.atk ?? 500);
    });
    return {
      type: 'SUBMIT_CHOICE',
      playerId: aiPlayerId,
      promptId: prompt.id,
      selectedCardIds: sorted.slice(0, count),
    };
  }

  if (ctx.type === 'ACTIVATION_TARGET') {
    const effectId = ctx.effectId;
    const isBuff =
      effectId === 'axe_of_despair' ||
      effectId === 'book_of_secret_arts' ||
      effectId === 'equip_65169794' ||
      effectId === 'equip_99597615' ||
      effectId === 'reinforcements' ||
      effectId === 'rush_recklessly';
    const isRevive =
      effectId === 'monster_reborn' ||
      effectId === 'call_of_the_haunted' ||
      effectId === 'magician_of_faith_flip' ||
      effectId === 'mask_of_darkness_flip';

    const preferred = valid.filter((id) => {
      const c = state.cards[id];
      if (isBuff) return c.controllerId === aiPlayerId;
      if (isRevive) return true;
      return c.controllerId !== aiPlayerId;
    });

    const pool = preferred.length >= count ? preferred : valid;
    const sorted = [...pool].sort((a, b) => {
      const sa = getEffectiveStats(state, a).atk;
      const sb = getEffectiveStats(state, b).atk;
      return sb - sa;
    });

    return {
      type: 'SUBMIT_CHOICE',
      playerId: aiPlayerId,
      promptId: prompt.id,
      selectedCardIds: sorted.slice(0, count),
    };
  }

  const sorted = [...valid].sort((a, b) => {
    const da = getCardDefinition(state.cards[a].cardId);
    const db = getCardDefinition(state.cards[b].cardId);
    return (db.atk ?? 0) - (da.atk ?? 0);
  });

  return {
    type: 'SUBMIT_CHOICE',
    playerId: aiPlayerId,
    promptId: prompt.id,
    selectedCardIds: sorted.slice(0, count),
  };
}
