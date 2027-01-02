import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ARENA_LOCATIONS,
  CHARACTER_LIST,
  FORMAT_CONFIGS,
  getCardDefinition,
  getCharacter,
  validateDeck,
  type ArenaLocationId,
  type CharacterId,
  type FormatId,
  type SkillId,
} from '@yugioh/shared';
import type { AiDifficulty } from '@yugioh/engine';
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Lock,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { useCupStore } from '../stores/cupStore';
import {
  getTodayChallenge,
  useDailyChallengeStore,
} from '../stores/dailyChallengeStore';
import { useDeckStore } from '../stores/deckStore';
import { useDuelStore } from '../stores/duelStore';
import {
  getTowerOpponentForFloor,
  TOWER_RELICS,
  useDuelTowerStore,
} from '../stores/duelTowerStore';
import {
  RAID_MILESTONES,
  useRaidBossStore,
} from '../stores/raidBossStore';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import {
  MillenniumEyeIcon,
  YgoAcademyCrestIcon,
  YgoConquestFlagIcon,
  YgoCupTrophyIcon,
  YgoDuelBladeIcon,
  YgoHotseatClashIcon,
  YgoPvpLinkIcon,
  YgoStoryScrollIcon,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

type HubScreen = 'GATE' | 'CASUAL' | 'LOCAL_1V1' | 'CUP' | 'TOWER' | 'RAID' | 'TAG' | 'DAILY';

interface PlayModeHubModalProps {
  open: boolean;
  initialCharId: CharacterId;
  onClose: () => void;
  onGoStory: (mode: 'ANIME_STORY' | 'CONQUEST') => void;
  onGoPvp: () => void;
  onGoAcademy: () => void;
}

export function PlayModeHubModal({
  open,
  initialCharId,
  onClose,
  onGoStory,
  onGoPvp,
  onGoAcademy,
}: PlayModeHubModalProps) {
  const startDuel = useDuelStore((s) => s.startDuel);
  const customDecks = useDeckStore((s) => s.decks);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const cup = useCupStore((s) => s.cup);
  const cupChampionships = useCupStore((s) => s.championships);
  const startNewCup = useCupStore((s) => s.startNewCup);
  const resetCup = useCupStore((s) => s.resetCup);
  const towerRun = useDuelTowerStore((s) => s.run);
  const towerBestFloor = useDuelTowerStore((s) => s.bestFloor);
  const startTowerRun = useDuelTowerStore((s) => s.startTowerRun);
  const pickTowerReward = useDuelTowerStore((s) => s.pickReward);
  const abandonTowerRun = useDuelTowerStore((s) => s.abandonRun);
  const raidBoss = useRaidBossStore((s) => s.getCurrentBoss());
  const raidBossIndex = useRaidBossStore((s) => s.bossIndex);
  const raidCurrentLp = useRaidBossStore((s) => s.currentBossLp);
  const raidAttempts = useRaidBossStore((s) => s.attempts);
  const raidBossesDefeated = useRaidBossStore((s) => s.bossesDefeated);
  const raidClaimed = useRaidBossStore((s) => s.claimedMilestones);
  const claimRaidMilestone = useRaidBossStore((s) => s.claimMilestone);
  const advanceToNextBoss = useRaidBossStore((s) => s.advanceToNextBoss);
  const addRewardCurrency = useProgressionStore((s) => s.addRewardCurrency);
  const addRoyalTickets = useProgressionStore((s) => s.addRoyalTickets);
  const todayChallenge = getTodayChallenge();
  const dailyDone = useDailyChallengeStore((s) => s.isTodayCompleted());
  const dailyStreak = useDailyChallengeStore((s) => s.streak);
  const [tagPartnerId, setTagPartnerId] = useState<CharacterId>('joey');
  const [tagOpp2Id, setTagOpp2Id] = useState<CharacterId>('bakura');

  const [screen, setScreen] = useState<HubScreen>('GATE');
  const [formatId, setFormatId] = useState<FormatId>(defaultFormat);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('PRO');

  useEffect(() => {
    if (open) {
      setFormatId(defaultFormat);
    }
  }, [open, defaultFormat]);

  // P1 Selection
  const [p1CharId, setP1CharId] = useState<CharacterId>(initialCharId);
  const [p1SkillId, setP1SkillId] = useState<SkillId>(
    getCharacter(initialCharId).skills[0].id,
  );
  const [p1DeckId, setP1DeckId] = useState<string>('');

  // P2 / Opponent Selection
  const [p2CharId, setP2CharId] = useState<CharacterId>(
    initialCharId === 'kaiba' ? 'yugi' : 'kaiba',
  );
  const [p2SkillId, setP2SkillId] = useState<SkillId>(
    getCharacter(initialCharId === 'kaiba' ? 'yugi' : 'kaiba').skills[0].id,
  );
  const [p2DeckId, setP2DeckId] = useState<string>('');
  const [arenaLoc, setArenaLoc] = useState<ArenaLocationId>('CITY_STREET');

  const p1Char = getCharacter(p1CharId);
  const p2Char = getCharacter(p2CharId);
  const p1Level = getCharacterLevel(characterXp[p1CharId] ?? 0).level;

  const validDecksForFormat = useMemo(
    () =>
      customDecks.filter(
        (d) =>
          d.formatId === formatId &&
          validateDeck(d.mainDeck, d.extraDeck, d.formatId).valid,
      ),
    [customDecks, formatId],
  );

  const handleClose = () => {
    setScreen('GATE');
    onClose();
  };

  const handleRandomOpponent = () => {
    playSfx('click');
    const others = CHARACTER_LIST.filter((c) => c.id !== p1CharId);
    const pick = others[Math.floor(Math.random() * others.length)] ?? CHARACTER_LIST[0];
    setP2CharId(pick.id);
    setP2SkillId(pick.skills[0].id);
  };

  const launchMatch = (isLocal1v1: boolean) => {
    playSfx('ace_summon');
    triggerHaptic('heavy');
    const p1Custom =
      validDecksForFormat.find((d) => d.id === p1DeckId) ?? null;
    const p2Custom = isLocal1v1
      ? (validDecksForFormat.find((d) => d.id === p2DeckId) ?? null)
      : null;

    startDuel({
      formatId,
      mode: isLocal1v1 ? 'HOTSEAT' : 'VS_AI',
      aiDifficulty,
      p1CharacterId: p1CharId,
      p1SkillId,
      p2CharacterId: p2CharId,
      p2SkillId,
      customDeck: p1Custom,
      p2CustomDeck: p2Custom,
      arenaLocation: arenaLoc,
    });
    handleClose();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-slate-950/88 backdrop-blur-md p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto md-panel-gold shadow-[0_0_60px_rgba(0,0,0,0.85)] pb-[env(safe-area-inset-bottom)]"
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-slate-950/92 backdrop-blur-md">
              <div className="flex items-center gap-2">
                {screen !== 'GATE' && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setScreen('GATE');
                    }}
                    className="rounded-lg bg-white/10 hover:bg-white/15 p-1.5 text-slate-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <div>
                  <h3 className="text-base font-black text-white leading-none">
                    {screen === 'GATE'
                      ? 'IZABERI REŽIM DUELA'
                      : screen === 'CASUAL'
                        ? 'CASUAL / FREE MATCH'
                        : screen === 'CUP'
                          ? 'BATTLE CITY KNOCKOUT KUP'
                          : screen === 'TOWER'
                            ? 'ROGUELIKE DUEL TOWER'
                            : screen === 'RAID'
                              ? 'SHADOW RAID BOSS (25.000 LP)'
                              : screen === 'TAG'
                                ? '2v2 TAG DUEL (TAG FORCE)'
                                : screen === 'DAILY'
                                  ? 'DNEVNI RULE TWIST IZAZOV'
                                  : 'LOCAL 1v1 (CO-OP / HOTSEAT)'}
                  </h3>
                  <p className="text-[10px] text-amber-300/85 mt-0.5">
                    {screen === 'GATE'
                      ? 'Duel Gate · Izaberi kako želiš da igraš'
                      : screen === 'CASUAL'
                        ? 'Izaberi lika, špil, Skill i AI protivnika (Normal / Pro / Legend)'
                        : screen === 'CUP'
                          ? '8-igrača kup · 3 pobede za Šampionski trofej!'
                          : screen === 'TOWER'
                            ? 'Beskonačna kula · LP se prenosi + biraj Relikvije!'
                            : screen === 'RAID'
                              ? 'Multi-Phase World Boss · Kumulativna šteta i Royal Ticketi!'
                              : screen === 'TAG'
                                ? 'TI + AI Partner vs 2 Rivala · Deljenih 8000 LP & Tag Špil!'
                                : screen === 'DAILY'
                                  ? 'Svaki dan novo specijalno pravilo arene + 65 Gems!'
                                  : 'Dva igrača na istom telefonu — izaberite oba špila'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-white/10 hover:bg-white/20 p-1.5 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ========================================
                SCREEN 1: 3D MASTER DUEL / DUEL LINKS GATE
               ======================================== */}
            {screen === 'GATE' && (
              <div className="p-4 space-y-3">
                {/* 1. ANIME STORY MODE */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('medium');
                    handleClose();
                    onGoStory('ANIME_STORY');
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-amber-400/65 bg-gradient-to-r from-amber-600/30 via-slate-900/95 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <img
                    src="/assets/worlds/duelist_kingdom.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-105 transition duration-300"
                  />
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-amber-300 via-amber-600 to-amber-950 flex items-center justify-center shrink-0">
                      <YgoStoryScrollIcon className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          ANIME STORY MODE
                        </span>
                        <span className="bg-amber-400/25 border border-amber-300/50 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-amber-200">
                          CANON
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        8 Anime Svetova (DM · GX · 5D&apos;s · ZEXAL · ARC-V · VRAINS · RUSH ∞) — 18 likova i 24 kanonske borbe!
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-amber-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 2. CASUAL / FREE MATCH */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('light');
                    setScreen('CASUAL');
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-sky-400/65 bg-gradient-to-r from-sky-600/30 via-slate-900/95 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <img
                    src="/assets/worlds/battle_city.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-105 transition duration-300"
                  />
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-sky-300 via-blue-600 to-slate-950 flex items-center justify-center shrink-0">
                      <YgoDuelBladeIcon className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          CASUAL / FREE MATCH
                        </span>
                        <span className="bg-sky-400/20 border border-sky-300/50 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-sky-200">
                          PRO AI
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        Slobodan duel protiv AI-ja — biraš lika, custom ili kanonski špil, Skill i format (Classic / Speed / Rush).
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-sky-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 3. ONLINE MULTIPLAYER (PvP) */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('medium');
                    handleClose();
                    onGoPvp();
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-emerald-400/65 bg-gradient-to-r from-emerald-600/30 via-slate-900/95 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <img
                    src="/assets/worlds/vrains_nexus.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-105 transition duration-300"
                  />
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-emerald-300 via-teal-600 to-emerald-950 flex items-center justify-center shrink-0">
                      <YgoPvpLinkIcon className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          ONLINE MULTIPLAYER (PvP)
                        </span>
                        <span className="bg-emerald-400/25 border border-emerald-300/50 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-emerald-200">
                          LIVE
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        Quick Match ili Privatna soba sa kodom protiv drugara — sa 90s reconnect zaštitom.
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-emerald-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 4. LOCAL 1v1 (CO-OP / HOTSEAT) */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('light');
                    setScreen('LOCAL_1V1');
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-fuchsia-400/60 bg-gradient-to-r from-fuchsia-600/28 via-slate-900/95 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-fuchsia-300 via-purple-600 to-indigo-950 flex items-center justify-center shrink-0">
                      <YgoHotseatClashIcon className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                        LOCAL 1v1 (HOTSEAT / CO-OP)
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        Igrajte udvoje na istom telefonu ili ekranu — oboje birate lika, Skill i špil!
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-fuchsia-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 5. DUEL ACADEMY (LEARN RETRO+ PUZZLES & SEALED DRAFT) */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('medium');
                    handleClose();
                    onGoAcademy();
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-violet-400/65 bg-gradient-to-r from-violet-600/30 via-slate-900/95 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <img
                    src="/assets/worlds/gx_academy.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-105 transition duration-300"
                  />
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-violet-300 via-indigo-600 to-slate-950 flex items-center justify-center shrink-0">
                      <YgoAcademyCrestIcon className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          DUEL ACADEMY
                        </span>
                        <span className="bg-violet-400/25 border border-violet-300/50 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-violet-200">
                          9 PUZZLE &amp; DRAFT
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        9 interaktivnih 1-Turn Duel Puzzle-ova sa živim Trenerom i strelicama + GOAT &amp; Edison Sealed Draft!
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-violet-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 5e. 2v2 TAG DUEL + DAILY CHALLENGE ROW */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      triggerHaptic('medium');
                      setScreen('TAG');
                    }}
                    className="ygo-mode-plaque-3d overflow-hidden text-left border border-cyan-400/70 bg-gradient-to-r from-cyan-700/35 via-slate-900 to-slate-950 p-3 flex items-center justify-between gap-2.5 cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 ygo-3d-medal bg-gradient-to-br from-cyan-300 via-sky-600 to-indigo-950 flex items-center justify-center shrink-0 text-xl">
                        🤝
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold uppercase text-xs sm:text-sm text-white leading-tight">
                          2v2 TAG DUEL
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug mt-0.5">
                          Ti + AI Partner protiv 2 rivala!
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      triggerHaptic('medium');
                      setScreen('DAILY');
                    }}
                    className="ygo-mode-plaque-3d overflow-hidden text-left border border-emerald-400/70 bg-gradient-to-r from-emerald-700/35 via-slate-900 to-slate-950 p-3 flex items-center justify-between gap-2.5 cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 ygo-3d-medal bg-gradient-to-br from-emerald-300 via-teal-600 to-slate-950 flex items-center justify-center shrink-0 text-xl">
                        ⚡
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold uppercase text-xs sm:text-sm text-white leading-tight flex items-center gap-1">
                          <span>DAILY TWIST</span>
                          {dailyDone && <span className="text-emerald-300 text-[9px]">✓</span>}
                        </div>
                        <p className="text-[10px] text-emerald-200/90 leading-snug mt-0.5 truncate">
                          {todayChallenge.title}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-300 shrink-0" />
                  </button>
                </div>

                {/* 5d. SHADOW RAID BOSS EVENT (25,000 LP!) */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('heavy');
                    setScreen('RAID');
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-fuchsia-400/75 bg-gradient-to-r from-purple-700/35 via-rose-950/50 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-fuchsia-400 via-purple-700 to-slate-950 flex items-center justify-center shrink-0 text-2xl">
                      👁️‍🗨️
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          SHADOW RAID BOSS
                        </span>
                        <span className="bg-fuchsia-500/25 border border-fuchsia-300/60 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-fuchsia-100">
                          {raidCurrentLp.toLocaleString()} / {raidBoss.maxLp.toLocaleString()} LP
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {raidBoss.name} — nanosi kumulativnu štetu kroz faze za Gemove, CP i Royal Finish Tickete!
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-fuchsia-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 5c. ROGUELIKE DUEL TOWER (ENDLESS SURVIVAL + RELICS!) */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('medium');
                    setScreen('TOWER');
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-amber-300/75 bg-gradient-to-r from-orange-600/32 via-amber-900/45 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-amber-300 via-orange-500 to-rose-900 flex items-center justify-center shrink-0 text-2xl">
                      🗼
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          DUEL TOWER (ROGUELIKE)
                        </span>
                        <span className="bg-amber-400/25 border border-amber-300/60 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-amber-200">
                          REKORD: SPRAT {towerBestFloor}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        LP se prenosi iz borbe u borbu! Posle svake pobede biraj 1 od 3 nagrade: Milenijumsku Relikviju, moćnu kartu ili +2500 LP!
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-amber-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 5b. BATTLE CITY 8-PLAYER KNOCKOUT CUP */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerHaptic('medium');
                    setScreen('CUP');
                  }}
                  className="ygo-mode-plaque-3d w-full overflow-hidden text-left border border-rose-400/65 bg-gradient-to-r from-rose-600/30 via-slate-900/95 to-slate-950 p-3.5 flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 ygo-3d-medal bg-gradient-to-br from-amber-300 via-rose-500 to-rose-950 flex items-center justify-center shrink-0">
                      <YgoCupTrophyIcon className="w-8 h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
                          BATTLE CITY KNOCKOUT KUP
                        </span>
                        <span className="inline-flex items-center gap-1 bg-rose-400/25 border border-rose-300/50 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-rose-100">
                          <YgoCupTrophyIcon className="w-3 h-3" />
                          {cupChampionships}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        3 runde na ispadanje (Četvrtfinale → Polufinale → Finale) za +750 Gold, +150 Gems i +80 CP!
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="relative z-10 w-5 h-5 text-rose-300 shrink-0 group-hover:translate-x-0.5 transition" />
                </button>

                {/* 6. CONQUEST PROGRESSION */}
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    handleClose();
                    onGoStory('CONQUEST');
                  }}
                  className="ygo-mode-plaque-3d w-full text-left border border-indigo-400/45 bg-gradient-to-r from-indigo-950/90 via-slate-900/95 to-slate-950 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 ygo-3d-medal bg-gradient-to-br from-indigo-300 via-indigo-600 to-slate-950 flex items-center justify-center shrink-0">
                      <YgoConquestFlagIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-display font-bold uppercase tracking-wider text-xs text-indigo-200">
                        CONQUEST KAMPANJA (Tvoj Sopstveni Špil)
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Osvajaj sva poglavlja sa sopstvenim špilom za Gold, Gems i XP!
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-indigo-300 shrink-0" />
                </button>
              </div>
            )}

            {/* ========================================
                SCREEN 4: BATTLE CITY 8-PLAYER KNOCKOUT CUP
               ======================================== */}
            {screen === 'CUP' && (
              <div className="p-4 space-y-4">
                {!cup ? (
                  <div className="space-y-4">
                    <div className="md-panel-gold p-4 text-center space-y-2">
                      <YgoCupTrophyIcon className="w-12 h-12 mx-auto" />
                      <div className="text-base font-display font-bold uppercase tracking-wider text-white">
                        Battle City Kup (3 Runde na ispadanje)
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Izaberi format i započni žreb za 8-igrača Knockout Kup! Osvoji 3 uzastopne pobede za <strong>+750 Gold, +150 Gems &amp; +80 CP</strong>!
                      </p>
                      <div className="text-[11px] font-hud font-black text-amber-300">
                        Osvojeni Kupovi: {cupChampionships}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['CLASSIC_DM', 'SPEED_DUEL', 'RUSH_DUEL'] as FormatId[]).map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            setFormatId(id);
                          }}
                          className={`border p-2.5 text-xs font-hud font-bold cursor-pointer ${
                            formatId === id
                              ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                              : 'border-white/10 bg-slate-950/70 text-slate-400'
                          }`}
                        >
                          {FORMAT_CONFIGS[id].name} ({FORMAT_CONFIGS[id].startingLP} LP)
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        triggerHaptic('heavy');
                        startNewCup(p1CharId, formatId);
                      }}
                      className="ygo-btn-gold ygo-mode-plaque-3d w-full py-3.5 text-sm font-hud font-black text-slate-950 shadow-xl cursor-pointer"
                    >
                      IZVUCI ŽREB &amp; POKRENI KUP!
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-hud font-black uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                        {cup.completed && <YgoCupTrophyIcon className="w-4 h-4" />}
                        {FORMAT_CONFIGS[cup.formatId].name} ·{' '}
                        {cup.completed
                          ? 'ŠAMPION KUPA!'
                          : cup.eliminated
                            ? 'ELIMINISAN'
                            : `RUNDA ${cup.roundIndex + 1}/3`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          resetCup();
                        }}
                        className="ygo-btn-metal border border-white/15 px-2.5 py-1 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Novi žreb
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['Četvrtfinale', 'Polufinale', 'Finale'] as const).map(
                        (rLabel, idx) => {
                          const oppChar = getCharacter(cup.opponents[idx]);
                          const done = idx < cup.roundIndex;
                          const active =
                            idx === cup.roundIndex &&
                            !cup.completed &&
                            !cup.eliminated;
                          return (
                            <div
                              key={rLabel}
                              className={`border p-2.5 flex flex-col items-center text-center gap-1.5 ${
                                done
                                  ? 'border-emerald-400/50 bg-emerald-950/35'
                                  : active
                                    ? 'border-amber-400 bg-amber-400/15 shadow-lg'
                                    : 'border-white/10 bg-slate-950/60 opacity-55'
                              }`}
                            >
                              <span className="text-[9px] font-hud font-black uppercase text-slate-300">
                                {rLabel}
                              </span>
                              <img
                                src={oppChar.portraitUrl}
                                alt={oppChar.name}
                                className="w-11 h-11 rounded-full object-cover object-top border-2"
                                style={{ borderColor: oppChar.accentColor }}
                              />
                              <span className="text-[10px] font-display font-bold text-white truncate w-full">
                                {oppChar.name.split(' ')[0]}
                              </span>
                              <span className="text-[9px] font-bold text-amber-300">
                                {done
                                  ? 'Pobeđen'
                                  : active
                                    ? 'Sledeći!'
                                    : 'Čeka'}
                              </span>
                            </div>
                          );
                        },
                      )}
                    </div>

                    {cup.completed || cup.eliminated ? (
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          resetCup();
                        }}
                        className="ygo-btn-gold w-full py-3 text-sm font-hud font-black text-slate-950 cursor-pointer"
                      >
                        {cup.completed
                          ? 'ZAPOČNI NOVI BATTLE CITY KUP'
                          : 'POKUŠAJ PONOVO (NOVI ŽREB)'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const oppId = cup.opponents[cup.roundIndex];
                          const p1Custom =
                            validDecksForFormat.find((d) => d.id === p1DeckId) ??
                            null;
                          playSfx('ace_summon');
                          triggerHaptic('heavy');
                          startDuel({
                            formatId: cup.formatId,
                            mode: 'VS_AI',
                            aiDifficulty: cup.roundIndex >= 1 ? 'PRO' : 'NORMAL',
                            p1CharacterId: cup.playerCharacterId,
                            p2CharacterId: oppId,
                            customDeck: p1Custom,
                            cupMatch: true,
                          });
                          handleClose();
                        }}
                        className="ygo-btn-gold ygo-mode-plaque-3d w-full py-3.5 text-sm font-hud font-black text-slate-950 flex items-center justify-center gap-2 shadow-xl cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-slate-950" />
                        IGRAJ RUNDU {cup.roundIndex + 1} VS{' '}
                        {getCharacter(cup.opponents[cup.roundIndex]).name.split(' ')[0].toUpperCase()}!
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ========================================
                SCREEN 2 & 3: CASUAL MATCH OR LOCAL 1v1
               ======================================== */}
            {(screen === 'CASUAL' || screen === 'LOCAL_1V1') && (
              <div className="p-4 space-y-4">
                {/* Format Selector (Classic 8000 / Speed 4000 / Rush ∞) */}
                <div className="grid grid-cols-3 gap-2">
                  {(['CLASSIC_DM', 'SPEED_DUEL', 'RUSH_DUEL'] as FormatId[]).map((id) => {
                    const cfg = FORMAT_CONFIGS[id];
                    const active = formatId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setFormatId(id);
                          setP1DeckId('');
                          setP2DeckId('');
                        }}
                        className={`border p-2.5 text-left transition cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-400/18 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                            : 'border-white/10 bg-slate-950/75 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-hud font-bold text-white">
                          <span>
                            {id === 'CLASSIC_DM'
                              ? 'CLASSIC'
                              : id === 'SPEED_DUEL'
                                ? 'SPEED'
                                : 'RUSH ∞'}
                          </span>
                          <span className="font-hud text-amber-300 text-[10px]">
                            {cfg.startingLP}
                          </span>
                        </div>
                        <div className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">
                          {id === 'CLASSIC_DM'
                            ? '5+5 · Main 2'
                            : id === 'SPEED_DUEL'
                              ? '3+3 · Brzi duel'
                              : '∞ Summon · Draw 5'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* PLAYER 1 LOADOUT */}
                <div className="rounded-2xl border border-amber-400/30 bg-slate-950/70 p-3.5 space-y-2.5">
                  <div className="text-[11px] font-hud font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <YgoDuelBladeIcon className="w-4 h-4" />
                    {screen === 'CASUAL' ? 'Tvoj Duelista & Špil' : 'Igrač 1 (P1)'}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {CHARACTER_LIST.map((ch) => {
                      const unlocked =
                        screen === 'LOCAL_1V1' ||
                        unlockedCharacters.includes(ch.id);
                      const picked = p1CharId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            playSfx('click');
                            setP1CharId(ch.id);
                            setP1SkillId(ch.skills[0].id);
                          }}
                          className={`relative rounded-xl border p-1 flex flex-col items-center gap-0.5 transition ${
                            !unlocked
                              ? 'border-white/5 opacity-35 cursor-not-allowed'
                              : picked
                                ? 'border-amber-400 bg-amber-400/15 cursor-pointer'
                                : 'border-white/10 bg-slate-900/70 cursor-pointer'
                          }`}
                        >
                          <img
                            src={ch.portraitUrl}
                            alt={ch.name}
                            className="w-8 h-8 rounded-full object-cover border"
                            style={{ borderColor: ch.accentColor }}
                          />
                          {!unlocked && (
                            <Lock className="w-3 h-3 text-slate-300 absolute top-1 right-1" />
                          )}
                          <span className="text-[8px] font-bold text-white truncate w-full text-center">
                            {ch.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={p1SkillId}
                      onChange={(e) => setP1SkillId(e.target.value as SkillId)}
                      className="rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs font-bold text-amber-200"
                    >
                      {p1Char.skills.map((sk) => {
                        const locked =
                          screen === 'CASUAL' && p1Level < sk.unlockLevel;
                        return (
                          <option key={sk.id} value={sk.id} disabled={locked}>
                            ★ {sk.name} {locked ? `(Lv.${sk.unlockLevel})` : ''}
                          </option>
                        );
                      })}
                    </select>

                    <select
                      value={p1DeckId}
                      onChange={(e) => setP1DeckId(e.target.value)}
                      className="rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs font-bold text-slate-100"
                    >
                      <option value="">
                        Kanonski špil ({p1Char.name.split(' ')[0]})
                      </option>
                      {validDecksForFormat.map((d) => (
                        <option key={d.id} value={d.id}>
                          ★ {d.name} ({d.mainDeck.length}+{d.extraDeck.length})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* PLAYER 2 / AI OPPONENT LOADOUT */}
                <div className="rounded-2xl border border-sky-400/30 bg-slate-950/70 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <MillenniumEyeIcon className="w-3.5 h-3.5" />
                      {screen === 'CASUAL' ? 'Protivnik (AI)' : 'Igrač 2 (P2)'}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleRandomOpponent}
                        className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Dices className="w-3 h-3 text-amber-300" />
                        Random
                      </button>
                      {screen === 'CASUAL' && (
                        <div className="inline-flex rounded-lg bg-slate-900 border border-white/10 p-0.5">
                          {(['NORMAL', 'PRO', 'LEGEND'] as AiDifficulty[]).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setAiDifficulty(d)}
                              className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                                aiDifficulty === d
                                  ? d === 'LEGEND'
                                    ? 'bg-gradient-to-r from-amber-300 to-rose-400 text-slate-950'
                                    : 'bg-sky-400 text-slate-950'
                                  : 'text-slate-400'
                              }`}
                            >
                              {d === 'LEGEND' ? '👑 LEGEND' : d}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {CHARACTER_LIST.map((ch) => {
                      const picked = p2CharId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            setP2CharId(ch.id);
                            setP2SkillId(ch.skills[0].id);
                          }}
                          className={`rounded-xl border p-1 flex flex-col items-center gap-0.5 transition cursor-pointer ${
                            picked
                              ? 'border-sky-400 bg-sky-400/15'
                              : 'border-white/10 bg-slate-900/70'
                          }`}
                        >
                          <img
                            src={ch.portraitUrl}
                            alt={ch.name}
                            className="w-8 h-8 rounded-full object-cover border"
                            style={{ borderColor: ch.accentColor }}
                          />
                          <span className="text-[8px] font-bold text-white truncate w-full text-center">
                            {ch.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {screen === 'LOCAL_1V1' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={p2SkillId}
                        onChange={(e) => setP2SkillId(e.target.value as SkillId)}
                        className="rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs font-bold text-sky-200"
                      >
                        {p2Char.skills.map((sk) => (
                          <option key={sk.id} value={sk.id}>
                            ★ {sk.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={p2DeckId}
                        onChange={(e) => setP2DeckId(e.target.value)}
                        className="rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-xs font-bold text-slate-100"
                      >
                        <option value="">
                          Kanonski špil ({p2Char.name.split(' ')[0]})
                        </option>
                        {validDecksForFormat.map((d) => (
                          <option key={d.id} value={d.id}>
                            ★ {d.name} ({d.mainDeck.length}+{d.extraDeck.length})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* 3D ANIME ARENA LOCATION PICKER */}
                <div className="rounded-2xl border border-amber-400/25 bg-slate-950/75 p-3 space-y-2">
                  <div className="text-[10.5px] font-hud font-bold uppercase tracking-wider text-amber-300">
                    🗺️ 3D Lokacija Duela (Grad, Dvorac, Šuma, Cepelin...)
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {Object.values(ARENA_LOCATIONS).map((loc) => {
                      const active = arenaLoc === loc.id;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            setArenaLoc(loc.id);
                          }}
                          className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                              : 'border-white/10 bg-slate-900/80 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <span>{loc.emoji}</span>
                          <span>{loc.name.split(' (')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Launch Match CTA (Sticky Bottom — Zero Scroll!) */}
                <div className="sticky bottom-0 z-20 -mx-4 px-4 py-2.5 bg-slate-950/95 backdrop-blur-md border-t border-amber-400/30">
                  <button
                    type="button"
                    onClick={() => launchMatch(screen === 'LOCAL_1V1')}
                    className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 hover:brightness-110 active:scale-[0.98] py-3.5 px-5 font-black text-slate-950 text-sm shadow-[0_0_26px_rgba(251,191,36,0.45)] flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    {screen === 'CASUAL'
                      ? `DUEL: ${p1Char.name.split(' ')[0]} vs ${p2Char.name.split(' ')[0]}!`
                      : `POKRENI 1v1: ${p1Char.name.split(' ')[0]} vs ${p2Char.name.split(' ')[0]}!`}
                  </button>
                </div>
              </div>
            )}

            {/* ========================================
                SCREEN: ROGUELIKE DUEL TOWER
               ======================================== */}
            {screen === 'TOWER' && (
              <div className="p-4 space-y-4">
                {!towerRun || !towerRun.active ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-950/50 via-slate-900 to-slate-950 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-hud font-black uppercase text-amber-300">
                          🗼 BESKONAČNA KULA DUELISTA
                        </span>
                        <span className="rounded-full bg-amber-400/20 border border-amber-300/50 px-2.5 py-0.5 text-[10px] font-hud font-bold text-amber-200">
                          REKORD: SPRAT {towerBestFloor}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Penji se sprat po sprat! Tvoj preostali LP se prenosi u sledeću borbu, svaki 3. sprat je BOSS sa dodatnim LP i velikim nagradama, a posle svake pobede biraš <strong>Milenijumsku Relikviju</strong>, legendarnu kartu ili isceljenje!
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['SPEED_DUEL', 'CLASSIC_DM', 'RUSH_DUEL'] as FormatId[]).map(
                        (fid) => (
                          <button
                            key={fid}
                            type="button"
                            onClick={() => {
                              playSfx('click');
                              setFormatId(fid);
                            }}
                            className={`rounded-xl border px-2.5 py-2 text-[11px] font-hud font-bold cursor-pointer ${
                              formatId === fid
                                ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                                : 'border-white/10 bg-slate-900 text-slate-400'
                            }`}
                          >
                            {FORMAT_CONFIGS[fid].name}
                          </button>
                        ),
                      )}
                    </div>

                    <div className="sticky bottom-0 z-20 -mx-4 px-4 py-2.5 bg-slate-950/95 backdrop-blur-md border-t border-amber-400/30">
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('ace_summon');
                          triggerHaptic('heavy');
                          const custom = validDecksForFormat.find(
                            (d) => d.id === p1DeckId,
                          );
                          startTowerRun(
                            p1CharId,
                            formatId,
                            custom?.mainDeck,
                            custom?.extraDeck,
                          );
                        }}
                        className="w-full ygo-btn-gold py-3.5 text-sm font-hud font-black text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-slate-950" />
                        ZAPOČNI USPON ({p1Char.name.split(' ')[0]})
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Active Run HUD */}
                    <div className="rounded-2xl border border-amber-400/50 bg-slate-900/90 p-3.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-hud uppercase text-amber-300">
                          SPRAT {towerRun.floor}{' '}
                          {towerRun.floor % 3 === 0 ? '· 👑 BOSS SPRAT' : ''}
                        </div>
                        <div className="text-base font-black text-white">
                          {getCharacter(towerRun.characterId).name} ·{' '}
                          <span className="text-emerald-300 font-hud">
                            {towerRun.currentLp} LP
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Špil: {towerRun.deck.length} karata · Relikvije: {towerRun.relics.length}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          abandonTowerRun();
                        }}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold text-rose-300 cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Resetuj
                      </button>
                    </div>

                    {/* Equipped Relics */}
                    {towerRun.relics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {towerRun.relics.map((rid) => {
                          const r = TOWER_RELICS.find((x) => x.id === rid);
                          if (!r) return null;
                          return (
                            <span
                              key={rid}
                              title={r.description}
                              className="rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-100"
                            >
                              {r.iconLabel} {r.name}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Post-Floor Reward Pick OR Next Floor Duel CTA */}
                    {towerRun.status === 'REWARD_PICK' && towerRun.pendingRewards ? (
                      <div className="space-y-2.5">
                        <div className="text-xs font-hud font-black uppercase text-emerald-300 text-center">
                          🏆 SPRAT {towerRun.floor} OSVOJEN! IZABERI 1 NAGRADU ZA SPRAT {towerRun.floor + 1}:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {towerRun.pendingRewards.map((rw, idx) => {
                            if (rw.kind === 'RELIC') {
                              const rel = TOWER_RELICS.find((x) => x.id === rw.relicId);
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    playSfx('victory');
                                    pickTowerReward(idx);
                                  }}
                                  className="rounded-2xl border border-amber-400/65 bg-amber-950/35 hover:bg-amber-900/45 p-3 text-left space-y-1.5 cursor-pointer transition"
                                >
                                  <div className="text-2xl">{rel?.iconLabel ?? '🔮'}</div>
                                  <div className="text-xs font-black text-amber-200">
                                    {rel?.name}
                                  </div>
                                  <p className="text-[10px] text-slate-300 leading-snug">
                                    {rel?.description}
                                  </p>
                                </button>
                              );
                            }
                            if (rw.kind === 'CARD') {
                              const cDef = getCardDefinition(rw.cardId);
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    playSfx('ace_summon');
                                    pickTowerReward(idx);
                                  }}
                                  className="rounded-2xl border border-sky-400/65 bg-sky-950/35 hover:bg-sky-900/45 p-3 flex flex-col items-center text-center gap-1.5 cursor-pointer transition"
                                >
                                  <YugiohCard cardId={rw.cardId} size="sm" enableHoldZoom={false} />
                                  <div className="text-[11px] font-black text-sky-200 leading-tight">
                                    + {cDef.name}
                                  </div>
                                </button>
                              );
                            }
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  playSfx('heal');
                                  pickTowerReward(idx);
                                }}
                                className="rounded-2xl border border-emerald-400/65 bg-emerald-950/35 hover:bg-emerald-900/45 p-3 text-left space-y-1.5 cursor-pointer transition"
                              >
                                <div className="text-2xl">💚</div>
                                <div className="text-xs font-black text-emerald-200">
                                  +{rw.amount} LP Oporavak
                                </div>
                                <p className="text-[10px] text-slate-300 leading-snug">
                                  Obnavlja tvoje životne poene pred sledećeg protivnika!
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      (() => {
                        const oppInfo = getTowerOpponentForFloor(
                          towerRun.floor,
                          towerRun.characterId,
                        );
                        const oppChar = getCharacter(oppInfo.characterId);
                        const baseOppLp =
                          towerRun.formatId === 'CLASSIC_DM' ? 8000 : 4000;
                        const oppLp = baseOppLp + oppInfo.bonusLp;
                        return (
                          <div className="space-y-3">
                            <div className="rounded-2xl border border-rose-400/45 bg-rose-950/25 p-3.5 flex items-center gap-3">
                              <img
                                src={oppChar.portraitUrl}
                                alt={oppChar.name}
                                className="w-14 h-14 rounded-xl object-cover object-top border-2 border-rose-400"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-[10px] font-hud uppercase text-rose-300">
                                  {oppInfo.isBoss ? '👑 BOSS PROTIVNIK' : 'ČUVAR SPRATA'}
                                </div>
                                <div className="text-sm font-black text-white">
                                  {oppChar.name} ({oppLp} LP)
                                </div>
                                <div className="text-[11px] text-slate-300">
                                  Težina: {oppInfo.aiDifficulty} AI
                                </div>
                              </div>
                            </div>

                            <div className="sticky bottom-0 z-20 -mx-4 px-4 py-2.5 bg-slate-950/95 backdrop-blur-md border-t border-rose-400/30">
                              <button
                                type="button"
                                onClick={() => {
                                  playSfx('ace_summon');
                                  triggerHaptic('heavy');
                                  const ch = getCharacter(towerRun.characterId);
                                  startDuel({
                                    formatId: towerRun.formatId,
                                    mode: 'VS_AI',
                                    aiDifficulty: oppInfo.aiDifficulty,
                                    p1CharacterId: towerRun.characterId,
                                    p2CharacterId: oppInfo.characterId,
                                    customDeck: {
                                      id: 'tower_deck',
                                      name: `Tower F${towerRun.floor}`,
                                      formatId: towerRun.formatId,
                                      character:
                                        towerRun.characterId === 'kaiba' ? 'KAIBA' : 'YUGI',
                                      characterId: ch.id,
                                      mainDeck: towerRun.deck,
                                      extraDeck: towerRun.extraDeck,
                                      updatedAt: Date.now(),
                                    },
                                    towerMatch: true,
                                    p1StartingLP: towerRun.currentLp,
                                    p2StartingLP: oppLp,
                                    p1Relics: towerRun.relics,
                                  });
                                  handleClose();
                                }}
                                className="w-full ygo-btn-crimson py-3.5 text-sm font-hud font-black text-white flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <Play className="w-4 h-4 fill-white" />
                                BORBA ZA SPRAT {towerRun.floor}!
                              </button>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}
              </div>
            )}
            {/* ========================================
                SCREEN: SHADOW RAID BOSS (25,000 LP!)
               ======================================== */}
            {screen === 'RAID' && (
              <div className="p-4 space-y-4">
                <div className="relative overflow-hidden rounded-2xl border border-fuchsia-400/60 bg-slate-950 p-4 space-y-3">
                  <img
                    src={raidBoss.bannerImage}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20"
                  />
                  <div className="relative z-10 flex items-center gap-3.5">
                    <YugiohCard cardId={raidBoss.aceCardId} size="sm" finish="ROYAL" enableHoldZoom={false} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[10px] font-hud font-black uppercase text-fuchsia-300">
                        {raidBoss.subtitle} · POKUŠAJA: {raidAttempts} · POBEDA: {raidBossesDefeated}
                      </div>
                      <h4 className="font-display font-black text-base sm:text-lg text-white leading-tight">
                        {raidBoss.name}
                      </h4>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {raidBoss.description}
                      </p>
                    </div>
                  </div>

                  {/* Boss HP Bar */}
                  <div className="relative z-10 space-y-1">
                    <div className="flex items-center justify-between text-xs font-hud">
                      <span className="text-rose-300 font-black">BOSS LP</span>
                      <span className="text-white font-black">
                        {raidCurrentLp.toLocaleString()} / {raidBoss.maxLp.toLocaleString()} (
                        {Math.round((raidCurrentLp / raidBoss.maxLp) * 100)}%)
                      </span>
                    </div>
                    <div className="h-3.5 rounded-full bg-slate-900 overflow-hidden border border-rose-400/40">
                      <div
                        className="h-full bg-gradient-to-r from-rose-600 via-fuchsia-500 to-amber-400 transition-all duration-500"
                        style={{
                          width: `${Math.max(0, Math.min(100, (raidCurrentLp / raidBoss.maxLp) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Phase Milestone Rewards */}
                <div className="grid grid-cols-2 gap-2">
                  {RAID_MILESTONES.map((m) => {
                    const key = `${raidBoss.id}_${raidBossIndex}_${m.pctLeft}`;
                    const claimed = raidClaimed.includes(key);
                    const pctNow = (raidCurrentLp / raidBoss.maxLp) * 100;
                    const ready = pctNow <= m.pctLeft && !claimed;
                    return (
                      <button
                        key={m.pctLeft}
                        type="button"
                        disabled={!ready}
                        onClick={() => {
                          const got = claimRaidMilestone(m.pctLeft);
                          if (got) {
                            addRewardCurrency(got.gold, got.gems, got.cp);
                            if (got.royalTickets) addRoyalTickets(got.royalTickets);
                            playSfx(got.royalTickets ? 'royal_pull' : 'victory');
                            triggerHaptic('success');
                          }
                        }}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          claimed
                            ? 'border-emerald-400/40 bg-emerald-950/30 text-emerald-200'
                            : ready
                              ? 'border-amber-300 bg-gradient-to-r from-amber-400/25 to-fuchsia-500/25 text-white animate-pulse cursor-pointer'
                              : 'border-white/10 bg-slate-900/70 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] font-hud font-black uppercase">
                          {claimed ? '✓ PREUZETO' : m.label}
                        </div>
                        <div className="text-[11px] font-bold text-amber-200 mt-0.5">
                          +{m.gold}G · +{m.gems}💎 · +{m.cp} CP
                          {m.royalTickets ? ` · 🌈 +${m.royalTickets} Royal` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="sticky bottom-0 z-20 -mx-4 px-4 py-2.5 bg-slate-950/95 backdrop-blur-md border-t border-fuchsia-400/35">
                  {raidCurrentLp <= 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        advanceToNextBoss();
                      }}
                      className="w-full ygo-btn-gold py-3.5 text-sm font-hud font-black text-slate-950 cursor-pointer"
                    >
                      PRIZOVI SLEDEĆEG SHADOW RAID BOSS-A!
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        triggerHaptic('heavy');
                        const custom = validDecksForFormat.find(
                          (d) => d.id === p1DeckId,
                        );
                        startDuel({
                          formatId: 'CLASSIC_DM',
                          mode: 'VS_AI',
                          aiDifficulty: 'LEGEND',
                          p1CharacterId: p1CharId,
                          p1SkillId,
                          p2CharacterId: raidBoss.characterId,
                          customDeck: custom ?? null,
                          raidMatch: true,
                          p2StartingLP: raidCurrentLp,
                        });
                        handleClose();
                      }}
                      className="w-full ygo-btn-crimson py-3.5 text-sm font-hud font-black text-white flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      NAPADNI BOSS-A ({raidCurrentLp.toLocaleString()} LP · 👑 LEGEND)
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ========================================
                SCREEN: 2v2 TAG DUEL (TAG FORCE!)
               ======================================== */}
            {screen === 'TAG' && (
              <div className="p-4 space-y-3.5">
                <div className="rounded-2xl border border-cyan-400/45 bg-cyan-950/25 p-3.5 space-y-1">
                  <div className="text-xs font-hud font-black text-cyan-300 uppercase">
                    🤝 2v2 TAG FORCE PRAVILA
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    Ti i tvoj AI Partner delite <strong>8000 LP</strong> i tablu! Na tvom potezu igraš TI, a na sledećem potezu tvog tima uskače <strong>AI Partner</strong> i nastavlja vaš kombo!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-emerald-400/35 bg-slate-900/80 p-3 space-y-1.5">
                    <div className="text-[10px] font-hud font-bold text-emerald-300 uppercase">
                      TVOJ PARTNER (TIM 1)
                    </div>
                    <select
                      value={tagPartnerId}
                      onChange={(e) => setTagPartnerId(e.target.value as CharacterId)}
                      className="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs font-bold text-white"
                    >
                      {CHARACTER_LIST.filter((c) => c.id !== p1CharId).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.era})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-xl border border-rose-400/35 bg-slate-900/80 p-3 space-y-1.5">
                    <div className="text-[10px] font-hud font-bold text-rose-300 uppercase">
                      RIVALSKI TIM (TIM 2)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={p2CharId}
                        onChange={(e) => setP2CharId(e.target.value as CharacterId)}
                        className="rounded-lg border border-white/15 bg-slate-950 px-2 py-2 text-[11px] font-bold text-white"
                      >
                        {CHARACTER_LIST.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name.split(' ')[0]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={tagOpp2Id}
                        onChange={(e) => setTagOpp2Id(e.target.value as CharacterId)}
                        className="rounded-lg border border-white/15 bg-slate-950 px-2 py-2 text-[11px] font-bold text-white"
                      >
                        {CHARACTER_LIST.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name.split(' ')[0]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="sticky bottom-0 z-20 -mx-4 px-4 py-2.5 bg-slate-950/95 backdrop-blur-md border-t border-cyan-400/35">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ace_summon');
                      triggerHaptic('heavy');
                      startDuel({
                        formatId: 'CLASSIC_DM',
                        mode: 'VS_AI',
                        aiDifficulty: 'PRO',
                        p1CharacterId: p1CharId,
                        p1SkillId,
                        p2CharacterId: p2CharId,
                        tagDuel: {
                          p1PartnerId: tagPartnerId,
                          p2PartnerId: tagOpp2Id,
                        },
                      });
                      handleClose();
                    }}
                    className="w-full ygo-btn-cyan py-3.5 text-sm font-hud font-black text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    POKRENI 2v2 TAG DUEL!
                  </button>
                </div>
              </div>
            )}

            {/* ========================================
                SCREEN: DAILY RULE TWIST CHALLENGE
               ======================================== */}
            {screen === 'DAILY' && (
              <div className="p-4 space-y-4">
                <div className="rounded-2xl border border-emerald-400/55 bg-gradient-to-br from-emerald-950/55 via-slate-900 to-slate-950 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-hud font-black uppercase text-emerald-300">
                      ⚡ DANAŠNJI IZAZOV · {todayChallenge.dateKey}
                    </span>
                    <span className="rounded-full bg-amber-400/20 border border-amber-300/50 px-2 py-0.5 text-[10px] font-hud font-bold text-amber-200">
                      🔥 SERIJA: {dailyStreak}
                    </span>
                  </div>
                  <h4 className="font-display font-black text-lg text-white">
                    {todayChallenge.title}
                  </h4>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {todayChallenge.subtitle}
                  </p>
                  <div className="text-xs font-hud font-bold text-amber-300 pt-1">
                    NAGRADA: +{todayChallenge.rewardGold}G · +{todayChallenge.rewardGems}💎 · +{todayChallenge.rewardCp} CP
                    {dailyDone ? ' (✓ OSVOJENO DANAS)' : ''}
                  </div>
                </div>

                <div className="sticky bottom-0 z-20 -mx-4 px-4 py-2.5 bg-slate-950/95 backdrop-blur-md border-t border-emerald-400/35">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ace_summon');
                      triggerHaptic('heavy');
                      const custom = validDecksForFormat.find(
                        (d) => d.id === p1DeckId,
                      );
                      startDuel({
                        formatId: 'CLASSIC_DM',
                        mode: 'VS_AI',
                        aiDifficulty: 'PRO',
                        p1CharacterId: p1CharId,
                        p1SkillId,
                        p2CharacterId: todayChallenge.opponentId,
                        customDeck: custom ?? null,
                        ruleTwist: todayChallenge.twist,
                        dailyChallengeMatch: true,
                      });
                      handleClose();
                    }}
                    className="w-full ygo-btn-gold py-3.5 text-sm font-hud font-black text-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    POKRENI DNEVNI IZAZOV!
                  </button>
                </div>
              </div>
            )}

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
