import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CHARACTER_LIST,
  getCardDefinition,
  getCharacter,
  type CharacterId,
} from '@yugioh/shared';
import {
  Award,
  Box,
  GraduationCap,
  Info,
  Lock,
  Palette,
  Play,
  Radio,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { ThreeArenaCanvas } from './ThreeArenaCanvas';
import { ThreeSummonHologram } from './ThreeSummonHologram';
import {
  CARD_SLEEVES,
  CardBackArtwork,
  DUEL_MAT_THEMES,
  MillenniumPuzzleIcon,
  type CardSleeveId,
  type DuelMatThemeId,
} from './YgoIcons';

interface HomeArenaStageProps {
  activeCharId: CharacterId;
  claimableMissions: number;
  onSelectCharacter: (id: CharacterId) => void;
  onOpenProfile: (id: CharacterId) => void;
  onOpenDuelHub: () => void;
  onOpenStory: () => void;
  onOpenPvp: () => void;
  onOpenMissions: () => void;
  onOpenAcademy: () => void;
}

export function HomeArenaStage({
  activeCharId,
  claimableMissions,
  onSelectCharacter,
  onOpenProfile,
  onOpenDuelHub,
  onOpenStory,
  onOpenPvp,
  onOpenMissions,
  onOpenAcademy,
}: HomeArenaStageProps) {
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);

  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const setDuelMatTheme = useSettingsStore((s) => s.setDuelMatTheme);
  const setCardSleeve = useSettingsStore((s) => s.setCardSleeve);
  const setDefaultFormat = useSettingsStore((s) => s.setDefaultFormat);

  const [themeOpen, setThemeOpen] = useState(false);
  const [previewSummon, setPreviewSummon] = useState(false);
  const [quoteVisible, setQuoteVisible] = useState(false);

  const activeChar = getCharacter(activeCharId);
  const lvInfo = getCharacterLevel(characterXp[activeCharId] ?? 0);
  const aceDef = getCardDefinition(activeChar.aceCardId);
  const activeMat =
    DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;

  const triggerCharacterQuote = () => {
    playSfx('click');
    triggerHaptic('light');
    setQuoteVisible(true);
    window.setTimeout(() => setQuoteVisible(false), 3200);
  };

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col justify-between bg-[#020614]">
      {/* ========================================================
          ATMOSPHERIC PLAYMAT BACKDROP + STEADY 3D ACE STAGE
         ======================================================== */}
      <img
        src={activeMat.matImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.16] scale-105 blur-[1px]"
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 34%, ${activeChar.accentColor}36 0%, rgba(5,10,26,0.72) 56%, rgba(2,6,20,0.96) 100%)`,
        }}
      >
        <ThreeArenaCanvas
          aceCardId={activeChar.aceCardId}
          accentColor={activeChar.accentColor}
        />
      </div>

      {/* Top & bottom cinematic readability vignette */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#020614]/88 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-[#020614] via-[#020614]/92 to-transparent" />

      {/* ========================================================
          MASTER DUEL COMPACT TOP UTILITY STRIP (Chamfered Metal)
         ======================================================== */}
      <div className="relative z-10 px-3 pt-2 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onOpenMissions();
            }}
            className="ygo-btn-metal border border-emerald-400/50 px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-emerald-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-emerald-300" />
            Misije
            {claimableMissions > 0 && (
              <span className="rounded-sm bg-rose-500 px-1 text-[9px] font-hud font-black text-white animate-pulse">
                {claimableMissions}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('ace_summon');
              triggerHaptic('medium');
              setPreviewSummon(true);
            }}
            className="ygo-btn-metal border border-amber-400/50 px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-amber-200 inline-flex items-center gap-1 cursor-pointer"
            title="Testiraj 3D Hologram Summon animaciju"
          >
            <Box className="w-3.5 h-3.5 text-amber-300" />
            3D Summon
          </button>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setDefaultFormat(
                defaultFormat === 'CLASSIC_DM'
                  ? 'SPEED_DUEL'
                  : defaultFormat === 'SPEED_DUEL'
                    ? 'RUSH_DUEL'
                    : 'CLASSIC_DM',
              );
            }}
            className={`ygo-btn-metal border px-2.5 py-1 text-[10px] font-hud font-bold cursor-pointer ${
              defaultFormat === 'RUSH_DUEL'
                ? 'border-amber-300 text-amber-300'
                : 'border-sky-400/50 text-sky-200'
            }`}
          >
            {defaultFormat === 'CLASSIC_DM'
              ? '8000 LP'
              : defaultFormat === 'SPEED_DUEL'
                ? '4000 LP'
                : 'RUSH ∞'}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setThemeOpen((v) => !v);
            }}
            className={`ygo-btn-metal border px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition ${
              themeOpen
                ? 'border-amber-300 text-amber-200'
                : 'border-white/25 text-slate-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-amber-300" />
            Podloga
          </button>
        </div>
      </div>

      {/* Expandable Playmat & Sleeve Drawer */}
      <AnimatePresence>
        {themeOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="relative z-20 mx-3 mt-2 md-panel-gold p-3 space-y-2.5 shadow-2xl"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(Object.keys(DUEL_MAT_THEMES) as DuelMatThemeId[]).map((tid) => {
                const t = DUEL_MAT_THEMES[tid];
                const active = duelMatTheme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setDuelMatTheme(tid);
                    }}
                    className={`border p-1.5 flex items-center gap-2 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20'
                        : 'border-white/10 bg-slate-950/80'
                    }`}
                  >
                    <img
                      src={t.matImage}
                      alt={t.name}
                      className="w-8 h-8 border border-white/25 object-cover shrink-0"
                    />
                    <span className="text-[11px] font-display font-bold text-white truncate">
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {(Object.keys(CARD_SLEEVES) as CardSleeveId[]).map((sid) => {
                const active = cardSleeve === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setCardSleeve(sid);
                    }}
                    className={`border p-1 shrink-0 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 scale-105'
                        : 'border-white/10 bg-slate-950/70 opacity-75'
                    }`}
                  >
                    <div className="w-8 h-11 overflow-hidden">
                      <CardBackArtwork sleeve={sid} />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Spacer + Interactive Duel Links Speech Quote Bubble */}
      <div className="pointer-events-none relative z-10 flex-1 flex items-end justify-center pb-2 px-4">
        <AnimatePresence>
          {quoteVisible && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              className="md-panel-cyan px-3.5 py-2 max-w-xs text-center shadow-2xl"
            >
              <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-sky-300">
                {activeChar.name}
              </div>
              <p className="text-xs italic text-white leading-snug mt-0.5">
                &ldquo;{activeChar.aceDialogue}&rdquo;
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ========================================================
          BOTTOM MASTER DUEL / DUEL LINKS ILLUSTRATED LOBBY CONSOLE
         ======================================================== */}
      <div className="relative z-10 px-3 pb-2.5 pt-1 space-y-2 max-w-xl w-full mx-auto ygo-3d-menu-stage">
        {/* Active Duelist Plate + Tap-for-Quote Portrait */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeChar.id}
            initial={{ opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 14 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="md-panel-gold px-3 py-2 flex items-center justify-between gap-2.5"
          >
            <button
              type="button"
              onClick={triggerCharacterQuote}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
              title="Tapni za citat dueliste"
            >
              <div
                className="w-11 h-11 p-[2px] shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.45)] group-active:scale-95 transition"
                style={{
                  clipPath: 'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
                  background: `linear-gradient(135deg, #fef08a, ${activeChar.accentColor})`,
                }}
              >
                <img
                  src={activeChar.portraitUrl}
                  alt={activeChar.name}
                  className="w-full h-full object-cover object-top"
                  style={{
                    clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                  }}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm sm:text-base font-display font-bold uppercase tracking-wider text-white truncate">
                    {activeChar.name}
                  </span>
                  <span className="bg-amber-400/20 border border-amber-400/50 px-1.5 py-0.5 text-[9px] font-hud font-black text-amber-300">
                    LV.{lvInfo.level}
                  </span>
                </div>
                <div className="text-[11px] text-sky-300 font-bold truncate flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="truncate">{aceDef.name}</span>
                </div>
              </div>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                playSfx('click');
                onOpenProfile(activeChar.id);
              }}
              className="ygo-btn-metal border border-amber-400/45 px-3 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-300" />
              Veštine
            </motion.button>
          </motion.div>
        </AnimatePresence>

        {/* Horizontal Swipeable 10-Duelist Roster Strip */}
        <div className="flex items-center gap-2 overflow-x-auto py-0.5 px-1 no-scrollbar">
          {CHARACTER_LIST.map((ch) => {
            const unlocked = unlockedCharacters.includes(ch.id);
            const selected = activeCharId === ch.id;
            return (
              <motion.button
                key={ch.id}
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => {
                  playSfx('click');
                  triggerHaptic('light');
                  if (unlocked) onSelectCharacter(ch.id);
                  else onOpenProfile(ch.id);
                }}
                className={`relative p-[2px] transition shrink-0 cursor-pointer ${
                  selected
                    ? 'scale-110 shadow-[0_0_18px_rgba(251,191,36,0.85)]'
                    : unlocked
                      ? 'opacity-75 hover:opacity-100'
                      : 'opacity-40'
                }`}
                style={{
                  clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                  background: selected
                    ? 'linear-gradient(135deg, #fef08a, #f59e0b)'
                    : ch.accentColor,
                }}
                title={ch.name}
              >
                <img
                  src={ch.portraitUrl}
                  alt={ch.name}
                  className="w-9 h-9 object-cover object-top block"
                  style={{
                    clipPath: 'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
                  }}
                />
                {!unlocked && (
                  <span className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-slate-300" />
                  </span>
                )}
                {ch.era !== 'DM' && (
                  <span
                    className={`absolute top-0 right-0 px-1 text-[7px] font-hud font-black text-white shadow ${
                      ch.era === 'ZEXAL'
                        ? 'bg-violet-600'
                        : ch.era === '5DS'
                          ? 'bg-emerald-600'
                          : ch.era === 'ARCV'
                            ? 'bg-rose-600'
                            : ch.era === 'VRAINS'
                              ? 'bg-sky-600'
                              : ch.era === 'SEVENS'
                                ? 'bg-amber-600'
                                : ch.era === 'GORUSH'
                                  ? 'bg-cyan-600'
                                  : 'bg-red-600'
                    }`}
                  >
                    {ch.era === 'ZEXAL'
                      ? 'ZX'
                      : ch.era === '5DS'
                        ? '5D'
                        : ch.era === 'ARCV'
                          ? 'AV'
                          : ch.era === 'VRAINS'
                            ? 'VR'
                            : ch.era === 'SEVENS'
                              ? '7S'
                              : ch.era === 'GORUSH'
                                ? 'GR'
                                : 'GX'}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* MASTER DUEL ILLUSTRATED MODE TILES + HUGE GOLDEN DUEL! BUTTON */}
        <div className="space-y-2 ygo-3d-console">
          {/* Primary Full-Width Master Duel Launch Bar */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              playSfx('ace_summon');
              triggerHaptic('heavy');
              onOpenDuelHub();
            }}
            className="relative w-full overflow-hidden ygo-btn-gold py-3 px-5 transition cursor-pointer holo-sheen flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-slate-950/20 border border-slate-950/30 flex items-center justify-center">
                <Swords className="w-5 h-5 text-slate-950" />
              </div>
              <div className="text-left">
                <div className="text-xl sm:text-2xl font-hud font-black tracking-[0.16em] text-slate-950 leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
                  DUEL!
                </div>
                <div className="text-[10px] font-display font-bold uppercase tracking-[0.16em] text-amber-950/90 mt-0.5">
                  Ranked · Kup · Casual · AI
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 bg-slate-950/85 text-amber-300 px-3 py-1.5 text-[10px] font-hud font-bold tracking-wider">
              <Play className="w-3.5 h-3.5 fill-amber-300" />
              IGRAJ
            </div>
          </motion.button>

          {/* 3 Illustrated Master Duel Artwork Mode Tiles */}
          <div className="grid grid-cols-3 gap-2">
            {/* SOLO / STORY WORLD */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                onOpenStory();
              }}
              className="relative h-16 overflow-hidden border border-amber-400/50 bg-slate-950 text-left cursor-pointer group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <img
                src="/assets/worlds/duelist_kingdom.jpg"
                alt="Story"
                className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
              <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                <div className="text-[9px] font-hud font-bold text-amber-300 tracking-wider leading-none">
                  5 SVETOVA
                </div>
                <div className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white leading-tight">
                  STORY SOLO
                </div>
              </div>
            </motion.button>

            {/* DUEL ACADEMY */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                onOpenAcademy();
              }}
              className="relative h-16 overflow-hidden border border-violet-400/50 bg-slate-950 text-left cursor-pointer group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <img
                src="/assets/art_dark_magic_circle.jpg"
                alt="Akademija"
                className="absolute inset-0 w-full h-full object-cover opacity-65 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
              <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                <div className="text-[9px] font-hud font-bold text-violet-300 tracking-wider leading-none flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" />
                  PUZZLE
                </div>
                <div className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white leading-tight">
                  AKADEMIJA
                </div>
              </div>
            </motion.button>

            {/* ONLINE PVP */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                onOpenPvp();
              }}
              className="relative h-16 overflow-hidden border border-emerald-400/50 bg-slate-950 text-left cursor-pointer group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <img
                src="/assets/worlds/battle_city.jpg"
                alt="PvP"
                className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
              <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                <div className="text-[9px] font-hud font-bold text-emerald-300 tracking-wider leading-none flex items-center gap-1">
                  <Radio className="w-3 h-3" />
                  ONLINE
                </div>
                <div className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white leading-tight">
                  PVP ARENA
                </div>
              </div>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Fullscreen Interactive 3D Hologram Summon Preview Overlay (portaled to body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {previewSummon && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPreviewSummon(false)}
                className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-md flex flex-col justify-between"
              >
                <div className="absolute inset-0">
                  <ThreeSummonHologram cardId={activeChar.aceCardId} />
                </div>

                <div className="relative z-10 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
                  <div className="inline-flex items-center gap-2 md-panel-gold px-3 py-1 text-xs font-hud font-bold text-amber-300">
                    <MillenniumPuzzleIcon className="w-4 h-4" />
                    3D HOLOGRAM SUMMON
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewSummon(false)}
                    className="ygo-btn-metal border border-white/25 p-2 text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="relative z-10 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  <div
                    className="max-w-lg mx-auto md-panel-gold p-3.5 flex items-center gap-3.5 shadow-2xl"
                    style={{
                      background: `linear-gradient(100deg, rgba(2,6,23,0.96) 0%, ${activeChar.accentColor}55 55%, rgba(2,6,23,0.96) 100%)`,
                    }}
                  >
                    <img
                      src={activeChar.portraitUrl}
                      alt={activeChar.name}
                      className="w-14 h-14 object-cover object-top border-2 border-amber-300 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-amber-300">
                        {activeChar.name}
                      </div>
                      <div className="text-base font-display font-bold uppercase text-white truncate">
                        {aceDef.name}
                      </div>
                      <p className="text-[11px] italic text-amber-100/90 line-clamp-2">
                        &ldquo;{activeChar.aceDialogue}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
