import type {
  CharacterId,
  FormatConfig,
  FormatId,
  SkillId,
} from '@yugioh/shared';

export type PlayerId = 'P1' | 'P2';

export type Phase = 'DRAW' | 'STANDBY' | 'MAIN1' | 'BATTLE' | 'MAIN2' | 'END';

export type ZoneType =
  | 'DECK'
  | 'HAND'
  | 'MONSTER'
  | 'SPELL_TRAP'
  | 'FIELD'
  | 'PENDULUM_L'
  | 'PENDULUM_R'
  | 'GY'
  | 'BANISHED'
  | 'EXTRA'
  | 'EMZ'
  | 'XYZ_MATERIAL';

export type BattlePosition = 'ATK' | 'DEF';

export type SpellSpeed = 1 | 2 | 3;

export interface CardInstance {
  instanceId: string;
  cardId: number;
  ownerId: PlayerId;
  controllerId: PlayerId;
  zone: ZoneType;
  slotIndex?: number;
  position?: BattlePosition;
  faceUp: boolean;
  turnPlaced: number;
  turnSummoned?: number;
  hasAttacked: boolean;
  hasChangedPosition: boolean;
  equippedToId?: string;
  /** Used by Continuous Traps like Call of the Haunted */
  linkedTargetId?: string;
  /** Ready for ZEXAL Xyz Overlay Units */
  attachedMaterialIds: string[];
  counters: Record<string, number>;
  /** True if control was temporarily taken (e.g. Change of Heart) */
  returnControlAtEndPhase?: boolean;
  /** Tracked when a face-down card is flipped during Damage Step */
  destroyedInBattle?: boolean;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  lp: number;
  normalSummonUsed: boolean;
  pendulumSummonUsed?: boolean;
  accentColor: string;
  aceCardId: number;
  portraitUrl?: string;
  characterId?: CharacterId;
  skillId?: SkillId;
  skillUsesRemaining: number;
  /** Passive Duel Tower Millennium Relics active for this player */
  relics?: string[];
}

export interface StatModifier {
  id: string;
  sourceInstanceId?: string;
  targetInstanceId: string;
  atkDelta?: number;
  defDelta?: number;
  /** Multiplies original ATK (e.g. 0.5 for Shrink) */
  originalAtkMultiplier?: number;
  expiresAt: 'END_OF_TURN' | 'WHILE_SOURCE_ON_FIELD';
}

export interface ChainLink {
  linkNumber: number;
  cardInstanceId: string;
  cardId: number;
  playerId: PlayerId;
  effectId: string;
  spellSpeed: SpellSpeed;
  targetIds: string[];
  negated: boolean;
  triggerEvent?: GameEvent;
  extraData?: Record<string, unknown>;
}

export interface ChainResponseOption {
  cardInstanceId: string;
  cardId: number;
  effectId: string;
  label: string;
  spellSpeed: SpellSpeed;
}

export type PromptContext =
  | {
      type: 'TRIBUTE_SUMMON';
      cardInstanceId: string;
      position: BattlePosition;
      faceUp: boolean;
      tributeCount: number;
    }
  | {
      type: 'ACTIVATION_COST';
      cardInstanceId: string;
      effectId: string;
      playerId: PlayerId;
      triggerEvent?: GameEvent;
      isChainResponse: boolean;
      chainWindow?: ChainWindowState;
    }
  | {
      type: 'ACTIVATION_TARGET';
      cardInstanceId: string;
      effectId: string;
      playerId: PlayerId;
      triggerEvent?: GameEvent;
      isChainResponse: boolean;
      chainWindow?: ChainWindowState;
      extraData?: Record<string, unknown>;
    }
  | {
      type: 'FUSION_SELECT_MONSTER';
      polyInstanceId: string;
      playerId: PlayerId;
    }
  | {
      type: 'FUSION_SELECT_MATERIALS';
      polyInstanceId: string;
      fusionInstanceId: string;
      playerId: PlayerId;
    }
  | {
      type: 'CHAIN_WINDOW';
      window: ChainWindowState;
    }
  | {
      type: 'SANGAN_SEARCH';
      playerId: PlayerId;
    }
  | {
      type: 'WITCH_SEARCH';
      playerId: PlayerId;
    }
  | {
      type: 'GRACEFUL_DISCARD';
      playerId: PlayerId;
    }
  | {
      type: 'SKILL_DESTINY_DRAW';
      playerId: PlayerId;
    }
  | {
      type: 'SKILL_DESTROY_ST';
      playerId: PlayerId;
    }
  | {
      type: 'PENDULUM_SUMMON_SELECT';
      playerId: PlayerId;
    };

