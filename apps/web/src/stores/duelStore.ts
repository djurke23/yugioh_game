import { create } from 'zustand';
import {
  chooseAiAction,
  createGame,
  dispatchAction,
  type GameAction,
  type GameEvent,
  type GameState,
  type PlayerId,
} from '@yugioh/engine';
import { getCardDefinition, getStarterDecks, type FormatId } from '@yugioh/shared';

export type DuelMode = 'VS_AI' | 'HOTSEAT';
export type PlayerCharacter = 'YUGI' | 'KAIBA';

export interface BannerEvent {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'gold' | 'purple' | 'rose' | 'sky' | 'emerald';
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
}

interface DuelStore {
  gameState: GameState | null;
  mode: DuelMode;
  formatId: FormatId;
  humanSide: PlayerCharacter;
  /** Which player's perspective is rendered at the bottom of the board */
  perspective: PlayerId;
  selectedCardId: string | null;
  inspectedCardId: number | null;
  attackingCardId: string | null;
  zoneViewer: { playerId: PlayerId; zone: 'GY' | 'EXTRA' } | null;
  bannerQueue: BannerEvent[];
  activeBanner: BannerEvent | null;
  logs: LogEntry[];
  lastError: string | null;
  aiThinking: boolean;

  startDuel: (opts: {
    formatId: FormatId;
    mode: DuelMode;
    humanSide?: PlayerCharacter;
  }) => void;
  exitToMenu: () => void;
  performAction: (action: GameAction) => void;
  selectCard: (instanceId: string | null) => void;
  inspectCard: (cardId: number | null) => void;
  startAttackSelection: (attackerInstanceId: string | null) => void;
  openZoneViewer: (viewer: { playerId: PlayerId; zone: 'GY' | 'EXTRA' } | null) => void;
  clearError: () => void;
  dismissBanner: () => void;
  triggerAiStepIfNeeded: () => void;
}

let bannerSeq = 1;
let logSeq = 1;
let aiTimer: ReturnType<typeof setTimeout> | null = null;
let bannerTimer: ReturnType<typeof setTimeout> | null = null;

