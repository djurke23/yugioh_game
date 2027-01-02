import {
  FORMAT_CONFIGS,
  getCardDefinition,
  getCharacter,
  type DuelPuzzleDefinition,
} from '@yugioh/shared';
import { registerDmCardEffects } from './effects/dmEffects.js';
import { registerDmPhase2Effects } from './effects/dmEffectsPhase2.js';
import { registerDmPhase3Effects } from './effects/dmEffectsPhase3.js';
import { getCardEffect, getCardScript } from './effects/registry.js';
import {
  getCardsInZone,
  getEffectiveStats,
  getFreeSlot,
  getFusionMaterialMatches,
  getLinkMaterialCombo,
  getOpponent,
  getPendulumScales,
  getPendulumSummonableCards,
  getSummonableFusionMonsters,
  getSynchroMaterialCombo,
  getTributeRequirement,
  getXyzMaterialCombo,
  isJinzoActive,
  isSwordsBlockingAttacks,
} from './queries.js';
import { shuffleWithState } from './rng.js';
import {
  canActivatePlayerSkill,
  getSkillDefinition,
  getSkillDialogue,
} from './skills/skillRegistry.js';
import {
  changeLP,
  drawCards,
  nextId,
  runEndPhaseCleanup,
  runStateBasedChecks,
  sendToGY,
} from './stateChecks.js';
import type {
  BattlePosition,
  CardInstance,
  ChainResponseOption,
  ChainWindowState,
  CreateGameOptions,
  DispatchResult,
  GameAction,
  GameEvent,
  GameState,
  Phase,
  PlayerId,
  SpellSpeed,
} from './types.js';

registerDmCardEffects();
registerDmPhase2Effects();
registerDmPhase3Effects();

export function createGame(options: CreateGameOptions): {
  state: GameState;
  events: GameEvent[];
} {
  registerDmCardEffects();
  registerDmPhase2Effects();
  registerDmPhase3Effects();

  const format = FORMAT_CONFIGS[options.formatId ?? 'CLASSIC_DM'];
  const state: GameState = {
    matchId: `match_${options.seed ?? Date.now()}`,
    format,
    ruleTwist: options.ruleTwist,
    rngState: options.seed ?? Math.floor(Math.random() * 1_000_000) + 1,
    turnNumber: 1,
    activePlayerId: 'P1',
    phase: 'MAIN1',
    players: {
      P1: {
        id: 'P1',
        name: options.p1.name,
        lp: options.p1.startingLP ?? format.startingLP,
        normalSummonUsed: false,
        pendulumSummonUsed: false,
        accentColor: options.p1.accentColor ?? '#8b5cf6',
        aceCardId: options.p1.aceCardId ?? 46986414,
        portraitUrl: options.p1.portraitUrl,
        characterId: options.p1.characterId,
        skillId: options.p1.skillId,
        skillUsesRemaining: options.p1.skillId
          ? getSkillDefinition(options.p1.skillId).maxUsesPerDuel
          : 0,
        relics: options.p1.relics ? [...options.p1.relics] : [],
      },
      P2: {
        id: 'P2',
        name: options.p2.name,
        lp: options.p2.startingLP ?? format.startingLP,
        normalSummonUsed: false,
        pendulumSummonUsed: false,
        accentColor: options.p2.accentColor ?? '#0ea5e9',
        aceCardId: options.p2.aceCardId ?? 89631139,
        portraitUrl: options.p2.portraitUrl,
        characterId: options.p2.characterId,
        skillId: options.p2.skillId,
        skillUsesRemaining: options.p2.skillId
          ? getSkillDefinition(options.p2.skillId).maxUsesPerDuel
          : 0,
        relics: options.p2.relics ? [...options.p2.relics] : [],
      },
    },
    cards: {},
    deckOrder: { P1: [], P2: [] },
    gyOrder: { P1: [], P2: [] },
    chain: [],
    priorityPlayerId: 'P1',
    pendingPrompt: null,
    pendingBattle: null,
    pendingTriggers: [],
    continuousModifiers: [],
    winnerId: null,
    nextSeq: 1,
  };

  const events: GameEvent[] = [{ type: 'GAME_STARTED', format: format.id }];

  const populateDeck = (
    playerId: PlayerId,
    mainIds: number[],
    extraIds: number[],
  ) => {
    const mainInstances: string[] = [];
    for (const cardId of mainIds) {
      const id = nextId(state, `${playerId}_c`);
      state.cards[id] = {
        instanceId: id,
        cardId,
        ownerId: playerId,
        controllerId: playerId,
        zone: 'DECK',
        faceUp: false,
        turnPlaced: 0,
        hasAttacked: false,
        hasChangedPosition: false,
        attachedMaterialIds: [],
        counters: {},
      };
      mainInstances.push(id);
    }
    state.deckOrder[playerId] = options.skipShuffle
      ? mainInstances
      : shuffleWithState(mainInstances, state);

    for (const cardId of extraIds) {
      const id = nextId(state, `${playerId}_ex`);
      state.cards[id] = {
        instanceId: id,
        cardId,
        ownerId: playerId,
        controllerId: playerId,
        zone: 'EXTRA',
        faceUp: false,
        turnPlaced: 0,
        hasAttacked: false,
        hasChangedPosition: false,
        attachedMaterialIds: [],
        counters: {},
      };
    }
  };

  populateDeck('P1', options.p1.mainDeck, options.p1.extraDeck);
  populateDeck('P2', options.p2.mainDeck, options.p2.extraDeck);

  // Draw starting hands
  drawCards(state, 'P1', format.startingHandSize, events);
  drawCards(state, 'P2', format.startingHandSize, events);

  // Duel Tower Relic start-of-duel triggers
  for (const pid of ['P1', 'P2'] as PlayerId[]) {
    const relics = state.players[pid].relics ?? [];
    if (relics.includes('millennium_necklace')) {
      drawCards(state, pid, 1, events);
      events.push({
        type: 'LOG',
        message: `🔮 Millennium Necklace! ${state.players[pid].name} vuče +1 dodatnu početnu kartu!`,
      });
    }
    if (relics.includes('shield_of_pharaoh')) {
      changeLP(state, pid, 1000, 'EFFECT', events);
    }
  }

  // Trigger Passive Start-of-Duel Duel Links Skills (e.g. Peak Performance, Power of Dark, Field of the Warriors)
  for (const pid of ['P1', 'P2'] as PlayerId[]) {
    const p = state.players[pid];
    if (p.skillId) {
      const skill = getSkillDefinition(p.skillId);
      if (skill.kind === 'PASSIVE_START_OF_DUEL' && p.skillUsesRemaining > 0) {
        p.skillUsesRemaining -= 1;
        events.push({
          type: 'SKILL_ACTIVATED',
          playerId: pid,
          skillId: skill.id,
          skillName: skill.name,
          dialogue: getSkillDialogue(p.characterId),
        });
        skill.execute(state, pid, events);
      }
    }
  }

  events.push({ type: 'TURN_STARTED', turnNumber: 1, playerId: 'P1' });
  if (format.firstTurnPlayerDraws) {
    drawCards(state, 'P1', 1, events);
  }
  events.push({ type: 'PHASE_CHANGED', phase: 'MAIN1', playerId: 'P1' });

  return { state, events };
}

/**
 * Create a live playable 1-Turn Duel Puzzle / Learn Retro+ Academy scenario!
 * Starts on Turn 2 Main Phase 1 so P1 can immediately enter Battle Phase and execute combos.
 */
export function createPuzzleGame(puzzle: DuelPuzzleDefinition): {
  state: GameState;
  events: GameEvent[];
} {
  registerDmCardEffects();
  registerDmPhase2Effects();

  const p1Char = getCharacter(puzzle.playerCharacterId);
  const p2Char = getCharacter(puzzle.opponentCharacterId);
  const format = FORMAT_CONFIGS[puzzle.formatId ?? 'CLASSIC_DM'];

  const state: GameState = {
    matchId: `puzzle_${puzzle.id}_${Date.now()}`,
    format,
    rngState: 424242,
    turnNumber: 2,
    activePlayerId: 'P1',
    phase: 'MAIN1',
    players: {
      P1: {
        id: 'P1',
        name: p1Char.name,
        lp: puzzle.p1Lp,
        normalSummonUsed: false,
        accentColor: p1Char.accentColor,
        aceCardId: p1Char.aceCardId,
        portraitUrl: p1Char.portraitUrl,
        characterId: p1Char.id,
        skillUsesRemaining: 0,
      },
      P2: {
        id: 'P2',
        name: `${p2Char.name} (Puzzle)`,
        lp: puzzle.p2Lp,
        normalSummonUsed: false,
        accentColor: p2Char.accentColor,
        aceCardId: p2Char.aceCardId,
        portraitUrl: p2Char.portraitUrl,
        characterId: p2Char.id,
        skillUsesRemaining: 0,
      },
    },
    cards: {},
    deckOrder: { P1: [], P2: [] },
    gyOrder: { P1: [], P2: [] },
    chain: [],
    priorityPlayerId: 'P1',
    pendingPrompt: null,
    pendingBattle: null,
    pendingTriggers: [],
    continuousModifiers: [],
    winnerId: null,
    nextSeq: 1,
  };

  const addCard = (
    ownerId: PlayerId,
    cardId: number,
    zone: CardInstance['zone'],
    opts?: {
      slotIndex?: number;
      position?: BattlePosition;
      faceUp?: boolean;
      turnPlaced?: number;
    },
  ) => {
    const id = nextId(state, `${ownerId}_pz`);
    state.cards[id] = {
      instanceId: id,
      cardId,
      ownerId,
      controllerId: ownerId,
      zone,
      slotIndex: opts?.slotIndex,
      position: opts?.position,
      faceUp: opts?.faceUp ?? zone !== 'DECK',
      turnPlaced: opts?.turnPlaced ?? 1,
      hasAttacked: false,
      hasChangedPosition: false,
      attachedMaterialIds: [],
      counters: {},
    };
    if (zone === 'DECK') state.deckOrder[ownerId].push(id);
    if (zone === 'GY') state.gyOrder[ownerId].push(id);
    return id;
  };

  for (let i = 0; i < 6; i++) {
    addCard('P1', 91152256, 'DECK', { faceUp: false, turnPlaced: 0 });
    addCard('P2', 97590747, 'DECK', { faceUp: false, turnPlaced: 0 });
  }

  for (const cid of puzzle.p1Hand) addCard('P1', cid, 'HAND', { faceUp: true });
  puzzle.p1FieldMonsters.forEach((m, idx) =>
    addCard('P1', m.cardId, 'MONSTER', {
      slotIndex: idx,
      position: m.position ?? 'ATK',
      faceUp: m.faceUp ?? true,
      turnPlaced: 1,
    }),
  );
  puzzle.p1SpellTraps.forEach((st, idx) =>
    addCard('P1', st.cardId, 'SPELL_TRAP', {
      slotIndex: idx,
      faceUp: st.faceUp ?? false,
      turnPlaced: 1,
    }),
  );
  for (const cid of puzzle.p1ExtraDeck) {
    addCard('P1', cid, 'EXTRA', { faceUp: false, turnPlaced: 0 });
  }
  for (const cid of puzzle.p1Gy) addCard('P1', cid, 'GY', { faceUp: true });

  puzzle.p2FieldMonsters.forEach((m, idx) =>
    addCard('P2', m.cardId, 'MONSTER', {
      slotIndex: idx,
      position: m.position ?? 'ATK',
      faceUp: m.faceUp ?? true,
      turnPlaced: 1,
    }),
  );
  puzzle.p2SpellTraps.forEach((st, idx) =>
    addCard('P2', st.cardId, 'SPELL_TRAP', {
      slotIndex: idx,
      faceUp: st.faceUp ?? false,
      turnPlaced: 1,
    }),
  );
  for (const cid of puzzle.p2Gy) addCard('P2', cid, 'GY', { faceUp: true });

  const events: GameEvent[] = [
    { type: 'GAME_STARTED', format: format.id },
    { type: 'TURN_STARTED', playerId: 'P1', turnNumber: 2 },
    { type: 'PHASE_CHANGED', phase: 'MAIN1', playerId: 'P1' },
  ];
  return { state, events };
}

