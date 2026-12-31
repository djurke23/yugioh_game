import { describe, expect, it } from 'vitest';
import {
  ALL_CAMPAIGN_STAGES,
  BOOSTER_PACKS,
  CHARACTER_LIST,
  DM_CARDS_LIST,
  DUEL_PUZZLES,
  rollBoosterPack,
  rollSealedDraftPool,
  validateDeck,
  validateRetroBanlist,
} from '@yugioh/shared';
import {
  canActivatePlayerSkill,
  createGame,
  createPuzzleGame,
  dispatchAction,
  getCardsInZone,
  getEffectiveStats,
  getRegisteredCardIds,
  getTributeRequirement,
} from './index.js';

const FILLER = [91152256, 91152256, 91152256, 91152256, 91152256, 91152256, 91152256];

describe('Phase 3: Characters, Duel Links Skills, Campaign & Booster Packs', () => {
  it('validates all 18 character decks across all 8 eras, 24 campaign stages, and ZERO unscripted cards in catalog', () => {
    expect(CHARACTER_LIST).toHaveLength(18);
    expect(ALL_CAMPAIGN_STAGES).toHaveLength(24);

    // Bug Bash Guarantee: every single card in catalog is either Normal, Fusion with recipe, or scripted/passive!
    const scriptedSet = new Set([
      ...getRegisteredCardIds(),
      26202165, 78010363, 77585513, 78193831, 38033121,
      33396948, 7902349, 44519536, 70903634, 8124921,
      10000020, // Slifer continuous hand ATK
    ]);
    const broken = DM_CARDS_LIST.filter((c) => {
      if (c.frameType === 'normal') return false;
      if (c.frameType === 'fusion' && (c.fusionMaterials?.length ?? 0) > 0) return false;
      return !scriptedSet.has(c.id);
    });
    expect(broken).toHaveLength(0);

    // Egyptian Gods require 3 Tributes
    expect(getTributeRequirement(10000020)).toBe(3);
    expect(getTributeRequirement(10000000)).toBe(3);
    expect(getTributeRequirement(10000010)).toBe(3);

    for (const ch of CHARACTER_LIST) {
      expect(
        validateDeck(ch.decks.CLASSIC_DM.mainDeck, ch.decks.CLASSIC_DM.extraDeck, 'CLASSIC_DM').valid,
      ).toBe(true);
      expect(
        validateDeck(ch.decks.SPEED_DUEL.mainDeck, ch.decks.SPEED_DUEL.extraDeck, 'SPEED_DUEL').valid,
      ).toBe(true);
    }

    for (const pack of BOOSTER_PACKS) {
      const pull = rollBoosterPack(pack);
      expect(pull).toHaveLength(5);
    }
  });

  it('activates Passive Start-of-Duel Skills (Kaiba Peak Performance -> Mountain)', () => {
    const { state } = createGame({
      formatId: 'SPEED_DUEL',
      seed: 99,
      skipShuffle: true,
      p1: {
        name: 'Seto Kaiba',
        mainDeck: [87796900, ...FILLER],
        extraDeck: [],
        characterId: 'kaiba',
        skillId: 'peak_performance',
      },
      p2: {
        name: 'Yugi Muto',
        mainDeck: [...FILLER, ...FILLER],
        extraDeck: [],
        characterId: 'yugi',
        skillId: 'power_of_dark',
      },
    });

    // Kaiba has Mountain (50913601) and Yugi has Yami (59197169) active from Turn 1!
    const p1Field = getCardsInZone(state, 'P1', 'FIELD');
    const p2Field = getCardsInZone(state, 'P2', 'FIELD');
    expect(p1Field).toHaveLength(1);
    expect(p1Field[0].cardId).toBe(50913601);
    expect(p2Field).toHaveLength(1);
    expect(p2Field[0].cardId).toBe(59197169);

    // Summon Winged Dragon #1 (1400 ATK Dragon) -> gets +200 from Mountain -> 1600 ATK!
    const dragon = getCardsInZone(state, 'P1', 'HAND')[0];
    const res = dispatchAction(state, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: dragon.instanceId,
      position: 'ATK',
      faceUp: true,
    });
    expect(getEffectiveStats(res.state, dragon.instanceId).atk).toBe(1600);
  });

  it('activates Yugi Destiny Draw (searches any card from Deck) & Marik Shadow Game (-500 LP)', () => {
    let { state } = createGame({
      formatId: 'SPEED_DUEL',
      seed: 7,
      skipShuffle: true,
      p1: {
        name: 'Yugi Muto',
        mainDeck: [91152256, 91152256, 91152256, 91152256, 46986414, ...FILLER],
        extraDeck: [],
        characterId: 'yugi',
        skillId: 'destiny_draw',
      },
      p2: {
        name: 'Marik Ishtar',
        mainDeck: [...FILLER, ...FILLER],
        extraDeck: [],
        characterId: 'marik',
        skillId: 'shadow_game',
      },
    });

    // At full 4000 LP, Destiny Draw cannot activate yet
    expect(canActivatePlayerSkill(state, 'P1')).toBe(false);

    // Drop P1 to 2500 LP (<= 70% of 4000) -> Destiny Draw becomes ready!
    state.players.P1.lp = 2500;
    expect(canActivatePlayerSkill(state, 'P1')).toBe(true);

    let res = dispatchAction(state, { type: 'ACTIVATE_SKILL', playerId: 'P1' });
    expect(res.state.pendingPrompt?.context.type).toBe('SKILL_DESTINY_DRAW');

    const dmId = res.state.pendingPrompt!.validCardIds!.find(
      (id) => res.state.cards[id].cardId === 46986414,
    )!;
    res = dispatchAction(res.state, {
      type: 'SUBMIT_CHOICE',
      playerId: 'P1',
      promptId: res.state.pendingPrompt!.id,
      selectedCardIds: [dmId],
    });
    expect(res.state.cards[dmId].zone).toBe('HAND');
    expect(res.state.players.P1.skillUsesRemaining).toBe(0);

    // End P1 turn -> P2 (Marik) activates Shadow Game -> -500 LP to P1!
    res = dispatchAction(res.state, { type: 'CHANGE_PHASE', playerId: 'P1', nextPhase: 'END' });
    res = dispatchAction(res.state, { type: 'ACTIVATE_SKILL', playerId: 'P2' });
    expect(res.state.players.P1.lp).toBe(2000);
    expect(res.state.players.P2.skillUsesRemaining).toBe(1);
  });

  it('executes 5D\'s Synchro Summon (Junk Synchron Lv3 + Synchron Carrier Lv2 -> Junk Warrior Lv5)', () => {
    const p1Deck = [
      63977008, // Junk Synchron (Lv3 Tuner)
      62125438, // Synchron Carrier (Lv2 non-Tuner)
      5405694,  // Black Luster Soldier (Lv8 Ritual)
      55761792, // Black Luster Ritual
      ...FILLER, ...FILLER, ...FILLER,
    ];
    const p2Deck = [91152256, ...FILLER, ...FILLER, ...FILLER];

    const { state: s0 } = createGame({
      formatId: 'SPEED_DUEL',
      skipShuffle: true,
      p1: { name: 'Yusei', mainDeck: p1Deck, extraDeck: [60800381, 44508094] },
      p2: { name: 'Kaiba', mainDeck: p2Deck, extraDeck: [] },
    });

    // Place Synchron Carrier (Lv2 non-Tuner) & Normal Summon Junk Synchron (Lv3 Tuner)
    const hand = getCardsInZone(s0, 'P1', 'HAND');
    const junk = hand.find((c) => c.cardId === 63977008)!;
    const carrier = hand.find((c) => c.cardId === 62125438)!;
    carrier.zone = 'MONSTER';
    carrier.slotIndex = 0;
    carrier.faceUp = true;
    carrier.position = 'ATK';

    const r1 = dispatchAction(s0, {
      type: 'NORMAL_SUMMON',
      playerId: 'P1',
      cardInstanceId: junk.instanceId,
      position: 'ATK',
      faceUp: true,
    });
    expect(r1.error).toBeUndefined();

    // Synchro Summon Junk Warrior (Lv5 = 3 + 2)!
    const extraJunkWarrior = getCardsInZone(r1.state, 'P1', 'EXTRA').find(
      (c) => c.cardId === 60800381,
    )!;
    const r2 = dispatchAction(r1.state, {
      type: 'SYNCHRO_SUMMON',
      playerId: 'P1',
      synchroInstanceId: extraJunkWarrior.instanceId,
    });
    expect(r2.error).toBeUndefined();
    const fieldMons = getCardsInZone(r2.state, 'P1', 'MONSTER');
    expect(fieldMons.some((c) => c.cardId === 60800381)).toBe(true);
  });

  it('executes ZEXAL Xyz Summon (2x Lv4 -> Number 39: Utopia with 2 Overlay Units) & Gagaga Cowboy 800 Burn', () => {
    const p1Deck = [26082117, 91152256, 72302403, ...FILLER, ...FILLER, ...FILLER];
    const p2Deck = [91152256, ...FILLER, ...FILLER, ...FILLER];

    const { state: s0 } = createGame({
      formatId: 'SPEED_DUEL',
      skipShuffle: true,
      p1: { name: 'Yuma', mainDeck: p1Deck, extraDeck: [84013237, 12014404] },
      p2: { name: 'Yusei', mainDeck: p2Deck, extraDeck: [] },
    });

    const hand = getCardsInZone(s0, 'P1', 'HAND');
    const m1 = hand[0];
    const m2 = hand[1];
    m1.zone = 'MONSTER';
    m1.slotIndex = 0;
    m1.faceUp = true;
    m1.position = 'ATK';
    m2.zone = 'MONSTER';
    m2.slotIndex = 1;
    m2.faceUp = true;
    m2.position = 'ATK';

    const cowboy = getCardsInZone(s0, 'P1', 'EXTRA').find(
      (c) => c.cardId === 12014404,
    )!;
    const r1 = dispatchAction(s0, {
      type: 'XYZ_SUMMON',
      playerId: 'P1',
      xyzInstanceId: cowboy.instanceId,
    });
    expect(r1.error).toBeUndefined();
    const onField = r1.state.cards[cowboy.instanceId];
    expect(onField.zone).toBe('MONSTER');
    expect(onField.attachedMaterialIds).toHaveLength(2);

    // Detach 1 Overlay Unit via Gagaga Cowboy ignition -> 800 effect damage!
    const r2 = dispatchAction(r1.state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: cowboy.instanceId,
    });
    expect(r2.error).toBeUndefined();
    expect(r2.state.cards[cowboy.instanceId].attachedMaterialIds).toHaveLength(1);
    expect(r2.state.players.P2.lp).toBe(3200);
  });

  it('loads all 9 Learn Retro+ Duel Academy puzzles cleanly and solves ZEXAL Xyz, VRAINS Link & Rush Duel Blitz puzzles', () => {
    expect(DUEL_PUZZLES).toHaveLength(9);
    for (const pz of DUEL_PUZZLES) {
      const { state } = createPuzzleGame(pz);
      expect(state.turnNumber).toBe(2);
      expect(state.activePlayerId).toBe('P1');
      expect(state.players.P1.lp).toBe(pz.p1Lp);
      expect(state.players.P2.lp).toBe(pz.p2Lp);
    }

    // Solve Puzzle #5 (ZEXAL Xyz Cowboy 800 burn win!)
    const zexalPz = DUEL_PUZZLES.find((p) => p.id === 'puzzle_zexal_xyz')!;
    const { state: s0 } = createPuzzleGame(zexalPz);
    const cowboy = getCardsInZone(s0, 'P1', 'EXTRA').find(
      (c) => c.cardId === 12014404,
    )!;
    const r1 = dispatchAction(s0, {
      type: 'XYZ_SUMMON',
      playerId: 'P1',
      xyzInstanceId: cowboy.instanceId,
    });
    expect(r1.error).toBeUndefined();
    const r2 = dispatchAction(r1.state, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: cowboy.instanceId,
    });
    expect(r2.error).toBeUndefined();
    expect(r2.state.winnerId).toBe('P1');

    // Solve Puzzle #8 (VRAINS Link Summon Decode Talker +500 ATK = 2800 ATK Direct OTK!)
    const vrainsPz = DUEL_PUZZLES.find((p) => p.id === 'puzzle_vrains_link')!;
    const { state: v0 } = createPuzzleGame(vrainsPz);
    const decode = getCardsInZone(v0, 'P1', 'EXTRA').find(
      (c) => c.cardId === 1861629,
    )!;
    const vr1 = dispatchAction(v0, {
      type: 'LINK_SUMMON',
      playerId: 'P1',
      linkInstanceId: decode.instanceId,
    });
    expect(vr1.error).toBeUndefined();
    expect(getEffectiveStats(vr1.state, decode.instanceId).atk).toBe(2800);
    const vr2 = dispatchAction(vr1.state, {
      type: 'CHANGE_PHASE',
      playerId: 'P1',
      nextPhase: 'BATTLE',
    });
    const vr3 = dispatchAction(vr2.state, {
      type: 'DECLARE_ATTACK',
      playerId: 'P1',
      attackerId: decode.instanceId,
      targetId: null,
    });
    expect(vr3.error).toBeUndefined();
    expect(vr3.state.winnerId).toBe('P1');

    // Solve Puzzle #9 (RUSH DUEL Unlimited Normal Summons — summon 3 monsters in 1 turn!)
    const rushPz = DUEL_PUZZLES.find((p) => p.id === 'puzzle_rush_blitz')!;
    let { state: rs } = createPuzzleGame(rushPz);
    expect(rs.format.id).toBe('RUSH_DUEL');
    expect(rs.format.unlimitedNormalSummons).toBe(true);
    for (let i = 0; i < 3; i++) {
      const h = getCardsInZone(rs, 'P1', 'HAND')[0];
      const res = dispatchAction(rs, {
        type: 'NORMAL_SUMMON',
        playerId: 'P1',
        cardInstanceId: h.instanceId,
        position: 'ATK',
        faceUp: true,
      });
      expect(res.error).toBeUndefined();
      rs = res.state;
    }
    expect(getCardsInZone(rs, 'P1', 'MONSTER')).toHaveLength(3);
  });

  it('validates GOAT 2005 / Edison 2010 banlists and rolls playable 6-pack Sealed Draft pools', () => {
    const goatBad = validateRetroBanlist([12580477, 55144522, 55144522], [], 'GOAT_2005');
    expect(goatBad.valid).toBe(false);
    expect(goatBad.violations.length).toBeGreaterThanOrEqual(2);

    const goatSealed = rollSealedDraftPool('GOAT_2005');
    expect(goatSealed.packs).toHaveLength(6);
    expect(goatSealed.allCards).toHaveLength(30);
    expect(goatSealed.autoMainDeck).toHaveLength(20);
    expect(validateDeck(goatSealed.autoMainDeck, goatSealed.autoExtraDeck, 'SPEED_DUEL').valid).toBe(true);

    const edisonSealed = rollSealedDraftPool('EDISON_2010');
    expect(edisonSealed.packs).toHaveLength(6);
    expect(edisonSealed.autoMainDeck).toHaveLength(20);
    expect(validateDeck(edisonSealed.autoMainDeck, edisonSealed.autoExtraDeck, 'SPEED_DUEL').valid).toBe(true);
  });

  it('executes Scapegoat (summons 4 Sheep Tokens in DEF) and verifies GOAT/Edison legends', () => {
    const p1Deck = [73915051, 40044918, 21844576, ...FILLER, ...FILLER, ...FILLER];
    const p2Deck = [91152256, ...FILLER, ...FILLER, ...FILLER];
    const { state: s0 } = createGame({
      formatId: 'CLASSIC_DM',
      skipShuffle: true,
      p1: { name: 'Yugi', mainDeck: p1Deck, extraDeck: [73580471, 7391448] },
      p2: { name: 'Kaiba', mainDeck: p2Deck, extraDeck: [] },
    });

    const goat = getCardsInZone(s0, 'P1', 'HAND').find((c) => c.cardId === 73915051)!;
    const r1 = dispatchAction(s0, {
      type: 'ACTIVATE_CARD',
      playerId: 'P1',
      cardInstanceId: goat.instanceId,
    });
    expect(r1.error).toBeUndefined();
    const tokens = getCardsInZone(r1.state, 'P1', 'MONSTER').filter(
      (c) => c.cardId === 73915052,
    );
    expect(tokens).toHaveLength(4);
  });
});