function formatEventToBannerAndLog(
  ev: GameEvent,
  state: GameState,
): { banner?: BannerEvent; log?: string } {
  const pName = (id: PlayerId) => state.players[id].name;

  switch (ev.type) {
    case 'TURN_STARTED':
      return {
        banner: {
          id: bannerSeq++,
          title: `POTEZ ${ev.turnNumber} — ${pName(ev.playerId)}`,
          tone: ev.playerId === 'P1' ? 'purple' : 'sky',
        },
        log: `--- Potez ${ev.turnNumber}: ${pName(ev.playerId)} ---`,
      };
    case 'MONSTER_SUMMONED': {
      const def = getCardDefinition(ev.cardId);
      const label =
        ev.summonType === 'FUSION'
          ? 'FUSION SUMMON!'
          : ev.summonType === 'TRIBUTE'
            ? 'TRIBUTE SUMMON!'
            : ev.summonType === 'SPECIAL'
              ? 'SPECIAL SUMMON!'
              : ev.summonType === 'FLIP'
                ? 'FLIP SUMMON!'
                : 'SUMMON';
      const isAce = ev.cardId === 46986414 || ev.cardId === 89631139 || ev.cardId === 66889139 || ev.cardId === 23995346;
      return {
        banner: {
          id: bannerSeq++,
          title: `${label} ${def.name}`,
          subtitle: `${pName(ev.playerId)} · ATK ${def.atk ?? 0} / DEF ${def.def ?? 0}`,
          tone: isAce ? 'gold' : 'purple',
        },
        log: `${pName(ev.playerId)} priziva ${def.name} (${ev.summonType}).`,
      };
    }
    case 'MONSTER_SET':
      return { log: `${pName(ev.playerId)} postavlja čudovište face-down.` };
    case 'MONSTER_FLIPPED': {
      const def = getCardDefinition(ev.cardId);
      return {
        banner: {
          id: bannerSeq++,
          title: `FLIP: ${def.name}!`,
          tone: 'gold',
        },
        log: `${def.name} se okreće face-up!`,
      };
    }
    case 'SPELL_TRAP_SET':
      return { log: `${pName(ev.playerId)} postavlja 1 Spell/Trap kartu.` };
    case 'CHAIN_LINK_ADDED': {
      const def = getCardDefinition(ev.cardId);
      return {
        banner: {
          id: bannerSeq++,
          title: `CHAIN LINK ${ev.linkNumber}: ${def.name}`,
          subtitle: `${pName(ev.playerId)} · Spell Speed ${ev.spellSpeed}`,
          tone: ev.spellSpeed === 3 ? 'rose' : 'emerald',
        },
        log: `[CL${ev.linkNumber} SS${ev.spellSpeed}] ${pName(ev.playerId)} aktivira ${def.name}.`,
      };
    }
    case 'CHAIN_LINK_NEGATED': {
      const def = getCardDefinition(ev.cardId);
      return {
        banner: {
          id: bannerSeq++,
          title: `NEGATED: ${def.name}!`,
          tone: 'rose',
        },
        log: `Aktivacija karte ${def.name} (CL${ev.linkNumber}) je negirana!`,
      };
    }
    case 'ATTACK_DECLARED': {
      const atkDef = getCardDefinition(ev.attackerCardId);
      const tgtName = ev.targetCardId
        ? getCardDefinition(ev.targetCardId).name
        : 'DIREKTAN NAPAD';
      return {
        banner: {
          id: bannerSeq++,
          title: `${atkDef.name} NAPADA!`,
          subtitle: `Meta: ${tgtName}`,
          tone: 'rose',
        },
        log: `${pName(ev.attackerPlayerId)}: ${atkDef.name} napada ${tgtName}!`,
      };
    }
    case 'LP_CHANGED': {
      const sign = ev.delta > 0 ? '+' : '';
      return {
        log: `${pName(ev.playerId)} LP: ${sign}${ev.delta} (Sada: ${ev.newLp} LP).`,
      };
    }
    case 'CARD_DESTROYED': {
      const def = getCardDefinition(ev.cardId);
      return {
        log: `${def.name} je uništen (${ev.reason}).`,
      };
    }
    case 'CONTROL_CHANGED': {
      const def = getCardDefinition(ev.cardId);
      return {
        log: `${pName(ev.newControllerId)} preuzima kontrolu nad ${def.name}.`,
      };
    }
    case 'GAME_OVER':
      return {
        banner: {
          id: bannerSeq++,
          title: `POBEDNIK: ${pName(ev.winnerId)}!`,
          subtitle: ev.reason,
          tone: 'gold',
        },
        log: `🏆 KRAJ DUELA! Pobednik: ${pName(ev.winnerId)} — ${ev.reason}`,
      };
    case 'LOG':
      return { log: ev.message };
    default:
      return {};
  }
}

function computePerspective(state: GameState, mode: DuelMode): PlayerId {
  if (mode === 'VS_AI') return 'P1';
  if (state.pendingPrompt) return state.pendingPrompt.playerId;
  return state.activePlayerId;
}

