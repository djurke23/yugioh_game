import { create } from 'zustand';
import {
  chooseAiAction,
  createGame,
  createPuzzleGame,
  dispatchAction,
  type AiDifficulty,
  type CreateGameOptions,
  type GameAction,
  type GameEvent,
  type GameState,
  type PlayerId,
  type RuleTwistId,
} from '@yugioh/engine';
import {
  getCampaignStage,
  getCardDefinition,
  getCharacter,
  getCharacterDeckForFormat,
  getDuelPuzzle,
  type ArenaLocationId,
  type CharacterId,
  type CustomDeck,
  type DuelPuzzleDefinition,
  type FormatId,
  type SkillId,
} from '@yugioh/shared';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { speakVoiceCallout } from '../utils/voiceCallouts';
import { useCupStore } from './cupStore';
import { useDailyChallengeStore } from './dailyChallengeStore';
import { useDuelPassStore } from './duelPassStore';
import { useDuelTowerStore } from './duelTowerStore';
import { useMissionsStore } from './missionsStore';
import {
  useProgressionStore,
  type StageClaimResult,
} from './progressionStore';
import { useRaidBossStore } from './raidBossStore';
import { useSealedStore } from './sealedStore';
import { useSettingsStore } from './settingsStore';

export type DuelMode = 'VS_AI' | 'HOTSEAT' | 'ONLINE_PVP';
export type PlayerCharacter = 'YUGI' | 'KAIBA';

export type FxKind =
  | 'SUMMON'
  | 'ACE_SUMMON'
  | 'SKILL_ACTIVATE'
  | 'SET_CARD'
  | 'SPELL_ACTIVATE'
  | 'TRAP_ACTIVATE'
  | 'CHAIN_LINK'
  | 'ATTACK_SLASH'
  | 'DAMAGE_HIT'
  | 'LP_HEAL'
  | 'FLIP'
  | 'DESTROY'
  | 'COIN_FLIP'
  | 'DICE_ROLL'
  | 'TURN'
  | 'VICTORY';

export interface DuelFxItem {
  id: number;
  kind: FxKind;
  title: string;
  subtitle?: string;
  dialogue?: string;
  cardId?: number;
  summonMethod?: 'FUSION' | 'SYNCHRO' | 'XYZ' | 'LINK' | 'PENDULUM' | 'RITUAL';
  linkNumber?: number;
  spellSpeed?: number;
  amount?: number;
  targetPlayerId?: PlayerId;
}

export interface FloatingLpDelta {
  id: number;
  playerId: PlayerId;
  delta: number;
  reason: 'BATTLE' | 'EFFECT' | 'COST';
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
}

export interface CampaignDuelContext {
  stageId: string;
  mode: 'ANIME_STORY' | 'CONQUEST';
  playerCharacterId: CharacterId;
}

export interface StartDuelOptions {
  formatId: FormatId;
  mode: DuelMode;
  humanSide?: PlayerCharacter;
  p1CharacterId?: CharacterId;
  p1SkillId?: SkillId;
  p2CharacterId?: CharacterId;
  p2SkillId?: SkillId;
  aiDifficulty?: AiDifficulty;
  customDeck?: CustomDeck | null;
  p2CustomDeck?: CustomDeck | null;
  campaignContext?: CampaignDuelContext | null;
  sealedMatch?: boolean;
  cupMatch?: boolean;
  towerMatch?: boolean;
  raidMatch?: boolean;
  dailyChallengeMatch?: boolean;
  ruleTwist?: RuleTwistId;
  tagDuel?: { p1PartnerId: CharacterId; p2PartnerId: CharacterId } | null;
  practiceMode?: boolean;
  arenaLocation?: ArenaLocationId | null;
  beginnerLessonId?: string | null;
  p1StartingLP?: number;
  p2StartingLP?: number;
  p1Relics?: string[];
}

export interface MatchStats {
  summons: number;
  highSummons: number;
  spellTraps: number;
  skills: number;
  maxHit: number;
}

interface DuelStore {
  gameState: GameState | null;
  lastLaunchOpts: StartDuelOptions | null;
  mode: DuelMode;
  formatId: FormatId;
  humanSide: PlayerCharacter;
  aiDifficulty: AiDifficulty;
  customDeck: CustomDeck | null;
  campaignContext: CampaignDuelContext | null;
  activePuzzleId: string | null;
  sealedMatch: boolean;
  cupMatch: boolean;
  towerMatch: boolean;
  raidMatch: boolean;
  dailyChallengeMatch: boolean;
  tagDuel: { p1PartnerId: CharacterId; p2PartnerId: CharacterId } | null;
  practiceMode: boolean;
  arenaLocation: ArenaLocationId | null;
  beginnerLessonId: string | null;
  replayInitOptions: CreateGameOptions | null;
  replayActions: GameAction[];
  lungingCardId: string | null;
  victoryRewards: StageClaimResult | null;
  matchStats: MatchStats;
  onlineTurnTimeLeft: number | null;
  perspective: PlayerId;
  selectedCardId: string | null;
  inspectedCardId: number | null;
  attackingCardId: string | null;
  zoneViewer: { playerId: PlayerId; zone: 'GY' | 'EXTRA' | 'BANISHED' } | null;
  fxQueue: DuelFxItem[];
  activeFx: DuelFxItem | null;
  floatingDeltas: FloatingLpDelta[];
  screenShakeSeq: number;
  logs: LogEntry[];
  lastError: string | null;
  aiThinking: boolean;

