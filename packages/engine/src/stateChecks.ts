import { getCardDefinition } from '@yugioh/shared';
import { getFreeSlot, getOpponent } from './queries.js';
import type {
  BattlePosition,
  GameEvent,
  GameState,
  PlayerId,
  ZoneType,
} from './types.js';

export function nextId(state: GameState, prefix: string): string {
  state.nextSeq += 1;
  return `${prefix}_${state.nextSeq}`;
}

export function sendToGY(
  state: GameState,
  instanceId: string,
  events: GameEvent[],
  destroyedReason?: 'BATTLE' | 'EFFECT' | 'STATE_BASED',
): void {
  const card = state.cards[instanceId];
  if (!card || card.zone === 'GY') return;

  const fromZone: ZoneType = card.zone;
  const ownerId = card.ownerId;

  // Remove from deckOrder if coming from deck
  if (fromZone === 'DECK') {
    state.deckOrder[ownerId] = state.deckOrder[ownerId].filter(
      (id) => id !== instanceId,
    );
  }

  // If Extra Deck monster leaves field, it goes to GY (for Fusion)
  card.zone = 'GY';
  card.controllerId = ownerId;
  card.slotIndex = undefined;
  card.position = undefined;
  card.faceUp = true;
  card.hasAttacked = false;
  card.hasChangedPosition = false;
  card.equippedToId = undefined;
  card.returnControlAtEndPhase = false;
  card.destroyedInBattle = false;

  if (!state.gyOrder[ownerId].includes(instanceId)) {
    state.gyOrder[ownerId].push(instanceId);
  }

  if (destroyedReason) {
    events.push({
      type: 'CARD_DESTROYED',
      cardInstanceId: instanceId,
      cardId: card.cardId,
      reason: destroyedReason,
    });
  }
  events.push({
    type: 'CARD_SENT_TO_GY',
    cardInstanceId: instanceId,
    cardId: card.cardId,
    fromZone,
  });

  // Trigger Sangan if sent from the field (MONSTER zone) to GY
  if (card.cardId === 26202165 && fromZone === 'MONSTER') {
    const validSearch = state.deckOrder[ownerId].filter((id) => {
      const def = getCardDefinition(state.cards[id].cardId);
      return def.cardType === 'MONSTER' && (def.atk ?? 9999) <= 1500;
    });
    if (validSearch.length > 0) {
      state.pendingTriggers.push({
        cardInstanceId: instanceId,
        effectId: 'sangan_search',
        playerId: ownerId,
        triggerEvent: {
          type: 'CARD_SENT_TO_GY',
          cardInstanceId: instanceId,
          cardId: card.cardId,
          fromZone,
        },
      });
    }
  }
}

export function returnToHand(
  state: GameState,
  instanceId: string,
  events: GameEvent[],
): void {
  const card = state.cards[instanceId];
  if (!card) return;

  const def = getCardDefinition(card.cardId);
  const ownerId = card.ownerId;

  if (card.zone === 'GY') {
    state.gyOrder[ownerId] = state.gyOrder[ownerId].filter(
      (id) => id !== instanceId,
    );
  }

  // Fusion / Extra Deck monsters return to Extra Deck instead of Hand
  if (def.frameType === 'fusion' || def.subtypes?.includes('Fusion')) {
    card.zone = 'EXTRA';
  } else {
    card.zone = 'HAND';
  }

  card.controllerId = ownerId;
  card.slotIndex = undefined;
  card.position = undefined;
  card.faceUp = true;
  card.equippedToId = undefined;
  card.linkedTargetId = undefined;
  card.returnControlAtEndPhase = false;
  card.hasAttacked = false;
  card.hasChangedPosition = false;

  events.push({
    type: 'CARD_RETURNED_TO_HAND',
    cardInstanceId: instanceId,
    cardId: card.cardId,
  });
}

