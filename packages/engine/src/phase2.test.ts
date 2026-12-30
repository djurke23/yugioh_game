import { describe, expect, it } from 'vitest';
import {
  DM_CARDS_LIST,
  validateDeck,
  YUGI_STARTER_CLASSIC,
  KAIBA_STARTER_SPEED,
} from '@yugioh/shared';
import {
  createGame,
  dispatchAction,
  getCardsInZone,
  getEffectiveStats,
  getRegisteredCardIds,
  type GameAction,
  type GameState,
} from './index.js';

function apply(state: GameState, action: GameAction) {
  const res = dispatchAction(state, action);
  if (res.error) {
    throw new Error(`Unexpected action error (${action.type}): ${res.error}`);
  }
  return res;
}

const FILLER = [91152256, 91152256, 91152256, 91152256, 91152256, 91152256];

function makeTestGame(p1Deck: number[], p2Deck: number[]) {
  return createGame({
    formatId: 'CLASSIC_DM',
    seed: 123,
    skipShuffle: true,
    p1: { name: 'Yugi', mainDeck: p1Deck, extraDeck: [] },
    p2: { name: 'Kaiba', mainDeck: p2Deck, extraDeck: [] },
  }).state;
}

describe('Phase 2: YGOPRODeck Catalog, Deck Validation & Expanded Effects', () => {
  it('loads 175+ verified DM+GX cards and registers 50+ modular effects', () => {
    expect(DM_CARDS_LIST.length).toBeGreaterThanOrEqual(175);
    expect(getRegisteredCardIds().length).toBeGreaterThanOrEqual(50);
  });

  it('validates Classic (40-60) and Speed Duel (20-30) decks & enforces max 3 copies', () => {
    const validClassic = validateDeck(
      YUGI_STARTER_CLASSIC.mainDeck,
      YUGI_STARTER_CLASSIC.extraDeck,
      'CLASSIC_DM',
    );
    expect(validClassic.valid).toBe(true);

    const validSpeed = validateDeck(
      KAIBA_STARTER_SPEED.mainDeck,
      KAIBA_STARTER_SPEED.extraDeck,
      'SPEED_DUEL',
    );
    expect(validSpeed.valid).toBe(true);

    // 4 copies of Dark Magician should fail
    const tooManyCopies = validateDeck(
      [46986414, 46986414, 46986414, 46986414, ...Array(16).fill(91152256)],
      [],
      'SPEED_DUEL',
    );
    expect(tooManyCopies.valid).toBe(false);
    expect(tooManyCopies.errors.some((e) => e.includes('Dark Magician'))).toBe(true);

    // Fusion in Main Deck should fail
    const fusionInMain = validateDeck(
      [66889139, ...Array(19).fill(91152256)],
      [],
      'SPEED_DUEL',
    );
    expect(fusionInMain.valid).toBe(false);
  });

  it('resolves Magic Cylinder (negates attack & reflects attacker ATK)', () => {
    // P1: Magic Cylinder (62279055)
    // P2: Vorse Raider (14898066, 1900 ATK)
    let state = makeTestGame([62279055, ...FILLER], [14898066, ...FILLER]);
    const cyl = getCardsInZone(state, 'P1', 'HAND')[0];
    const vorse = getCardsInZone(state, 'P2', 'HAND')[0];

    state = apply(state, {
      type: 'SET_SPELL_TRAP',
      playerId: 'P1',
      cardInstanceId: cyl.instanceId,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P2',
      cardInstanceId: vorse.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'BATTLE' }).state;
    state = apply(state, {
      type: 'DECLARE_ATTACK',
      playerId: 'P2',
      attackerId: vorse.instanceId,
      targetId: null,
    }).state;

    expect(state.pendingPrompt?.playerId).toBe('P1');
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      chainOptionIndex: 0,
    }).state;

    // P1 took 0 damage, P2 took 1900 reflected damage!
    expect(state.players.P1.lp).toBe(8000);
    expect(state.players.P2.lp).toBe(6100);
    expect(state.cards[vorse.instanceId].hasAttacked).toBe(true);
  });

  it('resolves Bottomless Trap Hole (destroys & banishes 1500+ ATK monster)', () => {
    let state = makeTestGame([29401950, ...FILLER], [14898066, ...FILLER]);
    const bth = getCardsInZone(state, 'P1', 'HAND')[0];
    const vorse = getCardsInZone(state, 'P2', 'HAND')[0];

    state = apply(state, {
      type: 'SET_SPELL_TRAP',
      playerId: 'P1',
      cardInstanceId: bth.instanceId,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P2',
      cardInstanceId: vorse.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      chainOptionIndex: 0,
    }).state;

    expect(state.cards[vorse.instanceId].zone).toBe('BANISHED');
  });

  it('triggers Exodia instant win when all 5 pieces are in hand', () => {
    // P1 draws 4 pieces in starting hand, 5th piece via Pot of Greed!
    let state = makeTestGame(
      [33396948, 7902349, 44519536, 70903634, 55144522, 8124921, ...FILLER],
      [...FILLER, ...FILLER],
    );
    expect(state.winnerId).toBeNull();
    const pot = getCardsInZone(state, 'P1', 'HAND').find((c) => c.cardId === 55144522)!;
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: pot.instanceId,
    }).state;

    expect(state.winnerId).toBe('P1');
    expect(state.winReason).toContain('EXODIA');
  });

  it('resolves Graceful Charity (draw 3, discard 2) and Raigeki', () => {
    let state = makeTestGame(
      [79571449, 12580477, ...FILLER, ...FILLER],
      [14898066, ...FILLER, ...FILLER],
    );
    const [graceful, raigeki] = getCardsInZone(state, 'P1', 'HAND');
    const vorse = getCardsInZone(state, 'P2', 'HAND')[0];

    // Activate Graceful Charity -> draws 3 (5 - 1 + 3 = 7 in hand) -> prompts discard 2
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: graceful.instanceId,
    }).state;
    expect(state.pendingPrompt?.context.type).toBe('GRACEFUL_DISCARD');
    expect(state.pendingPrompt?.min).toBe(2);

    const discardIds = state.pendingPrompt!.validCardIds!.slice(-2);
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: discardIds,
    }).state;
    expect(getCardsInZone(state, 'P1', 'HAND')).toHaveLength(5);

    // P2 summons Vorse Raider -> P1 Raigekis it
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P2',
      cardInstanceId: vorse.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: raigeki.instanceId,
    }).state;
    expect(state.cards[vorse.instanceId].zone).toBe('GY');
  });

  it('applies Buster Blader continuous Dragon ATK bonus (+500 per opponent Dragon)', () => {
    // P1: Buster Blader (78193831, Lv7 -> 2 tributes) + 2 monsters
    // P2: Winged Dragon #1 (87796900, Dragon)
    let state = makeTestGame(
      [78193831, 91152256, 91152256, ...FILLER],
      [87796900, ...FILLER],
    );
    const buster = getCardsInZone(state, 'P1', 'HAND')[0];
    const dragon = getCardsInZone(state, 'P2', 'HAND')[0];

    // Place Buster Blader & Winged Dragon directly to verify derived stats pipeline
    state.cards[buster.instanceId].zone = 'MONSTER';
    state.cards[buster.instanceId].slotIndex = 0;
    state.cards[buster.instanceId].faceUp = true;
    state.cards[buster.instanceId].position = 'ATK';

    expect(getEffectiveStats(state, buster.instanceId).atk).toBe(2600);

    state.cards[dragon.instanceId].zone = 'MONSTER';
    state.cards[dragon.instanceId].slotIndex = 0;
    state.cards[dragon.instanceId].faceUp = true;
    state.cards[dragon.instanceId].position = 'ATK';

    expect(getEffectiveStats(state, buster.instanceId).atk).toBe(3100);
  });
});