/**
 * Pure dispatcher: clones incoming state, validates & executes the action,
 * runs state-based checks, and returns { state, events, error? }.
 */
export function dispatchAction(
  prevState: GameState,
  action: GameAction,
): DispatchResult {
  const state: GameState = structuredClone(prevState);
  const events: GameEvent[] = [];

  if (state.winnerId) {
    return { state, events, error: 'Duel je već završen.' };
  }

  // If a PendingPrompt is active, ONLY SUBMIT_CHOICE from the target player is allowed
  if (state.pendingPrompt) {
    if (action.type !== 'SUBMIT_CHOICE') {
      return {
        state,
        events,
        error: 'Moraš prvo da odgovoriš na aktivan izbor.',
      };
    }
    if (action.playerId !== state.pendingPrompt.playerId) {
      return { state, events, error: 'Nije tvoj red za ovaj izbor.' };
    }
    if (action.promptId !== state.pendingPrompt.id) {
      return { state, events, error: 'Nevažeći prompt ID.' };
    }
    const err = handleSubmitChoice(state, action, events);
    if (err) return { state: prevState, events: [], error: err };
    runStateBasedChecks(state, events);
    return { state, events };
  }

  // Outside prompts, only the active player can take main actions
  if (action.playerId !== state.activePlayerId) {
    return { state, events, error: 'Nije tvoj potez.' };
  }

  let error: string | undefined;

  switch (action.type) {
    case 'NORMAL_SUMMON':
      error = handleNormalSummon(state, action, events);
      break;
    case 'FLIP_SUMMON':
      error = handleFlipSummon(state, action, events);
      break;
    case 'CHANGE_POSITION':
      error = handleChangePosition(state, action, events);
      break;
    case 'SET_SPELL_TRAP':
      error = handleSetSpellTrap(state, action, events);
      break;
    case 'ACTIVATE_CARD':
      error = handleActivateCard(state, action, events);
      break;
    case 'DECLARE_ATTACK':
      error = handleDeclareAttack(state, action, events);
      break;
    case 'CHANGE_PHASE':
      error = handleChangePhase(state, action, events);
      break;
    case 'ACTIVATE_SKILL':
      error = handleActivateSkill(state, action, events);
      break;
    case 'SYNCHRO_SUMMON':
      error = handleSynchroSummon(state, action, events);
      break;
    case 'XYZ_SUMMON':
      error = handleXyzSummon(state, action, events);
      break;
    case 'LINK_SUMMON':
      error = handleLinkSummon(state, action, events);
      break;
    case 'SET_PENDULUM_SCALE':
      error = handleSetPendulumScale(state, action, events);
      break;
    case 'PENDULUM_SUMMON':
      error = handlePendulumSummon(state, action, events);
      break;
    case 'SUBMIT_CHOICE':
      error = 'Trenutno nema aktivnog izbora.';
      break;
  }

  if (error) {
    return { state: prevState, events: [], error };
  }

  runStateBasedChecks(state, events);
  return { state, events };
}

// ============================================================================
// ACTION HANDLERS
// ============================================================================

function isMainPhase(phase: Phase): boolean {
  return phase === 'MAIN1' || phase === 'MAIN2';
}

function handleActivateSkill(
  state: GameState,
  action: Extract<GameAction, { type: 'ACTIVATE_SKILL' }>,
  events: GameEvent[],
): string | undefined {
  if (!canActivatePlayerSkill(state, action.playerId)) {
    return 'Uslovi za aktivaciju veštine trenutno nisu ispunjeni.';
  }
  const player = state.players[action.playerId];
  const skill = getSkillDefinition(player.skillId!);
  player.skillUsesRemaining -= 1;
  events.push({
    type: 'SKILL_ACTIVATED',
    playerId: action.playerId,
    skillId: skill.id,
    skillName: skill.name,
    dialogue: getSkillDialogue(player.characterId),
  });
  skill.execute(state, action.playerId, events);
  runStateBasedChecks(state, events);
  return undefined;
}

function handleSynchroSummon(
  state: GameState,
  action: Extract<GameAction, { type: 'SYNCHRO_SUMMON' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Synchro Summon je moguć samo u Main Phase.';
  }
  const synchro = state.cards[action.synchroInstanceId];
  if (
    !synchro ||
    synchro.controllerId !== action.playerId ||
    synchro.zone !== 'EXTRA'
  ) {
    return 'Synchro čudovište mora biti u tvom Extra Deck-u.';
  }
  const materials = getSynchroMaterialCombo(
    state,
    action.playerId,
    synchro.cardId,
  );
  if (!materials) {
    return 'Nemaš odgovarajući Tuner + non-Tuner zbir Levela na tabli.';
  }

  for (const mId of materials) {
    sendToGY(state, mId, events);
  }

  const slot = getFreeSlot(state, action.playerId, 'MONSTER');
  if (slot === null) {
    return 'Nema slobodne Monster zone.';
  }

  synchro.zone = 'MONSTER';
  synchro.slotIndex = slot;
  synchro.position = 'ATK';
  synchro.faceUp = true;
  synchro.turnSummoned = state.turnNumber;
  synchro.turnPlaced = state.turnNumber;
  synchro.hasAttacked = false;
  synchro.hasChangedPosition = false;

  // Junk Warrior (60800381): gains ATK equal to total ATK of all Lv <= 2 monsters you control!
  if (synchro.cardId === 60800381) {
    const lv2Bonus = getCardsInZone(state, action.playerId, 'MONSTER')
      .filter(
        (c) =>
          c.instanceId !== synchro.instanceId &&
          c.faceUp &&
          (getCardDefinition(c.cardId).level ?? 99) <= 2,
      )
      .reduce((acc, c) => acc + getEffectiveStats(state, c.instanceId).atk, 0);
    if (lv2Bonus > 0) {
      synchro.counters.bonusAtk = (synchro.counters.bonusAtk ?? 0) + lv2Bonus;
    }
  }

  const summonEvent: GameEvent = {
    type: 'MONSTER_SUMMONED',
    playerId: action.playerId,
    cardInstanceId: synchro.instanceId,
    cardId: synchro.cardId,
    summonType: 'SYNCHRO',
    position: 'ATK',
  };
  events.push(summonEvent);
  events.push({
    type: 'LOG',
    message: `SYNCHRO SUMMON! ${state.players[action.playerId].name} priziva ${getCardDefinition(synchro.cardId).name}!`,
  });

  openChainWindow(
    state,
    getOpponent(action.playerId),
    {
      windowType: 'POST_SUMMON',
      triggerEvent: summonEvent,
      passedPlayers: [],
    },
    events,
  );
  return undefined;
}

function handleXyzSummon(
  state: GameState,
  action: Extract<GameAction, { type: 'XYZ_SUMMON' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Xyz Summon je moguć samo u Main Phase.';
  }
  const xyz = state.cards[action.xyzInstanceId];
  if (!xyz || xyz.controllerId !== action.playerId || xyz.zone !== 'EXTRA') {
    return 'Xyz čudovište mora biti u tvom Extra Deck-u.';
  }
  const materials = getXyzMaterialCombo(state, action.playerId, xyz.cardId);
  if (!materials) {
    return 'Potrebna su 2 čudovišta istog Levela na tabli za Xyz Overlay!';
  }

  // Stack materials under the Xyz Monster as Overlay Units!
  for (const mId of materials) {
    const m = state.cards[mId];
    if (m) {
      m.zone = 'XYZ_MATERIAL';
      m.slotIndex = undefined;
      m.position = undefined;
      m.faceUp = false;
    }
  }

  const slot = getFreeSlot(state, action.playerId, 'MONSTER');
  if (slot === null) {
    return 'Nema slobodne Monster zone.';
  }

  xyz.zone = 'MONSTER';
  xyz.slotIndex = slot;
  xyz.position = 'ATK';
  xyz.faceUp = true;
  xyz.turnSummoned = state.turnNumber;
  xyz.turnPlaced = state.turnNumber;
  xyz.hasAttacked = false;
  xyz.hasChangedPosition = false;
  xyz.attachedMaterialIds = [...materials];

  const summonEvent: GameEvent = {
    type: 'MONSTER_SUMMONED',
    playerId: action.playerId,
    cardInstanceId: xyz.instanceId,
    cardId: xyz.cardId,
    summonType: 'XYZ',
    position: 'ATK',
  };
  events.push(summonEvent);
  events.push({
    type: 'LOG',
    message: `XYZ SUMMON! ${state.players[action.playerId].name} preklapa 2 čudovišta i priziva ${getCardDefinition(xyz.cardId).name} (2 Overlay Units)!`,
  });

  openChainWindow(
    state,
    getOpponent(action.playerId),
    {
      windowType: 'POST_SUMMON',
      triggerEvent: summonEvent,
      passedPlayers: [],
    },
    events,
  );
  return undefined;
}

