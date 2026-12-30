import type { CardInstance, GameState, PlayerId } from './types.js';

export interface ProjectedCardInstance extends Omit<CardInstance, 'cardId'> {
  cardId: number | null;
  hidden: boolean;
}

export interface ProjectedGameState extends Omit<GameState, 'cards'> {
  viewerId: PlayerId;
  cards: Record<string, ProjectedCardInstance>;
}

/**
 * Anti-cheat state sanitizer (ready for Phase 4 WebSocket multiplayer,
 * and used in UI to mask opponent hidden zones).
 * Hides:
 * - All DECK cards (both players — nobody knows deck order!)
 * - Opponent's HAND cards
 * - Opponent's face-down MONSTER / SPELL_TRAP / FIELD cards
 */
export function projectStateForPlayer(
  state: GameState,
  viewerId: PlayerId,
): ProjectedGameState {
  const projectedCards: Record<string, ProjectedCardInstance> = {};

  for (const [id, card] of Object.entries(state.cards)) {
    const isHiddenDeck = card.zone === 'DECK';
    const isHiddenOppHand = card.zone === 'HAND' && card.controllerId !== viewerId;
    const isHiddenOppField =
      (card.zone === 'MONSTER' ||
        card.zone === 'SPELL_TRAP' ||
        card.zone === 'FIELD') &&
      !card.faceUp &&
      card.controllerId !== viewerId;

    const hidden = isHiddenDeck || isHiddenOppHand || isHiddenOppField;

    projectedCards[id] = {
      ...card,
      cardId: hidden ? null : card.cardId,
      hidden,
    };
  }

  return {
    ...state,
    viewerId,
    cards: projectedCards,
  };
}