export function drawCards(
  state: GameState,
  playerId: PlayerId,
  count: number,
  events: GameEvent[],
): string[] {
  const drawn: string[] = [];
  for (let i = 0; i < count; i++) {
    if (state.winnerId) break;
    const topId = state.deckOrder[playerId].shift();
    if (!topId) {
      const winner = getOpponent(playerId);
      state.winnerId = winner;
      state.winReason = `${state.players[playerId].name} je ostao bez karata u špilu (Deck-out)!`;
      events.push({
        type: 'GAME_OVER',
        winnerId: winner,
        reason: state.winReason,
      });
      break;
    }
    const card = state.cards[topId];
    card.zone = 'HAND';
    card.controllerId = playerId;
    card.faceUp = true;
    drawn.push(topId);
    events.push({
      type: 'CARD_DRAWN',
      playerId,
      cardInstanceId: topId,
      cardId: card.cardId,
    });
  }
  return drawn;
}

export function changeLP(
  state: GameState,
  playerId: PlayerId,
  delta: number,
  reason: 'BATTLE' | 'EFFECT' | 'COST',
  events: GameEvent[],
): void {
  const player = state.players[playerId];
  player.lp = Math.max(0, player.lp + delta);
  events.push({
    type: 'LP_CHANGED',
    playerId,
    delta,
    newLp: player.lp,
    reason,
  });
}

export function specialSummon(
  state: GameState,
  playerId: PlayerId,
  instanceId: string,
  position: BattlePosition,
  summonType: 'SPECIAL' | 'FUSION',
  events: GameEvent[],
): boolean {
  const slot = getFreeSlot(state, playerId, 'MONSTER');
  if (slot === null) return false;
  const card = state.cards[instanceId];
  if (!card) return false;

  if (card.zone === 'GY') {
    state.gyOrder[card.ownerId] = state.gyOrder[card.ownerId].filter(
      (id) => id !== instanceId,
    );
  } else if (card.zone === 'DECK') {
    state.deckOrder[card.ownerId] = state.deckOrder[card.ownerId].filter(
      (id) => id !== instanceId,
    );
  }

  card.zone = 'MONSTER';
  card.controllerId = playerId;
  card.slotIndex = slot;
  card.position = position;
  card.faceUp = true;
  card.turnPlaced = state.turnNumber;
  card.turnSummoned = state.turnNumber;
  card.hasAttacked = false;
  card.hasChangedPosition = false;
  card.destroyedInBattle = false;

  events.push({
    type: 'MONSTER_SUMMONED',
    playerId,
    cardInstanceId: instanceId,
    cardId: card.cardId,
    summonType,
    position,
  });
  return true;
}

export function takeControl(
  state: GameState,
  newControllerId: PlayerId,
  instanceId: string,
  untilEndPhase: boolean,
  events: GameEvent[],
): boolean {
  const card = state.cards[instanceId];
  if (!card || card.zone !== 'MONSTER') return false;
  if (card.controllerId === newControllerId) return true;

  const slot = getFreeSlot(state, newControllerId, 'MONSTER');
  if (slot === null) return false;

  card.controllerId = newControllerId;
  card.slotIndex = slot;
  card.returnControlAtEndPhase = untilEndPhase;

  events.push({
    type: 'CONTROL_CHANGED',
    cardInstanceId: instanceId,
    cardId: card.cardId,
    newControllerId,
  });
  return true;
}

/**
 * Automatic State-Based Checks loop — executed after every operation:
 * 1. Destroy Equip Spells whose target left the Monster Zone or flipped face-down.
 * 2. Synchronize Call of the Haunted <-> summoned monster destruction link.
 * 3. Clean up WHILE_SOURCE_ON_FIELD modifiers whose source left the field.
 * 4. Immediate 0 LP victory check.
 */