function handleLinkSummon(
  state: GameState,
  action: Extract<GameAction, { type: 'LINK_SUMMON' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Link Summon je moguć samo u Main Phase.';
  }
  const linkCard = state.cards[action.linkInstanceId];
  if (
    !linkCard ||
    linkCard.controllerId !== action.playerId ||
    linkCard.zone !== 'EXTRA'
  ) {
    return 'Link čudovište mora biti u tvom Extra Deck-u.';
  }
  const materials = getLinkMaterialCombo(state, action.playerId, linkCard.cardId);
  if (!materials) {
    return 'Nemaš dovoljno čudovišta na tabli za Link Summon!';
  }

  for (const mId of materials) {
    sendToGY(state, mId, events, 'EFFECT');
  }

  const slot = getFreeSlot(state, action.playerId, 'MONSTER');
  if (slot === null) {
    return 'Nema slobodne Monster zone.';
  }

  linkCard.zone = 'MONSTER';
  linkCard.slotIndex = slot;
  linkCard.position = 'ATK';
  linkCard.faceUp = true;
  linkCard.turnSummoned = state.turnNumber;
  linkCard.turnPlaced = state.turnNumber;
  linkCard.hasAttacked = false;
  linkCard.hasChangedPosition = false;
  linkCard.attachedMaterialIds = [];

  const def = getCardDefinition(linkCard.cardId);

  // Link Summon Signature Triggers (Accesscode Talker, Knightmare Phoenix, Knightmare Unicorn)
  if (linkCard.cardId === 86066372) {
    linkCard.counters.bonusAtk = (linkCard.counters.bonusAtk ?? 0) + 2000;
    const opp = getOpponent(action.playerId);
    const oppTarget =
      getCardsInZone(state, opp, 'MONSTER')[0] ??
      getCardsInZone(state, opp, 'SPELL_TRAP')[0];
    if (oppTarget) {
      sendToGY(state, oppTarget.instanceId, events, 'EFFECT');
    }
    events.push({
      type: 'LOG',
      message: `⚡ ACCESSCODE TALKER! Dobija +2000 ATK (4300 ATK) i uništava protivničku kartu!`,
    });
  } else if (linkCard.cardId === 2857636) {
    const opp = getOpponent(action.playerId);
    const oppSt = getCardsInZone(state, opp, 'SPELL_TRAP')[0];
    if (oppSt) {
      sendToGY(state, oppSt.instanceId, events, 'EFFECT');
      events.push({
        type: 'LOG',
        message: `🔥 Knightmare Phoenix uništava protivničku Spell/Trap kartu!`,
      });
    }
  } else if (linkCard.cardId === 38342335) {
    const opp = getOpponent(action.playerId);
    const oppTarget =
      getCardsInZone(state, opp, 'MONSTER')[0] ??
      getCardsInZone(state, opp, 'SPELL_TRAP')[0];
    if (oppTarget) {
      sendToGY(state, oppTarget.instanceId, events, 'EFFECT');
      events.push({
        type: 'LOG',
        message: `🦄 Knightmare Unicorn uklanja protivničku kartu sa table!`,
      });
    }
  }

  const summonEvent: GameEvent = {
    type: 'MONSTER_SUMMONED',
    playerId: action.playerId,
    cardInstanceId: linkCard.instanceId,
    cardId: linkCard.cardId,
    summonType: 'LINK',
    position: 'ATK',
  };
  events.push(summonEvent);
  events.push({
    type: 'LOG',
    message: `LINK SUMMON! ${state.players[action.playerId].name} povezuje ${materials.length} čudovišta u LINK-${def.linkVal ?? materials.length}: ${def.name}!`,
  });

  openChainWindow(
    state,
    getOpponent(action.playerId),
    {
      windowType: 'POST_SUMMON',
      triggerEvent: summonEvent,
      passedPlayers: [],
    },
    events,
  );
  return undefined;
}

function handleSetPendulumScale(
  state: GameState,
  action: Extract<GameAction, { type: 'SET_PENDULUM_SCALE' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Pendulum Scale možeš postaviti samo u Main Phase.';
  }
  const card = state.cards[action.cardInstanceId];
  if (!card || card.controllerId !== action.playerId || card.zone !== 'HAND') {
    return 'Pendulum karta mora biti u tvojoj ruci.';
  }
  const def = getCardDefinition(card.cardId);
  if (def.frameType !== 'pendulum' || def.pendulumScale === undefined) {
    return 'Ova karta nije Pendulum čudovište.';
  }

  const hasLeft = getCardsInZone(state, action.playerId, 'PENDULUM_L').length > 0;
  const hasRight = getCardsInZone(state, action.playerId, 'PENDULUM_R').length > 0;
  const chosenSide: 'L' | 'R' | null =
    action.side === 'L' && !hasLeft
      ? 'L'
      : action.side === 'R' && !hasRight
        ? 'R'
        : !hasLeft
          ? 'L'
          : !hasRight
            ? 'R'
            : null;

  if (!chosenSide) {
    return 'Obe Pendulum Scale zone su već popunjene!';
  }

  card.zone = chosenSide === 'L' ? 'PENDULUM_L' : 'PENDULUM_R';
  card.faceUp = true;
  card.slotIndex = chosenSide === 'L' ? 0 : 1;
  card.turnPlaced = state.turnNumber;

  events.push({
    type: 'PENDULUM_SCALE_SET',
    playerId: action.playerId,
    cardInstanceId: card.instanceId,
    cardId: card.cardId,
    side: chosenSide,
    scale: def.pendulumScale,
  });
  events.push({
    type: 'LOG',
    message: `🔮 ${state.players[action.playerId].name} postavlja ${def.name} u ${chosenSide === 'L' ? 'Levu' : 'Desnu'} Pendulum Zonu (Scale ${def.pendulumScale})!`,
  });
  return undefined;
}

function handlePendulumSummon(
  state: GameState,
  action: Extract<GameAction, { type: 'PENDULUM_SUMMON' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Pendulum Summon je moguć samo u Main Phase.';
  }
  const candidates = getPendulumSummonableCards(state, action.playerId);
  if (candidates.length === 0) {
    return 'Nemaš odgovarajuća čudovišta između tvojih Pendulum skala!';
  }

  const freeSlots =
    state.format.monsterZoneCount -
    getCardsInZone(state, action.playerId, 'MONSTER').length;
  const maxPick = Math.min(freeSlots, candidates.length);
  const scales = getPendulumScales(state, action.playerId);

  if (candidates.length === 1) {
    return executePendulumSummon(state, action.playerId, [candidates[0].instanceId], events);
  }

  state.pendingPrompt = {
    id: nextId(state, 'prompt'),
    playerId: action.playerId,
    kind: 'SELECT_CARDS',
    title: `PENDULUM SUMMON (★${scales.minLevel}–★${scales.maxLevel})`,
    description: `Izaberi 1 do ${maxPick} čudovišta za istovremeni Pendulum Summon!`,
    min: 1,
    max: maxPick,
    validCardIds: candidates.map((c) => c.instanceId),
    context: {
      type: 'PENDULUM_SUMMON_SELECT',
      playerId: action.playerId,
    },
  };
  return undefined;
}

function executePendulumSummon(
  state: GameState,
  playerId: PlayerId,
  chosenIds: string[],
  events: GameEvent[],
): string | undefined {
  if (chosenIds.length === 0) return 'Izaberi bar 1 čudovište za Pendulum Summon.';
  state.players[playerId].pendulumSummonUsed = true;

  let lastSummonEvent: GameEvent | null = null;
  const names: string[] = [];

  for (const cid of chosenIds) {
    const slot = getFreeSlot(state, playerId, 'MONSTER');
    if (slot === null) break;
    const card = state.cards[cid];
    if (!card) continue;
    card.zone = 'MONSTER';
    card.slotIndex = slot;
    card.position = 'ATK';
    card.faceUp = true;
    card.turnSummoned = state.turnNumber;
    card.turnPlaced = state.turnNumber;
    card.hasAttacked = false;
    card.hasChangedPosition = false;
    names.push(getCardDefinition(card.cardId).name);
    lastSummonEvent = {
      type: 'MONSTER_SUMMONED',
      playerId,
      cardInstanceId: card.instanceId,
      cardId: card.cardId,
      summonType: 'PENDULUM',
      position: 'ATK',
    };
    events.push(lastSummonEvent);
  }

  events.push({
    type: 'LOG',
    message: `🌈 PENDULUM SUMMON! ${state.players[playerId].name} istovremeno priziva: ${names.join(', ')}!`,
  });

  if (lastSummonEvent) {
    openChainWindow(
      state,
      getOpponent(playerId),
      {
        windowType: 'POST_SUMMON',
        triggerEvent: lastSummonEvent,
        passedPlayers: [],
      },
      events,
    );
  }
  return undefined;
}

function handleNormalSummon(
  state: GameState,
  action: Extract<GameAction, { type: 'NORMAL_SUMMON' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Normal Summon / Set je moguć samo u Main Phase.';
  }
  const player = state.players[action.playerId];
  if (player.normalSummonUsed && !state.format.unlimitedNormalSummons) {
    return 'Već si iskoristio Normal Summon / Set u ovom potezu.';
  }

  const card = state.cards[action.cardInstanceId];
  if (!card || card.controllerId !== action.playerId || card.zone !== 'HAND') {
    return 'Karta mora biti u tvojoj ruci.';
  }

  const def = getCardDefinition(card.cardId);
  if (def.cardType !== 'MONSTER') {
    return 'Samo čudovišta mogu biti Normal Summon-ovana.';
  }

  const tributesNeeded = getTributeRequirement(card.cardId);
  const myMonsters = getCardsInZone(state, action.playerId, 'MONSTER');

  if (tributesNeeded > 0) {
    if (myMonsters.length < tributesNeeded) {
      return `Potrebno je ${tributesNeeded} čudovišta za Tribute Summon.`;
    }
    // Open Tribute selection prompt
    state.pendingPrompt = {
      id: nextId(state, 'prompt'),
      playerId: action.playerId,
      kind: 'SELECT_CARDS',
      title: `Tribute Summon — Izaberi ${tributesNeeded} čudovišt${tributesNeeded === 1 ? 'e' : 'a'}`,
      description: `Žrtvuj ${tributesNeeded} čudovišt${tributesNeeded === 1 ? 'e' : 'a'} sa svoje table za ${def.name}.`,
      min: tributesNeeded,
      max: tributesNeeded,
      validCardIds: myMonsters.map((m) => m.instanceId),
      context: {
        type: 'TRIBUTE_SUMMON',
        cardInstanceId: card.instanceId,
        position: action.faceUp ? 'ATK' : 'DEF',
        faceUp: action.faceUp,
        tributeCount: tributesNeeded,
      },
    };
    return undefined;
  }

  const slot = getFreeSlot(state, action.playerId, 'MONSTER');
  if (slot === null) {
    return 'Nemaš slobodnu Monster zonu.';
  }

  completeNormalSummon(
    state,
    action.playerId,
    card,
    slot,
    action.faceUp ? 'ATK' : 'DEF',
    action.faceUp,
    false,
    events,
  );
  return undefined;
}

