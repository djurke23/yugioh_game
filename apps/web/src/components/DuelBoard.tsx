import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import {
  canActivatePlayerSkill,
  chooseAiAction,
  getCardActions,
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
  getPendulumScales,
  getPendulumSummonableCards,
  getSkillDefinition,
  getSummonableLinkMonsters,
  getSummonableSynchroMonsters,
  getSummonableXyzMonsters,
  projectStateForPlayer,
  type Phase,
  type PlayerId,
} from '@yugioh/engine';
import {
  ARENA_LOCATIONS,
  getCampaignStage,
  getCardDefinition,
  getCharacter,
  getDuelPuzzle,
  type CharacterId,
} from '@yugioh/shared';
import {
  getLiveCoachAdvice,
  markBeginnerLessonCompleted,
} from '../data/beginnerLessons';
import {
  ArrowRight,
  Bot,
  Clock,
  Crown,
  Eye,
  Flag,
  Hand,
  Home,
  Layers,
  Link2,
  MessageCircle,
  Music,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCardZoomStore } from '../stores/cardZoomStore';
import { TOWER_RELICS } from '../stores/duelTowerStore';
import { useDuelStore, type FloatingLpDelta } from '../stores/duelStore';
import { useMultiplayerStore } from '../stores/multiplayerStore';
import { useSettingsStore } from '../stores/settingsStore';
import {
  setDuelBgmClimax,
  startBgmMode,
  startDuelBgm,
  stopDuelBgm,
} from '../utils/bgmEngine';
import { triggerGameHaptic, triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { speakVoiceCallout } from '../utils/voiceCallouts';
import { CardInspector } from './CardInspector';
import { DialogueModal } from './DialogueModal';
import { DuelFxOverlay } from './DuelFxOverlay';
import { PromptModal } from './PromptModal';
import { ThreeBattleStadium } from './ThreeBattleStadium';
import {
  CardBackArtwork,
  DUEL_MAT_THEMES,
  DUEL_MATES,
  DuelGemIcon,
  DuelGoldIcon,
  DuelMateArtwork,
  MillenniumEyeIcon,
  YgoAcademyCrestIcon,
  YgoAudioWaveIcon,
  YgoAutoDuelCoreIcon,
  YgoDuelBladeIcon,
  YgoDuelLogScrollIcon,
  YgoHintSparkIcon,
  YgoHomeGateIcon,
  YgoMusicNoteCrestIcon,
  YgoPointerArrowIcon,
  YgoRestartOrbIcon,
  YgoWarningSealIcon,
  type CardSleeveId,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';
import { ZoneModal } from './ZoneModal';

const PHASE_LABELS: Record<Phase, string> = {
  DRAW: 'DP',
  STANDBY: 'SP',
  MAIN1: 'MP1',
  BATTLE: 'BP',
  MAIN2: 'MP2',
  END: 'EP',
};

export function DuelBoard() {
  const gameState = useDuelStore((s) => s.gameState);
  const mode = useDuelStore((s) => s.mode);
  const formatId = useDuelStore((s) => s.formatId);
  const humanSide = useDuelStore((s) => s.humanSide);
  const aiDifficulty = useDuelStore((s) => s.aiDifficulty);
  const customDeck = useDuelStore((s) => s.customDeck);
  const perspective = useDuelStore((s) => s.perspective);
  const selectedCardId = useDuelStore((s) => s.selectedCardId);
  const attackingCardId = useDuelStore((s) => s.attackingCardId);
  const lungingCardId = useDuelStore((s) => s.lungingCardId);
  const floatingDeltas = useDuelStore((s) => s.floatingDeltas);
  const screenShakeSeq = useDuelStore((s) => s.screenShakeSeq);
  const logs = useDuelStore((s) => s.logs);
  const lastError = useDuelStore((s) => s.lastError);
  const aiThinking = useDuelStore((s) => s.aiThinking);

  const performAction = useDuelStore((s) => s.performAction);
  const selectCard = useDuelStore((s) => s.selectCard);
  const inspectCard = useDuelStore((s) => s.inspectCard);
  const startAttackSelection = useDuelStore((s) => s.startAttackSelection);
  const openZoneViewer = useDuelStore((s) => s.openZoneViewer);
  const campaignContext = useDuelStore((s) => s.campaignContext);
  const activePuzzleId = useDuelStore((s) => s.activePuzzleId);
  const activePuzzle = activePuzzleId ? getDuelPuzzle(activePuzzleId) : null;
  const practiceMode = useDuelStore((s) => s.practiceMode);
  const towerMatch = useDuelStore((s) => s.towerMatch);
  const tagDuel = useDuelStore((s) => s.tagDuel);
  const arenaLocation = useDuelStore((s) => s.arenaLocation);
  const beginnerLessonId = useDuelStore((s) => s.beginnerLessonId);
  const resetPracticeHand = useDuelStore((s) => s.resetPracticeHand);
  const victoryRewards = useDuelStore((s) => s.victoryRewards);
  const matchStats = useDuelStore((s) => s.matchStats);
  const onlineTurnTimeLeft = useDuelStore((s) => s.onlineTurnTimeLeft);
  const rematch = useDuelStore((s) => s.rematch);
  const exitToMenu = useDuelStore((s) => s.exitToMenu);
  const leaveOnlineRoom = useMultiplayerStore((s) => s.leaveRoom);
  const surrenderOnline = useMultiplayerStore((s) => s.surrender);
  const requestOnlineRematch = useMultiplayerStore((s) => s.requestRematch);
  const onlineRoom = useMultiplayerStore((s) => s.room);
  const isOnlineSpectator = useMultiplayerStore((s) => s.isSpectator);
  const activeEmote = useMultiplayerStore((s) => s.activeEmote);
  const sendEmote = useMultiplayerStore((s) => s.sendEmote);
  const disconnectedPlayer =
    mode === 'ONLINE_PVP'
      ? onlineRoom?.players.find((p) => !p.connected)
      : undefined;

  const [postDialogueDone, setPostDialogueDone] = useState(false);
  const [autoDuel, setAutoDuel] = useState(false);
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
  const [puzzleHintOpen, setPuzzleHintOpen] = useState(false);
  const [coachEnabled, setCoachEnabled] = useState(true);
  const [beginnerGuideOpen, setBeginnerGuideOpen] = useState<boolean>(
    () => Boolean(beginnerLessonId) || Boolean(activePuzzleId?.startsWith('beg_')),
  );

  // Sync Beginner Coach auto-open when starting a Beginner Lesson or Beginner Puzzle
  useEffect(() => {
    if (beginnerLessonId || activePuzzleId?.startsWith('beg_')) {
      setBeginnerGuideOpen(true);
    }
  }, [beginnerLessonId, activePuzzleId]);

  // Mark Beginner Lesson completed automatically upon Victory!
  useEffect(() => {
    if (!gameState?.winnerId || gameState.winnerId !== perspective) return;
    const targetLesson =
      beginnerLessonId ??
      (activePuzzleId?.startsWith('beg_') ? activePuzzleId : null);
    if (targetLesson) {
      markBeginnerLessonCompleted(targetLesson);
    }
  }, [gameState?.winnerId, perspective, beginnerLessonId, activePuzzleId]);
  const [dragAttack, setDragAttack] = useState<{
    attackerId: string;
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);

  const PVP_EMOTES = [
    'Vreme je za duel!',
    'Moja zamka se aktivira!',
    'Srce karata me ne vara!',
    'Odličan potez!',
  ];

  const dragToPlayEnabled = useSettingsStore((s) => s.dragToPlayEnabled);
  const showHints = useSettingsStore((s) => s.showHints);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const setSfxEnabled = useSettingsStore((s) => s.setSfxEnabled);
  const bgmEnabled = useSettingsStore((s) => s.bgmEnabled);
  const setBgmEnabled = useSettingsStore((s) => s.setBgmEnabled);
  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const duelMate = useSettingsStore((s) => s.duelMate);
  const confirmEndPhase = useSettingsStore((s) => s.confirmEndPhase);
  const board3dEnabled = useSettingsStore((s) => s.board3dEnabled);
  const setBoard3dEnabled = useSettingsStore((s) => s.setBoard3dEnabled);
  const chainPromptMode = useSettingsStore((s) => s.chainPromptMode);
  const setChainPromptMode = useSettingsStore((s) => s.setChainPromptMode);
  const openZoom = useCardZoomStore((s) => s.openZoom);

  const cycleChainMode = () => {
    playSfx('click');
    const next =
      chainPromptMode === 'AUTO'
        ? 'ALWAYS'
        : chainPromptMode === 'ALWAYS'
          ? 'OFF'
          : 'AUTO';
    setChainPromptMode(next);
  };

  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [mobileLogOpen, setMobileLogOpen] = useState(false);
  const [endTurnArmed, setEndTurnArmed] = useState(false);
  const [mateQuote, setMateQuote] = useState<string | null>(null);
  const [gyPeekOpen, setGyPeekOpen] = useState(false);
  const [climaxDrawPrompt, setClimaxDrawPrompt] = useState<number | null>(null);
  const lastClimaxTurnRef = useRef<number>(0);
  const phaseSwipeStartX = useRef<number | null>(null);
  const viewerBoardRef = useRef<HTMLDivElement | null>(null);
  const activeFx = useDuelStore((s) => s.activeFx);

  // Native Apple CoreHaptics driver synced with live Duel FX events!
  useEffect(() => {
    if (!activeFx) return;
    if (activeFx.kind === 'ACE_SUMMON' || activeFx.kind === 'SUMMON') {
      triggerGameHaptic('summon_slam');
    } else if (activeFx.kind === 'ATTACK_SLASH' || activeFx.kind === 'DAMAGE_HIT') {
      triggerGameHaptic('attack_impact');
    } else if (activeFx.kind === 'CHAIN_LINK') {
      triggerGameHaptic('chain_pulse');
    } else if (activeFx.kind === 'VICTORY') {
      triggerGameHaptic('victory_fanfare');
    } else if (
      activeFx.kind === 'SPELL_ACTIVATE' ||
      activeFx.kind === 'TRAP_ACTIVATE' ||
      activeFx.kind === 'SET_CARD'
    ) {
      triggerGameHaptic('card_snap');
    }
  }, [activeFx]);

  useEffect(() => {
    setEndTurnArmed(false);
    // Heart of the Cards Climax Draw prompt when viewer LP <= 1500 at start of their Main Phase 1!
    if (
      gameState &&
      !gameState.winnerId &&
      gameState.activePlayerId === perspective &&
      gameState.phase === 'MAIN1' &&
      gameState.turnNumber >= 3 &&
      gameState.players[perspective].lp <= 1500 &&
      lastClimaxTurnRef.current !== gameState.turnNumber
    ) {
      lastClimaxTurnRef.current = gameState.turnNumber;
      const topHand = getCardsInZone(gameState, perspective, 'HAND');
      const newest = topHand[topHand.length - 1];
      if (newest) {
        setClimaxDrawPrompt(newest.cardId);
      }
    }
  }, [gameState?.turnNumber, gameState?.phase]);

  // Dynamic Duel Arena BGM + Climax Music (<= 25% LP triggers Climax tempo!)
  const p1Lp = gameState?.players.P1.lp ?? 8000;
  const p2Lp = gameState?.players.P2.lp ?? 8000;
  const maxStartLp = gameState?.format.startingLP ?? 8000;
  const hasWinner = Boolean(gameState?.winnerId);
  const isClimax =
    Math.min(p1Lp, p2Lp) <= Math.floor(maxStartLp * 0.25);

  useEffect(() => {
    if (!gameState || hasWinner || !bgmEnabled) {
      stopDuelBgm();
      return;
    }
    startDuelBgm(isClimax);
    return () => {
      stopDuelBgm();
    };
  }, [bgmEnabled, hasWinner, Boolean(gameState)]);

  useEffect(() => {
    if (hasWinner) {
      startBgmMode('VICTORY');
      return;
    }
    setDuelBgmClimax(isClimax);
  }, [isClimax, hasWinner]);

  // Master Duel Drag-to-Attack Global Pointer Listeners
  useEffect(() => {
    if (!dragAttack) return;
    const onMove = (e: PointerEvent) => {
      setDragAttack((prev) =>
        prev ? { ...prev, currX: e.clientX, currY: e.clientY } : null,
      );
    };
    const onUp = (e: PointerEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const monsterEl = el?.closest?.('[data-opp-monster]') as HTMLElement | null;
      const directEl = el?.closest?.('[data-direct-attack]') as HTMLElement | null;
      const state = useDuelStore.getState();
      const gs = state.gameState;
      if (gs && !gs.winnerId && gs.phase === 'BATTLE') {
        const viewerPid = state.perspective;
        const oppPid = getOpponent(viewerPid);
        const enemyCount = getCardsInZone(gs, oppPid, 'MONSTER').length;
        if (monsterEl?.dataset.oppMonster) {
          playSfx('attack');
          triggerHaptic('heavy');
          state.performAction({
            type: 'DECLARE_ATTACK',
            playerId: viewerPid,
            attackerId: dragAttack.attackerId,
            targetId: monsterEl.dataset.oppMonster,
          });
        } else if (directEl && enemyCount === 0) {
          playSfx('direct_attack_boom');
          triggerHaptic('heavy');
          state.performAction({
            type: 'DECLARE_ATTACK',
            playerId: viewerPid,
            attackerId: dragAttack.attackerId,
            targetId: null,
          });
        }
      }
      setDragAttack(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragAttack]);

  // Duel Links AUTO-DUEL Runner (takes over P1 using Pro AI in VS_AI matches!)
  useEffect(() => {
    if (!autoDuel || mode !== 'VS_AI' || !gameState || gameState.winnerId) {
      if (hasWinner && autoDuel) setAutoDuel(false);
      return;
    }
    const p1NeedsAction =
      (gameState.pendingPrompt && gameState.pendingPrompt.playerId === 'P1') ||
      (!gameState.pendingPrompt && gameState.activePlayerId === 'P1' && !aiThinking);
    if (!p1NeedsAction) return;

    const timer = setTimeout(() => {
      const latest = useDuelStore.getState().gameState;
      if (!latest || latest.winnerId) return;
      const action = chooseAiAction(latest, 'P1', 'PRO');
      if (action) {
        useDuelStore.getState().performAction(action);
      }
    }, 420);
    return () => clearTimeout(timer);
  }, [autoDuel, mode, gameState, aiThinking, hasWinner]);

  if (!gameState) return null;

  const activeTheme =
    DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;

  const projected = projectStateForPlayer(gameState, perspective);
  const viewerId: PlayerId = perspective;
  const oppId: PlayerId = getOpponent(viewerId);
  const viewer = gameState.players[viewerId];
  const opp = gameState.players[oppId];
  const slotCount = gameState.format.monsterZoneCount;
  const slots = Array.from({ length: slotCount }, (_, i) => i);

  const isViewerTurn =
    !(mode === 'ONLINE_PVP' && isOnlineSpectator) &&
    gameState.activePlayerId === viewerId &&
    !gameState.pendingPrompt &&
    !aiThinking;

  const viewerHand = getCardsInZone(gameState, viewerId, 'HAND');
  const oppHand = getCardsInZone(gameState, oppId, 'HAND');
  const oppMonsters = getCardsInZone(gameState, oppId, 'MONSTER');
  const viewerField = getCardsInZone(gameState, viewerId, 'FIELD')[0];
  const oppField = getCardsInZone(gameState, oppId, 'FIELD')[0];
  const viewerBanished = getCardsInZone(gameState, viewerId, 'BANISHED');
  const oppBanished = getCardsInZone(gameState, oppId, 'BANISHED');
  const summonableSynchros = isViewerTurn
    ? getSummonableSynchroMonsters(gameState, viewerId)
    : [];
  const summonableXyz = isViewerTurn
    ? getSummonableXyzMonsters(gameState, viewerId)
    : [];
  const summonableLinks = isViewerTurn
    ? getSummonableLinkMonsters(gameState, viewerId)
    : [];
  const pendulumScales = getPendulumScales(gameState, viewerId);
  const pendulumSummonables = isViewerTurn
    ? getPendulumSummonableCards(gameState, viewerId)
    : [];
  const activeFieldCard =
    (viewerField?.faceUp ? viewerField : null) ??
    (oppField?.faceUp ? oppField : null);
  const oppSetBackrowCount = getCardsInZone(gameState, oppId, 'SPELL_TRAP').filter(
    (c) => !c.faceUp,
  ).length;
  const isCriticalLp = !gameState.winnerId && viewer.lp > 0 && viewer.lp <= 1000;
  const viewerGyCards = getCardsInZone(gameState, viewerId, 'GY');
  const isTagPartnerTurn =
    Boolean(tagDuel) &&
    gameState.activePlayerId === 'P1' &&
    Math.floor((gameState.turnNumber - 1) / 2) % 2 === 1;
  const tagPartnerName = tagDuel
    ? getCharacter(tagDuel.p1PartnerId).name
    : null;
  const activeRelicDefs = (viewer.relics ?? [])
    .map((id) => TOWER_RELICS.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const chainLinkMap = new Map<string, number>();
  for (const link of gameState.chain) {
    chainLinkMap.set(link.cardInstanceId, link.linkNumber);
  }

  const selectedInstance = selectedCardId
    ? gameState.cards[selectedCardId]
    : null;
  const selectedActions =
    selectedInstance && isViewerTurn
      ? getCardActions(gameState, viewerId, selectedInstance.instanceId)
      : null;

  // Live Dimmed-Spotlight Step-by-Step Interactive Tutorial Coach!
  const coachStep: {
    stepLabel: string;
    whatItDoes: string;
    doThis: string;
    highlightCardId?: number;
    highlightZone?: 'HAND' | 'FIELD' | 'CENTER' | 'ACTION_MENU' | 'OPP_FIELD';
    highlightAction?: 'ACTIVATE' | 'SUMMON';
    highlightButton?: 'BATTLE' | 'SYNCHRO' | 'XYZ' | 'LINK';
  } | null = (() => {
    if (!activePuzzle || !coachEnabled || gameState.winnerId || !isViewerTurn) {
      return null;
    }
    const inHand = (cid: number) => viewerHand.some((c) => c.cardId === cid);
    const onField = (cid: number) =>
      getCardsInZone(gameState, viewerId, 'MONSTER').some(
        (c) => c.cardId === cid && c.faceUp,
      );
    const isCardSelected = (cid: number) =>
      selectedInstance?.cardId === cid;
    const inBattle = gameState.phase === 'BATTLE';

    switch (activePuzzle.id) {
      case 'puzzle_dm_tribute':
        if (inHand(12580477)) {
          return isCardSelected(12580477)
            ? {
                stepLabel: 'KORAK 1/4 · MAGIJA',
                whatItDoes:
                  'Raigeki je legendarna Normal Spell karta — uništava SVA čudovišta protivnika na tabli!',
                doThis: 'Klikni zeleno dugme "Aktiviraj" ispod da očistiš protivnika!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 1/4 · MAGIJA',
                whatItDoes:
                  'Protivnik ima La Jinn (1800 ATK) koji blokira put. Raigeki uništava sva protivnička čudovišta!',
                doThis: 'Dodirni kartu Raigeki u svojoj ruci na dnu ekrana!',
                highlightCardId: 12580477,
                highlightZone: 'HAND',
              };
        }
        if (inHand(70781052)) {
          return isCardSelected(70781052)
            ? {
                stepLabel: 'KORAK 2/4 · TRIBUTE SUMMON',
                whatItDoes:
                  'Čudovišta nivoa ★5–6 zahtevaju 1 žrtvu (Tribute) sa tvoje table. Summoned Skull ima čak 2500 ATK!',
                doThis: 'Klikni "Tribute (1★)" pa izaberi Celtic Guardian-a kao žrtvu!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'SUMMON',
              }
            : {
                stepLabel: 'KORAK 2/4 · TRIBUTE SUMMON',
                whatItDoes:
                  'Protivnička tabla je prazna! Prizovi jače čudovište (2500 ATK) žrtvovanjem slabijeg (1400 ATK).',
                doThis: 'Dodirni Summoned Skull u ruci!',
                highlightCardId: 70781052,
                highlightZone: 'HAND',
              };
        }
        if (!inBattle)
          return {
            stepLabel: 'KORAK 3/4 · BATTLE FAZA',
            whatItDoes:
              'Da bi napao čudovištima u ATK poziciji, moraš preći iz Main Phase 1 u Battle Phase.',
            doThis: 'Klikni crveno dugme "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 4/4 · DIREKTAN NAPAD',
            whatItDoes:
              'Protivnik nema čudovišta — direktan napad skida 2500 LP i donosi trenutnu POBEDU!',
            doThis: 'Dodirni svetleće crveno polje "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 4/4 · NAPAD',
          whatItDoes:
            'U Battle Fazi 1 dodir na tvoje čudovište odmah pokreće napad!',
          doThis: 'Dodirni Summoned Skull na svojoj tabli da napadneš!',
          highlightCardId: 70781052,
          highlightZone: 'FIELD',
        };

      case 'puzzle_goat_control':
        if (inHand(5318639)) {
          return isCardSelected(5318639)
            ? {
                stepLabel: 'KORAK 1/4 · BACKROW KONTROLA',
                whatItDoes:
                  'Mystical Space Typhoon (Quick-Play Spell) uništava 1 Spell/Trap kartu na tabli (tamo je skriven Mirror Force!).',
                doThis: 'Klikni "Aktiviraj", pa izaberi protivnikovu setovanu kartu!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 1/4 · BACKROW KONTROLA',
                whatItDoes:
                  'Nikad ne napadaj u nepoznatu zamku! MST čisti protivničku setovanu kartu pre napada.',
                doThis: 'Dodirni Mystical Space Typhoon u svojoj ruci!',
                highlightCardId: 5318639,
                highlightZone: 'HAND',
              };
        }
        if (inHand(4031928)) {
          return isCardSelected(4031928)
            ? {
                stepLabel: 'KORAK 2/4 · PREUZIMANJE KONTROLE',
                whatItDoes:
                  'Change of Heart krade 1 protivničko čudovište na tvoju stranu do kraja poteza!',
                doThis: 'Klikni "Aktiviraj" i izaberi Blue-Eyes White Dragon!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 2/4 · PREUZIMANJE KONTROLE',
                whatItDoes:
                  'Zamka je uništena! Sada ukradi protivnikovog Blue-Eyes (3000 ATK) da njime pobediš.',
                doThis: 'Dodirni Change of Heart u ruci!',
                highlightCardId: 4031928,
                highlightZone: 'HAND',
              };
        }
        if (!inBattle)
          return {
            stepLabel: 'KORAK 3/4 · BATTLE FAZA',
            whatItDoes: 'Blue-Eyes (3000 ATK) je na tvojoj strani i polje je čisto!',
            doThis: 'Klikni "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 4/4 · DIREKTAN NAPAD',
            whatItDoes: '3000 ATK direktno spušta protivnika na 0 LP!',
            doThis: 'Dodirni crveno polje "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 4/4 · NAPAD',
          whatItDoes: 'Napadni ukradenim Blue-Eyes White Dragon-om!',
          doThis: 'Dodirni Blue-Eyes White Dragon na svojoj tabli!',
          highlightCardId: 89631139,
          highlightZone: 'FIELD',
        };

      case 'puzzle_gx_fusion':
        if (inHand(24094653)) {
          return isCardSelected(24094653)
            ? {
                stepLabel: 'KORAK 1/3 · FUSION SUMMON',
                whatItDoes:
                  'Polymerization spaja Avian + Burstinatrix iz tvoje ruke u Elemental HERO Flame Wingman iz Extra Deck-a!',
                doThis: 'Klikni "Aktiviraj" i prizovi Flame Wingman!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 1/3 · FUSION SUMMON',
                whatItDoes:
                  'U ruci imaš oba Fusion materijala (Avian + Burstinatrix) i Polymerization!',
                doThis: 'Dodirni Polymerization u svojoj ruci!',
                highlightCardId: 24094653,
                highlightZone: 'HAND',
              };
        }
        if (!inBattle)
          return {
            stepLabel: 'KORAK 2/3 · BATTLE FAZA',
            whatItDoes:
              'Flame Wingman (2100 ATK) kad uništi čudovište nanosi i dodatnu Burn štetu jednaku njegovom ATK (300 + 1800 = 2100)!',
            doThis: 'Klikni "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 3/3 · UNIŠTI & BURN!',
            whatItDoes: 'Napad na La Jinn-a zadaje 300 borbene + 1800 efekat štete = POBEDA!',
            doThis: 'Dodirni protivničkog La Jinn-a na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 3/3 · NAPAD',
          whatItDoes: 'Pokreni napad sa Flame Wingman!',
          doThis: 'Dodirni Elemental HERO Flame Wingman na svojoj tabli!',
          highlightCardId: 35809262,
          highlightZone: 'FIELD',
        };

      case 'puzzle_edison_synchro':
        if (!onField(60800381))
          return {
            stepLabel: 'KORAK 1/3 · SYNCHRO SUMMON',
            whatItDoes:
              'Na tabli imaš Tuner ★3 (Junk Synchron) + non-Tuner ★2 (Synchron Carrier). Zbir 3 + 2 = ★5 za Junk Warrior!',
            doThis: 'Klikni svetleće dugme "Synchro: Junk" na sredini table!',
            highlightButton: 'SYNCHRO',
            highlightZone: 'CENTER',
          };
        if (!inBattle)
          return {
            stepLabel: 'KORAK 2/3 · BATTLE FAZA',
            whatItDoes: 'Junk Warrior (2300 ATK) je spreman da završi duel u 1 udarcu!',
            doThis: 'Klikni "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 3/3 · DIREKTAN NAPAD',
            whatItDoes: '2300 ATK direktno pobeđuje protivnika (2200 LP)!',
            doThis: 'Dodirni "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 3/3 · NAPAD',
          whatItDoes: 'Dodirni Junk Warrior da napadneš!',
          doThis: 'Dodirni Junk Warrior na svojoj tabli!',
          highlightCardId: 60800381,
          highlightZone: 'FIELD',
        };

      case 'puzzle_zexal_xyz':
        if (!onField(12014404))
          return {
            stepLabel: 'KORAK 1/2 · XYZ SUMMON',
            whatItDoes:
              'Dva čudovišta istog Nivoa (2× ★4) se preklapaju u Rank 4 Xyz čudovište sa 2 Overlay jedinice (OU:2)!',
            doThis: 'Klikni crno-zlatno dugme "XYZ: Gagaga Cowboy" na sredini table!',
            highlightButton: 'XYZ',
            highlightZone: 'CENTER',
          };
        return isCardSelected(12014404)
          ? {
              stepLabel: 'KORAK 2/2 · OVERLAY EFEKAT (800 BURN)',
              whatItDoes:
                'Gagaga Cowboy skida 1 Overlay Unit (OU) da nanese 800 direktne efekat štete — pobeđuje bez napada na Blue-Eyes!',
              doThis: 'Klikni zeleno dugme "Aktiviraj" za trenutnu POBEDU!',
              highlightZone: 'ACTION_MENU',
              highlightAction: 'ACTIVATE',
            }
          : {
              stepLabel: 'KORAK 2/2 · OVERLAY EFEKAT',
              whatItDoes:
                'Ne možeš proći kroz 3000 ATK Blue-Eyes borbom, ali Gagaga Cowboy ima 800 Burn efekat!',
              doThis: 'Dodirni Gagaga Cowboy na svojoj tabli!',
              highlightCardId: 12014404,
              highlightZone: 'FIELD',
            };

      case 'puzzle_master_reborn':
        if (inHand(12580477)) {
          return isCardSelected(12580477)
            ? {
                stepLabel: 'KORAK 1/4 · ČIŠĆENJE TABLE',
                whatItDoes: 'Raigeki uništava protivnikovog Summoned Skull!',
                doThis: 'Klikni "Aktiviraj" ispod!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 1/4 · ČIŠĆENJE TABLE',
                whatItDoes: 'Prvo ukloni protivnikovog čuvara sa table pomoću Raigeki!',
                doThis: 'Dodirni Raigeki u ruci!',
                highlightCardId: 12580477,
                highlightZone: 'HAND',
              };
        }
        if (inHand(83764718)) {
          return isCardSelected(83764718)
            ? {
                stepLabel: 'KORAK 2/4 · OŽIVLJAVANJE IZ GROBLJA',
                whatItDoes:
                  'Monster Reborn vraća najjače čudovište iz Groblja (Blue-Eyes 3000 ATK) direktno na tablu!',
                doThis: 'Klikni "Aktiviraj" i izaberi Blue-Eyes White Dragon iz GY!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 2/4 · OŽIVLJAVANJE IZ GROBLJA',
                whatItDoes: 'U tvom Groblju (GY) čeka Blue-Eyes White Dragon (3000 ATK)!',
                doThis: 'Dodirni Monster Reborn u ruci!',
                highlightCardId: 83764718,
                highlightZone: 'HAND',
              };
        }
        if (!inBattle)
          return {
            stepLabel: 'KORAK 3/4 · BATTLE FAZA',
            whatItDoes: 'Dark Magician (2500) + Blue-Eyes (3000) = tačno 5500 štete!',
            doThis: 'Klikni "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 4/4 · DIREKTAN OTK!',
            whatItDoes: 'Zadaj direktan udarac sa oba čudovišta za 5500 štete!',
            doThis: 'Dodirni "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 4/4 · DVOSTRUKI NAPAD',
          whatItDoes: 'Napadni direktno sa oba čudovišta (2500 + 3000 = 5500 LP)!',
          doThis: 'Dodirni Dark Magician ili Blue-Eyes na svojoj tabli!',
          highlightCardId: 89631139,
          highlightZone: 'FIELD',
        };

      case 'puzzle_arcv_pendulum':
        if (inHand(53208660)) {
          return isCardSelected(53208660)
            ? {
                stepLabel: 'KORAK 1/3 · PENDULUM CALL',
                whatItDoes:
                  'Pendulum Call direktno specijalno priziva Odd-Eyes Pendulum Dragon (2500 ATK) bez žrtvovanja!',
                doThis: 'Klikni zeleno dugme "Aktiviraj" ispod!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'ACTIVATE',
              }
            : {
                stepLabel: 'KORAK 1/3 · PENDULUM CALL',
                whatItDoes:
                  'Prizovi Odd-Eyes Pendulum Dragon direktno pomoću Pendulum Call magije!',
                doThis: 'Dodirni Pendulum Call u svojoj ruci!',
                highlightCardId: 53208660,
                highlightZone: 'HAND',
              };
        }
        if (!inBattle)
          return {
            stepLabel: 'KORAK 2/3 · BATTLE FAZA',
            whatItDoes: 'Odd-Eyes Pendulum Dragon (2500 ATK) je na tabli!',
            doThis: 'Klikni "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 3/3 · DIREKTAN NAPAD',
            whatItDoes: '2500 ATK direktno završava duel!',
            doThis: 'Dodirni crveno polje "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 3/3 · NAPAD',
          whatItDoes: 'Napadni direktno sa Odd-Eyes Pendulum Dragon!',
          doThis: 'Dodirni (ili prevuci na gore) Odd-Eyes Pendulum Dragon!',
          highlightCardId: 16178681,
          highlightZone: 'FIELD',
        };

      case 'puzzle_vrains_link':
        if (!onField(1861629))
          return {
            stepLabel: 'KORAK 1/3 · LINK SUMMON',
            whatItDoes:
              'Poveži 3 čudovišta u LINK-3 Decode Talker! Četvrto čudovište ostaje na tabli i daje mu +500 ATK (2800 ATK)!',
            doThis: 'Klikni plavo dugme "LINK: Decode Talker" na sredini table!',
            highlightButton: 'LINK',
            highlightZone: 'CENTER',
          };
        if (!inBattle)
          return {
            stepLabel: 'KORAK 2/3 · BATTLE FAZA',
            whatItDoes: 'Decode Talker sada ima 2800 ATK — više nego dovoljno za 2600 LP protivnika!',
            doThis: 'Klikni "Battle!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'KORAK 3/3 · DIREKTAN NAPAD',
            whatItDoes: 'Decode Talker (2800 ATK) direktno rešava duel!',
            doThis: 'Dodirni crveno polje "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        return {
          stepLabel: 'KORAK 3/3 · NAPAD',
          whatItDoes: 'Napadni sa LINK-3 Decode Talker!',
          doThis: 'Dodirni (ili prevuci na gore) Decode Talker na svojoj tabli!',
          highlightCardId: 1861629,
          highlightZone: 'FIELD',
        };

      case 'puzzle_rush_blitz': {
        const myMonCount = getCardsInZone(gameState, viewerId, 'MONSTER').length;
        if (myMonCount < 3 && viewerHand.length > 0) {
          const nextHand = viewerHand[0];
          return isCardSelected(nextHand.cardId)
            ? {
                stepLabel: `RUSH SUMMON ${myMonCount + 1}/3`,
                whatItDoes:
                  'U Rush Duelu NEMA ograničenja na 1 Normal Summon po potezu — prizovi sva 3 čudovišta u istom potezu!',
                doThis: 'Klikni "Prizovi (ATK)" ispod!',
                highlightZone: 'ACTION_MENU',
                highlightAction: 'SUMMON',
              }
            : {
                stepLabel: `RUSH SUMMON ${myMonCount + 1}/3`,
                whatItDoes:
                  'Prizovi sva 3 čudovišta iz ruke odjednom za 5500 ukupnog ATK-a!',
                doThis: `Dodirni ${getCardDefinition(nextHand.cardId).name} u svojoj ruci!`,
                highlightCardId: nextHand.cardId,
                highlightZone: 'HAND',
              };
        }
        if (!inBattle)
          return {
            stepLabel: 'RUSH BATTLE!',
            whatItDoes: 'Sva 3 čudovišta su na tabli (1900 + 1800 + 1800 = 5500 ATK)!',
            doThis: 'Klikni "BATTLE!" na sredini table!',
            highlightButton: 'BATTLE',
            highlightZone: 'CENTER',
          };
        if (attackingCardId)
          return {
            stepLabel: 'DIREKTAN RUSH UDAR!',
            whatItDoes: 'Zadaj direktan napad za Rush OTK!',
            doThis: 'Dodirni crveno polje "DIREKTAN NAPAD!" na gornjoj tabli!',
            highlightZone: 'OPP_FIELD',
          };
        const readyMon = getCardsInZone(gameState, viewerId, 'MONSTER').find(
          (m) => !m.hasAttacked,
        );
        return {
          stepLabel: 'RUSH NAPAD!',
          whatItDoes: 'Napadni direktno sa svim svojim čudovištima!',
          doThis: 'Dodirni ili prevuci čudovište na gore za napad!',
          highlightCardId: readyMon?.cardId,
          highlightZone: 'FIELD',
        };
      }
      default:
        return null;
    }
  })();

  const coachSpotlightActive = Boolean(
    activePuzzle &&
      coachEnabled &&
      coachStep &&
      !gameState.pendingPrompt &&
      !gameState.winnerId,
  );
  const equippedTargets = new Set(
    Object.values(gameState.cards)
      .filter((c) => c.zone === 'SPELL_TRAP' && c.faceUp && c.equippedToId)
      .map((c) => c.equippedToId as string),
  );
  const activeBoardAces = [
    ...getCardsInZone(gameState, oppId, 'MONSTER')
      .filter((c) => c.faceUp)
      .map((c) => ({
        side: 'OPP' as const,
        cardId: c.cardId,
        slotIndex: c.slotIndex ?? 1,
      })),
    ...getCardsInZone(gameState, viewerId, 'MONSTER')
      .filter((c) => c.faceUp)
      .map((c) => ({
        side: 'VIEWER' as const,
        cardId: c.cardId,
        slotIndex: c.slotIndex ?? 1,
      })),
  ];

  const getSlotCard = (
    pId: PlayerId,
    zone: 'MONSTER' | 'SPELL_TRAP',
    slot: number,
  ) =>
    Object.values(projected.cards).find(
      (c) => c.controllerId === pId && c.zone === zone && c.slotIndex === slot,
    );

  const draggingCard = draggingCardId ? gameState.cards[draggingCardId] : null;
  const draggingDef = draggingCard ? getCardDefinition(draggingCard.cardId) : null;
  const attackerStats = attackingCardId
    ? getEffectiveStats(gameState, attackingCardId)
    : null;

  const getBattlePrediction = (oppInstanceId: string) => {
    if (!attackerStats) return null;
    const target = projected.cards[oppInstanceId];
    if (!target) return null;
    if (target.hidden || !target.faceUp) {
      return {
        label: 'FLIP ?',
        cls: 'bg-purple-600/95 text-purple-50 border-purple-300',
      };
    }
    const oppStats = getEffectiveStats(gameState, oppInstanceId);
    if (target.position === 'ATK') {
      const diff = attackerStats.atk - oppStats.atk;
      if (diff > 0)
        return {
          label: `WIN -${diff}`,
          cls: 'bg-emerald-500 text-slate-950 border-emerald-200',
        };
      if (diff < 0)
        return {
          label: `LOSE ${diff}`,
          cls: 'bg-rose-600 text-white border-rose-200',
        };
      return {
        label: 'TIE',
        cls: 'bg-amber-400 text-slate-950 border-amber-100',
      };
    } else {
      const diff = attackerStats.atk - oppStats.def;
      if (diff > 0)
        return {
          label: 'UNIŠTI',
          cls: 'bg-emerald-500 text-slate-950 border-emerald-200',
        };
      if (diff < 0)
        return {
          label: `ŠTETA ${diff}`,
          cls: 'bg-rose-600 text-white border-rose-200',
        };
      return {
        label: 'BLOK',
        cls: 'bg-slate-700 text-slate-100 border-slate-400',
      };
    }
  };

  const canEnterBattle =
    isViewerTurn &&
    gameState.phase === 'MAIN1' &&
    !(gameState.turnNumber === 1 && !gameState.format.firstTurnCanAttack);
  const canEnterMain2 =
    isViewerTurn &&
    gameState.phase === 'BATTLE' &&
    gameState.format.hasMainPhase2;
  const canEndTurn =
    isViewerTurn &&
    (gameState.phase === 'MAIN1' ||
      gameState.phase === 'BATTLE' ||
      gameState.phase === 'MAIN2');

  const phasesToDisplay: Phase[] = gameState.format.hasMainPhase2
    ? ['DRAW', 'STANDBY', 'MAIN1', 'BATTLE', 'MAIN2', 'END']
    : ['DRAW', 'STANDBY', 'MAIN1', 'BATTLE', 'END'];

  const handleMonsterClick = (instanceId: string, ownerSide: 'VIEWER' | 'OPP') => {
    const projCard = projected.cards[instanceId];
    if (!projCard) return;

    if (attackingCardId && ownerSide === 'OPP') {
      performAction({
        type: 'DECLARE_ATTACK',
        playerId: viewerId,
        attackerId: attackingCardId,
        targetId: instanceId,
      });
      return;
    }

    if (projCard.cardId !== null) {
      inspectCard(projCard.cardId);
    }

    if (ownerSide === 'VIEWER') {
      // 1-Tap Battle Flow: tapping a ready ATK monster during Battle Phase immediately selects it to attack!
      if (isViewerTurn && gameState.phase === 'BATTLE') {
        const acts = getCardActions(gameState, viewerId, instanceId);
        if (acts.canAttack) {
          playSfx('click');
          startAttackSelection(
            attackingCardId === instanceId ? null : instanceId,
          );
          selectCard(instanceId);
          return;
        }
      }
      selectCard(selectedCardId === instanceId ? null : instanceId);
    }
  };

  const handleHandCardDragEnd = (cardInstanceId: string, info: PanInfo) => {
    setDraggingCardId(null);
    if (!isViewerTurn) return;

    // Detect if card was dragged up onto the board area
    const boardRect = viewerBoardRef.current?.getBoundingClientRect();
    const droppedOnBoard =
      info.offset.y < -70 ||
      (boardRect &&
        info.point.y >= boardRect.top - 40 &&
        info.point.y <= boardRect.bottom + 20);

    if (!droppedOnBoard) return;

    const card = gameState.cards[cardInstanceId];
    if (!card) return;
    const def = getCardDefinition(card.cardId);
    const acts = getCardActions(gameState, viewerId, cardInstanceId);

    if (def.cardType === 'MONSTER') {
      if (acts.canNormalSummon) {
        performAction({
          type: 'NORMAL_SUMMON',
          playerId: viewerId,
          cardInstanceId,
          position: 'ATK',
          faceUp: true,
        });
      }
    } else if (def.cardType === 'SPELL') {
      if (acts.canActivate) {
        performAction({
          type: 'ACTIVATE_CARD',
          playerId: viewerId,
          cardInstanceId,
        });
      } else if (acts.canSetSpellTrap) {
        performAction({
          type: 'SET_SPELL_TRAP',
          playerId: viewerId,
          cardInstanceId,
        });
      }
    } else if (def.cardType === 'TRAP' && acts.canSetSpellTrap) {
      performAction({
        type: 'SET_SPELL_TRAP',
        playerId: viewerId,
        cardInstanceId,
      });
    }
  };

  const cameraPulseActive = Boolean(
    lungingCardId ||
      activeFx?.kind === 'ACE_SUMMON' ||
      activeFx?.kind === 'ATTACK_SLASH' ||
      activeFx?.kind === 'DAMAGE_HIT',
  );

  return (
    <div className="h-dvh w-full flex flex-col lg:flex-row bg-slate-950 text-slate-100 overflow-hidden">
      {/* Main Duel Arena Column (with Screen Shake on heavy impact!) */}
      <motion.div
        key={`shake_${screenShakeSeq}`}
        animate={
          screenShakeSeq > 0
            ? { x: [0, -7, 7, -5, 5, -2, 0], y: [0, 3, -3, 2, -2, 0] }
            : undefined
        }
        transition={{ duration: 0.36 }}
        className={`flex-1 min-w-0 flex flex-col relative overflow-hidden ${activeTheme.cssClass}`}
      >
        {/* Live Three.js WebGL 3D Duel Stadium Backdrop (or Illustrated 2D Playmat when 2D selected) */}
        {board3dEnabled ? (
          <ThreeBattleStadium
            themeId={duelMatTheme}
            climax={isClimax}
            cameraPulse={cameraPulseActive}
            activeFieldCardId={activeFieldCard?.cardId ?? null}
            arenaLocation={arenaLocation}
            aceMonsters={activeBoardAces}
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0 z-0 opacity-22 bg-cover bg-center"
            style={{ backgroundImage: `url(${activeTheme.matImage})` }}
          />
        )}

        {/* Critical LP <= 1000 Crimson Heartbeat Vignette */}
        {isCriticalLp && (
          <div
            className="pointer-events-none absolute inset-0 z-[5] animate-pulse"
            style={{
              boxShadow: 'inset 0 0 68px rgba(244,63,94,0.52)',
            }}
          />
        )}

        {/* LIVE ZERO-TO-HERO BEGINNER COACH RIBBON (Floating above board when Vodič is ON) */}
        {beginnerGuideOpen && (() => {
          const advice = getLiveCoachAdvice(
            gameState,
            perspective,
            beginnerLessonId ?? activePuzzleId,
          );
          return (
            <div className="relative z-20 mx-2.5 mt-1.5 rounded-xl border border-emerald-400/60 bg-gradient-to-r from-emerald-950/92 via-slate-950/95 to-amber-950/90 px-3 py-1.5 flex items-center justify-between gap-2 shadow-[0_4px_20px_rgba(16,185,129,0.28)]">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/portraits/yugi.jpg"
                  alt="Yugi Trener"
                  className="w-7 h-7 rounded-full object-cover border border-amber-400 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-emerald-300 leading-tight truncate">
                    {advice.emoji} {advice.title}
                  </div>
                  <div className="text-[10px] text-slate-200 leading-snug line-clamp-2">
                    {advice.detail}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBeginnerGuideOpen(false)}
                className="text-[10px] font-bold text-slate-400 hover:text-white px-1.5 py-0.5 shrink-0 cursor-pointer"
                title="Sakrij vodič"
              >
                ✕
              </button>
            </div>
          );
        })()}

        {/* Top HUD Bar */}
        <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] border-b border-amber-500/20 bg-slate-950/92 backdrop-blur-md">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                if (mode === 'ONLINE_PVP') leaveOnlineRoom();
                exitToMenu();
              }}
              className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-slate-300 cursor-pointer"
              title="Nazad u meni"
            >
              <YgoHomeGateIcon className="w-4 h-4" />
            </button>
            {mode !== 'ONLINE_PVP' ? (
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setPostDialogueDone(false);
                  rematch();
                }}
                className={`rounded-lg border p-1.5 cursor-pointer flex items-center gap-1 ${
                  activePuzzle
                    ? 'border-amber-400/60 bg-amber-400/20 text-amber-200 px-2 text-[10px] font-hud font-bold'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
                title={activePuzzle ? 'Ponovi Tutorijal / Puzzle' : 'Restartuj duel'}
              >
                <YgoRestartOrbIcon className="w-4 h-4" />
                {activePuzzle && <span>PONOVI</span>}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  surrenderOnline();
                }}
                className="rounded-lg border border-rose-500/35 bg-rose-500/15 hover:bg-rose-500/25 p-1.5 text-rose-300 cursor-pointer"
                title="Predaj se (Surrender)"
              >
                <Flag className="w-4 h-4" />
              </button>
            )}
            {practiceMode && (
              <button
                type="button"
                onClick={() => {
                  playSfx('draw');
                  resetPracticeHand();
                }}
                className="rounded-lg border border-emerald-400/60 bg-emerald-500/20 hover:bg-emerald-500/30 px-2 py-1 text-[10px] font-hud font-bold text-emerald-200 cursor-pointer flex items-center gap-1"
                title="Izvuci novu trening ruku odmah!"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>NOVA RUKA</span>
              </button>
            )}
            {activeFieldCard && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-sky-400/45 bg-sky-950/70 px-2 py-0.5 text-[9.5px] font-hud font-bold text-sky-200">
                🌐 {getCardDefinition(activeFieldCard.cardId).name}
              </span>
            )}
            {arenaLocation && (
              <span className="hidden md:inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-slate-900/80 px-2 py-0.5 text-[9.5px] font-hud font-bold text-amber-200">
                {ARENA_LOCATIONS[arenaLocation].emoji} {ARENA_LOCATIONS[arenaLocation].name}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setBeginnerGuideOpen((v) => !v);
              }}
              className={`rounded-lg border px-2 py-1 text-[10px] font-hud font-bold cursor-pointer flex items-center gap-1 transition ${
                beginnerGuideOpen
                  ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
              title="Uključi/isključi Yugi Vodič za Početnike (korak-po-korak saveti)"
            >
              <span>🎓</span>
              <span className="hidden sm:inline">VODIČ</span>
            </button>
            {towerMatch && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/55 bg-amber-950/75 px-2 py-0.5 text-[9.5px] font-hud font-bold text-amber-200">
                🗼 TOWER
              </span>
            )}
            {tagDuel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/60 bg-cyan-950/75 px-2 py-0.5 text-[9.5px] font-hud font-black text-cyan-200">
                🤝 {isTagPartnerTurn ? `PARTNER: ${tagPartnerName}` : '2v2 TAG'}
              </span>
            )}
            {gameState.ruleTwist && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-400/60 bg-emerald-950/75 px-2 py-0.5 text-[9.5px] font-hud font-black text-emerald-200">
                ⚡ {gameState.ruleTwist.replace('_', ' ')}
              </span>
            )}
            {mode === 'ONLINE_PVP' && isOnlineSpectator && (
              <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/65 bg-fuchsia-950/75 px-2 py-0.5 text-[9.5px] font-hud font-black text-fuchsia-200">
                👁️ SPECTATOR LIVE
              </span>
            )}
            {mode === 'ONLINE_PVP' && onlineRoom?.matchType === 'BO3' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/55 bg-sky-950/75 px-2 py-0.5 text-[9.5px] font-hud font-black text-sky-200">
                BO3 · {onlineRoom.matchScore.P1}–{onlineRoom.matchScore.P2}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSfxEnabled(!sfxEnabled)}
              className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-slate-300 cursor-pointer"
              title={sfxEnabled ? 'Isključi zvuk' : 'Uključi zvuk'}
            >
              <YgoAudioWaveIcon muted={!sfxEnabled} className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !bgmEnabled;
                setBgmEnabled(next);
                if (!next) stopDuelBgm();
              }}
              className={`rounded-lg border p-1.5 cursor-pointer transition ${
                bgmEnabled
                  ? isClimax
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-300 animate-pulse'
                    : 'border-sky-400/35 bg-sky-500/15 text-sky-300'
                  : 'border-white/10 bg-white/5 text-slate-500'
              }`}
              title={bgmEnabled ? 'Isključi Duel muziku (BGM)' : 'Uključi Duel muziku (BGM)'}
            >
              <YgoMusicNoteCrestIcon active={bgmEnabled} className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setBoard3dEnabled(!board3dEnabled);
              }}
              className={`rounded-lg border px-2 py-1 text-[10px] font-black cursor-pointer transition ${
                board3dEnabled
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
              title="Prebaci 3D / 2D perspektivu table"
            >
              {board3dEnabled ? '3D' : '2D'}
            </button>
            <button
              type="button"
              onClick={cycleChainMode}
              className={`rounded-lg border px-2 py-1 text-[10px] font-black cursor-pointer transition ${
                chainPromptMode === 'OFF'
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                  : chainPromptMode === 'ALWAYS'
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-sky-400/40 bg-sky-500/15 text-sky-200'
              }`}
              title="Chain Prompt režim (Auto / Uvek / Off)"
            >
              CH:{chainPromptMode === 'ALWAYS' ? 'ON' : chainPromptMode}
            </button>
            {mode === 'VS_AI' && (
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setAutoDuel((v) => !v);
                }}
                className={`rounded-lg border px-2 py-1 text-[10px] font-black flex items-center gap-1 cursor-pointer transition ${
                  autoDuel
                    ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_14px_rgba(52,211,153,0.75)] animate-pulse'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
                title="Duel Links AUTO-DUEL (Pro AI igra za tebe)"
              >
                <YgoAutoDuelCoreIcon active={autoDuel} className="w-4 h-4" />
                AUTO
              </button>
            )}
            {mode === 'ONLINE_PVP' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setEmoteMenuOpen((v) => !v);
                  }}
                  className={`rounded-lg border px-2 py-1 text-[10px] font-black flex items-center gap-1 cursor-pointer transition ${
                    emoteMenuOpen
                      ? 'border-amber-400 bg-amber-400/25 text-amber-200'
                      : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                  title="Pošalji anime Emote u PvP"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
                  Emote
                </button>
                <AnimatePresence>
                  {emoteMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="absolute left-0 top-9 z-40 w-52 rounded-2xl border border-amber-400/50 bg-slate-950/95 p-1.5 shadow-2xl space-y-1"
                    >
                      {PVP_EMOTES.map((line) => (
                        <button
                          key={line}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            sendEmote(line);
                            setEmoteMenuOpen(false);
                          }}
                          className="w-full text-left rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-100 hover:bg-amber-400/20 hover:text-amber-200 cursor-pointer"
                        >
                          &ldquo;{line}&rdquo;
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMobileLogOpen(true)}
              className="lg:hidden rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-slate-300 cursor-pointer"
              title="Duel Log"
            >
              <YgoDuelLogScrollIcon className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline-block rounded-md bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-hud font-bold text-amber-300">
              {gameState.format.id === 'CLASSIC_DM'
                ? 'CLASSIC 5+5'
                : gameState.format.id === 'RUSH_DUEL'
                  ? 'RUSH ∞ · DRAW 5'
                  : 'SPEED 3+3'}
            </span>
          </div>

          {/* Master Duel Turn & Phase Bar (Blue = Your Turn, Crimson = Opponent Turn) */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-hud font-black text-amber-300 mr-1">
              T{gameState.turnNumber}
            </span>
            {phasesToDisplay.map((ph) => {
              const active = gameState.phase === ph;
              const myTurn = gameState.activePlayerId === perspective;
              return (
                <span
                  key={ph}
                  className={`px-1.5 py-0.5 text-[9.5px] font-hud font-bold transition ${
                    active
                      ? myTurn
                        ? 'bg-sky-400 text-slate-950 shadow-[0_0_14px_rgba(56,189,248,0.85)]'
                        : 'bg-rose-500 text-white shadow-[0_0_14px_rgba(244,63,94,0.85)]'
                      : 'bg-white/5 text-slate-500'
                  }`}
                  style={
                    active
                      ? {
                          clipPath:
                            'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)',
                        }
                      : undefined
                  }
                >
                  {PHASE_LABELS[ph]}
                </span>
              );
            })}
          </div>

          {/* Active Player Status & Online Timer */}
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            {mode === 'ONLINE_PVP' && onlineTurnTimeLeft !== null && (
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono font-black ${
                  onlineTurnTimeLeft <= 15
                    ? 'bg-rose-500/25 border border-rose-400 text-rose-300 animate-pulse'
                    : 'bg-emerald-500/15 border border-emerald-400/35 text-emerald-300'
                }`}
              >
                <Clock className="w-3 h-3" />
                {onlineTurnTimeLeft}s
              </span>
            )}
            {aiThinking ? (
              <span className="text-sky-300 animate-pulse">AI razmišlja...</span>
            ) : (
              <span className="text-slate-300">
                <strong className="text-white">
                  {gameState.players[gameState.activePlayerId].name}
                </strong>
              </span>
            )}
          </div>
        </header>

        {/* Reconnect Grace Banner (Online PvP) */}
        {disconnectedPlayer && !gameState.winnerId && (
          <div className="mx-3 mt-1.5 rounded-xl border border-amber-400/50 bg-amber-950/70 px-3 py-1.5 text-center text-xs font-bold text-amber-200 animate-pulse flex items-center justify-center gap-1.5">
            <YgoWarningSealIcon className="w-4 h-4 shrink-0" />
            <span>
              {disconnectedPlayer.name} je privremeno izgubio vezu — čekanje na povratak (
              {disconnectedPlayer.disconnectSecondsLeft ?? 90}s)...
            </span>
          </div>
        )}

        {/* Translucent Dimming Curtain during Interactive Tutorial Coach Spotlight */}
        {coachSpotlightActive && (
          <div className="pointer-events-none fixed inset-0 z-[22] bg-slate-950/72 backdrop-blur-[1.5px] transition-opacity" />
        )}

        {/* Live Duel Academy Mentor Coach Card (Always Bright Above Dimming Curtain!) */}
        {activePuzzle && !gameState.winnerId && (
          <div className="relative z-[46] px-3 py-2 bg-gradient-to-r from-indigo-950/98 via-violet-950/98 to-slate-950/98 border-b-2 border-amber-400/80 shadow-[0_6px_30px_rgba(0,0,0,0.8)] space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className="relative shrink-0">
                  <img
                    src="/portraits/yugi.jpg"
                    alt="Mentor"
                    className="w-10 h-10 object-cover object-top border-2 border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.45)]"
                    style={{
                      clipPath:
                        'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                    }}
                  />
                  <YgoAcademyCrestIcon className="w-4 h-4 absolute -bottom-1 -right-1 drop-shadow" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-gradient-to-r from-amber-300 to-amber-500 px-1.5 py-0.5 text-[9px] font-hud font-black text-slate-950 uppercase">
                      {coachStep ? coachStep.stepLabel : 'PUZZLE'}
                    </span>
                    {(() => {
                      const m = coachStep?.stepLabel.match(/(\d+)\s*\/\s*(\d+)/);
                      if (!m) return null;
                      const curr = Number(m[1]);
                      const total = Number(m[2]);
                      return (
                        <div className="flex items-center gap-1">
                          {Array.from({ length: total }, (_, idx) => (
                            <span
                              key={idx}
                              className={`h-1.5 w-4 transition-all ${
                                idx + 1 < curr
                                  ? 'bg-emerald-400'
                                  : idx + 1 === curr
                                    ? 'bg-amber-300 shadow-[0_0_8px_#fbbf24]'
                                    : 'bg-white/15'
                              }`}
                            />
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                  {coachStep ? (
                    <div className="mt-1 space-y-0.5">
                      <div className="text-[11px] text-slate-200 leading-snug">
                        <strong className="text-sky-300">Šta radi:</strong>{' '}
                        {coachStep.whatItDoes}
                      </div>
                      <div className="text-[11px] font-black text-amber-200 leading-snug flex items-center gap-1">
                        <YgoPointerArrowIcon
                          direction="right"
                          className="w-3.5 h-3.5 shrink-0"
                        />
                        <span>{coachStep.doThis}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] font-bold text-white mt-0.5">
                      {activePuzzle.objective}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setCoachEnabled((v) => !v);
                  }}
                  className={`border px-2 py-0.5 text-[9px] font-hud font-black cursor-pointer ${
                    coachEnabled
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/15 bg-white/5 text-slate-400'
                  }`}
                >
                  TRENER:{coachEnabled ? 'ON' : 'OFF'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setPuzzleHintOpen((v) => !v);
                    }}
                    className="border border-amber-400/45 bg-amber-400/15 px-2 py-0.5 text-[9px] font-hud font-black text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <YgoHintSparkIcon className="w-3 h-3" />
                    {puzzleHintOpen ? 'SAKRJ' : 'SAVET'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      rematch();
                    }}
                    className="border border-white/15 bg-white/10 px-2 py-0.5 text-[9px] font-hud font-bold text-slate-200 cursor-pointer"
                  >
                    RESET
                  </button>
                </div>
              </div>
            </div>
            {puzzleHintOpen && (
              <div className="w-full bg-slate-950/90 border border-amber-400/40 px-2.5 py-1.5 text-[11px] text-amber-100 leading-snug flex items-start gap-1.5">
                <YgoHintSparkIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{activePuzzle.hint}</span>
              </div>
            )}
          </div>
        )}

        {/* Opponent Life Bar & Hand */}
        <section className="relative z-10 px-3 pt-2 pb-1">
          <div className="flex items-center justify-between gap-2.5 max-w-4xl w-full mx-auto">
            <PlayerLpBar
              name={opp.name}
              lp={opp.lp}
              maxLp={gameState.format.startingLP}
              accent={opp.accentColor}
              portraitUrl={opp.portraitUrl}
              isTurn={gameState.activePlayerId === oppId}
              deltas={floatingDeltas.filter((d) => d.playerId === oppId)}
            />
            <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto max-w-[44%] py-0.5">
              {oppHand.map((c) => (
                <div
                  key={c.instanceId}
                  className="w-6 h-9 sm:w-8 sm:h-11 rounded-[4px] overflow-hidden shrink-0 shadow"
                >
                  <CardBackArtwork sleeve="classic" />
                </div>
              ))}
              <span className="text-[10px] font-mono text-slate-400 ml-1 shrink-0">
                ({oppHand.length})
              </span>
            </div>
          </div>
        </section>

        {/* Arena Playmat (Optional Master Duel 3D Perspective Tilt — elevated above dimming curtain when target is on field/center) */}
        <div
          className={`relative flex-1 flex flex-col justify-center ${
            coachSpotlightActive &&
            (coachStep?.highlightZone === 'FIELD' ||
              coachStep?.highlightZone === 'CENTER' ||
              coachStep?.highlightZone === 'OPP_FIELD')
              ? 'z-[30]'
              : 'z-10'
          } ${board3dEnabled ? 'playmat-3d-wrapper' : ''}`}
        >
        <main
          className={`flex-1 flex flex-col justify-center gap-2 px-2 sm:px-4 py-1 max-w-5xl w-full mx-auto transition-transform duration-300 ${
            board3dEnabled ? 'playmat-3d-board' : ''
          } ${cameraPulseActive ? 'scale-[1.03]' : ''}`}
        >
          {/* OPPONENT SIDE (Master Duel Translucent Hologram Field over 3D Playmat) */}
          <div className="rounded-2xl border border-sky-400/25 bg-slate-950/28 backdrop-blur-[1px] p-1.5 sm:p-2.5 space-y-1.5 shadow-[inset_0_0_24px_rgba(14,165,233,0.12)]">
            {/* Opponent Spell/Trap + Deck/Extra */}
            <div className="flex items-center justify-between gap-1 sm:gap-2">
              <ZonePile
                label="EXTRA"
                count={getCardsInZone(gameState, oppId, 'EXTRA').length}
                onClick={() => openZoneViewer({ playerId: oppId, zone: 'EXTRA' })}
              />
              <div
                className="flex-1 grid gap-1 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(oppId, 'SPELL_TRAP', slot);
                  return (
                    <ZoneSlot key={slot} label="S/T">
                      {card && (
                        <motion.div
                          key={card.instanceId}
                          initial={{ scale: 1.35, y: -16, opacity: 0 }}
                          animate={{ scale: 1, y: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                        >
                          <YugiohCard
                            cardId={card.cardId}
                            faceDown={card.hidden || !card.faceUp}
                            size="sm"
                            onHover={() => card.cardId && inspectCard(card.cardId)}
                            onClick={() => card.cardId && inspectCard(card.cardId)}
                          />
                        </motion.div>
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>
              <ZonePile
                label="DECK"
                count={gameState.deckOrder[oppId].length}
                deck
              />
            </div>

            {/* Opponent Monster Row + GY + Field */}
            <div className="relative flex items-center justify-between gap-1 sm:gap-2">
              <div className="flex flex-col items-center gap-1 shrink-0">
                <ZonePile
                  label="GY"
                  count={gameState.gyOrder[oppId].length}
                  topCardId={
                    gameState.gyOrder[oppId].length > 0
                      ? gameState.cards[
                          gameState.gyOrder[oppId][gameState.gyOrder[oppId].length - 1]
                        ]?.cardId
                      : undefined
                  }
                  onClick={() => openZoneViewer({ playerId: oppId, zone: 'GY' })}
                />
                {oppBanished.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      openZoneViewer({ playerId: oppId, zone: 'BANISHED' })
                    }
                    className="rounded-md border border-purple-400/50 bg-purple-950/80 px-1.5 py-0.5 text-[8px] font-mono font-black text-purple-200 cursor-pointer"
                  >
                    BAN {oppBanished.length}
                  </button>
                )}
              </div>

              <div
                className="relative flex-1 grid gap-1 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {/* Direct Attack Target Overlay on empty enemy monster zone */}
                {(attackingCardId || dragAttack) && oppMonsters.length === 0 && (
                  <button
                    type="button"
                    data-direct-attack="true"
                    onClick={() => {
                      if (!attackingCardId) return;
                      playSfx('direct_attack_boom');
                      triggerHaptic('heavy');
                      performAction({
                        type: 'DECLARE_ATTACK',
                        playerId: viewerId,
                        attackerId: attackingCardId,
                        targetId: null,
                      });
                    }}
                    className={`absolute inset-0 z-20 border-2 border-rose-400 bg-rose-600/42 backdrop-blur-[2px] flex flex-col items-center justify-center gap-0.5 shadow-[0_0_32px_rgba(244,63,94,0.85)] cursor-pointer ${
                      coachSpotlightActive && coachStep?.highlightZone === 'OPP_FIELD'
                        ? 'coach-halo-ring border-amber-300'
                        : 'animate-pulse'
                    }`}
                  >
                    {coachSpotlightActive && coachStep?.highlightZone === 'OPP_FIELD' && (
                      <CoachPointerBadge label="DIREKTAN NAPAD!" />
                    )}
                    <span className="text-xs sm:text-sm font-hud font-black tracking-wider text-white flex items-center gap-1.5 drop-shadow">
                      <YgoDuelBladeIcon className="w-5 h-5" />
                      DIREKTAN NAPAD!
                    </span>
                    {attackerStats && (
                      <span className="font-hud text-[11px] font-black text-amber-200">
                        -{attackerStats.atk} LP
                      </span>
                    )}
                    {oppSetBackrowCount > 0 && (
                      <span className="rounded-full bg-amber-500/90 px-2 py-0.5 text-[9px] font-hud font-black text-slate-950">
                        ⚠️ OPREZ: {oppSetBackrowCount} setovan(e) zamke!
                      </span>
                    )}
                  </button>
                )}

                {/* Backrow Tactical Warning Pill when attacking opponent monsters */}
                {(attackingCardId || dragAttack) &&
                  oppMonsters.length > 0 &&
                  oppSetBackrowCount > 0 && (
                    <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-full border border-amber-400/80 bg-slate-950/92 px-2.5 py-0.5 text-[9px] font-hud font-black text-amber-300 shadow-lg">
                      ⚠️ Oprez: Protivnik ima {oppSetBackrowCount} setovanu kartu!
                    </div>
                  )}

                {slots.map((slot) => {
                  const card = getSlotCard(oppId, 'MONSTER', slot);
                  const pred =
                    card && (attackingCardId || dragAttack)
                      ? getBattlePrediction(card.instanceId)
                      : null;
                  const chainNo = card ? chainLinkMap.get(card.instanceId) : undefined;
                  const isCoachOppTarget =
                    Boolean(card) &&
                    coachSpotlightActive &&
                    coachStep?.highlightZone === 'OPP_FIELD';
                  return (
                    <ZoneSlot key={slot} label="MON">
                      {card && (
                        <motion.div
                          key={card.instanceId}
                          data-opp-monster={card.instanceId}
                          initial={{ scale: 1.4, y: -20, opacity: 0 }}
                          animate={{
                            scale: lungingCardId === card.instanceId ? 1.22 : 1,
                            y: lungingCardId === card.instanceId ? 44 : 0,
                            opacity: 1,
                            zIndex:
                              lungingCardId === card.instanceId
                                ? 45
                                : isCoachOppTarget
                                  ? 40
                                  : 1,
                          }}
                          transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                          className={`relative ${
                            isCoachOppTarget ? 'coach-halo-ring rounded-lg' : ''
                          }`}
                        >
                          {isCoachOppTarget && (
                            <CoachPointerBadge label="NAPADNI METU!" />
                          )}
                          {chainNo && <ChainLinkSeal linkNumber={chainNo} />}
                          <YugiohCard
                            cardId={card.cardId}
                            faceDown={card.hidden || !card.faceUp}
                            position={card.position}
                            stats={
                              card.faceUp
                                ? getEffectiveStats(gameState, card.instanceId)
                                : undefined
                            }
                            size="sm"
                            badge={
                              card.faceUp &&
                              (gameState.cards[card.instanceId]
                                ?.attachedMaterialIds?.length ?? 0) > 0
                                ? `OU:${gameState.cards[card.instanceId].attachedMaterialIds!.length}`
                                : undefined
                            }
                            highlighted={attackingCardId ? 'attack-target' : 'none'}
                            onHover={() => card.cardId && inspectCard(card.cardId)}
                            onClick={() => handleMonsterClick(card.instanceId, 'OPP')}
                          />
                          {pred && (
                            <span
                              className={`pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[8px] font-mono font-black shadow-lg ${pred.cls}`}
                            >
                              {pred.label}
                            </span>
                          )}
                        </motion.div>
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>

              <ZoneSlot label="FIELD" compact>
                {oppField && (
                  <YugiohCard
                    cardId={projected.cards[oppField.instanceId]?.cardId ?? null}
                    faceDown={!oppField.faceUp}
                    size="xs"
                    onHover={() => oppField.faceUp && inspectCard(oppField.cardId)}
                    onClick={() => oppField.faceUp && inspectCard(oppField.cardId)}
                  />
                )}
              </ZoneSlot>
            </div>
          </div>

          {/* CENTER PHASE & BATTLE ACTION STRIP (Swipe Left on iPhone for Instant Phase Advance!) */}
          <div
            onPointerDown={(e) => {
              phaseSwipeStartX.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (phaseSwipeStartX.current === null || !isViewerTurn) return;
              const dx = e.clientX - phaseSwipeStartX.current;
              phaseSwipeStartX.current = null;
              if (dx <= -72) {
                playSfx('phase_change');
                triggerHaptic('medium');
                if (canEnterBattle) {
                  performAction({
                    type: 'CHANGE_PHASE',
                    playerId: viewerId,
                    nextPhase: 'BATTLE',
                  });
                } else if (canEndTurn) {
                  performAction({
                    type: 'CHANGE_PHASE',
                    playerId: viewerId,
                    nextPhase: 'END',
                  });
                }
              }
            }}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-amber-400/40 bg-slate-950/82 backdrop-blur-md shadow-[0_0_24px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center gap-2 text-xs">
              {attackingCardId ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-rose-300 font-bold flex items-center gap-1">
                    <Swords className="w-4 h-4" />
                    Izaberi metu
                  </span>
                  {oppMonsters.length === 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        performAction({
                          type: 'DECLARE_ATTACK',
                          playerId: viewerId,
                          attackerId: attackingCardId,
                          targetId: null,
                        })
                      }
                      className="rounded-lg bg-rose-500 hover:bg-rose-400 px-3 py-1 text-xs font-black text-white shadow-[0_0_16px_rgba(244,63,94,0.65)] cursor-pointer animate-pulse"
                    >
                      DIREKTAN NAPAD!
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startAttackSelection(null)}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-300 cursor-pointer"
                  >
                    Otkaži
                  </button>
                </div>
              ) : gameState.chain.length > 0 ? (
                <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <Link2 className="w-4 h-4" />
                  Chain aktivan ({gameState.chain.length} linkova)
                </span>
              ) : draggingDef ? (
                <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                  <Hand className="w-4 h-4" />
                  Spusti kartu na svoju tablu ({draggingDef.cardType === 'MONSTER' ? 'Summon' : draggingDef.cardType === 'TRAP' ? 'Set' : 'Aktiviraj'})
                </span>
              ) : showHints ? (
                <span className="text-slate-400 text-[11px]">
                  {isViewerTurn
                    ? dragToPlayEnabled
                      ? 'Prevuci kartu na tablu ili je dodirni za opcije.'
                      : 'Dodirni kartu za opcije.'
                    : `Čeka se ${gameState.players[gameState.activePlayerId].name}...`}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5 ml-auto flex-wrap justify-end">
              {/* 5D's Synchro Summon Button(s) when Tuner + non-Tuner Levels match! */}
              {summonableSynchros.map((syn) => {
                const sDef = getCardDefinition(syn.cardId);
                const isCoachTarget =
                  coachSpotlightActive && coachStep?.highlightButton === 'SYNCHRO';
                return (
                  <div key={syn.instanceId} className="relative">
                    {isCoachTarget && <CoachPointerBadge label="SYNCHRO SUMMON!" />}
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        performAction({
                          type: 'SYNCHRO_SUMMON',
                          playerId: viewerId,
                          synchroInstanceId: syn.instanceId,
                        });
                      }}
                      className={`rounded-lg bg-gradient-to-r from-slate-100 via-emerald-200 to-white px-2.5 py-1.5 text-[11px] font-black text-slate-950 shadow-[0_0_18px_rgba(167,243,208,0.8)] flex items-center gap-1 cursor-pointer ${
                        isCoachTarget ? 'coach-halo-ring ring-2 ring-amber-300 scale-105' : 'animate-pulse'
                      }`}
                      title={`Synchro Summon: ${sDef.name}`}
                    >
                      <YgoHintSparkIcon className="w-3.5 h-3.5" />
                      <span>Synchro: {sDef.name.split(' ')[0]}</span>
                    </button>
                  </div>
                );
              })}

              {/* ZEXAL Xyz Summon Button(s) when 2 monsters share the same Level as Rank! */}
              {summonableXyz.map((xyz) => {
                const xDef = getCardDefinition(xyz.cardId);
                const isCoachTarget =
                  coachSpotlightActive && coachStep?.highlightButton === 'XYZ';
                return (
                  <div key={xyz.instanceId} className="relative">
                    {isCoachTarget && <CoachPointerBadge label="XYZ SUMMON!" />}
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        performAction({
                          type: 'XYZ_SUMMON',
                          playerId: viewerId,
                          xyzInstanceId: xyz.instanceId,
                        });
                      }}
                      className={`rounded-lg bg-gradient-to-r from-slate-950 via-violet-950 to-slate-950 border border-amber-400 px-2.5 py-1.5 text-[11px] font-black text-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.75)] flex items-center gap-1 cursor-pointer ${
                        isCoachTarget ? 'coach-halo-ring ring-2 ring-amber-300 scale-105' : 'animate-pulse'
                      }`}
                      title={`Xyz Summon: ${xDef.name}`}
                    >
                      <YgoHintSparkIcon className="w-3.5 h-3.5" />
                      <span>XYZ: {xDef.name.replace('Number 39: ', '')}</span>
                    </button>
                  </div>
                );
              })}

              {/* VRAINS 1-Tap Link Summon Buttons! */}
              {summonableLinks.map((lnk) => {
                const lDef = getCardDefinition(lnk.cardId);
                const isCoachTarget =
                  coachSpotlightActive && coachStep?.highlightButton === 'LINK';
                return (
                  <div key={lnk.instanceId} className="relative">
                    {isCoachTarget && <CoachPointerBadge label="LINK SUMMON!" />}
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('link_summon');
                        triggerHaptic('heavy');
                        performAction({
                          type: 'LINK_SUMMON',
                          playerId: viewerId,
                          linkInstanceId: lnk.instanceId,
                        });
                      }}
                      className={`ygo-btn-cyan px-2.5 py-1.5 text-[10.5px] font-hud font-black text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.85)] flex items-center gap-1 cursor-pointer ${
                        isCoachTarget ? 'coach-halo-ring ring-2 ring-amber-300 scale-105' : 'animate-pulse'
                      }`}
                      title={`Link Summon: ${lDef.name}`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>LINK: {lDef.name}</span>
                    </button>
                  </div>
                );
              })}

              {/* ARC-V 1-Tap Pendulum Summon Button when Scales are set! */}
              {pendulumSummonables.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('pendulum_summon');
                    triggerHaptic('heavy');
                    performAction({
                      type: 'PENDULUM_SUMMON',
                      playerId: viewerId,
                    });
                  }}
                  className="rounded-lg bg-gradient-to-r from-emerald-400 via-teal-300 to-fuchsia-400 px-2.5 py-1.5 text-[10.5px] font-hud font-black text-slate-950 shadow-[0_0_22px_rgba(45,212,191,0.85)] flex items-center gap-1 cursor-pointer animate-pulse"
                  title={`Pendulum Summon ★${pendulumScales.minLevel}–★${pendulumScales.maxLevel}`}
                >
                  <span>🌈 PENDULUM ({pendulumSummonables.length})</span>
                </button>
              )}

              {/* Duel Links Character Skill Button */}
              {viewer.skillId &&
                getSkillDefinition(viewer.skillId).kind ===
                  'ACTIVATED_MAIN_PHASE' && (
                  <button
                    type="button"
                    disabled={!canActivatePlayerSkill(gameState, viewerId)}
                    onClick={() =>
                      performAction({
                        type: 'ACTIVATE_SKILL',
                        playerId: viewerId,
                      })
                    }
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-black flex items-center gap-1 transition ${
                      canActivatePlayerSkill(gameState, viewerId)
                        ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.65)] animate-pulse cursor-pointer'
                        : 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                    }`}
                    title={getSkillDefinition(viewer.skillId).name}
                  >
                    <MillenniumEyeIcon className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">
                      {getSkillDefinition(viewer.skillId).name}
                    </span>
                    <span className="sm:hidden">Skill</span>
                    <span className="font-mono text-[10px]">
                      ({viewer.skillUsesRemaining})
                    </span>
                  </button>
                )}

              {canEnterBattle && (
                <div className="relative">
                  {coachSpotlightActive && coachStep?.highlightButton === 'BATTLE' && (
                    <CoachPointerBadge label="UĐI U BATTLE!" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('phase_change');
                      triggerHaptic('medium');
                      performAction({
                        type: 'CHANGE_PHASE',
                        playerId: viewerId,
                        nextPhase: 'BATTLE',
                      });
                    }}
                    className={`ygo-btn-crimson px-3 py-1.5 text-xs font-hud font-black text-white flex items-center gap-1 cursor-pointer shadow ${
                      coachSpotlightActive && coachStep?.highlightButton === 'BATTLE'
                        ? 'coach-halo-ring ring-2 ring-amber-300 scale-105'
                        : ''
                    }`}
                  >
                    <YgoDuelBladeIcon className="w-4 h-4" />
                    BATTLE
                  </button>
                </div>
              )}
              {canEnterMain2 && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    performAction({
                      type: 'CHANGE_PHASE',
                      playerId: viewerId,
                      nextPhase: 'MAIN2',
                    });
                  }}
                  className="rounded-lg bg-indigo-500/95 hover:bg-indigo-400 px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  MP2
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {canEndTurn && (
                <button
                  type="button"
                  onClick={() => {
                    const hasUnattacked =
                      confirmEndPhase &&
                      (gameState.phase === 'MAIN1' || gameState.phase === 'BATTLE') &&
                      !(gameState.turnNumber === 1 && !gameState.format.firstTurnCanAttack) &&
                      getCardsInZone(gameState, viewerId, 'MONSTER').some(
                        (m) => m.faceUp && m.position === 'ATK' && !m.hasAttacked,
                      );
                    if (hasUnattacked && !endTurnArmed) {
                      playSfx('click');
                      setEndTurnArmed(true);
                      return;
                    }
                    playSfx('click');
                    setEndTurnArmed(false);
                    performAction({
                      type: 'CHANGE_PHASE',
                      playerId: viewerId,
                      nextPhase: 'END',
                    });
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-black flex items-center gap-1 cursor-pointer shadow transition ${
                    endTurnArmed
                      ? 'bg-orange-500 text-white animate-pulse'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {endTurnArmed ? 'Sigurno kraj?' : 'End Turn'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Visual LIFO Chain Stack & Target Link Strip */}
          <AnimatePresence>
            {gameState.chain.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-xl border border-amber-400/60 bg-slate-950/90 px-2.5 py-1 shadow-[0_0_24px_rgba(251,191,36,0.35)]"
              >
                <span className="text-[9px] font-hud font-black uppercase tracking-wider text-amber-300 shrink-0">
                  CHAIN (LIFO):
                </span>
                {[...gameState.chain].reverse().map((lnk, idx) => {
                  const cDef = getCardDefinition(lnk.cardId);
                  const tgtNames = lnk.targetIds
                    .map((tid) => {
                      const c = gameState.cards[tid];
                      return c ? getCardDefinition(c.cardId).name : null;
                    })
                    .filter(Boolean);
                  return (
                    <div
                      key={`${lnk.linkNumber}_${lnk.cardInstanceId}`}
                      className="flex items-center gap-1 shrink-0 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px]"
                    >
                      <span className="font-hud font-black text-amber-300">
                        CL{lnk.linkNumber}
                      </span>
                      <span className="font-bold text-white truncate max-w-[110px]">
                        {cDef.name}
                      </span>
                      {tgtNames.length > 0 && (
                        <span className="text-[9px] text-sky-300">
                          → {tgtNames[0]}
                        </span>
                      )}
                      {idx < gameState.chain.length - 1 && (
                        <span className="text-amber-400/70 ml-1">▶</span>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ARC-V Pendulum Scale Zones Strip (shown whenever Scales are set or a Pendulum card is in Hand) */}
          {(pendulumScales.left ||
            pendulumScales.right ||
            viewerHand.some(
              (c) => getCardDefinition(c.cardId).frameType === 'pendulum',
            )) && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-400/40 bg-teal-950/35 px-2.5 py-1 text-[10px]">
              <button
                type="button"
                onClick={() =>
                  pendulumScales.left && inspectCard(pendulumScales.left.cardId)
                }
                className="flex items-center gap-1.5 text-left cursor-pointer"
              >
                <span className="rounded bg-sky-500/30 border border-sky-400/60 px-1.5 py-0.5 font-hud font-black text-sky-200">
                  L-SCALE: {pendulumScales.leftScale ?? '—'}
                </span>
                <span className="text-slate-200 font-semibold truncate max-w-[115px] hidden sm:inline">
                  {pendulumScales.left
                    ? getCardDefinition(pendulumScales.left.cardId).name
                    : 'Prazno'}
                </span>
              </button>

              <span className="font-hud text-[9.5px] font-bold text-teal-200">
                {pendulumScales.minLevel !== null && pendulumScales.maxLevel !== null
                  ? `🌈 Priziv ★${pendulumScales.minLevel}–★${pendulumScales.maxLevel}`
                  : 'Postavi 2 Pendulum Skale'}
              </span>

              <button
                type="button"
                onClick={() =>
                  pendulumScales.right && inspectCard(pendulumScales.right.cardId)
                }
                className="flex items-center gap-1.5 text-right cursor-pointer"
              >
                <span className="text-slate-200 font-semibold truncate max-w-[115px] hidden sm:inline">
                  {pendulumScales.right
                    ? getCardDefinition(pendulumScales.right.cardId).name
                    : 'Prazno'}
                </span>
                <span className="rounded bg-rose-500/30 border border-rose-400/60 px-1.5 py-0.5 font-hud font-black text-rose-200">
                  R-SCALE: {pendulumScales.rightScale ?? '—'}
                </span>
              </button>
            </div>
          )}

          {/* VIEWER SIDE (Translucent 3D Playmat Drop Target!) */}
          <div
            ref={viewerBoardRef}
            className={`rounded-2xl border p-1.5 sm:p-2.5 space-y-1.5 transition-all backdrop-blur-[1px] ${
              draggingCardId
                ? 'border-emerald-400 bg-emerald-950/35 shadow-[0_0_32px_rgba(52,211,153,0.42)]'
                : 'border-amber-400/30 bg-slate-950/28 shadow-[inset_0_0_24px_rgba(251,191,36,0.12)]'
            }`}
          >
            {/* Viewer Monster Row + Field + GY */}
            <div className="flex items-center justify-between gap-1 sm:gap-2">
              <ZoneSlot
                label="FIELD"
                compact
                dropGlow={!!draggingDef && draggingDef.spellType === 'Field'}
              >
                {viewerField && (
                  <motion.div
                    key={viewerField.instanceId}
                    initial={{ scale: 1.3, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                  >
                    <YugiohCard
                      cardId={viewerField.cardId}
                      faceDown={!viewerField.faceUp}
                      size="xs"
                      highlighted={
                        selectedCardId === viewerField.instanceId
                          ? 'selected'
                          : isViewerTurn &&
                              getCardActions(
                                gameState,
                                viewerId,
                                viewerField.instanceId,
                              ).canActivate
                            ? 'action'
                            : 'none'
                      }
                      onHover={() => inspectCard(viewerField.cardId)}
                      onClick={() => {
                        inspectCard(viewerField.cardId);
                        selectCard(
                          selectedCardId === viewerField.instanceId
                            ? null
                            : viewerField.instanceId,
                        );
                      }}
                    />
                  </motion.div>
                )}
              </ZoneSlot>

              <div
                className="flex-1 grid gap-1 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(viewerId, 'MONSTER', slot);
                  const acts =
                    card && isViewerTurn
                      ? getCardActions(gameState, viewerId, card.instanceId)
                      : null;
                  const hasAction =
                    !!acts &&
                    (acts.canAttack || acts.canChangePosition || acts.canFlipSummon);
                  return (
                    <ZoneSlot
                      key={slot}
                      label="MON"
                      dropGlow={
                        !card && !!draggingDef && draggingDef.cardType === 'MONSTER'
                      }
                    >
                      {card && (
                        <motion.div
                          key={card.instanceId}
                          onPointerDown={(e) => {
                            if (
                              isViewerTurn &&
                              gameState.phase === 'BATTLE' &&
                              acts?.canAttack
                            ) {
                              const rect = (
                                e.currentTarget as HTMLElement
                              ).getBoundingClientRect();
                              setDragAttack({
                                attackerId: card.instanceId,
                                startX: rect.left + rect.width / 2,
                                startY: rect.top + rect.height / 2,
                                currX: e.clientX,
                                currY: e.clientY,
                              });
                            }
                          }}
                          initial={{ scale: 1.75, y: 54, rotateX: -36, opacity: 0 }}
                          animate={{
                            scale: lungingCardId === card.instanceId ? 1.24 : 1,
                            y: lungingCardId === card.instanceId ? -48 : 0,
                            rotateX: 0,
                            opacity: 1,
                            zIndex: lungingCardId === card.instanceId ? 45 : 1,
                          }}
                          transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                          className={`relative touch-none ${
                            coachSpotlightActive && coachStep?.highlightZone === 'FIELD'
                              ? coachStep?.highlightCardId === card.cardId
                                ? 'coach-halo-ring rounded-lg z-30'
                                : 'opacity-40 brightness-50'
                              : ''
                          }`}
                        >
                          {/* Master Duel Card Slam Shockwave Ring on Summon */}
                          <span
                            key={`slam_${card.instanceId}`}
                            className="md-slam-shockwave border-2 border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.95)]"
                          />
                          {chainLinkMap.get(card.instanceId) && (
                            <ChainLinkSeal
                              linkNumber={chainLinkMap.get(card.instanceId)!}
                            />
                          )}
                          {coachSpotlightActive &&
                            coachStep?.highlightZone === 'FIELD' &&
                            coachStep?.highlightCardId === card.cardId && (
                              <CoachPointerBadge
                                label={
                                  gameState.phase === 'BATTLE'
                                    ? 'NAPADNI OVIM!'
                                    : 'DODIRNI OVDE!'
                                }
                              />
                            )}
                          <YugiohCard
                            cardId={card.cardId}
                            faceDown={!card.faceUp}
                            position={card.position}
                            stats={getEffectiveStats(gameState, card.instanceId)}
                            size="sm"
                            badge={
                              !card.faceUp
                                ? 'SET'
                                : (gameState.cards[card.instanceId]
                                      ?.attachedMaterialIds?.length ?? 0) > 0
                                  ? `OU:${gameState.cards[card.instanceId].attachedMaterialIds!.length}`
                                  : equippedTargets.has(card.instanceId)
                                    ? 'EQ'
                                    : card.hasAttacked
                                      ? 'ATK✓'
                                      : undefined
                            }
                            highlighted={
                              selectedCardId === card.instanceId ||
                              attackingCardId === card.instanceId
                                ? 'selected'
                                : hasAction
                                  ? 'action'
                                  : 'none'
                            }
                            onHover={() => card.cardId && inspectCard(card.cardId)}
                            onClick={() =>
                              handleMonsterClick(card.instanceId, 'VIEWER')
                            }
                          />
                        </motion.div>
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>

              <div className="flex flex-col items-center gap-1 shrink-0">
                <ZonePile
                  label="GY"
                  count={gameState.gyOrder[viewerId].length}
                  topCardId={
                    gameState.gyOrder[viewerId].length > 0
                      ? gameState.cards[
                          gameState.gyOrder[viewerId][
                            gameState.gyOrder[viewerId].length - 1
                          ]
                        ]?.cardId
                      : undefined
                  }
                  onClick={() => openZoneViewer({ playerId: viewerId, zone: 'GY' })}
                />
                {viewerBanished.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      openZoneViewer({ playerId: viewerId, zone: 'BANISHED' })
                    }
                    className="rounded-md border border-purple-400/50 bg-purple-950/80 px-1.5 py-0.5 text-[8px] font-mono font-black text-purple-200 cursor-pointer"
                  >
                    BAN {viewerBanished.length}
                  </button>
                )}
              </div>
            </div>

            {/* Viewer Spell/Trap Row + Extra + Deck */}
            <div className="flex items-center justify-between gap-1 sm:gap-2">
              <ZonePile
                label="EXTRA"
                count={getCardsInZone(gameState, viewerId, 'EXTRA').length}
                onClick={() =>
                  openZoneViewer({ playerId: viewerId, zone: 'EXTRA' })
                }
              />

              <div
                className="flex-1 grid gap-1 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(viewerId, 'SPELL_TRAP', slot);
                  const acts =
                    card && isViewerTurn
                      ? getCardActions(gameState, viewerId, card.instanceId)
                      : null;
                  return (
                    <ZoneSlot
                      key={slot}
                      label="S/T"
                      dropGlow={
                        !card &&
                        !!draggingDef &&
                        (draggingDef.cardType === 'SPELL' ||
                          draggingDef.cardType === 'TRAP') &&
                        draggingDef.spellType !== 'Field'
                      }
                    >
                      {card && (
                        <motion.div
                          key={card.instanceId}
                          initial={{ scale: 1.55, y: 34, rotateX: -26, opacity: 0 }}
                          animate={{ scale: 1, y: 0, rotateX: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 340, damping: 20 }}
                          className="relative"
                        >
                          <span
                            key={`stslam_${card.instanceId}`}
                            className="md-slam-shockwave border-2 border-teal-300 shadow-[0_0_18px_rgba(45,212,191,0.9)]"
                          />
                          {chainLinkMap.get(card.instanceId) && (
                            <ChainLinkSeal
                              linkNumber={chainLinkMap.get(card.instanceId)!}
                            />
                          )}
                          <YugiohCard
                            cardId={card.cardId}
                            faceDown={!card.faceUp}
                            size="sm"
                            badge={
                              !card.faceUp
                                ? 'SET'
                                : gameState.cards[card.instanceId]?.equippedToId
                                  ? 'EQ'
                                  : undefined
                            }
                            highlighted={
                              selectedCardId === card.instanceId
                                ? 'selected'
                                : acts?.canActivate
                                  ? 'action'
                                  : 'none'
                            }
                            onHover={() => card.cardId && inspectCard(card.cardId)}
                            onClick={() => {
                              if (card.cardId) inspectCard(card.cardId);
                              selectCard(
                                selectedCardId === card.instanceId
                                  ? null
                                  : card.instanceId,
                              );
                            }}
                          />
                        </motion.div>
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>

              <ZonePile
                label="DECK"
                count={gameState.deckOrder[viewerId].length}
                deck
                sleeve={cardSleeve}
              />
            </div>
          </div>
        </main>
        </div>

        {/* Floating Card Action Menu */}
        <AnimatePresence>
          {selectedInstance && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className={`relative mx-2.5 mb-2 max-w-4xl w-[calc(100%-1.25rem)] self-center rounded-2xl border-2 border-amber-400/75 bg-slate-900/98 px-3 py-2.5 shadow-[0_0_36px_rgba(251,191,36,0.4)] flex flex-wrap items-center justify-between gap-2.5 ${
                coachSpotlightActive && coachStep?.highlightZone === 'ACTION_MENU'
                  ? 'z-[36] ring-2 ring-amber-300'
                  : 'z-20'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    openZoom(
                      selectedInstance.cardId,
                      selectedInstance.zone === 'MONSTER'
                        ? getEffectiveStats(gameState, selectedInstance.instanceId)
                        : undefined,
                    )
                  }
                  className="shrink-0 cursor-pointer"
                  title="Uvećaj kartu"
                >
                  <YugiohCard cardId={selectedInstance.cardId} size="xs" disabled />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-amber-300 truncate">
                      {getCardDefinition(selectedInstance.cardId).name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openZoom(
                          selectedInstance.cardId,
                          selectedInstance.zone === 'MONSTER'
                            ? getEffectiveStats(
                                gameState,
                                selectedInstance.instanceId,
                              )
                            : undefined,
                        )
                      }
                      className="rounded bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 cursor-pointer shrink-0"
                    >
                      Detalji
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-300 line-clamp-2 leading-snug mt-0.5">
                    {getCardDefinition(selectedInstance.cardId).description}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {selectedActions?.canNormalSummon && (
                  <div className="relative">
                    {coachSpotlightActive && coachStep?.highlightAction === 'SUMMON' && (
                      <CoachPointerBadge label="KLIKNI OVDE!" />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        performAction({
                          type: 'NORMAL_SUMMON',
                          playerId: viewerId,
                          cardInstanceId: selectedInstance.instanceId,
                          position: 'ATK',
                          faceUp: true,
                        })
                      }
                      className={`ygo-btn-gold px-3.5 py-1.5 text-xs font-hud font-black text-slate-950 cursor-pointer ${
                        coachSpotlightActive && coachStep?.highlightAction === 'SUMMON'
                          ? 'coach-halo-ring ring-2 ring-white scale-105'
                          : coachSpotlightActive && coachStep?.highlightZone === 'ACTION_MENU'
                            ? 'opacity-45'
                            : ''
                      }`}
                    >
                      {selectedActions.tributesNeeded > 0
                        ? `Tribute (${selectedActions.tributesNeeded}★)`
                        : 'Summon'}
                    </button>
                  </div>
                )}

                {selectedActions?.canSetMonster && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'NORMAL_SUMMON',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                        position: 'DEF',
                        faceUp: false,
                      })
                    }
                    className="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Set (DEF)
                  </button>
                )}

                {selectedActions?.canFlipSummon && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'FLIP_SUMMON',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Flip
                  </button>
                )}

                {selectedActions?.canChangePosition && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'CHANGE_POSITION',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-indigo-500 hover:bg-indigo-400 px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    {selectedInstance.position === 'ATK' ? 'DEF' : 'ATK'}
                  </button>
                )}

                {selectedActions?.canActivate && (
                  <div className="relative">
                    {coachSpotlightActive && coachStep?.highlightAction === 'ACTIVATE' && (
                      <CoachPointerBadge label="AKTIVIRAJ!" />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        performAction({
                          type: 'ACTIVATE_CARD',
                          playerId: viewerId,
                          cardInstanceId: selectedInstance.instanceId,
                        })
                      }
                      className={`rounded-lg bg-emerald-400 hover:bg-emerald-300 px-3.5 py-1.5 text-xs font-hud font-black text-slate-950 flex items-center gap-1 cursor-pointer ${
                        coachSpotlightActive && coachStep?.highlightAction === 'ACTIVATE'
                          ? 'coach-halo-ring ring-2 ring-white scale-105'
                          : coachSpotlightActive && coachStep?.highlightZone === 'ACTION_MENU'
                            ? 'opacity-45'
                            : ''
                      }`}
                    >
                      <YgoHintSparkIcon className="w-3.5 h-3.5" />
                      Aktiviraj
                    </button>
                  </div>
                )}

                {selectedActions?.canSetPendulumScale && selectedInstance && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('pendulum_summon');
                      performAction({
                        type: 'SET_PENDULUM_SCALE',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      });
                    }}
                    className="rounded-lg bg-gradient-to-r from-teal-400 to-emerald-400 hover:brightness-110 px-3 py-1.5 text-xs font-hud font-black text-slate-950 cursor-pointer"
                  >
                    🔮 Scale {getCardDefinition(selectedInstance.cardId).pendulumScale}
                  </button>
                )}

                {selectedActions?.canSetSpellTrap && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'SET_SPELL_TRAP',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Set
                  </button>
                )}

                {selectedActions?.canAttack && (
                  <button
                    type="button"
                    onClick={() =>
                      startAttackSelection(selectedInstance.instanceId)
                    }
                    className="rounded-lg bg-rose-500 hover:bg-rose-400 px-3 py-1.5 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Napadni
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => selectCard(null)}
                  className="rounded-lg bg-white/5 hover:bg-white/10 px-2 py-1.5 text-xs text-slate-400 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Viewer Life Bar & Draggable Hand (elevated above dimming curtain when target card is in hand!) */}
        <footer
          className={`relative border-t border-amber-500/20 bg-slate-950/92 backdrop-blur-md px-3 py-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] ${
            coachSpotlightActive && coachStep?.highlightZone === 'HAND'
              ? 'z-[34]'
              : 'z-10'
          }`}
        >
          <div className="max-w-4xl mx-auto space-y-2">
            {/* Active Duel Tower Millennium Relics Strip */}
            {activeRelicDefs.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="text-[9px] font-hud font-bold uppercase text-amber-300/90 shrink-0">
                  RELIKVIJE:
                </span>
                {activeRelicDefs.map((rel) => (
                  <span
                    key={rel.id}
                    title={rel.description}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-950/55 px-2 py-0.5 text-[9.5px] font-bold text-amber-100 shrink-0"
                  >
                    <span>{rel.iconLabel}</span>
                    <span>{rel.name}</span>
                  </span>
                ))}
              </div>
            )}

            {/* 1-Tap iPhone Graveyard Quick-Peek Drawer (without leaving board!) */}
            {viewerGyCards.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setGyPeekOpen((v) => !v);
                  }}
                  className="rounded-lg border border-purple-400/45 bg-purple-950/50 px-2 py-0.5 text-[9.5px] font-hud font-bold text-purple-200 cursor-pointer shrink-0"
                >
                  🪦 GY ({viewerGyCards.length}) {gyPeekOpen ? '▾' : '▸'}
                </button>
                {gyPeekOpen && (
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {[...viewerGyCards].reverse().slice(0, 6).map((c) => (
                      <button
                        key={c.instanceId}
                        type="button"
                        onClick={() => inspectCard(c.cardId)}
                        className="rounded bg-slate-900 border border-white/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-200 truncate max-w-[110px] shrink-0 cursor-pointer"
                      >
                        {getCardDefinition(c.cardId).name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <PlayerLpBar
                name={viewer.name}
                lp={viewer.lp}
                maxLp={gameState.format.startingLP}
                accent={viewer.accentColor}
                portraitUrl={viewer.portraitUrl}
                isTurn={gameState.activePlayerId === viewerId}
                deltas={floatingDeltas.filter((d) => d.playerId === viewerId)}
              />
              {/* Master Duel Interactive 3D Duel Mate Companion Pedestal */}
              <div className="relative shrink-0">
                {mateQuote && (
                  <div className="pointer-events-none absolute -top-9 right-0 z-40 whitespace-nowrap md-panel-gold px-2 py-0.5 text-[9.5px] font-display font-bold text-amber-200 shadow-lg">
                    {mateQuote}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerGameHaptic('card_snap');
                    const lines = DUEL_MATES[duelMate]?.quotes ?? ['Idemo na pobedu!'];
                    setMateQuote(lines[Math.floor(Math.random() * lines.length)]);
                    window.setTimeout(() => setMateQuote(null), 2200);
                  }}
                  title={`${DUEL_MATES[duelMate]?.name ?? 'Duel Mate'} (Dodirni za reakciju)`}
                  className={`relative w-11 h-11 rounded-full border border-amber-400/55 bg-gradient-to-b from-indigo-950/90 to-slate-950 flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.35)] cursor-pointer active:scale-90 transition ${
                    activeFx?.kind === 'ACE_SUMMON' || activeFx?.kind === 'ATTACK_SLASH'
                      ? 'scale-115 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
                      : ''
                  }`}
                >
                  <span className="md-mate-float block">
                    <DuelMateArtwork
                      mateId={duelMate}
                      accent={viewer.accentColor}
                      excited={Boolean(activeFx?.kind === 'ACE_SUMMON' || activeFx?.kind === 'ATTACK_SLASH')}
                      className="w-8 h-8"
                    />
                  </span>
                  <span className="absolute -bottom-1 px-1 bg-slate-950/95 border border-amber-400/45 text-[6.5px] font-hud font-bold text-amber-300 uppercase">
                    MATE
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-end justify-center -space-x-1.5 sm:space-x-1.5 overflow-x-auto no-scrollbar pb-1 pt-3 px-2">
              {viewerHand.map((card, handIdx) => {
                const acts = isViewerTurn
                  ? getCardActions(gameState, viewerId, card.instanceId)
                  : null;
                const playable =
                  !!acts &&
                  (acts.canNormalSummon ||
                    acts.canSetMonster ||
                    acts.canActivate ||
                    acts.canSetSpellTrap);
                const canDrag = dragToPlayEnabled && playable;
                const mid = (viewerHand.length - 1) / 2;
                const fanAngle =
                  viewerHand.length > 1
                    ? Math.max(-7, Math.min(7, (handIdx - mid) * 2.4))
                    : 0;

                return (
                  <motion.div
                    key={card.instanceId}
                    initial={{ x: 130, y: -55, opacity: 0, scale: 0.55, rotate: 16 }}
                    animate={{
                      x: 0,
                      y: 0,
                      opacity: 1,
                      scale: 1,
                      rotate: selectedCardId === card.instanceId ? 0 : fanAngle,
                    }}
                    transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                    drag={canDrag}
                    dragSnapToOrigin
                    dragElastic={0.18}
                    whileDrag={{ scale: 1.18, zIndex: 50, rotate: 0 }}
                    onDragStart={() => {
                      if (canDrag) {
                        setDraggingCardId(card.instanceId);
                        inspectCard(card.cardId);
                      }
                    }}
                    onDragEnd={(_, info) =>
                      handleHandCardDragEnd(card.instanceId, info)
                    }
                    className={`relative ${canDrag ? 'touch-none' : ''} transition-transform duration-200 ${
                      selectedCardId === card.instanceId
                        ? 'z-30 -translate-y-3'
                        : coachSpotlightActive && coachStep?.highlightZone === 'HAND'
                          ? coachStep?.highlightCardId === card.cardId
                            ? 'z-30 -translate-y-3.5 coach-halo-ring rounded-xl'
                            : 'opacity-35 brightness-50 scale-95'
                          : playable
                            ? 'z-10 -translate-y-1.5'
                            : ''
                    }`}
                  >
                    {coachSpotlightActive &&
                      coachStep?.highlightZone === 'HAND' &&
                      coachStep?.highlightCardId === card.cardId && (
                        <CoachPointerBadge label="DODIRNI KARTU!" />
                      )}
                    <YugiohCard
                      cardId={card.cardId}
                      size="md"
                      highlighted={
                        selectedCardId === card.instanceId
                          ? 'selected'
                          : playable
                            ? 'action'
                            : 'none'
                      }
                      onHover={() => inspectCard(card.cardId)}
                      onClick={() =>
                        selectCard(
                          selectedCardId === card.instanceId
                            ? null
                            : card.instanceId,
                        )
                      }
                    />
                  </motion.div>
                );
              })}
              {viewerHand.length === 0 && (
                <span className="text-xs text-slate-500 py-4">Ruka je prazna</span>
              )}
            </div>
          </div>
        </footer>

        {/* Heart of the Cards Climax Swipe-to-Draw Overlay (LP <= 1500!) */}
        <AnimatePresence>
          {climaxDrawPrompt !== null && !gameState.winnerId && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[82] flex flex-col items-center justify-center bg-slate-950/82 backdrop-blur-sm p-6 text-center"
            >
              <motion.div
                drag="y"
                dragConstraints={{ top: -160, bottom: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y < -45) {
                    playSfx('ace_summon');
                    triggerGameHaptic('summon_slam');
                    speakVoiceCallout(
                      'Heart of the cards, guide me!',
                      viewer.characterId,
                    );
                    setClimaxDrawPrompt(null);
                  }
                }}
                onClick={() => {
                  playSfx('ace_summon');
                  triggerGameHaptic('summon_slam');
                  speakVoiceCallout(
                    'Heart of the cards, guide me!',
                    viewer.characterId,
                  );
                  setClimaxDrawPrompt(null);
                }}
                className="flex flex-col items-center gap-4 cursor-pointer select-none touch-none"
              >
                <div className="text-xs font-hud font-black uppercase tracking-[0.25em] text-amber-300 animate-pulse">
                  ✨ SRCE KARATA · CLIMAX DRAW ✨
                </div>
                <div className="p-2 rounded-2xl border-2 border-amber-300 shadow-[0_0_55px_rgba(251,191,36,0.9)] bg-amber-500/20">
                  <YugiohCard cardId={climaxDrawPrompt} faceDown size="lg" enableHoldZoom={false} />
                </div>
                <div className="rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 px-5 py-2 text-xs font-hud font-black text-slate-950 shadow-xl">
                  ↑ POVUCI NAVIŠE ILI DODIRNI ZA IZVLAKU!
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rich Visual FX Overlay */}
        <DuelFxOverlay />

        {/* Error Toast */}
        <AnimatePresence>
          {lastError && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xl"
            >
              {lastError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Duel Log Sheet */}
        <AnimatePresence>
          {mobileLogOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileLogOpen(false)}
              className="lg:hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-h-[70vh] rounded-t-3xl border-t border-amber-400/30 bg-slate-900 p-4 flex flex-col"
              >
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="font-bold text-sm text-amber-300 flex items-center gap-2">
                    <ScrollText className="w-4 h-4" />
                    Duel Log
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileLogOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="overflow-y-auto space-y-1.5 pt-3 text-xs">
                  {logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-lg bg-white/[0.04] px-2.5 py-2 text-slate-200 border border-white/5"
                    >
                      <span className="text-amber-400 font-mono mr-1.5">
                        T{entry.turn}
                      </span>
                      {entry.text}
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Post-Duel Anime Story Dialogue */}
        {gameState.winnerId === 'P1' &&
          campaignContext?.mode === 'ANIME_STORY' &&
          !postDialogueDone &&
          (() => {
            const st = getCampaignStage(campaignContext.stageId);
            if (!st || st.postDuelDialogue.length === 0) return null;
            return (
              <DialogueModal
                title={`${st.title} — Epilog`}
                lines={st.postDuelDialogue}
                ctaLabel="Preuzmi nagrade"
                onFinish={() => setPostDialogueDone(true)}
              />
            );
          })()}

        {/* Master Duel AAA Victory / Defeat Overlay */}
        {gameState.winnerId &&
          (gameState.winnerId !== 'P1' ||
            campaignContext?.mode !== 'ANIME_STORY' ||
            postDialogueDone) && (() => {
            const isPlayerVictory =
              mode === 'HOTSEAT'
                ? true
                : mode === 'ONLINE_PVP'
                  ? gameState.winnerId === perspective
                  : gameState.winnerId === 'P1';
            const winnerPlayer = gameState.players[gameState.winnerId];
            return (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 backdrop-blur-md p-4">
                <motion.div
                  initial={{ scale: 0.82, opacity: 0, y: 18 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  className={`w-full max-w-md overflow-hidden text-center shadow-2xl ${
                    isPlayerVictory ? 'md-panel-gold' : 'md-panel border-rose-500/60'
                  }`}
                >
                  {/* Dramatic Master Duel Top Ribbon Banner */}
                  <div
                    className={`relative py-4 px-5 border-b anime-speedlines ${
                      isPlayerVictory
                        ? 'bg-gradient-to-r from-amber-950/90 via-amber-500/35 to-amber-950/90 border-amber-300/60'
                        : 'bg-gradient-to-r from-rose-950/90 via-rose-600/35 to-rose-950/90 border-rose-400/60'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-3">
                      {winnerPlayer.portraitUrl && (
                        <div
                          className="w-16 h-16 p-[2px] shrink-0 shadow-[0_0_24px_rgba(251,191,36,0.55)]"
                          style={{
                            clipPath:
                              'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
                            background: isPlayerVictory ? '#fbbf24' : '#f43f5e',
                          }}
                        >
                          <img
                            src={winnerPlayer.portraitUrl}
                            alt={winnerPlayer.name}
                            className="w-full h-full object-cover object-top"
                            style={{
                              clipPath:
                                'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
                            }}
                          />
                        </div>
                      )}
                      <div className="text-left">
                        <div
                          className={`text-3xl font-hud font-black tracking-[0.16em] leading-none ${
                            isPlayerVictory
                              ? 'text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.85)]'
                              : 'text-rose-400 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]'
                          }`}
                        >
                          {isPlayerVictory ? 'VICTORY' : 'DEFEAT'}
                        </div>
                        <div className="text-sm font-display font-bold uppercase tracking-wider text-white mt-1 flex items-center gap-1.5">
                          <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                          {winnerPlayer.name}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5">
                    <p className="text-xs text-slate-300">{gameState.winReason}</p>

                    {/* Post-Duel Battle Statistics Summary */}
                    <div className="mt-4 grid grid-cols-4 gap-1.5 border border-white/10 bg-slate-950/85 p-2.5 text-center">
                      <div>
                        <div className="font-hud text-sm font-black text-rose-400">
                          {matchStats.maxHit}
                        </div>
                        <div className="text-[9px] font-display uppercase text-slate-400">Max Hit</div>
                      </div>
                      <div>
                        <div className="font-hud text-sm font-black text-amber-300">
                          {matchStats.summons}
                        </div>
                        <div className="text-[9px] font-display uppercase text-slate-400">Summons</div>
                      </div>
                      <div>
                        <div className="font-hud text-sm font-black text-teal-300">
                          {matchStats.spellTraps}
                        </div>
                        <div className="text-[9px] font-display uppercase text-slate-400">Spell/Trap</div>
                      </div>
                      <div>
                        <div className="font-hud text-sm font-black text-sky-300">
                          T{gameState.turnNumber}
                        </div>
                        <div className="text-[9px] font-display uppercase text-slate-400">Poteza</div>
                      </div>
                    </div>

                    {victoryRewards && (
                      <div className="mt-4 border border-amber-400/40 bg-amber-400/10 p-3.5 space-y-2">
                        <div className="text-[10px] font-hud uppercase tracking-[0.2em] text-amber-300 font-bold">
                          OSVOJENE NAGRADE
                        </div>
                        <div className="flex flex-wrap justify-center gap-2 text-xs font-hud font-bold">
                          <span className="inline-flex items-center gap-1 md-lp-plate border border-amber-400/40 px-2.5 py-1 text-amber-300">
                            <DuelGoldIcon className="w-4 h-4" />+{victoryRewards.gold}
                          </span>
                          <span className="inline-flex items-center gap-1 md-lp-plate border border-sky-400/40 px-2.5 py-1 text-sky-300">
                            <DuelGemIcon className="w-4 h-4" />+{victoryRewards.gems}
                          </span>
                          <span className="md-lp-plate border border-violet-400/40 px-2.5 py-1 text-violet-300">
                            +{victoryRewards.xp} XP
                          </span>
                        </div>
                        {victoryRewards.leveledUpTo && (
                          <div className="text-xs font-display font-bold text-emerald-300">
                            ★ LEVEL UP! Nivo {victoryRewards.leveledUpTo}!
                          </div>
                        )}
                        {victoryRewards.unlockedCharacter && (
                          <div className="text-xs font-display font-bold text-amber-200">
                            🎉 Otključan novi duelist:{' '}
                            {getCharacter(victoryRewards.unlockedCharacter).name}!
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-5 flex gap-2.5 justify-center">
                      {mode !== 'ONLINE_PVP' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPostDialogueDone(false);
                            rematch();
                          }}
                          className="ygo-btn-gold flex-1 py-2.5 px-4 text-sm font-hud font-black text-slate-950 cursor-pointer"
                        >
                          REVANŠ
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            playSfx('ace_summon');
                            requestOnlineRematch();
                          }}
                          className="ygo-btn-cyan flex-1 py-2.5 px-4 text-sm font-hud font-black text-slate-950 cursor-pointer"
                        >
                          REVANŠ (PVP)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (mode === 'ONLINE_PVP') leaveOnlineRoom();
                          exitToMenu();
                        }}
                        className="ygo-btn-metal border border-white/25 flex-1 py-2.5 px-4 text-sm font-display font-bold uppercase tracking-wider text-white cursor-pointer"
                      >
                        Glavni meni
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            );
          })()}
        {/* Floating PvP Anime Emote Speech Bubble */}
        <AnimatePresence>
          {activeEmote && (
            <motion.div
              key={activeEmote.id}
              initial={{ opacity: 0, y: -16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.9 }}
              className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-[65] max-w-xs w-[90%] rounded-2xl border-2 border-amber-300/85 bg-slate-950/95 px-3.5 py-2.5 shadow-[0_0_28px_rgba(251,191,36,0.55)] flex items-center gap-2.5"
            >
              <img
                src={
                  getCharacter(
                    (activeEmote.characterId as CharacterId) || 'yugi',
                  ).portraitUrl
                }
                alt={activeEmote.senderName}
                className="w-10 h-10 rounded-xl object-cover border-2 border-amber-300 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 truncate">
                  {activeEmote.senderName}
                </div>
                <div className="text-xs font-bold text-white leading-snug">
                  &ldquo;{activeEmote.text}&rdquo;
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Master Duel Glowing Drag-to-Attack SVG Targeting Arrow */}
      {dragAttack &&
        Math.hypot(
          dragAttack.currX - dragAttack.startX,
          dragAttack.currY - dragAttack.startY,
        ) > 22 && (
          <svg
            className="pointer-events-none fixed inset-0 z-[70] w-screen h-screen"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="mdAttackArrowGrad"
                x1="0%"
                y1="100%"
                x2="0%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="55%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#f43f5e" />
              </linearGradient>
              <marker
                id="mdAttackHead"
                markerWidth="10"
                markerHeight="10"
                refX="6"
                refY="5"
                orient="auto"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#f43f5e" />
              </marker>
            </defs>
            <line
              x1={dragAttack.startX}
              y1={dragAttack.startY}
              x2={dragAttack.currX}
              y2={dragAttack.currY}
              stroke="rgba(244,63,94,0.35)"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <line
              x1={dragAttack.startX}
              y1={dragAttack.startY}
              x2={dragAttack.currX}
              y2={dragAttack.currY}
              stroke="url(#mdAttackArrowGrad)"
              strokeWidth="6"
              strokeDasharray="12 6"
              strokeLinecap="round"
              markerEnd="url(#mdAttackHead)"
            />
            <circle
              cx={dragAttack.currX}
              cy={dragAttack.currY}
              r="14"
              fill="rgba(244,63,94,0.22)"
              stroke="#fbbf24"
              strokeWidth="2.5"
            />
          </svg>
        )}

      {/* Right Desktop Inspector & Log */}
      <CardInspector />

      {/* Modals */}
      <PromptModal />
      <ZoneModal />
    </div>
  );
}

function ChainLinkSeal({ linkNumber }: { linkNumber: number }) {
  return (
    <motion.div
      initial={{ scale: 0, rotate: -90 }}
      animate={{ scale: 1, rotate: 0 }}
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
    >
      <div className="w-10 h-10 rounded-full border-2 border-amber-300 bg-slate-950/90 shadow-[0_0_24px_rgba(251,191,36,0.95)] flex flex-col items-center justify-center animate-pulse">
        <span className="text-[7px] font-hud font-bold text-amber-200 leading-none">
          CHAIN
        </span>
        <span className="text-xs font-hud font-black text-amber-300 leading-none">
          CL{linkNumber}
        </span>
      </div>
    </motion.div>
  );
}

function AnimatedLpNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    prevRef.current = value;
    if (start === end) return;
    const duration = 440;
    const startTime = performance.now();
    let raf = 0;
    let lastTickSound = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (now - lastTickSound > 75 && t < 0.92) {
        lastTickSound = now;
        playSfx('lp_tick');
        triggerGameHaptic('lp_drain');
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{display}</>;
}

function PlayerLpBar({
  name,
  lp,
  maxLp,
  accent,
  portraitUrl,
  isTurn,
  deltas,
}: {
  name: string;
  lp: number;
  maxLp: number;
  accent: string;
  portraitUrl?: string;
  isTurn: boolean;
  deltas: FloatingLpDelta[];
}) {
  const pct = Math.max(0, Math.min(100, (lp / maxLp) * 100));
  return (
    <div className="relative flex-1 min-w-[165px] max-w-sm md-lp-plate border border-white/15 px-2 py-1.5 flex items-center gap-2">
      {portraitUrl && (
        <div
          className={`relative rounded-xl p-[1.5px] shrink-0 ${
            isTurn
              ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-orange-600 shadow-[0_0_14px_rgba(251,191,36,0.65)]'
              : 'bg-white/20'
          }`}
        >
          <img
            src={portraitUrl}
            alt={name}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-[10px] object-cover object-top"
          />
        </div>
      )}
      <div className="relative flex-1 min-w-0">
        {/* Floating LP Change Popups */}
        <AnimatePresence>
          {deltas.map((d) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 1, y: 0, scale: 0.9 }}
              animate={{ opacity: 0, y: -28, scale: 1.15 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.25, ease: 'easeOut' }}
              className={`pointer-events-none absolute -top-5 right-0 z-30 font-mono font-black text-base drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
                d.delta < 0 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {d.delta > 0 ? `+${d.delta}` : d.delta} LP
            </motion.div>
          ))}
        </AnimatePresence>

        <div className="flex items-baseline justify-between gap-1.5 mb-1">
          <span className="font-display font-bold uppercase tracking-wider text-xs text-white flex items-center gap-1 truncate">
            <span className="truncate">{name}</span>
            {isTurn && (
              <span className="bg-amber-400 px-1 py-[1px] text-[8px] font-hud font-black text-slate-950 uppercase shrink-0">
                TURN
              </span>
            )}
          </span>
          <span
            className={`font-hud font-black text-sm sm:text-base tracking-tight leading-none shrink-0 ${
              pct <= 25
                ? 'text-rose-400 animate-pulse drop-shadow-[0_0_12px_rgba(244,63,94,0.85)]'
                : 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]'
            }`}
          >
            <AnimatedLpNumber value={lp} />
          </span>
        </div>
        <div className="h-2 rounded-sm bg-slate-950/90 overflow-hidden border border-white/15 shadow-inner -skew-x-12">
          <motion.div
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.45 }}
            className="h-full"
            style={{
              background:
                pct > 40
                  ? 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)'
                  : pct > 20
                    ? 'linear-gradient(90deg, #d97706, #fbbf24)'
                    : 'linear-gradient(90deg, #be123c, #fb7185)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

function ZoneSlot({
  label,
  compact = false,
  dropGlow = false,
  children,
}: {
  label: string;
  compact?: boolean;
  dropGlow?: boolean;
  children?: React.ReactNode;
}) {
  const plateClass =
    label === 'MON'
      ? 'md-zone-plate-monster border-amber-400/50'
      : label === 'S/T'
        ? 'md-zone-plate-st border-teal-400/45'
        : 'md-zone-plate border-emerald-400/45';

  return (
    <div
      className={`relative rounded-[4px] border flex items-center justify-center transition-all ${
        dropGlow
          ? 'border-emerald-400 bg-emerald-400/25 shadow-[0_0_22px_rgba(52,211,153,0.75)] scale-[1.04]'
          : plateClass
      } ${
        compact
          ? 'w-11 h-16 sm:w-14 sm:h-20'
          : 'w-14 h-20 sm:w-18 sm:h-25'
      }`}
    >
      {/* 4-Corner Master Duel Holographic Brackets */}
      <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t-2 border-l-2 border-white/40" />
      <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t-2 border-r-2 border-white/40" />
      <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b-2 border-l-2 border-white/40" />
      <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b-2 border-r-2 border-white/40" />

      {!children && (
        <span
          className={`text-[7.5px] sm:text-[8.5px] font-hud font-bold tracking-widest select-none ${
            dropGlow ? 'text-emerald-300' : 'text-slate-500/80'
          }`}
        >
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

function ZonePile({
  label,
  count,
  deck = false,
  sleeve = 'classic',
  topCardId,
  onClick,
}: {
  label: string;
  count: number;
  deck?: boolean;
  sleeve?: CardSleeveId;
  topCardId?: number;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`relative w-11 h-16 sm:w-14 sm:h-20 rounded-[5px] border flex flex-col items-center justify-center shrink-0 overflow-hidden transition ${
        deck
          ? `border-amber-400/65 cursor-default ${count > 0 ? 'md-deck-stack' : 'opacity-45'}`
          : 'border-white/20 bg-slate-950/85 hover:border-amber-400/60 cursor-pointer'
      }`}
    >
      {deck && (
        <div className="absolute inset-0 pointer-events-none">
          <CardBackArtwork sleeve={sleeve} />
        </div>
      )}
      {topCardId ? (
        <div className="absolute inset-0 opacity-65 overflow-hidden rounded-[4px] pointer-events-none">
          <YugiohCard cardId={topCardId} size="xs" disabled />
        </div>
      ) : null}
      <div className="relative z-10 flex flex-col items-center bg-slate-950/85 border border-white/15 px-1.5 py-0.5">
        <span className="text-[6.5px] sm:text-[7.5px] font-hud font-bold tracking-wider text-slate-300 flex items-center gap-0.5">
          {!deck && <Layers className="w-2.5 h-2.5 text-amber-400" />}
          {label}
        </span>
        <span className="font-hud text-[10px] sm:text-[11px] font-black text-amber-300 leading-tight">
          {count}
        </span>
      </div>
    </button>
  );
}

function CoachPointerBadge({
  label,
  direction = 'down',
  position = 'top',
}: {
  label: string;
  direction?: 'down' | 'up';
  position?: 'top' | 'bottom';
}) {
  return (
    <div
      className={`pointer-events-none absolute left-1/2 z-[60] flex flex-col items-center gap-0.5 whitespace-nowrap ${
        position === 'top'
          ? '-top-12 coach-arrow-bob'
          : '-bottom-12 coach-arrow-bob-up flex-col-reverse'
      }`}
    >
      <span className="px-2 py-0.5 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 border border-white text-[9px] font-hud font-black uppercase tracking-wider text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.95)]">
        {label}
      </span>
      <YgoPointerArrowIcon direction={direction} className="w-6 h-6" />
    </div>
  );
}