export function runStateBasedChecks(
  state: GameState,
  events: GameEvent[],
): void {
  let changed = true;
  let guard = 0;

  while (changed && guard < 20) {
    changed = false;
    guard += 1;

    // 1. Equip Spells integrity
    for (const card of Object.values(state.cards)) {
      if (card.zone === 'SPELL_TRAP' && card.faceUp && card.equippedToId) {
        const target = state.cards[card.equippedToId];
        const invalidTarget =
          !target || target.zone !== 'MONSTER' || !target.faceUp;
        if (invalidTarget) {
          sendToGY(state, card.instanceId, events, 'STATE_BASED');
          changed = true;
        }
      }
    }

    // 2. Call of the Haunted (97077563) link integrity
    for (const card of Object.values(state.cards)) {
      if (card.cardId === 97077563 && card.linkedTargetId) {
        const target = state.cards[card.linkedTargetId];
        if (card.zone === 'SPELL_TRAP' && card.faceUp) {
          // If the revived monster left the Monster Zone -> destroy Call of the Haunted
          if (!target || target.zone !== 'MONSTER') {
            card.linkedTargetId = undefined;
            sendToGY(state, card.instanceId, events, 'STATE_BASED');
            changed = true;
          }
        } else {
          // Call of the Haunted left the field -> destroy the linked monster
          const targetId = card.linkedTargetId;
          card.linkedTargetId = undefined;
          if (target && target.zone === 'MONSTER') {
            sendToGY(state, targetId, events, 'STATE_BASED');
            changed = true;
          }
        }
      }
    }

    // 3. Remove orphaned WHILE_SOURCE_ON_FIELD modifiers
    const prevModCount = state.continuousModifiers.length;
    state.continuousModifiers = state.continuousModifiers.filter((mod) => {
      if (mod.expiresAt !== 'WHILE_SOURCE_ON_FIELD' || !mod.sourceInstanceId) {
        return true;
      }
      const src = state.cards[mod.sourceInstanceId];
      return (
        !!src &&
        (src.zone === 'MONSTER' ||
          src.zone === 'SPELL_TRAP' ||
          src.zone === 'FIELD') &&
        src.faceUp
      );
    });
    if (state.continuousModifiers.length !== prevModCount) {
      changed = true;
    }

    // 4. Immediate 0 LP victory check
    if (!state.winnerId) {
      const p1Dead = state.players.P1.lp <= 0;
      const p2Dead = state.players.P2.lp <= 0;
      if (p1Dead || p2Dead) {
        const winner: PlayerId = p1Dead && !p2Dead ? 'P2' : !p1Dead && p2Dead ? 'P1' : getOpponent(state.activePlayerId);
        const loser = getOpponent(winner);
        state.winnerId = winner;
        state.winReason = `${state.players[loser].name} je spao na 0 LP!`;
        events.push({
          type: 'GAME_OVER',
          winnerId: winner,
          reason: state.winReason,
        });
      }
    }
  }
}

/**
 * End Phase cleanup:
 * - Clears all END_OF_TURN stat modifiers (e.g. Shrink, Reinforcements)
 * - Returns temporarily controlled monsters (e.g. Change of Heart) to their owner
 *   (or destroys them if the owner has no open Monster Zone)
 * - Runs state-based checks
 */
export function runEndPhaseCleanup(
  state: GameState,
  events: GameEvent[],
): void {
  // 1. Remove temporary modifiers
  state.continuousModifiers = state.continuousModifiers.filter(
    (m) => m.expiresAt !== 'END_OF_TURN',
  );

  // 2. Return temporarily controlled monsters
  for (const card of Object.values(state.cards)) {
    if (card.zone === 'MONSTER' && card.returnControlAtEndPhase) {
      card.returnControlAtEndPhase = false;
      if (card.controllerId !== card.ownerId) {
        const ownerSlot = getFreeSlot(state, card.ownerId, 'MONSTER');
        if (ownerSlot !== null) {
          card.controllerId = card.ownerId;
          card.slotIndex = ownerSlot;
          events.push({
            type: 'CONTROL_CHANGED',
            cardInstanceId: card.instanceId,
            cardId: card.cardId,
            newControllerId: card.ownerId,
          });
        } else {
          // Authentic rule: if owner has no free Monster Zone, monster is destroyed
          sendToGY(state, card.instanceId, events, 'STATE_BASED');
        }
      }
    }
  }

  // 3. Reset per-turn flags
  for (const card of Object.values(state.cards)) {
    card.hasAttacked = false;
    card.hasChangedPosition = false;
  }

  runStateBasedChecks(state, events);
}