function completeNormalSummon(
  state: GameState,
  playerId: PlayerId,
  card: CardInstance,
  slot: number,
  position: BattlePosition,
  faceUp: boolean,
  wasTribute: boolean,
  events: GameEvent[],
): void {
  if (!state.format.unlimitedNormalSummons) {
    state.players[playerId].normalSummonUsed = true;
  }
  card.zone = 'MONSTER';
  card.controllerId = playerId;
  card.slotIndex = slot;
  card.position = position;
  card.faceUp = faceUp;
  card.turnPlaced = state.turnNumber;
  card.turnSummoned = state.turnNumber;
  card.hasAttacked = false;
  card.hasChangedPosition = false;

  if (faceUp) {
    const summonEvent: GameEvent = {
      type: 'MONSTER_SUMMONED',
      playerId,
      cardInstanceId: card.instanceId,
      cardId: card.cardId,
      summonType: wasTribute ? 'TRIBUTE' : 'NORMAL',
      position,
    };
    events.push(summonEvent);
    runStateBasedChecks(state, events);
    if (!state.winnerId) {
      openChainWindow(state, getOpponent(playerId), {
        windowType: 'POST_SUMMON',
        triggerEvent: summonEvent,
        passedPlayers: [],
      }, events);
    }
  } else {
    events.push({
      type: 'MONSTER_SET',
      playerId,
      cardInstanceId: card.instanceId,
    });
    runStateBasedChecks(state, events);
    processPendingTriggers(state, events);
  }
}

function handleFlipSummon(
  state: GameState,
  action: Extract<GameAction, { type: 'FLIP_SUMMON' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Flip Summon je moguć samo u Main Phase.';
  }
  const card = state.cards[action.cardInstanceId];
  if (
    !card ||
    card.controllerId !== action.playerId ||
    card.zone !== 'MONSTER' ||
    card.faceUp
  ) {
    return 'Karta mora biti tvoje face-down čudovište na tabli.';
  }
  if (card.turnPlaced >= state.turnNumber) {
    return 'Ne možeš Flip Summon-ovati čudovište u istom potezu kada je postavljeno.';
  }
  if (card.hasChangedPosition) {
    return 'Ovo čudovište je već promenilo poziciju u ovom potezu.';
  }

  card.faceUp = true;
  card.position = 'ATK';
  card.hasChangedPosition = true;
  card.turnSummoned = state.turnNumber;

  const flipEvent: GameEvent = {
    type: 'MONSTER_FLIPPED',
    playerId: action.playerId,
    cardInstanceId: card.instanceId,
    cardId: card.cardId,
  };
  const summonEvent: GameEvent = {
    type: 'MONSTER_SUMMONED',
    playerId: action.playerId,
    cardInstanceId: card.instanceId,
    cardId: card.cardId,
    summonType: 'FLIP',
    position: 'ATK',
  };
  events.push(flipEvent, summonEvent);

  // Check if this monster has a FLIP effect — if so, activate it!
  const script = getCardScript(card.cardId);
  const flipEffect = script?.effects.find((e) => e.kind === 'FLIP');
  if (
    flipEffect &&
    flipEffect.canActivate({
      state,
      playerId: action.playerId,
      sourceId: card.instanceId,
      triggerEvent: summonEvent,
    })
  ) {
    beginEffectActivation(
      state,
      action.playerId,
      card.instanceId,
      flipEffect.id,
      events,
      {
        triggerEvent: summonEvent,
        isChainResponse: false,
        chainWindow: {
          windowType: 'POST_SUMMON',
          triggerEvent: summonEvent,
          passedPlayers: [],
        },
      },
    );
    return undefined;
  }

  // Otherwise open Summon Response Window (e.g. Trap Hole)
  openChainWindow(
    state,
    getOpponent(action.playerId),
    {
      windowType: 'POST_SUMMON',
      triggerEvent: summonEvent,
      passedPlayers: [],
    },
    events,
  );
  return undefined;
}

function handleChangePosition(
  state: GameState,
  action: Extract<GameAction, { type: 'CHANGE_POSITION' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Promena pozicije je moguća samo u Main Phase.';
  }
  const card = state.cards[action.cardInstanceId];
  if (
    !card ||
    card.controllerId !== action.playerId ||
    card.zone !== 'MONSTER' ||
    !card.faceUp
  ) {
    return 'Karta mora biti tvoje face-up čudovište na tabli.';
  }
  if (card.turnSummoned === state.turnNumber) {
    return 'Čudovište ne može promeniti poziciju u potezu kad je prizvano.';
  }
  if (card.hasAttacked) {
    return 'Čudovište koje je napalo ne može promeniti poziciju.';
  }
  if (card.hasChangedPosition) {
    return 'Čudovište je već promenilo poziciju u ovom potezu.';
  }

  card.position = card.position === 'ATK' ? 'DEF' : 'ATK';
  card.hasChangedPosition = true;
  events.push({
    type: 'POSITION_CHANGED',
    playerId: action.playerId,
    cardInstanceId: card.instanceId,
    position: card.position,
  });
  return undefined;
}

function handleSetSpellTrap(
  state: GameState,
  action: Extract<GameAction, { type: 'SET_SPELL_TRAP' }>,
  events: GameEvent[],
): string | undefined {
  if (!isMainPhase(state.phase)) {
    return 'Setovanje Spell/Trap karata je moguće samo u Main Phase.';
  }
  const card = state.cards[action.cardInstanceId];
  if (!card || card.controllerId !== action.playerId || card.zone !== 'HAND') {
    return 'Karta mora biti u tvojoj ruci.';
  }
  const def = getCardDefinition(card.cardId);
  if (def.cardType !== 'SPELL' && def.cardType !== 'TRAP') {
    return 'Samo Spell i Trap karte mogu biti postavljene u Spell/Trap zonu.';
  }

  if (def.spellType === 'Field') {
    // Replace existing Field Spell of this player
    const existingField = getCardsInZone(state, action.playerId, 'FIELD');
    for (const f of existingField) {
      sendToGY(state, f.instanceId, events);
    }
    card.zone = 'FIELD';
    card.slotIndex = 0;
  } else {
    const slot = getFreeSlot(state, action.playerId, 'SPELL_TRAP');
    if (slot === null) {
      return 'Nemaš slobodnu Spell/Trap zonu.';
    }
    card.zone = 'SPELL_TRAP';
    card.slotIndex = slot;
  }

  card.faceUp = false;
  card.turnPlaced = state.turnNumber;
  events.push({
    type: 'SPELL_TRAP_SET',
    playerId: action.playerId,
    cardInstanceId: card.instanceId,
  });
  return undefined;
}

function handleActivateCard(
  state: GameState,
  action: Extract<GameAction, { type: 'ACTIVATE_CARD' }>,
  events: GameEvent[],
): string | undefined {
  const card = state.cards[action.cardInstanceId];
  if (!card || card.controllerId !== action.playerId) {
    return 'Ne kontrolišeš ovu kartu.';
  }
  const def = getCardDefinition(card.cardId);
  const script = getCardScript(card.cardId);
  if (!script || script.effects.length === 0) {
    return 'Ova karta nema aktivacioni efekat.';
  }

  const effect = action.effectId
    ? script.effects.find((e) => e.id === action.effectId)
    : script.effects[0];
  if (!effect) return 'Efekat nije pronađen.';

  // Validate timing & zone
  if (def.cardType === 'SPELL') {
    const isQuickPlay = def.spellType === 'Quick-Play';
    if (!isQuickPlay && !isMainPhase(state.phase)) {
      return 'Ova Spell karta se može aktivirati samo u Main Phase.';
    }
    if (card.zone === 'HAND') {
      if (def.spellType !== 'Field' && getFreeSlot(state, action.playerId, 'SPELL_TRAP') === null) {
        return 'Nemaš slobodnu Spell/Trap zonu.';
      }
    } else if (card.zone === 'SPELL_TRAP' || card.zone === 'FIELD') {
      if (card.faceUp) {
        return 'Ova karta je već aktivirana na tabli.';
      }
      if (isQuickPlay && card.turnPlaced >= state.turnNumber) {
        return 'Setovana Quick-Play Spell karta ne može se aktivirati u istom potezu.';
      }
    } else {
      return 'Spell kartu možeš aktivirati iz ruke ili sa table.';
    }
  } else if (def.cardType === 'TRAP') {
    if (isJinzoActive(state)) {
      return 'Jinzo je na tabli — Trap karte ne mogu da se aktiviraju!';
    }
    const isHandImperm =
      card.cardId === 10045474 &&
      card.zone === 'HAND' &&
      getCardsInZone(state, action.playerId, 'MONSTER').length === 0 &&
      getCardsInZone(state, action.playerId, 'SPELL_TRAP').length === 0;
    if (!isHandImperm && (card.zone !== 'SPELL_TRAP' || card.faceUp)) {
      return 'Trap karta mora biti postavljena (Set) na tabli pre aktivacije.';
    }
    if (!isHandImperm && card.turnPlaced >= state.turnNumber) {
      return 'Trap karta se ne može aktivirati u istom potezu kada je postavljena.';
    }
    if (effect.triggers && effect.triggers.length > 0) {
      return 'Ova Trap karta se aktivira samo kao odgovor na odgovarajući događaj.';
    }
  } else if (def.cardType === 'MONSTER') {
    // Support Ignition Monster Effects on field AND Hand Special Summon effects (Cyber Dragon, Quickdraw Synchron)
    if (!isMainPhase(state.phase)) {
      return 'Efekat ovog čudovišta se aktivira samo u Main Phase.';
    }
    const isFieldIgnition = card.zone === 'MONSTER' && card.faceUp;
    const isHandSS =
      card.zone === 'HAND' &&
      (card.cardId === 70095154 ||
        card.cardId === 20932152 ||
        card.cardId === 97268402 ||
        card.cardId === 23434538 ||
        card.cardId === 59438930 ||
        card.cardId === 38517737 ||
        card.cardId === 17393207 ||
        card.cardId === 79856792);
    if ((!isFieldIgnition && !isHandSS) || effect.kind !== 'ACTIVATION') {
      return 'Ova karta se ne aktivira ručno na ovaj način.';
    }
  } else {
    return 'Ova karta se ne aktivira ručno na ovaj način.';
  }

  if (
    !effect.canActivate({
      state,
      playerId: action.playerId,
      sourceId: card.instanceId,
    })
  ) {
    return 'Uslovi za aktivaciju ove karte trenutno nisu ispunjeni.';
  }

  // Place card face-up on field if Spell/Trap from HAND or face-down
  if (def.cardType === 'SPELL' || def.cardType === 'TRAP') {
    placeActivatedSpellTrapOnField(state, action.playerId, card, events);
  }

  // Special flow for Polymerization: pick Fusion monster & materials
  if (card.cardId === 24094653) {
    const summonables = getSummonableFusionMonsters(state, action.playerId);
    if (summonables.length === 1) {
      const fusion = summonables[0];
      const materials = getFusionMaterialMatches(
        state,
        action.playerId,
        fusion.cardId,
      );
      if (!materials) return 'Nemaš potrebne Fusion materijale.';
      pushChainLink(
        state,
        {
          cardInstanceId: card.instanceId,
          cardId: card.cardId,
          playerId: action.playerId,
          effectId: effect.id,
          spellSpeed: effect.spellSpeed,
          targetIds: [],
          extraData: {
            fusionInstanceId: fusion.instanceId,
            materialIds: materials,
          },
        },
        events,
      );
      return undefined;
    }
    state.pendingPrompt = {
      id: nextId(state, 'prompt'),
      playerId: action.playerId,
      kind: 'SELECT_CARDS',
      title: 'Polymerization — Izaberi Fusion čudovište',
      description: 'Izaberi Fusion čudovište iz Extra Deck-a koje želiš da prizoveš.',
      min: 1,
      max: 1,
      validCardIds: summonables.map((c) => c.instanceId),
      context: {
        type: 'FUSION_SELECT_MONSTER',
        polyInstanceId: card.instanceId,
        playerId: action.playerId,
      },
    };
    return undefined;
  }

  beginEffectActivation(state, action.playerId, card.instanceId, effect.id, events, {
    isChainResponse: false,
  });
  return undefined;
}

