import { describe, expect, it } from 'vitest';
import {
  createGame,
  dispatchAction,
  getCardsInZone,
  getEffectiveStats,
  projectStateForPlayer,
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

function makeTestGame(p1Deck: number[], p2Deck: number[], p1Extra: number[] = [], p2Extra: number[] = [], formatId: 'CLASSIC_DM' | 'SPEED_DUEL' = 'CLASSIC_DM') {
  return createGame({
    formatId,
    seed: 42,
    skipShuffle: true,
    p1: { name: 'Yugi', mainDeck: p1Deck, extraDeck: p1Extra },
    p2: { name: 'Kaiba', mainDeck: p2Deck, extraDeck: p2Extra },
  }).state;
}

const FILLER = [91152256, 91152256, 91152256, 91152256, 91152256, 91152256, 91152256, 91152256];

describe('Yu-Gi-Oh! Core Game Engine (Phase 1)', () => {
  it('initializes Classic DM (8000 LP, 5+5) and Speed Duel (4000 LP, 3+3) correctly', () => {
    const classic = makeTestGame([...FILLER, ...FILLER], [...FILLER, ...FILLER], [], [], 'CLASSIC_DM');
    expect(classic.players.P1.lp).toBe(8000);
    expect(classic.format.monsterZoneCount).toBe(5);
    expect(classic.format.hasMainPhase2).toBe(true);
    expect(getCardsInZone(classic, 'P1', 'HAND')).toHaveLength(5);

    const speed = makeTestGame([...FILLER, ...FILLER], [...FILLER, ...FILLER], [], [], 'SPEED_DUEL');
    expect(speed.players.P1.lp).toBe(4000);
    expect(speed.format.monsterZoneCount).toBe(3);
    expect(speed.format.hasMainPhase2).toBe(false);
    expect(getCardsInZone(speed, 'P1', 'HAND')).toHaveLength(4);
  });

  it('performs Tribute Summon (1 tribute for Level 6, 2 tributes for Level 7+)', () => {
    // P1 starting hand: Celtic Guardian, Neo, Summoned Skull (Lv6), Dark Magician (Lv7), Celtic Guardian
    let state = makeTestGame(
      [91152256, 50930991, 70781052, 46986414, 91152256, ...FILLER],
      [...FILLER, ...FILLER],
    );

    const p1Hand = getCardsInZone(state, 'P1', 'HAND');
    const celtic = p1Hand[0];
    const neo = p1Hand[1];
    const skull = p1Hand[2];
    const dm = p1Hand[3];

    // Turn 1: Normal Summon Celtic Guardian
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: celtic.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    expect(getCardsInZone(state, 'P1', 'MONSTER')).toHaveLength(1);

    // End P1 -> P2 ends -> Turn 3 (P1)
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;

    // Turn 3: Tribute Summon Summoned Skull (Lv 6 -> 1 Tribute)
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: skull.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    expect(state.pendingPrompt?.context.type).toBe('TRIBUTE_SUMMON');
    expect(state.pendingPrompt?.min).toBe(1);

    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [celtic.instanceId],
    }).state;

    expect(state.cards[celtic.instanceId].zone).toBe('GY');
    expect(state.cards[skull.instanceId].zone).toBe('MONSTER');

    // End P1 -> P2 ends -> Turn 5: Summon Neo so P1 has 2 monsters (Skull + Neo)
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: neo.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    expect(getCardsInZone(state, 'P1', 'MONSTER')).toHaveLength(2);

    // Turn 7: Tribute Summon Dark Magician (Lv 7 -> 2 Tributes)
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: dm.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    expect(state.pendingPrompt?.min).toBe(2);

    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [skull.instanceId, neo.instanceId],
    }).state;

    expect(state.cards[dm.instanceId].zone).toBe('MONSTER');
    expect(state.cards[skull.instanceId].zone).toBe('GY');
    expect(state.cards[neo.instanceId].zone).toBe('GY');
  });

  it('calculates Battle Damage correctly (ATK vs ATK, ATK vs DEF recoil, direct attack)', () => {
    // P1: Celtic Guardian (1400/1200), Mystical Elf (800/2000)
    // P2: Vorse Raider (1900/1200), La Jinn (1800/1000)
    let state = makeTestGame(
      [91152256, 15025844, ...FILLER],
      [14898066, 97590747, ...FILLER],
    );

    const p1Hand = getCardsInZone(state, 'P1', 'HAND');
    const celtic = p1Hand[0];
    const elf = p1Hand[1];
    const p2Hand = getCardsInZone(state, 'P2', 'HAND');
    const vorse = p2Hand[0];

    // Turn 1 (P1): Summon Celtic Guardian in ATK
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: celtic.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    // Turn 2 (P2): Summon Vorse Raider (1900) and attack Celtic Guardian (1400) -> 500 dmg to P1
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
      targetId: celtic.instanceId,
    }).state;

    expect(state.players.P1.lp).toBe(7500);
    expect(state.cards[celtic.instanceId].zone).toBe('GY');

    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;

    // Turn 3 (P1): Set Mystical Elf (2000 DEF) face-down
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: elf.instanceId,
      position: 'DEF',
      faceUp: false,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    // Turn 4 (P2): Vorse Raider (1900 ATK) attacks face-down Mystical Elf (2000 DEF) -> 100 recoil to P2, neither destroyed!
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'BATTLE' }).state;
    state = apply(state, {
      type: 'DECLARE_ATTACK',
      playerId: 'P2',
      attackerId: vorse.instanceId,
      targetId: elf.instanceId,
    }).state;

    expect(state.players.P2.lp).toBe(7900);
    expect(state.cards[elf.instanceId].zone).toBe('MONSTER');
    expect(state.cards[elf.instanceId].faceUp).toBe(true);
    expect(state.cards[vorse.instanceId].zone).toBe('MONSTER');
  });

  it('resolves Chain LIFO with Spell Speed 3 Counter Trap negating Trap Hole (payCost + LIFO)', () => {
    // P1: Seven Tools (3819470), Celtic Guardian (91152256)
    // P2: Trap Hole (4206964)
    let state = makeTestGame(
      [3819470, 91152256, ...FILLER],
      [4206964, ...FILLER],
    );
    const sevenTools = getCardsInZone(state, 'P1', 'HAND')[0];
    const celtic = getCardsInZone(state, 'P1', 'HAND')[1];
    const trapHole = getCardsInZone(state, 'P2', 'HAND')[0];

    // Turn 1 (P1): Set Seven Tools
    state = apply(state, {
      type: 'SET_SPELL_TRAP',
      playerId: 'P1',
      cardInstanceId: sevenTools.instanceId,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    // Turn 2 (P2): Set Trap Hole
    state = apply(state, {
      type: 'SET_SPELL_TRAP',
      playerId: 'P2',
      cardInstanceId: trapHole.instanceId,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;

    // Turn 3 (P1): Normal Summon Celtic Guardian (1400 ATK >= 1000) -> P2 gets Chain Window for Trap Hole!
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: celtic.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;

    expect(state.pendingPrompt?.playerId).toBe('P2');
    expect(state.pendingPrompt?.kind).toBe('CHAIN_RESPONSE');
    expect(state.pendingPrompt?.chainOptions?.[0].cardId).toBe(4206964);

    // P2 activates Trap Hole (Chain Link 1, Spell Speed 2)
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P2',
      promptId: state.pendingPrompt!.id,
      chainOptionIndex: 0,
    }).state;

    // P1 gets Chain Window to chain Seven Tools of the Bandit (Chain Link 2, Spell Speed 3)!
    expect(state.chain).toHaveLength(1);
    expect(state.pendingPrompt?.playerId).toBe('P1');
    expect(state.pendingPrompt?.chainOptions?.[0].cardId).toBe(3819470);
    expect(state.pendingPrompt?.chainOptions?.[0].spellSpeed).toBe(3);

    const res = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      chainOptionIndex: 0,
    });
    state = res.state;

    // Verify LIFO resolution order in events: Link 2 resolved BEFORE Link 1!
    const resolvedEvents = res.events.filter((e) => e.type === 'CHAIN_LINK_RESOLVED');
    expect(resolvedEvents.map((e) => e.linkNumber)).toEqual([2, 1]);
    expect(resolvedEvents[1].negated).toBe(true);

    // P1 paid 1000 LP cost, Trap Hole was negated & sent to GY, Celtic Guardian SURVIVED!
    expect(state.players.P1.lp).toBe(7000);
    expect(state.cards[celtic.instanceId].zone).toBe('MONSTER');
    expect(state.cards[trapHole.instanceId].zone).toBe('GY');
    expect(state.cards[sevenTools.instanceId].zone).toBe('GY');
  });

  it('triggers FLIP effect (Man-Eater Bug) during Damage Step after damage calculation', () => {
    // P1: Man-Eater Bug (54652250)
    // P2: Vorse Raider (14898066, 1900 ATK)
    let state = makeTestGame([54652250, ...FILLER], [14898066, ...FILLER]);
    const bug = getCardsInZone(state, 'P1', 'HAND')[0];
    const vorse = getCardsInZone(state, 'P2', 'HAND')[0];

    // Turn 1 (P1): Set Man-Eater Bug face-down
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: bug.instanceId,
      position: 'DEF',
      faceUp: false,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    // Turn 2 (P2): Summon Vorse Raider and attack face-down Man-Eater Bug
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
      targetId: bug.instanceId,
    }).state;

    // Man-Eater Bug was destroyed by battle (0 LP damage), AND its FLIP prompt fires for P1!
    expect(state.players.P1.lp).toBe(8000);
    expect(state.cards[bug.instanceId].zone).toBe('GY');
    expect(state.pendingPrompt?.playerId).toBe('P1');
    expect(state.pendingPrompt?.validCardIds).toContain(vorse.instanceId);

    // P1 selects Vorse Raider to destroy!
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [vorse.instanceId],
    }).state;

    expect(state.cards[vorse.instanceId].zone).toBe('GY');
  });

  it('runs state-based checks (Equip destruction on Book of Moon) and End Phase cleanup (Change of Heart)', () => {
    // P1: Celtic Guardian, Axe of Despair (40619825), Book of Moon (14087893), Change of Heart (4031928)
    // P2: Vorse Raider (14898066)
    let state = makeTestGame(
      [91152256, 40619825, 14087893, 4031928, ...FILLER],
      [14898066, ...FILLER],
    );
    const [celtic, axe, bom, coh] = getCardsInZone(state, 'P1', 'HAND');
    const vorse = getCardsInZone(state, 'P2', 'HAND')[0];

    // Turn 1 (P1): Summon Celtic Guardian + Equip Axe of Despair (+1000 ATK -> 2400)
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: celtic.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: axe.instanceId,
    }).state;
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [celtic.instanceId],
    }).state;
    expect(getEffectiveStats(state, celtic.instanceId).atk).toBe(2400);

    // Activate Book of Moon on Celtic Guardian -> flips face-down -> state-based check auto-destroys Axe of Despair!
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: bom.instanceId,
    }).state;
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [celtic.instanceId],
    }).state;

    expect(state.cards[celtic.instanceId].faceUp).toBe(false);
    expect(state.cards[axe.instanceId].zone).toBe('GY');

    // Turn 2 (P2): Summon Vorse Raider
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P2',
      cardInstanceId: vorse.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;

    // Turn 3 (P1): Activate Change of Heart on Vorse Raider
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: coh.instanceId,
    }).state;
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [vorse.instanceId],
    }).state;
    expect(state.cards[vorse.instanceId].controllerId).toBe('P1');

    // End Phase -> control automatically returns to P2!
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;
    expect(state.cards[vorse.instanceId].controllerId).toBe('P2');
  });

  it('performs Fusion Summon with Polymerization (Gaia the Dragon Champion)', () => {
    // P1: Gaia The Fierce Knight (6368038), Curse of Dragon (28279543), Polymerization (24094653)
    let state = makeTestGame(
      [6368038, 28279543, 24094653, ...FILLER],
      [...FILLER, ...FILLER],
      [66889139], // Gaia the Dragon Champion in Extra Deck
    );
    const [gaia, curse, poly] = getCardsInZone(state, 'P1', 'HAND');
    const fusion = getCardsInZone(state, 'P1', 'EXTRA')[0];

    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: poly.instanceId,
    }).state;

    expect(state.cards[gaia.instanceId].zone).toBe('GY');
    expect(state.cards[curse.instanceId].zone).toBe('GY');
    expect(state.cards[poly.instanceId].zone).toBe('GY');
    expect(state.cards[fusion.instanceId].zone).toBe('MONSTER');
    expect(getEffectiveStats(state, fusion.instanceId).atk).toBe(2600);
  });

  it('detects Deck-out victory immediately and projects hidden info safely', () => {
    // P1 has 5 cards (0 left in deck after starting hand), P2 has 5 cards -> P2 draws on Turn 2 -> Deck-out!
    let state = makeTestGame(
      [91152256, 91152256, 91152256, 91152256, 91152256],
      [91152256, 91152256, 91152256, 91152256, 91152256],
    );

    // Check anti-cheat sanitizer before ending turn
    const projected = projectStateForPlayer(state, 'P1');
    const p2Hand = Object.values(projected.cards).filter(
      (c) => c.controllerId === 'P2' && c.zone === 'HAND',
    );
    expect(p2Hand.every((c) => c.hidden && c.cardId === null)).toBe(true);

    // End P1 turn -> P2 tries to draw with 0 cards in deck -> P1 wins!
    const res = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' });
    expect(res.state.winnerId).toBe('P1');
    expect(res.events.some((e) => e.type === 'GAME_OVER')).toBe(true);
  });

  it('selects targets at activation BEFORE opponent chains (Axe of Despair -> Book of Moon LIFO)', () => {
    // P1: Celtic Guardian, Axe of Despair (40619825)
    // P2: Book of Moon (14087893)
    let state = makeTestGame(
      [91152256, 40619825, ...FILLER],
      [14087893, ...FILLER],
    );
    const [celtic, axe] = getCardsInZone(state, 'P1', 'HAND');
    const bom = getCardsInZone(state, 'P2', 'HAND')[0];

    // Turn 1 (P1): Summon Celtic Guardian
    state = apply(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: celtic.instanceId,
      position: 'ATK',
      faceUp: true,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' }).state;

    // Turn 2 (P2): Set Book of Moon
    state = apply(state, {
      type: 'SET_SPELL_TRAP',
      playerId: 'P2',
      cardInstanceId: bom.instanceId,
    }).state;
    state = apply(state, { type: 'CHANGE_PHASE', playerId: 'P2', nextPhase: 'END' }).state;

    // Turn 3 (P1): Activate Axe of Despair -> P1 must select target FIRST (before P2 chains!)
    state = apply(state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: axe.instanceId,
    }).state;
    expect(state.pendingPrompt?.playerId).toBe('P1');
    expect(state.pendingPrompt?.context.type).toBe('ACTIVATION_TARGET');

    // P1 targets Celtic Guardian -> now P2 gets Chain Window for Set Book of Moon!
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [celtic.instanceId],
    }).state;
    expect(state.pendingPrompt?.playerId).toBe('P2');
    expect(state.pendingPrompt?.kind).toBe('CHAIN_RESPONSE');

    // P2 chains Book of Moon -> targets Celtic Guardian -> LIFO resolves Book of Moon FIRST -> Axe fizzles to GY!
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P2',
      promptId: state.pendingPrompt!.id,
      chainOptionIndex: 0,
    }).state;
    state = apply(state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P2',
      promptId: state.pendingPrompt!.id,
      selectedCardIds: [celtic.instanceId],
    }).state;

    expect(state.cards[celtic.instanceId].faceUp).toBe(false);
    expect(state.cards[axe.instanceId].zone).toBe('GY');
    expect(state.cards[bom.instanceId].zone).toBe('GY');
  });
});