export interface ChainWindowState {
  windowType: 'POST_SUMMON' | 'ATTACK_DECLARATION' | 'CHAIN_BUILD' | 'POST_EVENT';
  triggerEvent?: GameEvent;
  passedPlayers: PlayerId[];
}

export interface PendingPrompt {
  id: string;
  playerId: PlayerId;
  kind: 'SELECT_CARDS' | 'YES_NO' | 'CHOOSE_POSITION' | 'CHAIN_RESPONSE';
  title: string;
  description?: string;
  min?: number;
  max?: number;
  validCardIds?: string[];
  chainOptions?: ChainResponseOption[];
  context: PromptContext;
}

export interface PendingBattle {
  attackerId: string;
  defenderId: string | null;
  attackerPlayerId: PlayerId;
  flippedDefenderId?: string;
}

export interface PendingTrigger {
  cardInstanceId: string;
  effectId: string;
  playerId: PlayerId;
  triggerEvent: GameEvent;
}

export type RuleTwistId =
  | 'DOUBLE_DRAW'
  | 'NO_TRAPS'
  | 'TITAN_ARENA'
  | 'LOW_STAR_CLASH';

export interface GameState {
  matchId: string;
  format: FormatConfig;
  ruleTwist?: RuleTwistId;
  rngState: number;
  turnNumber: number;
  activePlayerId: PlayerId;
  phase: Phase;
  players: Record<PlayerId, PlayerState>;
  cards: Record<string, CardInstance>;
  /** Ordered instanceIds for each player's Deck (top of deck = index 0) */
  deckOrder: Record<PlayerId, string[]>;
  /** Ordered instanceIds for each player's GY (newest = last) */
  gyOrder: Record<PlayerId, string[]>;
  chain: ChainLink[];
  priorityPlayerId: PlayerId;
  pendingPrompt: PendingPrompt | null;
  pendingBattle: PendingBattle | null;
  pendingTriggers: PendingTrigger[];
  continuousModifiers: StatModifier[];
  winnerId: PlayerId | null;
  winReason?: string;
  nextSeq: number;
}