function handleDeclareAttack(
  state: GameState,
  action: Extract<GameAction, { type: 'DECLARE_ATTACK' }>,
  events: GameEvent[],
): string | undefined {
  if (state.phase !== 'BATTLE') {
    return 'Napad je moguć samo u Battle Phase.';
  }
  if (state.turnNumber === 1 && !state.format.firstTurnCanAttack) {
    return 'Prvi igrač ne može da napada u 1. potezu.';
  }
  if (isSwordsBlockingAttacks(state, action.playerId)) {
    return 'Swords of Revealing Light blokira tvoje napade!';
  }

  const attacker = state.cards[action.attackerId];
  if (
    !attacker ||
    attacker.controllerId !== action.playerId ||
    attacker.zone !== 'MONSTER' ||
    !attacker.faceUp ||
    attacker.position !== 'ATK'
  ) {
    return 'Samo tvoje face-up čudovište u Attack poziciji može da napada.';
  }
  if (attacker.hasAttacked) {
    return 'Ovo čudovište je već napalo u ovom potezu.';
  }

  const opp = getOpponent(action.playerId);
  const oppMonsters = getCardsInZone(state, opp, 'MONSTER');

  if (action.targetId === null) {
    if (oppMonsters.length > 0) {
      return 'Ne možeš napasti direktno dok protivnik ima čudovišta na tabli.';
    }
  } else {
    const defender = state.cards[action.targetId];
    if (!defender || defender.controllerId !== opp || defender.zone !== 'MONSTER') {
      return 'Nevažeća meta napada.';
    }
  }

  const attackEvent: GameEvent = {
    type: 'ATTACK_DECLARED',
    attackerPlayerId: action.playerId,
    attackerId: attacker.instanceId,
    attackerCardId: attacker.cardId,
    targetId: action.targetId,
    targetCardId: action.targetId ? state.cards[action.targetId].cardId : null,
  };
  events.push(attackEvent);

  // Duel Tower Relic: Duelist's Burn deals 300 effect damage on attack declaration!
  if ((state.players[action.playerId].relics ?? []).includes('duelist_burn')) {
    changeLP(state, opp, -300, 'EFFECT', events);
  }

  state.pendingBattle = {
    attackerId: attacker.instanceId,
    defenderId: action.targetId,
    attackerPlayerId: action.playerId,
  };

  // Open Attack Declaration Chain Window (Mirror Force, Sakuretsu Armor, Book of Moon, Reinforcements...)
  openChainWindow(
    state,
    opp,
    {
      windowType: 'ATTACK_DECLARATION',
      triggerEvent: attackEvent,
      passedPlayers: [],
    },
    events,
  );
  return undefined;
}

function handleChangePhase(
  state: GameState,
  action: Extract<GameAction, { type: 'CHANGE_PHASE' }>,
  events: GameEvent[],
): string | undefined {
  const { phase, format } = state;
  const target = action.nextPhase;

  const validTransitions: Record<Phase, Phase[]> = {
    DRAW: ['STANDBY'],
    STANDBY: ['MAIN1'],
    MAIN1:
      state.turnNumber === 1 && !format.firstTurnCanAttack
        ? ['END']
        : ['BATTLE', 'END'],
    BATTLE: format.hasMainPhase2 ? ['MAIN2', 'END'] : ['END'],
    MAIN2: ['END'],
    END: ['DRAW'],
  };

  if (!validTransitions[phase].includes(target)) {
    return `Ne možeš preći iz ${phase} u ${target}.`;
  }

  if (target === 'END') {
    state.phase = 'END';
    events.push({ type: 'PHASE_CHANGED', phase: 'END', playerId: state.activePlayerId });

    // Run End Phase cleanup (temporary modifiers, Change of Heart control return)
    runEndPhaseCleanup(state, events);
    if (state.winnerId) return undefined;

    // Start next turn automatically
    startNextTurn(state, events);
    return undefined;
  }

  state.phase = target;
  events.push({ type: 'PHASE_CHANGED', phase: target, playerId: state.activePlayerId });
  return undefined;
}

function startNextTurn(state: GameState, events: GameEvent[]): void {
  const nextPlayer = getOpponent(state.activePlayerId);
  state.activePlayerId = nextPlayer;
  state.priorityPlayerId = nextPlayer;
  state.turnNumber += 1;
  state.players[nextPlayer].normalSummonUsed = false;
  state.players[nextPlayer].pendulumSummonUsed = false;

  events.push({
    type: 'TURN_STARTED',
    turnNumber: state.turnNumber,
    playerId: nextPlayer,
  });

  // Draw Phase (Rush Duel draws up to 5 cards every turn, min 1!)
  state.phase = 'DRAW';
  events.push({ type: 'PHASE_CHANGED', phase: 'DRAW', playerId: nextPlayer });
  const drawCount = state.format.rushDrawToFive
    ? Math.max(1, 5 - getCardsInZone(state, nextPlayer, 'HAND').length)
    : state.ruleTwist === 'DOUBLE_DRAW'
      ? 2
      : 1;
  drawCards(state, nextPlayer, drawCount, events);
  if (state.format.rushDrawToFive && drawCount > 1) {
    events.push({
      type: 'LOG',
      message: `⚡ RUSH DRAW! ${state.players[nextPlayer].name} vuče ${drawCount} karata do pune ruke (5)!`,
    });
  }
  runStateBasedChecks(state, events);
  if (state.winnerId) return;

  // Standby Phase
  state.phase = 'STANDBY';
  events.push({ type: 'PHASE_CHANGED', phase: 'STANDBY', playerId: nextPlayer });

  // Main Phase 1
  state.phase = 'MAIN1';
  events.push({ type: 'PHASE_CHANGED', phase: 'MAIN1', playerId: nextPlayer });
}

// ============================================================================
// PROMPT & EFFECT LIFECYCLE (canActivate -> payCost -> selectTargets -> resolve)
// ============================================================================

function placeActivatedSpellTrapOnField(
  state: GameState,
  playerId: PlayerId,
  card: CardInstance,
  events: GameEvent[],
): void {
  const def = getCardDefinition(card.cardId);
  if (card.zone === 'HAND') {
    if (def.spellType === 'Field') {
      const existing = getCardsInZone(state, playerId, 'FIELD');
      for (const f of existing) {
        sendToGY(state, f.instanceId, events);
      }
      card.zone = 'FIELD';
      card.slotIndex = 0;
    } else {
      const slot = getFreeSlot(state, playerId, 'SPELL_TRAP');
      if (slot !== null) {
        card.zone = 'SPELL_TRAP';
        card.slotIndex = slot;
      }
    }
    card.turnPlaced = state.turnNumber;
  }
  card.faceUp = true;
}

function beginEffectActivation(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  effectId: string,
  events: GameEvent[],
  opts: {
    triggerEvent?: GameEvent;
    isChainResponse: boolean;
    chainWindow?: ChainWindowState;
    extraData?: Record<string, unknown>;
  },
): void {
  const card = state.cards[cardInstanceId];
  const effect = getCardEffect(card.cardId, effectId);
  if (!effect) return;

  // Stage 2: payCost (at activation, before targeting & chaining)
  if (effect.payCost) {
    const cost = effect.payCost({
      state,
      playerId,
      sourceId: cardInstanceId,
      triggerEvent: opts.triggerEvent,
    });
    if (cost) {
      if (cost.type === 'PAY_LP') {
        changeLP(state, playerId, -cost.amount, 'COST', events);
        runStateBasedChecks(state, events);
        if (state.winnerId) return;
      } else if (cost.type === 'DISCARD_HAND') {
        state.pendingPrompt = {
          id: nextId(state, 'prompt'),
          playerId,
          kind: 'SELECT_CARDS',
          title: cost.title ?? 'Odbaci kartu (Cost)',
          description: cost.description,
          min: cost.amount,
          max: cost.amount,
          validCardIds: cost.validCardIds ?? [],
          context: {
            type: 'ACTIVATION_COST',
            cardInstanceId,
            effectId,
            playerId,
            triggerEvent: opts.triggerEvent,
            isChainResponse: opts.isChainResponse,
            chainWindow: opts.chainWindow,
          },
        };
        return;
      }
    }
  }

  continueToSelectTargets(state, playerId, cardInstanceId, effectId, events, opts);
}

function continueToSelectTargets(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
  effectId: string,
  events: GameEvent[],
  opts: {
    triggerEvent?: GameEvent;
    isChainResponse: boolean;
    chainWindow?: ChainWindowState;
    extraData?: Record<string, unknown>;
  },
): void {
  const card = state.cards[cardInstanceId];
  const effect = getCardEffect(card.cardId, effectId);
  if (!effect) return;

  // Stage 3: selectTargets (at activation, BEFORE opponent can chain!)
  if (effect.selectTargets) {
    const targetSpec = effect.selectTargets({
      state,
      playerId,
      sourceId: cardInstanceId,
      triggerEvent: opts.triggerEvent,
    });
    if (targetSpec) {
      if (targetSpec.autoTargets) {
        pushChainLink(
          state,
          {
            cardInstanceId,
            cardId: card.cardId,
            playerId,
            effectId,
            spellSpeed: effect.spellSpeed,
            targetIds: targetSpec.autoTargets,
            triggerEvent: opts.triggerEvent,
            extraData: opts.extraData,
          },
          events,
          opts.chainWindow,
        );
        return;
      }
      state.pendingPrompt = {
        id: nextId(state, 'prompt'),
        playerId,
        kind: 'SELECT_CARDS',
        title: targetSpec.title,
        description: targetSpec.description,
        min: targetSpec.min,
        max: targetSpec.max,
        validCardIds: targetSpec.validCardIds,
        context: {
          type: 'ACTIVATION_TARGET',
          cardInstanceId,
          effectId,
          playerId,
          triggerEvent: opts.triggerEvent,
          isChainResponse: opts.isChainResponse,
          chainWindow: opts.chainWindow,
          extraData: opts.extraData,
        },
      };
      return;
    }
  }

  pushChainLink(
    state,
    {
      cardInstanceId,
      cardId: card.cardId,
      playerId,
      effectId,
      spellSpeed: effect.spellSpeed,
      targetIds: [],
      triggerEvent: opts.triggerEvent,
      extraData: opts.extraData,
    },
    events,
    opts.chainWindow,
  );
}