export const useDuelStore = create<DuelStore>((set, get) => {
  const processEvents = (events: GameEvent[], nextState: GameState) => {
    const newBanners: BannerEvent[] = [];
    const newLogs: LogEntry[] = [];
    for (const ev of events) {
      const { banner, log } = formatEventToBannerAndLog(ev, nextState);
      if (banner) newBanners.push(banner);
      if (log) newLogs.push({ id: logSeq++, turn: nextState.turnNumber, text: log });
    }

    set((s) => ({
      logs: [...newLogs.reverse(), ...s.logs].slice(0, 60),
      bannerQueue: [...s.bannerQueue, ...newBanners],
    }));

    pumpBannerQueue();
  };

  const pumpBannerQueue = () => {
    const { activeBanner, bannerQueue } = get();
    if (activeBanner || bannerQueue.length === 0) return;

    const [next, ...rest] = bannerQueue;
    set({ activeBanner: next, bannerQueue: rest });

    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      set({ activeBanner: null });
      pumpBannerQueue();
    }, 1500);
  };

  return {
    gameState: null,
    mode: 'VS_AI',
    formatId: 'CLASSIC_DM',
    humanSide: 'YUGI',
    perspective: 'P1',
    selectedCardId: null,
    inspectedCardId: null,
    attackingCardId: null,
    zoneViewer: null,
    bannerQueue: [],
    activeBanner: null,
    logs: [],
    lastError: null,
    aiThinking: false,

    startDuel: ({ formatId, mode, humanSide = 'YUGI' }) => {
      if (aiTimer) clearTimeout(aiTimer);
      if (bannerTimer) clearTimeout(bannerTimer);

      const { yugi, kaiba } = getStarterDecks(formatId);
      const p1Deck = humanSide === 'YUGI' ? yugi : kaiba;
      const p2Deck = humanSide === 'YUGI' ? kaiba : yugi;

      const { state, events } = createGame({
        formatId,
        p1: {
          name: p1Deck.duelistName,
          mainDeck: p1Deck.mainDeck,
          extraDeck: p1Deck.extraDeck,
          accentColor: p1Deck.accentColor,
          aceCardId: p1Deck.aceCardId,
        },
        p2: {
          name: p2Deck.duelistName + (mode === 'VS_AI' ? ' (AI)' : ''),
          mainDeck: p2Deck.mainDeck,
          extraDeck: p2Deck.extraDeck,
          accentColor: p2Deck.accentColor,
          aceCardId: p2Deck.aceCardId,
        },
      });

      set({
        gameState: state,
        mode,
        formatId,
        humanSide,
        perspective: computePerspective(state, mode),
        selectedCardId: null,
        inspectedCardId: p1Deck.aceCardId,
        attackingCardId: null,
        zoneViewer: null,
        bannerQueue: [],
        activeBanner: null,
        logs: [],
        lastError: null,
        aiThinking: false,
      });

      processEvents(events, state);
      get().triggerAiStepIfNeeded();
    },

    exitToMenu: () => {
      if (aiTimer) clearTimeout(aiTimer);
      if (bannerTimer) clearTimeout(bannerTimer);
      set({
        gameState: null,
        selectedCardId: null,
        attackingCardId: null,
        zoneViewer: null,
        bannerQueue: [],
        activeBanner: null,
        aiThinking: false,
      });
    },

    performAction: (action) => {
      const { gameState, mode } = get();
      if (!gameState) return;

      const result = dispatchAction(gameState, action);
      if (result.error) {
        set({ lastError: result.error });
        setTimeout(() => {
          if (get().lastError === result.error) set({ lastError: null });
        }, 2800);
        return;
      }

      set({
        gameState: result.state,
        perspective: computePerspective(result.state, mode),
        selectedCardId: null,
        attackingCardId: null,
        lastError: null,
      });

      processEvents(result.events, result.state);
      get().triggerAiStepIfNeeded();
    },

    selectCard: (instanceId) => {
      const { gameState } = get();
      const card = instanceId && gameState ? gameState.cards[instanceId] : null;
      set({
        selectedCardId: instanceId,
        inspectedCardId: card ? card.cardId : get().inspectedCardId,
      });
    },

    inspectCard: (cardId) => set({ inspectedCardId: cardId }),

    startAttackSelection: (attackerInstanceId) =>
      set({ attackingCardId: attackerInstanceId, selectedCardId: null }),

    openZoneViewer: (zoneViewer) => set({ zoneViewer }),

    clearError: () => set({ lastError: null }),

    dismissBanner: () => {
      if (bannerTimer) clearTimeout(bannerTimer);
      set({ activeBanner: null });
      pumpBannerQueue();
    },

    triggerAiStepIfNeeded: () => {
      const { gameState, mode } = get();
      if (!gameState || mode !== 'VS_AI' || gameState.winnerId) {
        set({ aiThinking: false });
        return;
      }

      const aiNeedsToAct =
        (gameState.pendingPrompt && gameState.pendingPrompt.playerId === 'P2') ||
        (!gameState.pendingPrompt && gameState.activePlayerId === 'P2');

      if (!aiNeedsToAct) {
        set({ aiThinking: false });
        return;
      }

      set({ aiThinking: true });
      if (aiTimer) clearTimeout(aiTimer);

      aiTimer = setTimeout(() => {
        const current = get().gameState;
        if (!current || current.winnerId) {
          set({ aiThinking: false });
          return;
        }
        const aiAction = chooseAiAction(current, 'P2');
        if (aiAction) {
          get().performAction(aiAction);
        } else {
          set({ aiThinking: false });
        }
      }, 650);
    },
  };
});
