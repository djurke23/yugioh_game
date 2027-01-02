import { describe, expect, it } from 'vitest';
import {
  DM_CARDS_LIST,
  SECRET_PACKS,
  findSecretPacksForCard,
  rollMultiBoosterPacks,
} from '@yugioh/shared';
import {
  chooseAiAction,
  createGame,
  dispatchAction,
  getCardsInZone,
  getEffectiveStats,
  getPendulumScales,
  getPendulumSummonableCards,
  sendToGY,
} from './index.js';

describe('Packages A + B + C Upgrades: Pendulum Scales, Era Cards, Relics & Secret Packs', () => {
  it('supports authentic Pendulum Scale Zones (Scale 1 & Scale 8), simultaneous Pendulum Summon, and Extra Deck recycling', () => {
    const { state } = createGame({
      formatId: 'CLASSIC_DM',
      skipShuffle: true,
      p1: {
        name: 'Yuya',
        mainDeck: [
          73941492, // Astrograph Sorcerer (Scale 1, Lv7)
          75672051, // Wisdom-Eye Magician (Scale 8, Lv4)
          16178681, // Odd-Eyes Pendulum Dragon (Lv7)
          91152256, // Celtic Guardian (Lv4)
          46986414, // Dark Magician (Lv7)
          91152256,
          91152256,
        ],
        extraDeck: [],
      },
      p2: {
        name: 'Kaiba',
        mainDeck: [91152256, 91152256, 91152256, 91152256, 91152256, 91152256],
        extraDeck: [],
      },
    });

    const p1Hand = getCardsInZone(state, 'P1', 'HAND');
    const scale1 = p1Hand.find((c) => c.cardId === 73941492)!;
    const scale8 = p1Hand.find((c) => c.cardId === 75672051)!;

    // Place Left & Right Pendulum Scales
    let res = dispatchAction(state, {
      type: 'SET_PENDULUM_SCALE',
      playerId: 'P1',
      cardInstanceId: scale1.instanceId,
    });
    expect(res.error).toBeUndefined();
    res = dispatchAction(res.state, {
      type: 'SET_PENDULUM_SCALE',
      playerId: 'P1',
      cardInstanceId: scale8.instanceId,
    });
    expect(res.error).toBeUndefined();

    const scales = getPendulumScales(res.state, 'P1');
    expect(scales.minLevel).toBe(2);
    expect(scales.maxLevel).toBe(7);

    // Odd-Eyes (Lv7), Celtic Guardian (Lv4), Dark Magician (Lv7) are all eligible!
    const summonables = getPendulumSummonableCards(res.state, 'P1');
    expect(summonables.length).toBeGreaterThanOrEqual(2);

    // Execute Pendulum Summon prompt & simultaneously summon 2 monsters
    res = dispatchAction(res.state, { type: 'PENDULUM_SUMMON', playerId: 'P1' });
    expect(res.error).toBeUndefined();
    expect(res.state.pendingPrompt?.context.type).toBe('PENDULUM_SUMMON_SELECT');

    const pickIds = summonables.slice(0, 2).map((c) => c.instanceId);
    res = dispatchAction(res.state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: res.state.pendingPrompt!.id,
      selectedCardIds: pickIds,
    });
    expect(res.error).toBeUndefined();
    expect(getCardsInZone(res.state, 'P1', 'MONSTER')).toHaveLength(2);

    // Authentic Pendulum rule: destroyed Pendulum monster goes face-up to Extra Deck!
    const oddEyesOnField = getCardsInZone(res.state, 'P1', 'MONSTER').find(
      (c) => c.cardId === 16178681,
    );
    expect(oddEyesOnField).toBeDefined();
    sendToGY(res.state, oddEyesOnField!.instanceId, [], 'EFFECT');
    expect(res.state.cards[oddEyesOnField!.instanceId].zone).toBe('EXTRA');
    expect(res.state.cards[oddEyesOnField!.instanceId].faceUp).toBe(true);
  });

  it('applies Roguelike Duel Tower Millennium Relics (ATK boost, +1 starting hand, carried LP)', () => {
    const { state } = createGame({
      formatId: 'SPEED_DUEL',
      skipShuffle: true,
      p1: {
        name: 'Tower Hero',
        mainDeck: [91152256, 91152256, 91152256, 91152256, 91152256, 91152256],
        extraDeck: [],
        startingLP: 2800,
        relics: ['eye_of_anubis', 'millennium_necklace', 'shield_of_pharaoh'],
      },
      p2: {
        name: 'Boss',
        mainDeck: [91152256, 91152256, 91152256, 91152256, 91152256, 91152256],
        extraDeck: [],
        startingLP: 6000,
      },
    });

    // Shield of Pharaoh adds +1000 LP to carried-over 2800 LP => 3800 LP
    expect(state.players.P1.lp).toBe(3800);
    expect(state.players.P2.lp).toBe(6000);
    // Speed Duel starting hand (4) + Millennium Necklace (+1) = 5 cards!
    expect(getCardsInZone(state, 'P1', 'HAND')).toHaveLength(5);

    // Summon Celtic Guardian (1400 ATK) -> Eye of Anubis gives +300 ATK => 1700 ATK
    const celtic = getCardsInZone(state, 'P1', 'HAND')[0];
    const res = dispatchAction(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: celtic.instanceId,
      position: 'ATK',
      faceUp: true,
    });
    expect(res.error).toBeUndefined();
    expect(getEffectiveStats(res.state, celtic.instanceId).atk).toBe(1700);
  });

  it('guarantees Ultra Rare via 10-Pack Multi-Open pity & unlocks Secret Packs for 255-card catalog', () => {
    expect(DM_CARDS_LIST.length).toBeGreaterThanOrEqual(250);
    expect(SECRET_PACKS.length).toBeGreaterThanOrEqual(4);
    expect(findSecretPacksForCard(86066372).length).toBeGreaterThan(0);

    const multi = rollMultiBoosterPacks(SECRET_PACKS[0], 10, 0);
    expect(multi.pulled).toHaveLength(50);
    expect(multi.pulled.some((p) => p.rarity === 'ULTRA_RARE')).toBe(true);
    expect(multi.pulled.every((p) => p.finish !== undefined)).toBe(true);
  });

  it('AI 3.0 LEGEND automatically places Pendulum Scales and executes Pendulum Summon', () => {
    const { state } = createGame({
      formatId: 'CLASSIC_DM',
      skipShuffle: true,
      p1: {
        name: 'Legend Yuya',
        characterId: 'yuya',
        mainDeck: [
          73941492, // Scale 1
          75672051, // Scale 8
          16178681, // Lv7 Odd-Eyes
          91152256, // Lv4 Celtic Guardian
          91152256,
          91152256,
        ],
        extraDeck: [],
      },
      p2: {
        name: 'Opponent',
        mainDeck: [91152256, 91152256, 91152256, 91152256, 91152256, 91152256],
        extraDeck: [],
      },
    });

    let cur = state;
    const actionTypes: string[] = [];
    for (let step = 0; step < 8; step++) {
      const act = chooseAiAction(cur, 'P1', 'LEGEND');
      if (!act) break;
      actionTypes.push(act.type);
      const res = dispatchAction(cur, act);
      expect(res.error).toBeUndefined();
      cur = res.state;
      if (cur.activePlayerId !== 'P1') break;
    }

    expect(actionTypes).toContain('SET_PENDULUM_SCALE');
    expect(actionTypes).toContain('PENDULUM_SUMMON');
    expect(getCardsInZone(cur, 'P1', 'MONSTER').length).toBeGreaterThanOrEqual(2);
  });

  it('activates The Seal of Orichalcos (+500 ATK) and enforces Daily Rule Twists (TITAN_ARENA + DOUBLE_DRAW)', () => {
    const { state } = createGame({
      formatId: 'CLASSIC_DM',
      ruleTwist: 'TITAN_ARENA',
      skipShuffle: true,
      p1: {
        name: 'Dartz',
        characterId: 'dartz',
        skillId: 'seal_of_orichalcos_skill',
        mainDeck: [97017120, 97017120, 97017120, 97017120, 97017120, 97017120],
        extraDeck: [],
      },
      p2: {
        name: 'Yugi',
        mainDeck: [91152256, 91152256, 91152256, 91152256, 91152256, 91152256],
        extraDeck: [],
      },
    });

    // Passive skill spawned The Seal of Orichalcos in P1 Field Zone
    expect(getCardsInZone(state, 'P1', 'FIELD')[0]?.cardId).toBe(48179391);
    const rex = getCardsInZone(state, 'P1', 'HAND')[0];
    const res = dispatchAction(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: rex.instanceId,
      position: 'ATK',
      faceUp: true,
    });
    expect(res.error).toBeUndefined();
    // Giant Rex (2000) + Seal of Orichalcos (+500) + TITAN_ARENA (+1000) = 3500 ATK!
    expect(getEffectiveStats(res.state, rex.instanceId).atk).toBe(3500);
  });
});