function pushChainLink(
  state: GameState,
  linkData: {
    cardInstanceId: string;
    cardId: number;
    playerId: PlayerId;
    effectId: string;
    spellSpeed: SpellSpeed;
    targetIds: string[];
    triggerEvent?: GameEvent;
    extraData?: Record<string, unknown>;
  },
  events: GameEvent[],
  existingWindow?: ChainWindowState,
): void {
  const linkNumber = state.chain.length + 1;
  state.chain.push({
    linkNumber,
    cardInstanceId: linkData.cardInstanceId,
    cardId: linkData.cardId,
    playerId: linkData.playerId,
    effectId: linkData.effectId,
    spellSpeed: linkData.spellSpeed,
    targetIds: linkData.targetIds,
    negated: false,
    triggerEvent: linkData.triggerEvent,
    extraData: linkData.extraData,
  });

  events.push({
    type: 'CARD_ACTIVATED',
    playerId: linkData.playerId,
    cardInstanceId: linkData.cardInstanceId,
    cardId: linkData.cardId,
    linkNumber,
  });
  events.push({
    type: 'CHAIN_LINK_ADDED',
    linkNumber,
    playerId: linkData.playerId,
    cardInstanceId: linkData.cardInstanceId,
    cardId: linkData.cardId,
    spellSpeed: linkData.spellSpeed,
  });

  // Pass priority to opponent to allow chaining (Fast Effect Timing)
  const nextWindow: ChainWindowState = {
    windowType: existingWindow?.windowType ?? 'CHAIN_BUILD',
    triggerEvent: existingWindow?.triggerEvent ?? linkData.triggerEvent,
    passedPlayers: [],
  };
  openChainWindow(state, getOpponent(linkData.playerId), nextWindow, events);
}

function getLegalChainResponses(
  state: GameState,
  playerId: PlayerId,
  window: ChainWindowState,
): ChainResponseOption[] {
  const lastLink = state.chain[state.chain.length - 1];
  const minSpellSpeed: SpellSpeed = lastLink
    ? (Math.max(2, lastLink.spellSpeed) as SpellSpeed)
    : 2;

  const alreadyOnChain = new Set(state.chain.map((l) => l.cardInstanceId));
  const options: ChainResponseOption[] = [];

  // 1. Face-down Spell/Trap cards on player's field (placed on a previous turn)
  const setCards = getCardsInZone(state, playerId, 'SPELL_TRAP').filter(
    (c) => !c.faceUp && c.turnPlaced < state.turnNumber && !alreadyOnChain.has(c.instanceId),
  );

  // 2. Quick-Play Spells in Hand (ONLY on player's own turn, with a free S/T slot)
  const handQuickPlays =
    state.activePlayerId === playerId &&
    getFreeSlot(state, playerId, 'SPELL_TRAP') !== null
      ? getCardsInZone(state, playerId, 'HAND').filter((c) => {
          const def = getCardDefinition(c.cardId);
          return def.cardType === 'SPELL' && def.spellType === 'Quick-Play';
        })
      : [];

  // 3. Hand Trap Monsters (Kuriboh, Battle Fader, Ash Blossom, Effect Veiler, Ghost Ogre) + Infinite Impermanence from Hand
  const HAND_TRAP_IDS = new Set([40640057, 19665973, 14558127, 97268402, 59438930, 10045474]);
  const handTriggers = getCardsInZone(state, playerId, 'HAND').filter(
    (c) => HAND_TRAP_IDS.has(c.cardId) && !alreadyOnChain.has(c.instanceId),
  );
  const fieldTriggers = getCardsInZone(state, playerId, 'MONSTER').filter(
    (c) =>
      c.faceUp &&
      c.cardId === 84013237 &&
      c.attachedMaterialIds.length > 0 &&
      !alreadyOnChain.has(c.instanceId),
  );

  const candidates = [
    ...setCards,
    ...handQuickPlays,
    ...handTriggers,
    ...fieldTriggers,
  ];
  const jinzoOnField = isJinzoActive(state);

  for (const card of candidates) {
    if (jinzoOnField && getCardDefinition(card.cardId).cardType === 'TRAP') {
      continue;
    }
    const script = getCardScript(card.cardId);
    if (!script) continue;
    for (const effect of script.effects) {
      if (effect.spellSpeed < minSpellSpeed) continue;

      // Trigger traps (Trap Hole, Mirror Force, Sakuretsu) require matching window triggerEvent
      if (effect.triggers && effect.triggers.length > 0) {
        if (!window.triggerEvent || !effect.triggers.includes(window.triggerEvent.type)) {
          continue;
        }
      }

      const ok = effect.canActivate({
        state,
        playerId,
        sourceId: card.instanceId,
        triggerEvent: window.triggerEvent,
      });
      if (ok) {
        options.push({
          cardInstanceId: card.instanceId,
          cardId: card.cardId,
          effectId: effect.id,
          label: effect.label,
          spellSpeed: effect.spellSpeed,
        });
      }
    }
  }

  return options;
}

function openChainWindow(
  state: GameState,
  playerId: PlayerId,
  window: ChainWindowState,
  events: GameEvent[],
): void {
  state.priorityPlayerId = playerId;

  // Auto-skip self-chaining prompts (Duel Links / Master Duel AUTO behavior):
  // - After own Summon with empty chain, active player immediately regains Main Phase priority anyway.
  // - After opponent passes on your own Chain Link, resolve directly instead of nagging to self-chain.
  const lastLink = state.chain[state.chain.length - 1];
  const skipSelfPrompt =
    (window.windowType === 'POST_SUMMON' &&
      state.chain.length === 0 &&
      playerId === state.activePlayerId) ||
    (!!lastLink && lastLink.playerId === playerId);

  const options = skipSelfPrompt
    ? []
    : getLegalChainResponses(state, playerId, window);

  if (options.length > 0) {
    const chainSummary =
      state.chain.length > 0
        ? `Chain Link ${state.chain.length} aktivan — da li želiš da lančaš?`
        : window.windowType === 'ATTACK_DECLARATION'
          ? 'Protivnik je najavio napad — aktiviraj odgovor?'
          : 'Protivnik je prizvao čudovište — aktiviraj odgovor?';

    state.pendingPrompt = {
      id: nextId(state, 'prompt'),
      playerId,
      kind: 'CHAIN_RESPONSE',
      title: `${state.players[playerId].name}: Odgovor (Chain)`,
      description: chainSummary,
      chainOptions: options,
      context: {
        type: 'CHAIN_WINDOW',
        window,
      },
    };
    return;
  }

  // Auto-pass if no legal responses
  const updatedPassed = window.passedPlayers.includes(playerId)
    ? window.passedPlayers
    : [...window.passedPlayers, playerId];

  const other = getOpponent(playerId);
  if (!updatedPassed.includes(other)) {
    openChainWindow(
      state,
      other,
      { ...window, passedPlayers: updatedPassed },
      events,
    );
    return;
  }

  // Both players passed!
  if (state.chain.length > 0) {
    resolveChain(state, events);
  } else {
    continueAfterChainResolution(state, events);
  }
}

function resolveChain(state: GameState, events: GameEvent[]): void {
  const chainCopy = [...state.chain];

  // LIFO Resolution: from highest linkNumber down to 1!
  for (let i = chainCopy.length - 1; i >= 0; i--) {
    if (state.winnerId) break;
    const link = state.chain[i];
    if (!link) continue;

    events.push({
      type: 'CHAIN_LINK_RESOLVED',
      linkNumber: link.linkNumber,
      cardInstanceId: link.cardInstanceId,
      cardId: link.cardId,
      negated: link.negated,
    });

    if (!link.negated) {
      const effect = getCardEffect(link.cardId, link.effectId);
      if (effect) {
        effect.resolve({
          state,
          playerId: link.playerId,
          sourceId: link.cardInstanceId,
          triggerEvent: link.triggerEvent,
          targetIds: link.targetIds,
          extraData: link.extraData,
          events,
        });
      }
    }

    runStateBasedChecks(state, events);
  }

  // Send non-continuous resolved Spell/Trap cards to GY after entire Chain finishes
  for (const link of chainCopy) {
    const card = state.cards[link.cardInstanceId];
    if (!card) continue;
    const def = getCardDefinition(card.cardId);
    const effect = getCardEffect(link.cardId, link.effectId);
    if (
      (def.cardType === 'SPELL' || def.cardType === 'TRAP') &&
      !effect?.staysOnField &&
      (card.zone === 'SPELL_TRAP' || card.zone === 'FIELD')
    ) {
      sendToGY(state, card.instanceId, events);
    }
  }

  state.chain = [];
  state.priorityPlayerId = state.activePlayerId;
  runStateBasedChecks(state, events);

  if (!state.winnerId) {
    continueAfterChainResolution(state, events);
  }
}

function continueAfterChainResolution(state: GameState, events: GameEvent[]): void {
  if (state.winnerId) return;

  if (state.pendingBattle) {
    resolvePendingBattle(state, events);
    return;
  }

  processPendingTriggers(state, events);
}

// ============================================================================
// BATTLE & DAMAGE STEP (including FLIP effects after damage calculation)
// ============================================================================

