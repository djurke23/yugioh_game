import { getCardDefinition } from '@yugioh/shared';
import { getCardActions } from '../engine.js';
import {
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
  getTributeRequirement,
} from '../queries.js';
import type { GameAction, GameState, PlayerId } from '../types.js';

/**
 * Basic heuristic AI for Phase 1 (Kaiba / Yugi duel opponent).
 * Handles all PendingPrompts, Main Phase plays, Tribute Summons, Spells/Traps, and Battle Phase.
 */
export function chooseAiAction(
  state: GameState,
  aiPlayerId: PlayerId,
): GameAction | null {
  if (state.winnerId) return null;

  // 1. Handle active PendingPrompt for AI
  if (state.pendingPrompt) {
    if (state.pendingPrompt.playerId !== aiPlayerId) return null;
    return choosePromptAction(state, aiPlayerId);
  }

  if (state.activePlayerId !== aiPlayerId) return null;

  const opp = getOpponent(aiPlayerId);
  const myMonsters = getCardsInZone(state, aiPlayerId, 'MONSTER');
  const oppMonsters = getCardsInZone(state, opp, 'MONSTER');
  const hand = getCardsInZone(state, aiPlayerId, 'HAND');
  const setST = getCardsInZone(state, aiPlayerId, 'SPELL_TRAP').filter(
    (c) => !c.faceUp,
  );

  // 2. Main Phase 1 Logic
  if (state.phase === 'MAIN1') {
    // 2a. Always play Pot of Greed first
    const pot = hand.find(
      (c) =>
        c.cardId === 55144522 &&
        getCardActions(state, aiPlayerId, c.instanceId).canActivate,
    );
    if (pot) {
      return { type: 'ACTIVATE_CARD', playerId: aiPlayerId, cardInstanceId: pot.instanceId };
    }

    // 2b. Play Field Spell (Yami / Mountain) if none active
    const myField = getCardsInZone(state, aiPlayerId, 'FIELD');
    if (myField.length === 0) {
      const fieldSpell = hand.find(
        (c) =>
          (c.cardId === 59197169 || c.cardId === 50913601) &&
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

    // 2c. Polymerization if we can Fusion Summon!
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

    // 2d. Dark Hole if opponent has strictly stronger board and we have <= 1 monster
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
    if (oppMonsters.length > myMonsters.length && oppBestAtk > myBestAtk) {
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

    // 2e. Fissure / Change of Heart / Monster Reborn / Burn / Heal / Banner
    const usefulNormalSpells = [83764718, 66788016, 4031928, 19523799, 84257639, 10012614];
    for (const id of usefulNormalSpells) {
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

    // 2f. Flip Summon Man-Eater Bug / Hane-Hane if opponent controls a monster
    if (oppMonsters.length > 0) {
      const flippable = myMonsters.find(
        (m) =>
          !m.faceUp &&
          getCardActions(state, aiPlayerId, m.instanceId).canFlipSummon,
      );
      if (flippable) {
        return {
          type: 'FLIP_SUMMON',
          playerId: aiPlayerId,
          cardInstanceId: flippable.instanceId,
        };
      }
    }

    // 2g. Normal / Tribute Summon best monster from hand
    if (!state.players[aiPlayerId].normalSummonUsed) {
      const summonableHand = hand.filter((c) => {
        const acts = getCardActions(state, aiPlayerId, c.instanceId);
        return acts.canNormalSummon;
      });

      if (summonableHand.length > 0) {
        // Check Tribute Summon if strictly stronger than current weakest tributes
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
          if (bestTribAtk > myBestAtk) {
            return {
              type: 'NORMAL_SUMMON',
              playerId: aiPlayerId,
              cardInstanceId: bestTrib.instanceId,
              position: 'ATK',
              faceUp: true,
            };
          }
        }

        // Otherwise Level 1-4 monster
        const lv4 = summonableHand.filter(
          (c) => getTributeRequirement(c.cardId) === 0,
        );
        if (lv4.length > 0) {
          // Prefer Flip monsters set if opponent has strong monster, else highest ATK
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

          if (isFlip || (strongDefWall && oppBestAtk >= (strongestDef.atk ?? 0))) {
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

    // 2h. Equip Axe of Despair / Book of Secret Arts onto AI's own face-up monster
    if (myMonsters.some((m) => m.faceUp)) {
      const equip = hand.find(
        (c) =>
          (c.cardId === 40619825 || c.cardId === 91595718) &&
          getCardActions(state, aiPlayerId, c.instanceId).canActivate,
      );
      if (equip) {
        // Make sure there is an own valid target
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

    // 2i. Activate Call of the Haunted if set and we have a monster in GY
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

    // 2j. Set Traps & Quick-Play Spells (up to 2 set cards to keep space)
    if (setST.length < 2) {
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

    // 2k. Transition to BATTLE if we have an attacker and can attack this turn
    const canEnterBattle =
      !(state.turnNumber === 1 && !state.format.firstTurnCanAttack) &&
      myMonsters.some((m) => m.faceUp && m.position === 'ATK' && !m.hasAttacked);

    return {
      type: 'CHANGE_PHASE',
      playerId: aiPlayerId,
      nextPhase: canEnterBattle ? 'BATTLE' : 'END',
    };
  }

  // 3. Battle Phase Logic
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

      // Find best beatable face-up monster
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

      // Attack face-down monster if our ATK >= 1600
      const faceDown = oppMonsters.find((d) => !d.faceUp);
      if (faceDown && atk >= 1600) {
        return {
          type: 'DECLARE_ATTACK',
          playerId: aiPlayerId,
          attackerId: attacker.instanceId,
          targetId: faceDown.instanceId,
        };
      }
    }

    return {
      type: 'CHANGE_PHASE',
      playerId: aiPlayerId,
      nextPhase: 'END',
    };
  }

  // Fallback: end turn
  return {
    type: 'CHANGE_PHASE',
    playerId: aiPlayerId,
    nextPhase: 'END',
  };
}

function choosePromptAction(
  state: GameState,
  aiPlayerId: PlayerId,
): GameAction {
  const prompt = state.pendingPrompt!;
  const opp = getOpponent(aiPlayerId);

  if (prompt.kind === 'CHAIN_RESPONSE') {
    const options = prompt.chainOptions ?? [];
    // Prioritize Counter Traps (Seven Tools / Magic Jammer), Mirror Force, Sakuretsu, Trap Hole
    const priorityOrder = [3819470, 77414722, 44095762, 56120475, 4206964, 5318639, 55713623];
    for (const cardId of priorityOrder) {
      const idx = options.findIndex((o) => o.cardId === cardId);
      if (idx !== -1) {
        // Don't MST own cards unless opponent has S/T
        if (cardId === 5318639) {
          const oppST = [
            ...getCardsInZone(state, opp, 'SPELL_TRAP'),
            ...getCardsInZone(state, opp, 'FIELD'),
          ];
          if (oppST.length === 0) continue;
        }
        return {
          type: 'SUBMIT_CHOICE',
          playerId: aiPlayerId,
          promptId: prompt.id,
          chainOptionIndex: idx,
        };
      }
    }
    return {
      type: 'SUBMIT_CHOICE',
      playerId: aiPlayerId,
      promptId: prompt.id,
      chainOptionIndex: null,
    };
  }

  // SELECT_CARDS prompts
  const valid = prompt.validCardIds ?? [];
  const count = prompt.min ?? 1;
  const ctx = prompt.context;

  if (ctx.type === 'TRIBUTE_SUMMON' || ctx.type === 'ACTIVATION_COST') {
    // Pick lowest ATK / value own cards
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
      effectId === 'reinforcements';
    const isRevive =
      effectId === 'monster_reborn' || effectId === 'call_of_the_haunted';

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

  // Default: highest ATK valid card(s)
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