  startDuel: (opts: StartDuelOptions) => void;
  startPracticeDuel: (deck: CustomDeck, characterId?: CharacterId) => void;
  resetPracticeHand: () => void;
  startPuzzle: (puzzleId: string) => void;
  startCustomPuzzle: (puzzle: DuelPuzzleDefinition) => void;
  syncOnlineState: (
    state: GameState,
    events: GameEvent[],
    yourPlayerId: PlayerId,
    turnTimeLeft: number,
  ) => void;
  rematch: () => void;
  exitToMenu: () => void;
  performAction: (action: GameAction) => void;
  selectCard: (instanceId: string | null) => void;
  inspectCard: (cardId: number | null) => void;
  startAttackSelection: (attackerInstanceId: string | null) => void;
  openZoneViewer: (
    viewer: { playerId: PlayerId; zone: 'GY' | 'EXTRA' | 'BANISHED' } | null,
  ) => void;
  clearError: () => void;
  dismissFx: () => void;
  triggerAiStepIfNeeded: () => void;
}

let fxSeq = 1;
let logSeq = 1;
let deltaSeq = 1;
let aiTimer: ReturnType<typeof setTimeout> | null = null;
let fxTimer: ReturnType<typeof setTimeout> | null = null;

const ACE_CARD_IDS = new Set([
  46986414, 89631139, 70781052, 66889139, 23995346, 74677422, 77585513,
  78193831, 10000000, 10000010, 10000020, 35809262, 61204971,
  5405694, 64631466, 1546123, 74157028, 44508094, 60800381,
  73580471, 7391448,
  84013237, 12014404,
]);