function resolvePendingBattle(state: GameState, events: GameEvent[]): void {
  const battle = state.pendingBattle;
  state.pendingBattle = null;
  if (!battle) return;

  const attacker = state.cards[battle.attackerId];
  if (
    !attacker ||
    attacker.zone !== 'MONSTER' ||
    attacker.controllerId !== battle.attackerPlayerId ||
    !attacker.faceUp ||
    attacker.position !== 'ATK'
  ) {
    // Attacker was destroyed, bounced, or flipped face-down before Damage Step
    processPendingTriggers(state, events);
    return;
  }

  const opp = getOpponent(battle.attackerPlayerId);

  // Direct Attack
  if (battle.defenderId === null) {
    // Replay protection: if opponent now controls a monster (e.g. via Call of the Haunted), cancel direct attack
    if (getCardsInZone(state, opp, 'MONSTER').length > 0) {
      events.push({
        type: 'LOG',
        message: 'Broj protivničkih čudovišta se promenio — direktan napad je otkazan (Replay).',
      });
      processPendingTriggers(state, events);
      return;
    }

    // Cyber Twin Dragon (74157028) can attack TWICE during each Battle Phase!
    const attacks =
      (attacker.counters.attacksTurn === state.turnNumber
        ? (attacker.counters.attacksCount ?? 0)
        : 0) + 1;
    attacker.counters.attacksTurn = state.turnNumber;
    attacker.counters.attacksCount = attacks;
    attacker.hasAttacked = attacker.cardId === 74157028 ? attacks >= 2 : true;
    const atk = getEffectiveStats(state, attacker.instanceId).atk;
    changeLP(state, opp, -atk, 'BATTLE', events);
    events.push({
      type: 'BATTLE_RESOLVED',
      attackerId: attacker.instanceId,
      targetId: null,
      damageToPlayer: opp,
      damageAmount: atk,
    });
    runStateBasedChecks(state, events);
    if (!state.winnerId) processPendingTriggers(state, events);
    return;
  }

  // Monster vs Monster
  const defender = state.cards[battle.defenderId];
  if (!defender || defender.zone !== 'MONSTER' || defender.controllerId !== opp) {
    processPendingTriggers(state, events);
    return;
  }

  const attacks =
    (attacker.counters.attacksTurn === state.turnNumber
      ? (attacker.counters.attacksCount ?? 0)
      : 0) + 1;
  attacker.counters.attacksTurn = state.turnNumber;
  attacker.counters.attacksCount = attacks;
  attacker.hasAttacked = attacker.cardId === 74157028 ? attacks >= 2 : true;

  // Damage Step — Flip face-down defender face-up
  let flipTriggerQueued = false;
  let flipEvent: GameEvent | undefined;
  if (!defender.faceUp) {
    defender.faceUp = true;
    flipEvent = {
      type: 'MONSTER_FLIPPED',
      playerId: opp,
      cardInstanceId: defender.instanceId,
      cardId: defender.cardId,
    };
    events.push(flipEvent);
    const script = getCardScript(defender.cardId);
    const flipEff = script?.effects.find((e) => e.kind === 'FLIP');
    if (flipEff) {
      flipTriggerQueued = true;
    }
  }

  // Damage Calculation
  const attackerStats = getEffectiveStats(state, attacker.instanceId);
  const defenderStats = getEffectiveStats(state, defender.instanceId);

  let destroyAttacker = false;
  let destroyDefender = false;
  let damageToPlayer: PlayerId | undefined;
  let damageAmount = 0;

  if (defender.position === 'ATK') {
    if (attackerStats.atk > defenderStats.atk) {
      destroyDefender = true;
      damageToPlayer = opp;
      damageAmount = attackerStats.atk - defenderStats.atk;
    } else if (attackerStats.atk < defenderStats.atk) {
      destroyAttacker = true;
      damageToPlayer = battle.attackerPlayerId;
      damageAmount = defenderStats.atk - attackerStats.atk;
    } else if (attackerStats.atk > 0) {
      destroyAttacker = true;
      destroyDefender = true;
    }
  } else {
    // Defender is in DEF position
    if (attackerStats.atk > defenderStats.def) {
      destroyDefender = true;
      // Cyber End Dragon (1546123) deals Piercing Battle Damage!
      if (attacker.cardId === 1546123) {
        damageToPlayer = opp;
        damageAmount = attackerStats.atk - defenderStats.def;
      }
    } else if (attackerStats.atk < defenderStats.def) {
      damageToPlayer = battle.attackerPlayerId;
      damageAmount = defenderStats.def - attackerStats.atk;
    }
  }

  if (damageToPlayer && damageAmount > 0) {
    changeLP(state, damageToPlayer, -damageAmount, 'BATTLE', events);
  }

  events.push({
    type: 'BATTLE_RESOLVED',
    attackerId: attacker.instanceId,
    targetId: defender.instanceId,
    damageToPlayer,
    damageAmount,
  });

  if (destroyDefender) {
    // Elemental HERO Flame Wingman (35809262): inflict defender's ATK as effect damage when destroying by battle!
    const flameWingmanBurn =
      attacker.cardId === 35809262 ? getEffectiveStats(state, defender.instanceId).baseAtk : 0;
    const isGoyoSteal =
      attacker.cardId === 7391448 && !destroyAttacker && defender.cardId !== 73915052;
    sendToGY(state, defender.instanceId, events, 'BATTLE');
    if (flameWingmanBurn > 0) {
      changeLP(state, opp, -flameWingmanBurn, 'EFFECT', events);
      events.push({
        type: 'LOG',
        message: `Elemental HERO Flame Wingman nanosi ${flameWingmanBurn} dodatne štete!`,
      });
    }
    // Goyo Guardian (7391448): Special Summon destroyed monster to your side in DEF!
    if (isGoyoSteal) {
      const freeSlot = getFreeSlot(state, battle.attackerPlayerId, 'MONSTER');
      const stolen = state.cards[defender.instanceId];
      if (freeSlot !== null && stolen && stolen.zone === 'GY') {
        state.gyOrder[stolen.ownerId] = state.gyOrder[stolen.ownerId].filter(
          (id) => id !== stolen.instanceId,
        );
        stolen.zone = 'MONSTER';
        stolen.controllerId = battle.attackerPlayerId;
        stolen.slotIndex = freeSlot;
        stolen.position = 'DEF';
        stolen.faceUp = true;
        stolen.turnPlaced = state.turnNumber;
        stolen.hasAttacked = true;
        events.push({
          type: 'MONSTER_SUMMONED',
          playerId: battle.attackerPlayerId,
          cardInstanceId: stolen.instanceId,
          cardId: stolen.cardId,
          summonType: 'SPECIAL',
          position: 'DEF',
        });
        events.push({
          type: 'LOG',
          message: `Goyo Guardian preuzima ${getCardDefinition(stolen.cardId).name} na tvoju stranu u DEF!`,
        });
      }
    }
  }
  if (destroyAttacker) {
    sendToGY(state, attacker.instanceId, events, 'BATTLE');
  }

  runStateBasedChecks(state, events);
  if (state.winnerId) return;

  // Activate Flip effect AFTER Damage Calculation (authentic Damage Step rule!)
  if (flipTriggerQueued && flipEvent) {
    const script = getCardScript(defender.cardId);
    const flipEff = script?.effects.find((e) => e.kind === 'FLIP');
    if (flipEff) {
      state.pendingTriggers.unshift({
        cardInstanceId: defender.instanceId,
        effectId: flipEff.id,
        playerId: opp,
        triggerEvent: flipEvent,
      });
    }
  }

  processPendingTriggers(state, events);
}

function processPendingTriggers(state: GameState, events: GameEvent[]): void {
  if (state.winnerId || state.pendingPrompt) return;

  while (state.pendingTriggers.length > 0) {
    const trig = state.pendingTriggers.shift()!;

    // Special trigger: Witch of the Black Forest search (DEF <= 1500)
    if (trig.effectId === 'witch_search') {
      const validIds = state.deckOrder[trig.playerId].filter((id) => {
        const def = getCardDefinition(state.cards[id].cardId);
        return def.cardType === 'MONSTER' && (def.def ?? 9999) <= 1500;
      });
      if (validIds.length === 0) continue;

      state.pendingPrompt = {
        id: nextId(state, 'prompt'),
        playerId: trig.playerId,
        kind: 'SELECT_CARDS',
        title: 'Witch of the Black Forest — Izaberi čudovište (DEF ≤ 1500)',
        description: 'Dodaj izabrano čudovište iz svog špila u ruku.',
        min: 1,
        max: 1,
        validCardIds: validIds,
        context: {
          type: 'WITCH_SEARCH',
          playerId: trig.playerId,
        },
      };
      return;
    }

    // Special trigger: Graceful Charity discard 2 cards from hand
    if (trig.effectId === 'graceful_discard') {
      const handIds = getCardsInZone(state, trig.playerId, 'HAND').map(
        (c) => c.instanceId,
      );
      if (handIds.length < 2) continue;

      state.pendingPrompt = {
        id: nextId(state, 'prompt'),
        playerId: trig.playerId,
        kind: 'SELECT_CARDS',
        title: 'Graceful Charity — Odbaci 2 karte iz ruke',
        description: 'Izaberi tačno 2 karte koje šalješ u Graveyard.',
        min: 2,
        max: 2,
        validCardIds: handIds,
        context: {
          type: 'GRACEFUL_DISCARD',
          playerId: trig.playerId,
        },
      };
      return;
    }

    // Special trigger: Sangan search from Deck
    if (trig.effectId === 'sangan_search') {
      const validIds = state.deckOrder[trig.playerId].filter((id) => {
        const def = getCardDefinition(state.cards[id].cardId);
        return def.cardType === 'MONSTER' && (def.atk ?? 9999) <= 1500;
      });
      if (validIds.length === 0) continue;

      state.pendingPrompt = {
        id: nextId(state, 'prompt'),
        playerId: trig.playerId,
        kind: 'SELECT_CARDS',
        title: 'Sangan — Izaberi čudovište (ATK ≤ 1500) iz špila',
        description: 'Dodaj izabrano čudovište iz svog špila u ruku.',
        min: 1,
        max: 1,
        validCardIds: validIds,
        context: {
          type: 'SANGAN_SEARCH',
          playerId: trig.playerId,
        },
      };
      return;
    }

    const card = state.cards[trig.cardInstanceId];
    if (!card) continue;
    const effect = getCardEffect(card.cardId, trig.effectId);
    if (!effect) continue;

    if (
      !effect.canActivate({
        state,
        playerId: trig.playerId,
        sourceId: trig.cardInstanceId,
        triggerEvent: trig.triggerEvent,
      })
    ) {
      continue;
    }

    beginEffectActivation(
      state,
      trig.playerId,
      trig.cardInstanceId,
      trig.effectId,
      events,
      {
        triggerEvent: trig.triggerEvent,
        isChainResponse: false,
      },
    );
    return;
  }
}

// ============================================================================
// SUBMIT_CHOICE HANDLER
// ============================================================================