export type GameEvent =
  | { type: 'GAME_STARTED'; format: FormatId }
  | { type: 'TURN_STARTED'; turnNumber: number; playerId: PlayerId }
  | { type: 'PHASE_CHANGED'; phase: Phase; playerId: PlayerId }
  | { type: 'CARD_DRAWN'; playerId: PlayerId; cardInstanceId: string; cardId: number }
  | {
      type: 'MONSTER_SUMMONED';
      playerId: PlayerId;
      cardInstanceId: string;
      cardId: number;
      summonType: 'NORMAL' | 'TRIBUTE' | 'FLIP' | 'SPECIAL' | 'FUSION' | 'SYNCHRO' | 'RITUAL' | 'XYZ' | 'LINK' | 'PENDULUM';
      position: BattlePosition;
    }
  | {
      type: 'PENDULUM_SCALE_SET';
      playerId: PlayerId;
      cardInstanceId: string;
      cardId: number;
      side: 'L' | 'R';
      scale: number;
    }
  | { type: 'MONSTER_SET'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'MONSTER_FLIPPED'; playerId: PlayerId; cardInstanceId: string; cardId: number }
  | {
      type: 'POSITION_CHANGED';
      playerId: PlayerId;
      cardInstanceId: string;
      position: BattlePosition;
    }
  | { type: 'SPELL_TRAP_SET'; playerId: PlayerId; cardInstanceId: string }
  | {
      type: 'CARD_ACTIVATED';
      playerId: PlayerId;
      cardInstanceId: string;
      cardId: number;
      linkNumber: number;
    }
  | {
      type: 'CHAIN_LINK_ADDED';
      linkNumber: number;
      playerId: PlayerId;
      cardInstanceId: string;
      cardId: number;
      spellSpeed: SpellSpeed;
    }
  | {
      type: 'CHAIN_LINK_RESOLVED';
      linkNumber: number;
      cardInstanceId: string;
      cardId: number;
      negated: boolean;
    }
  | { type: 'CHAIN_LINK_NEGATED'; linkNumber: number; cardInstanceId: string; cardId: number }
  | {
      type: 'ATTACK_DECLARED';
      attackerPlayerId: PlayerId;
      attackerId: string;
      attackerCardId: number;
      targetId: string | null;
      targetCardId: number | null;
    }
  | {
      type: 'BATTLE_RESOLVED';
      attackerId: string;
      targetId: string | null;
      damageToPlayer?: PlayerId;
      damageAmount: number;
    }
  | {
      type: 'LP_CHANGED';
      playerId: PlayerId;
      delta: number;
      newLp: number;
      reason: 'BATTLE' | 'EFFECT' | 'COST';
    }
  | {
      type: 'CARD_DESTROYED';
      cardInstanceId: string;
      cardId: number;
      reason: 'BATTLE' | 'EFFECT' | 'STATE_BASED';
    }
  | { type: 'CARD_SENT_TO_GY'; cardInstanceId: string; cardId: number; fromZone: ZoneType }
  | { type: 'CARD_RETURNED_TO_HAND'; cardInstanceId: string; cardId: number }
  | { type: 'CONTROL_CHANGED'; cardInstanceId: string; cardId: number; newControllerId: PlayerId }
  | { type: 'CARD_EQUIPPED'; equipInstanceId: string; targetInstanceId: string }
  | {
      type: 'SKILL_ACTIVATED';
      playerId: PlayerId;
      skillId: SkillId;
      skillName: string;
      dialogue?: string;
    }
  | { type: 'LOG'; message: string }
  | { type: 'GAME_OVER'; winnerId: PlayerId; reason: string };

export type GameAction =
  | {
      type: 'NORMAL_SUMMON';
      playerId: PlayerId;
      cardInstanceId: string;
      position: BattlePosition;
      faceUp: boolean;
    }
  | { type: 'FLIP_SUMMON'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'CHANGE_POSITION'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'SET_SPELL_TRAP'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'ACTIVATE_CARD'; playerId: PlayerId; cardInstanceId: string; effectId?: string }
  | { type: 'DECLARE_ATTACK'; playerId: PlayerId; attackerId: string; targetId: string | null }
  | { type: 'CHANGE_PHASE'; playerId: PlayerId; nextPhase: Phase }
  | { type: 'ACTIVATE_SKILL'; playerId: PlayerId }
  | { type: 'SYNCHRO_SUMMON'; playerId: PlayerId; synchroInstanceId: string }
  | { type: 'XYZ_SUMMON'; playerId: PlayerId; xyzInstanceId: string }
  | { type: 'LINK_SUMMON'; playerId: PlayerId; linkInstanceId: string }
  | { type: 'SET_PENDULUM_SCALE'; playerId: PlayerId; cardInstanceId: string; side?: 'L' | 'R' }
  | { type: 'PENDULUM_SUMMON'; playerId: PlayerId }
  | {
      type: 'SUBMIT_CHOICE';
      playerId: PlayerId;
      promptId: string;
      selectedCardIds?: string[];
      yes?: boolean;
      position?: BattlePosition;
      chainOptionIndex?: number | null;
    };

export interface DispatchResult {
  state: GameState;
  events: GameEvent[];
  error?: string;
}

export interface CreateGameOptions {
  formatId?: FormatId;
  ruleTwist?: RuleTwistId;
  seed?: number;
  p1: {
    name: string;
    mainDeck: number[];
    extraDeck: number[];
    accentColor?: string;
    aceCardId?: number;
    portraitUrl?: string;
    characterId?: CharacterId;
    skillId?: SkillId;
    startingLP?: number;
    relics?: string[];
  };
  p2: {
    name: string;
    mainDeck: number[];
    extraDeck: number[];
    accentColor?: string;
    aceCardId?: number;
    portraitUrl?: string;
    characterId?: CharacterId;
    skillId?: SkillId;
    startingLP?: number;
    relics?: string[];
  };
  skipShuffle?: boolean;
}