function mapEventToFxAndLog(
  ev: GameEvent,
  state: GameState,
): { fx?: DuelFxItem; log?: string; lpDelta?: FloatingLpDelta; shake?: boolean } {
  const pName = (id: PlayerId) => state.players[id].name;

  switch (ev.type) {
    case 'TURN_STARTED':
      return {
        fx: {
          id: fxSeq++,
          kind: 'TURN',
          title: `POTEZ ${ev.turnNumber}`,
          subtitle: pName(ev.playerId),
          targetPlayerId: ev.playerId,
        },
        log: `--- Potez ${ev.turnNumber}: ${pName(ev.playerId)} ---`,
      };
    case 'CARD_DRAWN':
      playSfx('draw');
      return {};
    case 'SKILL_ACTIVATED':
      speakVoiceCallout(
        ev.dialogue || ev.skillName,
        state.players[ev.playerId].characterId,
      );
      return {
        fx: {
          id: fxSeq++,
          kind: 'SKILL_ACTIVATE',
          title: `SKILL: ${ev.skillName}!`,
          subtitle: pName(ev.playerId),
          dialogue: ev.dialogue,
          targetPlayerId: ev.playerId,
        },
        log: `★ ${pName(ev.playerId)} aktivira veštinu "${ev.skillName}"!`,
        shake: true,
      };
    case 'PENDULUM_SCALE_SET': {
      const def = getCardDefinition(ev.cardId);
      playSfx('spell');
      return {
        fx: {
          id: fxSeq++,
          kind: 'SPELL_ACTIVATE',
          title: `PENDULUM SCALE ${ev.scale}`,
          subtitle: `${def.name} (${ev.side === 'L' ? 'Leva' : 'Desna'} zona)`,
          cardId: ev.cardId,
          summonMethod: 'PENDULUM',
          targetPlayerId: ev.playerId,
        },
        log: `🔮 ${pName(ev.playerId)} postavlja ${def.name} (Scale ${ev.scale}) u Pendulum Zonu!`,
      };
    }
    case 'MONSTER_SUMMONED': {
      const def = getCardDefinition(ev.cardId);
      const summoner = state.players[ev.playerId];
      const charProfile = summoner.characterId
        ? getCharacter(summoner.characterId)
        : undefined;
      const isPlayerAce = charProfile?.aceCardId === ev.cardId;
      const isAce =
        isPlayerAce ||
        ACE_CARD_IDS.has(ev.cardId) ||
        ev.summonType === 'FUSION' ||
        ev.summonType === 'SYNCHRO' ||
        ev.summonType === 'XYZ' ||
        ev.summonType === 'RITUAL';
      if (isAce) {
        speakVoiceCallout(
          isPlayerAce && charProfile?.aceDialogue
            ? charProfile.aceDialogue
            : `${def.name}!`,
          summoner.characterId,
        );
      }
      const summonMethod: DuelFxItem['summonMethod'] =
        ev.summonType === 'XYZ' || def.frameType === 'xyz'
          ? 'XYZ'
          : ev.summonType === 'SYNCHRO' || def.frameType === 'synchro'
            ? 'SYNCHRO'
            : ev.summonType === 'FUSION' || def.frameType === 'fusion'
              ? 'FUSION'
              : ev.summonType === 'LINK' || def.frameType === 'link'
                ? 'LINK'
                : def.frameType === 'pendulum'
                  ? 'PENDULUM'
                  : ev.summonType === 'RITUAL' || def.frameType === 'ritual'
                    ? 'RITUAL'
                    : undefined;
      const isExtraSpectacle = Boolean(summonMethod);
      const label =
        summonMethod === 'XYZ'
          ? 'XYZ SUMMON!'
          : summonMethod === 'SYNCHRO'
            ? 'SYNCHRO SUMMON!'
            : summonMethod === 'LINK'
              ? 'LINK SUMMON!'
              : summonMethod === 'PENDULUM'
                ? 'PENDULUM SUMMON!'
                : summonMethod === 'RITUAL'
                  ? 'RITUAL SUMMON!'
                  : summonMethod === 'FUSION'
                    ? 'FUSION SUMMON!'
                    : ev.summonType === 'TRIBUTE'
                      ? 'TRIBUTE SUMMON!'
                      : ev.summonType === 'SPECIAL'
                        ? 'SPECIAL SUMMON!'
                        : ev.summonType === 'FLIP'
                          ? 'FLIP SUMMON!'
                          : 'NORMAL SUMMON';
      return {
        fx: {
          id: fxSeq++,
          kind: isAce || isExtraSpectacle ? 'ACE_SUMMON' : 'SUMMON',
          title: label,
          subtitle: `${def.name} · ATK ${def.atk ?? 0}${def.frameType === 'link' ? ` / LINK-${def.linkVal ?? 2}` : ` / DEF ${def.def ?? 0}`}`,
          dialogue: isPlayerAce ? charProfile?.aceDialogue : undefined,
          cardId: ev.cardId,
          summonMethod,
          targetPlayerId: ev.playerId,
        },
        log: `${pName(ev.playerId)} priziva ${def.name} (${ev.summonType}).`,
        shake: isAce || isExtraSpectacle,
      };
    }
    case 'MONSTER_SET':
      return {
        fx: {
          id: fxSeq++,
          kind: 'SET_CARD',
          title: 'MONSTER SET',
          subtitle: `${pName(ev.playerId)} postavlja kartu face-down`,
          targetPlayerId: ev.playerId,
        },
        log: `${pName(ev.playerId)} postavlja čudovište face-down.`,
      };
    case 'SPELL_TRAP_SET':
      return {
        fx: {
          id: fxSeq++,
          kind: 'SET_CARD',
          title: 'CARD SET',
          subtitle: `${pName(ev.playerId)} postavlja Spell/Trap kartu`,
          targetPlayerId: ev.playerId,
        },
        log: `${pName(ev.playerId)} postavlja 1 Spell/Trap kartu.`,
      };
    case 'MONSTER_FLIPPED': {
      const def = getCardDefinition(ev.cardId);
      return {
        fx: {
          id: fxSeq++,
          kind: 'FLIP',
          title: 'FLIP REVEAL!',
          subtitle: def.name,
          cardId: ev.cardId,
        },
        log: `${def.name} se okreće face-up!`,
      };
    }
    case 'CHAIN_LINK_ADDED': {
      const def = getCardDefinition(ev.cardId);
      const isTrap = def.cardType === 'TRAP';
      const isSpell = def.cardType === 'SPELL';
      return {
        fx: {
          id: fxSeq++,
          kind:
            ev.linkNumber > 1
              ? 'CHAIN_LINK'
              : isTrap
                ? 'TRAP_ACTIVATE'
                : isSpell
                  ? 'SPELL_ACTIVATE'
                  : 'CHAIN_LINK',
          title:
            ev.linkNumber > 1
              ? `CHAIN LINK ${ev.linkNumber}!`
              : isTrap
                ? 'TRAP ACTIVATED!'
                : isSpell
                  ? 'SPELL ACTIVATED!'
                  : 'EFFECT ACTIVATED!',
          subtitle: `${def.name} (Spell Speed ${ev.spellSpeed})`,
          cardId: ev.cardId,
          linkNumber: ev.linkNumber,
          spellSpeed: ev.spellSpeed,
        },
        log: `[CL${ev.linkNumber} SS${ev.spellSpeed}] ${pName(ev.playerId)} aktivira ${def.name}.`,
      };
    }
    case 'CHAIN_LINK_NEGATED': {
      const def = getCardDefinition(ev.cardId);
      return {
        fx: {
          id: fxSeq++,
          kind: 'DESTROY',
          title: 'EFFECT NEGATED!',
          subtitle: `${def.name} je blokiran`,
          cardId: ev.cardId,
        },
        log: `Aktivacija karte ${def.name} (CL${ev.linkNumber}) je negirana!`,
        shake: true,
      };
    }
    case 'ATTACK_DECLARED': {
      const atkDef = getCardDefinition(ev.attackerCardId);
      const tgtName = ev.targetCardId
        ? getCardDefinition(ev.targetCardId).name
        : 'DIREKTAN NAPAD!';
      return {
        fx: {
          id: fxSeq++,
          kind: 'ATTACK_SLASH',
          title: `${atkDef.name} NAPADA!`,
          subtitle: tgtName,
          cardId: ev.attackerCardId,
        },
        log: `${pName(ev.attackerPlayerId)}: ${atkDef.name} napada ${tgtName}`,
      };
    }
    case 'LP_CHANGED': {
      const sign = ev.delta > 0 ? '+' : '';
      const isDamage = ev.delta < 0;
      return {
        fx: isDamage
          ? {
              id: fxSeq++,
              kind: 'DAMAGE_HIT',
              title: `${ev.delta} LP`,
              subtitle: `${pName(ev.playerId)} · ${ev.reason}`,
              amount: Math.abs(ev.delta),
              targetPlayerId: ev.playerId,
            }
          : {
              id: fxSeq++,
              kind: 'LP_HEAL',
              title: `+${ev.delta} LP`,
              subtitle: pName(ev.playerId),
              amount: ev.delta,
              targetPlayerId: ev.playerId,
            },
        lpDelta: {
          id: deltaSeq++,
          playerId: ev.playerId,
          delta: ev.delta,
          reason: ev.reason,
        },
        log: `${pName(ev.playerId)} LP: ${sign}${ev.delta} (Sada: ${ev.newLp} LP).`,
        shake: isDamage && Math.abs(ev.delta) >= 500,
      };
    }
    case 'CARD_DESTROYED': {
      const def = getCardDefinition(ev.cardId);
      return {
        fx:
          def.cardType === 'MONSTER'
            ? {
                id: fxSeq++,
                kind: 'DESTROY',
                title: 'UNIŠTENO!',
                subtitle: def.name,
                cardId: ev.cardId,
              }
            : undefined,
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
        fx: {
          id: fxSeq++,
          kind: 'VICTORY',
          title: `POBEDNIK: ${pName(ev.winnerId)}!`,
          subtitle: ev.reason,
        },
        log: `KRAJ DUELA! Pobednik: ${pName(ev.winnerId)} — ${ev.reason}`,
      };
    case 'LOG':
      return { log: ev.message };
    default:
      return {};
  }
}

function playFxSound(fx: DuelFxItem): void {
  switch (fx.kind) {
    case 'ACE_SUMMON':
    case 'SKILL_ACTIVATE':
      playSfx('ace_summon');
      triggerHaptic('heavy');
      break;
    case 'SUMMON':
      playSfx('summon');
      triggerHaptic('medium');
      break;
    case 'SET_CARD':
      playSfx('set');
      triggerHaptic('light');
      break;
    case 'SPELL_ACTIVATE':
      playSfx('spell');
      triggerHaptic('medium');
      break;
    case 'TRAP_ACTIVATE':
      playSfx('trap');
      triggerHaptic('medium');
      break;
    case 'CHAIN_LINK':
      playSfx('chain');
      triggerHaptic('medium');
      break;
    case 'ATTACK_SLASH':
      playSfx('attack');
      triggerHaptic('medium');
      break;
    case 'DAMAGE_HIT':
      playSfx('damage');
      triggerHaptic('heavy');
      break;
    case 'LP_HEAL':
      playSfx('heal');
      triggerHaptic('light');
      break;
    case 'FLIP':
      playSfx('flip');
      triggerHaptic('light');
      break;
    case 'DESTROY':
      playSfx('destroy');
      triggerHaptic('medium');
      break;
    case 'VICTORY':
      playSfx('victory');
      triggerHaptic('success');
      break;
  }
}

function computePerspective(state: GameState, mode: DuelMode): PlayerId {
  if (mode === 'VS_AI') return 'P1';
  if (state.pendingPrompt) return state.pendingPrompt.playerId;
  return state.activePlayerId;
}

export const useDuelStore = create<DuelStore>((set, get) => {
  const pumpFxQueue = () => {
    const { activeFx, fxQueue } = get();
    if (activeFx || fxQueue.length === 0) return;

    const [next, ...rest] = fxQueue;
    playFxSound(next);
    set({ activeFx: next, fxQueue: rest });

    const fast = useSettingsStore.getState().animationSpeed === 'fast';
    const baseMs =
      next.kind === 'ACE_SUMMON'
        ? 2400
        : next.kind === 'SKILL_ACTIVATE'
          ? 1800
          : next.kind === 'ATTACK_SLASH' ||
              next.kind === 'TRAP_ACTIVATE' ||
              next.kind === 'SPELL_ACTIVATE'
            ? 1100
            : next.kind === 'SET_CARD' || next.kind === 'TURN'
              ? 780
              : 1050;
    const duration = fast ? Math.round(baseMs * 0.55) : baseMs;

    if (fxTimer) clearTimeout(fxTimer);
    fxTimer = setTimeout(() => {
      set({ activeFx: null });
      pumpFxQueue();
    }, duration);
  };

  const processEvents = (events: GameEvent[], nextState: GameState) => {
    const newFx: DuelFxItem[] = [];
    const newLogs: LogEntry[] = [];
    const newDeltas: FloatingLpDelta[] = [];
    let shouldShake = false;

    const myPid = get().mode === 'ONLINE_PVP' ? get().perspective : 'P1';
    let addSummons = 0;
    let addHighSummons = 0;
    let addSpellTraps = 0;
    let addSkills = 0;
    let maxHitUpdate = get().matchStats.maxHit;
    let attackerLunge: string | null = null;

    for (const ev of events) {
      if (ev.type === 'ATTACK_DECLARED') {
        attackerLunge = ev.attackerId;
      }
      if (ev.type === 'LOG') {
        if (ev.message.includes('Time Wizard:')) {
          const isWin = ev.message.includes('POGODAK');
          newFx.push({
            id: fxSeq++,
            kind: 'COIN_FLIP',
            title: isWin ? 'GLAVA — POGODAK!' : 'PISMO — PROMAŠAJ!',
            subtitle: 'Time Wizard Coin Flip',
            cardId: 71625222,
            amount: isWin ? 1 : 0,
          });
        } else if (
          ev.message.includes('Last Gamble') ||
          ev.message.includes('kockic') ||
          ev.message.includes('Dice')
        ) {
          const m = ev.message.match(/([1-6])/);
          const roll = m ? Number(m[1]) : 6;
          newFx.push({
            id: fxSeq++,
            kind: 'DICE_ROLL',
            title: `KOCKICA: ${roll}!`,
            subtitle: ev.message.slice(0, 60),
            amount: roll,
          });
        }
      }
      const mapped = mapEventToFxAndLog(ev, nextState);
      if (mapped.fx) newFx.push(mapped.fx);
      if (mapped.log)
        newLogs.push({ id: logSeq++, turn: nextState.turnNumber, text: mapped.log });
      if (mapped.lpDelta) newDeltas.push(mapped.lpDelta);
      if (mapped.shake) shouldShake = true;

      if (ev.type === 'MONSTER_SUMMONED' && ev.playerId === myPid) {
        addSummons += 1;
        const d = getCardDefinition(ev.cardId);
        if (
          (d.level ?? 0) >= 7 ||
          ev.summonType === 'FUSION' ||
          ev.summonType === 'SYNCHRO' ||
          ev.summonType === 'RITUAL'
        ) {
          addHighSummons += 1;
        }
      } else if (ev.type === 'CARD_ACTIVATED' && ev.playerId === myPid) {
        const d = getCardDefinition(ev.cardId);
        if (d.cardType === 'SPELL' || d.cardType === 'TRAP') addSpellTraps += 1;
      } else if (ev.type === 'SKILL_ACTIVATED' && ev.playerId === myPid) {
        addSkills += 1;
      } else if (ev.type === 'LP_CHANGED' && ev.playerId !== myPid && ev.delta < 0) {
        const dmg = Math.abs(ev.delta);
        if (dmg > maxHitUpdate) maxHitUpdate = dmg;
      }
    }

    if (addSummons > 0 || addHighSummons > 0 || addSpellTraps > 0 || addSkills > 0) {
      useMissionsStore.getState().recordDuelProgress({
        summons: addSummons,
        highSummons: addHighSummons,
        spellTraps: addSpellTraps,
        skills: addSkills,
      });
    }

    // Record match history & claim campaign rewards once when duel ends
    const prevWinner = get().gameState?.winnerId ?? null;
    if (nextState.winnerId && !prevWinner) {
      const oppPid: PlayerId = myPid === 'P1' ? 'P2' : 'P1';
      const didWin = nextState.winnerId === myPid;
      if (!get().practiceMode) {
        useDuelPassStore.getState().addPassXp(didWin ? 120 : 55);
      }
      useMissionsStore.getState().recordDuelProgress({
        played: true,
        won: didWin,
        climaxWin: didWin && nextState.players[myPid].lp <= 1000,
      });
      useProgressionStore.getState().recordMatch({
        mode: get().campaignContext?.mode ?? get().mode,
        formatId: nextState.format.id,
        playerCharacter: nextState.players[myPid].name,
        opponentName: nextState.players[oppPid].name,
        result: didWin ? 'WIN' : 'LOSS',
        turns: nextState.turnNumber,
        reason: nextState.winReason,
      });
      void import('./replayStore').then(({ useReplayStore }) => {
        const curStats = get().matchStats;
        const curLogs = get().logs;
        const repInit = get().replayInitOptions;
        const repActs = get().replayActions;
        if (get().practiceMode) return;
        useReplayStore.getState().saveReplay({
          mode: get().towerMatch
            ? 'DUEL_TOWER'
            : (get().campaignContext?.mode ?? get().mode),
          formatId: nextState.format.id,
          p1Name: nextState.players.P1.name,
          p2Name: nextState.players.P2.name,
          p1CharacterId: nextState.players.P1.characterId,
          p2CharacterId: nextState.players.P2.characterId,
          p1Lp: nextState.players.P1.lp,
          p2Lp: nextState.players.P2.lp,
          winnerName: nextState.players[nextState.winnerId!].name,
          winReason: nextState.winReason ?? 'Duel završen',
          turns: nextState.turnNumber,
          maxHit: Math.max(curStats.maxHit, maxHitUpdate),
          summons: curStats.summons + addSummons,
          spellTraps: curStats.spellTraps + addSpellTraps,
          moves: [...curLogs]
            .reverse()
            .slice(-60)
            .map((l) => ({ turn: l.turn, text: l.text })),
          initOptions: repInit ?? undefined,
          actions: repInit ? [...repActs] : undefined,
        });
      });
      void import('./cloudSyncStore').then(({ useCloudSyncStore }) => {
        if (useCloudSyncStore.getState().user) {
          void useCloudSyncStore.getState().pushToCloud();
        }
      });
    }

    let claimedRewards = get().victoryRewards;
    if (nextState.winnerId === 'P1' && !claimedRewards) {
      const ctx = get().campaignContext;
      const pzId = get().activePuzzleId;
      if (ctx) {
        const stage = getCampaignStage(ctx.stageId);
        if (stage) {
          claimedRewards = useProgressionStore
            .getState()
            .claimStageVictory(stage, ctx.mode, ctx.playerCharacterId);
        }
      } else if (pzId) {
        const puzzle = getDuelPuzzle(pzId);
        if (puzzle) {
          claimedRewards = useProgressionStore
            .getState()
            .claimPuzzleVictory(puzzle);
        }
      } else if (get().sealedMatch) {
        const res = useSealedStore.getState().recordSealedWin();
        if (res) {
          useProgressionStore
            .getState()
            .addRewardCurrency(res.gold, res.gems, res.cp);
          claimedRewards = {
            gold: res.gold,
            gems: res.gems,
            xp: res.isChampion ? 120 : 50,
          };
        }
      } else if (get().cupMatch) {
        const res = useCupStore.getState().recordCupResult(true);
        if (res) {
          useProgressionStore
            .getState()
            .addRewardCurrency(res.gold, res.gems, res.cp);
          claimedRewards = {
            gold: res.gold,
            gems: res.gems,
            xp: res.isChampion ? 160 : 65,
          };
        }
      } else if (get().towerMatch) {
        const res = useDuelTowerStore
          .getState()
          .recordFloorResult(true, nextState.players.P1.lp);
        if (res) {
          useProgressionStore
            .getState()
            .addRewardCurrency(res.gold, res.gems, res.cp);
          claimedRewards = {
            gold: res.gold,
            gems: res.gems,
            xp: 55 + res.floorCleared * 15,
          };
        }
      } else if (get().dailyChallengeMatch) {
        const res = useDailyChallengeStore.getState().completeToday();
        if (res) {
          useProgressionStore
            .getState()
            .addRewardCurrency(res.gold, res.gems, res.cp);
          claimedRewards = {
            gold: res.gold,
            gems: res.gems,
            xp: 110,
          };
        }
      }
    } else if (
      nextState.winnerId &&
      nextState.winnerId !== 'P1' &&
      !prevWinner
    ) {
      if (get().cupMatch) {
        useCupStore.getState().recordCupResult(false);
      }
      if (get().towerMatch) {
        useDuelTowerStore.getState().recordFloorResult(false, 0);
      }
    }

    // Shadow Raid Boss: ALWAYS persist cumulative boss damage whether player won or lost!
    if (nextState.winnerId && !prevWinner && get().raidMatch) {
      const raidRes = useRaidBossStore
        .getState()
        .recordRaidBattle(nextState.players.P2.lp);
      useProgressionStore
        .getState()
        .addRewardCurrency(raidRes.gold, raidRes.gems, raidRes.defeated ? 40 : 10);
      claimedRewards = {
        gold: raidRes.gold,
        gems: raidRes.gems,
        xp: raidRes.defeated ? 200 : 80,
      };
    }

    if (attackerLunge) {
      const lungingId = attackerLunge;
      set({ lungingCardId: lungingId });
      setTimeout(() => {
        if (get().lungingCardId === lungingId) {
          set({ lungingCardId: null });
        }
      }, 480);
    }

    set((s) => ({
      logs: [...newLogs.reverse(), ...s.logs].slice(0, 80),
      fxQueue: [...s.fxQueue, ...newFx].slice(-6),
      floatingDeltas: [...s.floatingDeltas, ...newDeltas],
      screenShakeSeq: shouldShake ? s.screenShakeSeq + 1 : s.screenShakeSeq,
      victoryRewards: claimedRewards,
      matchStats: {
        summons: s.matchStats.summons + addSummons,
        highSummons: s.matchStats.highSummons + addHighSummons,
        spellTraps: s.matchStats.spellTraps + addSpellTraps,
        skills: s.matchStats.skills + addSkills,
        maxHit: maxHitUpdate,
      },
    }));

    if (newDeltas.length > 0) {
      const ids = new Set(newDeltas.map((d) => d.id));
      setTimeout(() => {
        set((s) => ({
          floatingDeltas: s.floatingDeltas.filter((d) => !ids.has(d.id)),
        }));
      }, 1500);
    }

    pumpFxQueue();
  };

  return {
    gameState: null,
    lastLaunchOpts: null,
    mode: 'VS_AI',
    formatId: 'CLASSIC_DM',
    humanSide: 'YUGI',
    aiDifficulty: 'PRO',
    customDeck: null,
    campaignContext: null,
    activePuzzleId: null,
    sealedMatch: false,
    cupMatch: false,
    towerMatch: false,
    raidMatch: false,
    dailyChallengeMatch: false,
    tagDuel: null,
    practiceMode: false,
    arenaLocation: null,
    beginnerLessonId: null,
    replayInitOptions: null,
    replayActions: [],
    lungingCardId: null,
    victoryRewards: null,
    matchStats: { summons: 0, highSummons: 0, spellTraps: 0, skills: 0, maxHit: 0 },
    onlineTurnTimeLeft: null,
    perspective: 'P1',
    selectedCardId: null,
    inspectedCardId: null,
    attackingCardId: null,
    zoneViewer: null,
    fxQueue: [],
    activeFx: null,
    floatingDeltas: [],
    screenShakeSeq: 0,
    logs: [],
    lastError: null,
    aiThinking: false,

    startDuel: (opts) => {
      if (aiTimer) clearTimeout(aiTimer);
      if (fxTimer) clearTimeout(fxTimer);

      const {
        formatId,
        mode,
        humanSide = 'YUGI',
        aiDifficulty = 'PRO',
        customDeck = null,
        p2CustomDeck = null,
        campaignContext = null,
        sealedMatch = false,
        cupMatch = false,
        towerMatch = false,
        raidMatch = false,
        dailyChallengeMatch = false,
        ruleTwist,
        tagDuel = null,
        practiceMode = false,
        arenaLocation = null,
        beginnerLessonId = null,
        p1StartingLP,
        p2StartingLP,
        p1Relics,
      } = opts;

      const resolvedP1CharId: CharacterId =
        opts.p1CharacterId ??
        (customDeck
          ? customDeck.character === 'KAIBA'
            ? 'kaiba'
            : 'yugi'
          : humanSide === 'KAIBA'
            ? 'kaiba'
            : 'yugi');

      const resolvedP2CharId: CharacterId =
        opts.p2CharacterId ?? (resolvedP1CharId === 'yugi' ? 'kaiba' : 'yugi');

      const p1Char = getCharacter(resolvedP1CharId);
      const p2Char = getCharacter(resolvedP2CharId);

      const p1SkillId = opts.p1SkillId ?? p1Char.skills[0].id;
      const p2SkillId = opts.p2SkillId ?? p2Char.skills[0].id;

      const p1Preset = getCharacterDeckForFormat(p1Char, formatId);
      const p2Preset = getCharacterDeckForFormat(p2Char, formatId);

      let p1Main = customDeck ? customDeck.mainDeck : p1Preset.mainDeck;
      let p1Extra = customDeck ? customDeck.extraDeck : p1Preset.extraDeck;

      let p2Main = p2CustomDeck ? p2CustomDeck.mainDeck : p2Preset.mainDeck;
      let p2Extra = p2CustomDeck ? p2CustomDeck.extraDeck : p2Preset.extraDeck;

      let p1Name = customDeck
        ? `${p1Char.name} (${customDeck.name})`
        : p1Char.name;

      let p2Name = p2CustomDeck
        ? `${p2Char.name} (${p2CustomDeck.name})`
        : p2Char.name +
          (mode === 'VS_AI'
            ? aiDifficulty === 'PRO' || aiDifficulty === 'LEGEND'
              ? ` (${aiDifficulty} AI)`
              : ' (AI)'
            : '');

      // 2v2 TAG DUEL: blend partner's Speed Deck (20 cards) with your Speed Deck (20 cards) -> 40-card Tag Team Deck!
      if (tagDuel) {
        const p1Partner = getCharacter(tagDuel.p1PartnerId);
        const p2Partner = getCharacter(tagDuel.p2PartnerId);
        const p1pDeck = getCharacterDeckForFormat(p1Partner, 'SPEED_DUEL');
        const p2pDeck = getCharacterDeckForFormat(p2Partner, 'SPEED_DUEL');
        p1Main = [...p1Main.slice(0, 20), ...p1pDeck.mainDeck.slice(0, 20)];
        p1Extra = [...p1Extra, ...p1pDeck.extraDeck].slice(0, 15);
        p2Main = [...p2Main.slice(0, 20), ...p2pDeck.mainDeck.slice(0, 20)];
        p2Extra = [...p2Extra, ...p2pDeck.extraDeck].slice(0, 15);
        p1Name = `${p1Char.name.split(' ')[0]} & ${p1Partner.name.split(' ')[0]}`;
        p2Name = `${p2Char.name.split(' ')[0]} & ${p2Partner.name.split(' ')[0]}`;
      }

      const seed = Math.floor(Math.random() * 2_000_000_000) + 1;
      const createOpts: CreateGameOptions = {
        formatId,
        ruleTwist,
        seed,
        p1: {
          name: p1Name,
          mainDeck: p1Main,
          extraDeck: p1Extra,
          accentColor: p1Char.accentColor,
          aceCardId: p1Char.aceCardId,
          portraitUrl: p1Char.portraitUrl,
          characterId: p1Char.id,
          skillId: p1SkillId,
          startingLP: p1StartingLP,
          relics: p1Relics,
        },
        p2: {
          name: practiceMode ? 'Trening Lutka (Combo Dummy)' : p2Name,
          mainDeck: p2Main,
          extraDeck: p2Extra,
          accentColor: p2Char.accentColor,
          aceCardId: p2Char.aceCardId,
          portraitUrl: p2Char.portraitUrl,
          characterId: p2Char.id,
          skillId: practiceMode ? undefined : p2SkillId,
          startingLP: practiceMode ? 16000 : p2StartingLP,
        },
      };

      const { state, events } = createGame(createOpts);

      const resolvedLocation: ArenaLocationId | null =
        arenaLocation ??
        (campaignContext
          ? getCampaignStage(campaignContext.stageId)?.locationId ?? null
          : null);

      set({
        gameState: state,
        lastLaunchOpts: opts,
        mode,
        formatId,
        humanSide: resolvedP1CharId === 'kaiba' ? 'KAIBA' : 'YUGI',
        aiDifficulty,
        customDeck,
        campaignContext,
        activePuzzleId: null,
        sealedMatch,
        cupMatch,
        towerMatch,
        raidMatch,
        dailyChallengeMatch,
        tagDuel,
        practiceMode,
        arenaLocation: resolvedLocation,
        beginnerLessonId,
        replayInitOptions: practiceMode ? null : createOpts,
        replayActions: [],
        lungingCardId: null,
        victoryRewards: null,
        matchStats: { summons: 0, highSummons: 0, spellTraps: 0, skills: 0, maxHit: 0 },
        perspective: computePerspective(state, mode),
        selectedCardId: null,
        inspectedCardId: p1Char.aceCardId,
        attackingCardId: null,
        zoneViewer: null,
        fxQueue: [],
        activeFx: null,
        floatingDeltas: [],
        logs: [],
        lastError: null,
        aiThinking: false,
      });

      processEvents(events, state);
      get().triggerAiStepIfNeeded();
    },

    startPracticeDuel: (deck, characterId) => {
      const charId: CharacterId =
        characterId ??
        ((deck.characterId as CharacterId | undefined) ||
          (deck.character === 'KAIBA' ? 'kaiba' : 'yugi'));
      get().startDuel({
        formatId: deck.formatId,
        mode: 'VS_AI',
        aiDifficulty: 'NORMAL',
        p1CharacterId: charId,
        p2CharacterId: charId === 'kaiba' ? 'yugi' : 'kaiba',
        customDeck: deck,
        practiceMode: true,
      });
    },

    resetPracticeHand: () => {
      const opts = get().lastLaunchOpts;
      if (opts && get().practiceMode) {
        get().startDuel(opts);
      }
    },

    startPuzzle: (puzzleId) => {
      const puzzle = getDuelPuzzle(puzzleId);
      if (!puzzle) return;
      get().startCustomPuzzle(puzzle);
    },

    startCustomPuzzle: (puzzle) => {
      if (aiTimer) clearTimeout(aiTimer);
      if (fxTimer) clearTimeout(fxTimer);
      const { state, events } = createPuzzleGame(puzzle);
      set({
        gameState: state,
        lastLaunchOpts: null,
        mode: 'VS_AI',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        customDeck: null,
        campaignContext: null,
        activePuzzleId: puzzle.id,
        sealedMatch: false,
        cupMatch: false,
        towerMatch: false,
        raidMatch: false,
        practiceMode: false,
        replayInitOptions: null,
        replayActions: [],
        lungingCardId: null,
        victoryRewards: null,
        matchStats: { summons: 0, highSummons: 0, spellTraps: 0, skills: 0, maxHit: 0 },
        onlineTurnTimeLeft: null,
        perspective: 'P1',
        selectedCardId: null,
        inspectedCardId: null,
        attackingCardId: null,
        zoneViewer: null,
        fxQueue: [],
        activeFx: null,
        floatingDeltas: [],
        logs: [],
        lastError: null,
        aiThinking: false,
      });
      processEvents(events, state);
    },

    syncOnlineState: (state, events, yourPlayerId, turnTimeLeft) => {
      const isFresh = get().gameState?.matchId !== state.matchId;
      set({
        gameState: state,
        mode: 'ONLINE_PVP',
        formatId: state.format.id,
        perspective: yourPlayerId,
        onlineTurnTimeLeft: turnTimeLeft,
        selectedCardId: null,
        attackingCardId: null,
        lastError: null,
        aiThinking: false,
        campaignContext: null,
        victoryRewards: null,
        ...(isFresh ? { logs: [], fxQueue: [], activeFx: null, floatingDeltas: [] } : {}),
      });
      processEvents(events, state);
    },

    rematch: () => {
      const pzId = get().activePuzzleId;
      if (pzId) {
        get().startPuzzle(pzId);
        return;
      }
      const opts = get().lastLaunchOpts;
      if (opts) get().startDuel(opts);
    },

    exitToMenu: () => {
      if (aiTimer) clearTimeout(aiTimer);
      if (fxTimer) clearTimeout(fxTimer);
      set({
        gameState: null,
        campaignContext: null,
        activePuzzleId: null,
        sealedMatch: false,
        cupMatch: false,
        towerMatch: false,
        practiceMode: false,
        replayInitOptions: null,
        replayActions: [],
        lungingCardId: null,
        victoryRewards: null,
        onlineTurnTimeLeft: null,
        selectedCardId: null,
        attackingCardId: null,
        zoneViewer: null,
        fxQueue: [],
        activeFx: null,
        floatingDeltas: [],
        aiThinking: false,
      });
    },

    performAction: (action) => {
      const { gameState, mode } = get();
      if (!gameState) return;

      if (mode === 'ONLINE_PVP') {
        // Authoritative server handles validation & broadcasts projected state
        void import('./multiplayerStore').then(({ useMultiplayerStore }) => {
          useMultiplayerStore.getState().sendDuelAction(action);
        });
        set({ selectedCardId: null, attackingCardId: null, lastError: null });
        return;
      }

      const result = dispatchAction(gameState, action);
      if (result.error) {
        set({ lastError: result.error });
        setTimeout(() => {
          if (get().lastError === result.error) set({ lastError: null });
        }, 2800);
        return;
      }

      set((s) => ({
        gameState: result.state,
        perspective: computePerspective(result.state, mode),
        selectedCardId: null,
        attackingCardId: null,
        lastError: null,
        replayActions: s.replayInitOptions ? [...s.replayActions, action] : s.replayActions,
      }));

      processEvents(result.events, result.state);
      get().triggerAiStepIfNeeded();
    },

    selectCard: (instanceId) => {
      const { gameState } = get();
      const card = instanceId && gameState ? gameState.cards[instanceId] : null;
      if (instanceId) playSfx('click');
      set({
        selectedCardId: instanceId,
        inspectedCardId: card ? card.cardId : get().inspectedCardId,
      });
    },

    inspectCard: (cardId) => set({ inspectedCardId: cardId }),

    startAttackSelection: (attackerInstanceId) => {
      if (attackerInstanceId) playSfx('click');
      set({ attackingCardId: attackerInstanceId, selectedCardId: null });
    },

    openZoneViewer: (zoneViewer) => set({ zoneViewer }),

    clearError: () => set({ lastError: null }),

    dismissFx: () => {
      if (fxTimer) clearTimeout(fxTimer);
      set({ activeFx: null });
      pumpFxQueue();
    },

    triggerAiStepIfNeeded: () => {
      const { gameState, mode, tagDuel } = get();
      if (!gameState || mode !== 'VS_AI' || gameState.winnerId) {
        set({ aiThinking: false });
        return;
      }

      // In 2v2 TAG DUEL, AI Partner takes control of P1 on Team 1's alternating turns (Turns 3, 7, 11...)!
      const isPartnerTurnForP1 =
        Boolean(tagDuel) &&
        gameState.activePlayerId === 'P1' &&
        Math.floor((gameState.turnNumber - 1) / 2) % 2 === 1;

      const actingAiPlayer: PlayerId | null =
        (gameState.pendingPrompt && gameState.pendingPrompt.playerId === 'P2') ||
        (!gameState.pendingPrompt && gameState.activePlayerId === 'P2')
          ? 'P2'
          : isPartnerTurnForP1 &&
              ((gameState.pendingPrompt && gameState.pendingPrompt.playerId === 'P1') ||
                !gameState.pendingPrompt)
            ? 'P1'
            : null;

      if (!actingAiPlayer) {
        set({ aiThinking: false });
        return;
      }

      set({ aiThinking: true });
      if (aiTimer) clearTimeout(aiTimer);

      const fast = useSettingsStore.getState().animationSpeed === 'fast';
      aiTimer = setTimeout(() => {
        const current = get().gameState;
        if (!current || current.winnerId) {
          set({ aiThinking: false });
          return;
        }
        // Solo Combo Practice Dummy: immediately passes prompts and ends its turn!
        if (get().practiceMode && actingAiPlayer === 'P2') {
          if (current.pendingPrompt && current.pendingPrompt.playerId === 'P2') {
            get().performAction({
              type: 'SUBMIT_CHOICE',
              playerId: 'P2',
              promptId: current.pendingPrompt.id,
              chainOptionIndex: null,
              yes: false,
            });
            return;
          }
          if (current.activePlayerId === 'P2') {
            get().performAction({
              type: 'CHANGE_PHASE',
              playerId: 'P2',
              nextPhase: 'END',
            });
            return;
          }
        }
        const aiAction = chooseAiAction(
          current,
          actingAiPlayer,
          actingAiPlayer === 'P1' ? 'PRO' : get().aiDifficulty,
        );
        if (aiAction) {
          get().performAction(aiAction);
        } else {
          set({ aiThinking: false });
        }
      }, get().practiceMode ? 240 : fast ? 420 : 820);
    },
  };
});