function handleSubmitChoice(
  state: GameState,
  action: Extract<GameAction, { type: 'SUBMIT_CHOICE' }>,
  events: GameEvent[],
): string | undefined {
  const prompt = state.pendingPrompt;
  if (!prompt) return 'Nema aktivnog izbora.';
  const ctx = prompt.context;

  // Validate SELECT_CARDS
  if (prompt.kind === 'SELECT_CARDS') {
    const selected = action.selectedCardIds ?? [];
    const min = prompt.min ?? 1;
    const max = prompt.max ?? 1;
    if (selected.length < min || selected.length > max) {
      return `Moraš izabrati između ${min} i ${max} karata.`;
    }
    const validSet = new Set(prompt.validCardIds ?? []);
    const unique = new Set(selected);
    if (unique.size !== selected.length || selected.some((id) => !validSet.has(id))) {
      return 'Izabrana karta nije validna za ovu akciju.';
    }
  }

  // Clear prompt before continuing
  state.pendingPrompt = null;

  switch (ctx.type) {
    case 'TRIBUTE_SUMMON': {
      const tributes = action.selectedCardIds ?? [];
      for (const tId of tributes) {
        sendToGY(state, tId, events);
      }
      const card = state.cards[ctx.cardInstanceId];
      const slot = getFreeSlot(state, action.playerId, 'MONSTER');
      if (slot === null) return 'Nema slobodne Monster zone.';
      completeNormalSummon(
        state,
        action.playerId,
        card,
        slot,
        ctx.position,
        ctx.faceUp,
        true,
        events,
      );
      return undefined;
    }

    case 'ACTIVATION_COST': {
      const discards = action.selectedCardIds ?? [];
      for (const dId of discards) {
        sendToGY(state, dId, events);
      }
      runStateBasedChecks(state, events);
      if (!state.winnerId) {
        continueToSelectTargets(
          state,
          ctx.playerId,
          ctx.cardInstanceId,
          ctx.effectId,
          events,
          {
            triggerEvent: ctx.triggerEvent,
            isChainResponse: ctx.isChainResponse,
            chainWindow: ctx.chainWindow,
          },
        );
      }
      return undefined;
    }

    case 'ACTIVATION_TARGET': {
      const targets = action.selectedCardIds ?? [];
      const card = state.cards[ctx.cardInstanceId];
      const effect = getCardEffect(card.cardId, ctx.effectId);
      if (!effect) return 'Efekat nije pronađen.';
      pushChainLink(
        state,
        {
          cardInstanceId: ctx.cardInstanceId,
          cardId: card.cardId,
          playerId: ctx.playerId,
          effectId: ctx.effectId,
          spellSpeed: effect.spellSpeed,
          targetIds: targets,
          triggerEvent: ctx.triggerEvent,
          extraData: ctx.extraData,
        },
        events,
        ctx.chainWindow,
      );
      return undefined;
    }

    case 'FUSION_SELECT_MONSTER': {
      const fusionId = (action.selectedCardIds ?? [])[0];
      const fusionCard = state.cards[fusionId];
      const polyCard = state.cards[ctx.polyInstanceId];
      if (!fusionCard || !polyCard) return 'Nevažeća Fusion karta.';
      const materials = getFusionMaterialMatches(
        state,
        ctx.playerId,
        fusionCard.cardId,
      );
      if (!materials) return 'Nemaš potrebne materijale.';
      pushChainLink(
        state,
        {
          cardInstanceId: polyCard.instanceId,
          cardId: polyCard.cardId,
          playerId: ctx.playerId,
          effectId: 'polymerization',
          spellSpeed: 1,
          targetIds: [],
          extraData: {
            fusionInstanceId: fusionId,
            materialIds: materials,
          },
        },
        events,
      );
      return undefined;
    }

    case 'CHAIN_WINDOW': {
      const idx = action.chainOptionIndex;
      if (idx === null || idx === undefined) {
        // Player chose to PASS priority
        const passed = ctx.window.passedPlayers.includes(action.playerId)
          ? ctx.window.passedPlayers
          : [...ctx.window.passedPlayers, action.playerId];
        const other = getOpponent(action.playerId);
        if (!passed.includes(other)) {
          openChainWindow(
            state,
            other,
            { ...ctx.window, passedPlayers: passed },
            events,
          );
        } else if (state.chain.length > 0) {
          resolveChain(state, events);
        } else {
          continueAfterChainResolution(state, events);
        }
        return undefined;
      }

      const options = prompt.chainOptions ?? [];
      const chosen = options[idx];
      if (!chosen) return 'Nevažeća opcija za Chain.';

      const card = state.cards[chosen.cardInstanceId];
      placeActivatedSpellTrapOnField(state, action.playerId, card, events);

      beginEffectActivation(
        state,
        action.playerId,
        chosen.cardInstanceId,
        chosen.effectId,
        events,
        {
          triggerEvent: ctx.window.triggerEvent,
          isChainResponse: true,
          chainWindow: ctx.window,
        },
      );
      return undefined;
    }

    case 'SANGAN_SEARCH':
    case 'WITCH_SEARCH':
    case 'SKILL_DESTINY_DRAW': {
      const pickedId = (action.selectedCardIds ?? [])[0];
      const picked = state.cards[pickedId];
      if (!picked || picked.zone !== 'DECK') return 'Nevažeća karta iz špila.';
      state.deckOrder[ctx.playerId] = state.deckOrder[ctx.playerId].filter(
        (id) => id !== pickedId,
      );
      picked.zone = 'HAND';
      picked.faceUp = true;
      state.deckOrder[ctx.playerId] = shuffleWithState(
        state.deckOrder[ctx.playerId],
        state,
      );
      events.push({
        type: 'CARD_DRAWN',
        playerId: ctx.playerId,
        cardInstanceId: pickedId,
        cardId: picked.cardId,
      });
      processPendingTriggers(state, events);
      return undefined;
    }

    case 'SKILL_DESTROY_ST': {
      const targetId = (action.selectedCardIds ?? [])[0];
      const target = targetId ? state.cards[targetId] : undefined;
      if (target && (target.zone === 'SPELL_TRAP' || target.zone === 'FIELD')) {
        sendToGY(state, targetId, events, 'EFFECT');
      }
      runStateBasedChecks(state, events);
      return undefined;
    }

    case 'GRACEFUL_DISCARD': {
      for (const dId of action.selectedCardIds ?? []) {
        sendToGY(state, dId, events);
      }
      processPendingTriggers(state, events);
      return undefined;
    }

    case 'PENDULUM_SUMMON_SELECT': {
      return executePendulumSummon(
        state,
        ctx.playerId,
        action.selectedCardIds ?? [],
        events,
      );
    }

    default:
      return 'Nepoznat tip izbora.';
  }
}

// ============================================================================
// UI HELPER: INSPECT LEGAL ACTIONS FOR A CARD
// ============================================================================

export interface CardActionAvailability {
  canNormalSummon: boolean;
  canSetMonster: boolean;
  tributesNeeded: number;
  canFlipSummon: boolean;
  canChangePosition: boolean;
  canSetSpellTrap: boolean;
  canActivate: boolean;
  canAttack: boolean;
  canSetPendulumScale?: boolean;
}

export function getCardActions(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
): CardActionAvailability {
  const none: CardActionAvailability = {
    canNormalSummon: false,
    canSetMonster: false,
    tributesNeeded: 0,
    canFlipSummon: false,
    canChangePosition: false,
    canSetSpellTrap: false,
    canActivate: false,
    canAttack: false,
    canSetPendulumScale: false,
  };

  if (state.winnerId || state.pendingPrompt) return none;
  if (state.activePlayerId !== playerId) return none;

  const card = state.cards[cardInstanceId];
  if (!card || card.controllerId !== playerId) return none;
  const def = getCardDefinition(card.cardId);
  const player = state.players[playerId];
  const mainPhase = isMainPhase(state.phase);

  if (def.cardType === 'MONSTER') {
    if (card.zone === 'HAND' && mainPhase) {
      const isRitual = def.frameType === 'ritual';
      const tributes = getTributeRequirement(card.cardId);
      const myMonsters = getCardsInZone(state, playerId, 'MONSTER');
      const hasSpace =
        !isRitual &&
        (!player.normalSummonUsed || Boolean(state.format.unlimitedNormalSummons)) &&
        (tributes > 0
          ? myMonsters.length >= tributes
          : getFreeSlot(state, playerId, 'MONSTER') !== null);
      const handScript = getCardScript(card.cardId);
      const handAct = handScript?.effects.find((e) => e.kind === 'ACTIVATION');
      const canHandActivate =
        (card.cardId === 70095154 ||
          card.cardId === 20932152 ||
          card.cardId === 97268402 ||
          card.cardId === 23434538 ||
          card.cardId === 59438930 ||
          card.cardId === 38517737 ||
          card.cardId === 17393207 ||
          card.cardId === 79856792) &&
        !!handAct &&
        handAct.canActivate({ state, playerId, sourceId: card.instanceId });
      const canSetPendulumScale =
        def.frameType === 'pendulum' &&
        def.pendulumScale !== undefined &&
        (getCardsInZone(state, playerId, 'PENDULUM_L').length === 0 ||
          getCardsInZone(state, playerId, 'PENDULUM_R').length === 0);
      return {
        ...none,
        canNormalSummon: hasSpace,
        canSetMonster: hasSpace,
        canActivate: canHandActivate,
        canSetPendulumScale,
        tributesNeeded: tributes,
      };
    }
    if (card.zone === 'MONSTER') {
      const canFlip =
        mainPhase &&
        !card.faceUp &&
        card.turnPlaced < state.turnNumber &&
        !card.hasChangedPosition;
      const canChangePos =
        mainPhase &&
        card.faceUp &&
        card.turnSummoned !== state.turnNumber &&
        !card.hasAttacked &&
        !card.hasChangedPosition;
      const canAtk =
        state.phase === 'BATTLE' &&
        !(state.turnNumber === 1 && !state.format.firstTurnCanAttack) &&
        !isSwordsBlockingAttacks(state, playerId) &&
        card.faceUp &&
        card.position === 'ATK' &&
        !card.hasAttacked;
      const script = getCardScript(card.cardId);
      const ignition = script?.effects.find((e) => e.kind === 'ACTIVATION');
      const canActMonster =
        mainPhase &&
        card.faceUp &&
        !!ignition &&
        ignition.canActivate({ state, playerId, sourceId: card.instanceId });
      return {
        ...none,
        canFlipSummon: canFlip,
        canChangePosition: canChangePos,
        canActivate: canActMonster,
        canAttack: canAtk,
      };
    }
  } else {
    // SPELL / TRAP
    const script = getCardScript(card.cardId);
    const effect = script?.effects[0];
    const canSet =
      card.zone === 'HAND' &&
      mainPhase &&
      (def.spellType === 'Field' ||
        getFreeSlot(state, playerId, 'SPELL_TRAP') !== null);

    let canAct = false;
    if (effect) {
      if (def.cardType === 'SPELL') {
        const isQP = def.spellType === 'Quick-Play';
        const phaseOk = isQP || mainPhase;
        const zoneOk =
          (card.zone === 'HAND' &&
            (def.spellType === 'Field' ||
              getFreeSlot(state, playerId, 'SPELL_TRAP') !== null)) ||
          ((card.zone === 'SPELL_TRAP' || card.zone === 'FIELD') &&
            !card.faceUp &&
            (!isQP || card.turnPlaced < state.turnNumber));
        if (phaseOk && zoneOk) {
          canAct = effect.canActivate({
            state,
            playerId,
            sourceId: card.instanceId,
          });
        }
      } else if (
        def.cardType === 'TRAP' &&
        !isJinzoActive(state) &&
        ((card.zone === 'SPELL_TRAP' &&
          !card.faceUp &&
          card.turnPlaced < state.turnNumber) ||
          (card.cardId === 10045474 &&
            card.zone === 'HAND' &&
            getCardsInZone(state, playerId, 'MONSTER').length === 0 &&
            getCardsInZone(state, playerId, 'SPELL_TRAP').length === 0)) &&
        (!effect.triggers || effect.triggers.length === 0)
      ) {
        canAct = effect.canActivate({
          state,
          playerId,
          sourceId: card.instanceId,
        });
      }
    }
    return { ...none, canSetSpellTrap: canSet, canActivate: canAct };
  }

  return none;
}
