import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CHARACTER_LIST,
  FORMAT_CONFIGS,
  getCharacter,
  validateDeck,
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
import { useDeckStore } from '../stores/deckStore';
import { useDuelStore } from '../stores/duelStore';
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

type HubScreen = 'GATE' | 'CASUAL' | 'LOCAL_1V1' | 'CUP';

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
                          : 'LOCAL 1v1 (CO-OP / HOTSEAT)'}
                  </h3>
                  <p className="text-[10px] text-amber-300/85 mt-0.5">
                    {screen === 'GATE'
                      ? 'Duel Gate · Izaberi kako želiš da igraš'
                      : screen === 'CASUAL'
                        ? 'Izaberi lika, špil, Skill i AI protivnika'
                        : screen === 'CUP'
                          ? '8-igrača kup · 3 pobede za Šampionski trofej!'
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
                          {(['NORMAL', 'PRO'] as AiDifficulty[]).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setAiDifficulty(d)}
                              className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                                aiDifficulty === d
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'text-slate-400'
                              }`}
                            >
                              {d}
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

                {/* Launch Match CTA */}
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
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
