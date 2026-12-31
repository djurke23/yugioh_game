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
  BookOpen,
  Box,
  GraduationCap,
  Info,
  Lock,
  Palette,
  Play,
  Radio,
  Sparkles,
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

  const activeChar = getCharacter(activeCharId);
  const lvInfo = getCharacterLevel(characterXp[activeCharId] ?? 0);
  const aceDef = getCardDefinition(activeChar.aceCardId);

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col justify-between bg-slate-950">
      {/* ========================================================
          FULL-BLEED REAL THREE.JS WEBGL 3D ARENA (60 FPS · 360°)
         ======================================================== */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 38%, ${activeChar.accentColor}38 0%, #070d1f 58%, #020617 100%)`,
        }}
      >
        <ThreeArenaCanvas
          aceCardId={activeChar.aceCardId}
          accentColor={activeChar.accentColor}
        />
      </div>

      {/* Subtle top & bottom readability vignette (pointer-events-none so 360° swipe works everywhere!) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-slate-950/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-slate-950 via-slate-950/82 to-transparent" />

      {/* ========================================================
          FLOATING TOP ACTION PILLS (Over 3D Viewport)
         ======================================================== */}
      <div className="relative z-10 px-3 pt-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onOpenMissions();
            }}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-emerald-200 cursor-pointer shadow-lg"
          >
            <Award className="w-3.5 h-3.5 text-emerald-300" />
            Misije
            {claimableMissions > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 text-[9px] font-black text-white animate-pulse">
                {claimableMissions}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              triggerHaptic('light');
              onOpenAcademy();
            }}
            className="inline-flex items-center gap-1 rounded-full border border-violet-400/55 bg-violet-500/20 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-violet-200 cursor-pointer shadow-lg"
            title="Duel Academy: Puzzle-ovi & Sealed Draft"
          >
            <GraduationCap className="w-3.5 h-3.5 text-violet-300" />
            Akademija
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('ace_summon');
              triggerHaptic('medium');
              setPreviewSummon(true);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/55 bg-amber-500/20 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-amber-200 cursor-pointer shadow-lg"
            title="Testiraj 3D Hologram Summon animaciju"
          >
            <Box className="w-3.5 h-3.5 text-amber-300" />
            3D
          </button>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setDefaultFormat(
                defaultFormat === 'CLASSIC_DM' ? 'SPEED_DUEL' : 'CLASSIC_DM',
              );
            }}
            className="inline-flex items-center rounded-full border border-sky-400/50 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-sky-200 cursor-pointer shadow-lg"
          >
            {defaultFormat === 'CLASSIC_DM' ? 'Regular 8000' : 'Speed 4000'}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setThemeOpen((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-black backdrop-blur-md cursor-pointer shadow-lg transition ${
              themeOpen
                ? 'border-amber-400 bg-amber-400/25 text-amber-200'
                : 'border-white/20 bg-slate-950/80 text-slate-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-amber-300" />
            Tema
          </button>
        </div>
      </div>

      {/* Expandable Theme & Sleeve Floating Drawer */}
      <AnimatePresence>
        {themeOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="relative z-20 mx-3 mt-2 rounded-2xl border border-amber-400/40 bg-slate-950/94 backdrop-blur-xl p-3 space-y-2.5 shadow-2xl"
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
                    className={`rounded-xl border p-1.5 flex items-center gap-2 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-slate-900/70'
                    }`}
                  >
                    <img
                      src={t.matImage}
                      alt={t.name}
                      className="w-7 h-7 rounded-md border border-white/25 object-cover shrink-0"
                    />
                    <span className="text-[10px] font-bold text-white truncate">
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
                    className={`rounded-lg border p-1 shrink-0 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 scale-105'
                        : 'border-white/10 bg-slate-900/60 opacity-75'
                    }`}
                  >
                    <div className="w-8 h-11 rounded overflow-hidden">
                      <CardBackArtwork sleeve={sid} />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Center Touch Hint (lets 3D Dragon & Card shine completely unobstructed!) */}
      <div className="pointer-events-none relative z-10 flex-1 flex flex-col items-center justify-end pb-1">
        <span className="rounded-full bg-slate-950/55 border border-white/10 px-2.5 py-0.5 text-[9px] font-semibold tracking-wider text-slate-300/80">
          ↻ Prevuci prstom da rotiraš 3D čudovište i kartu
        </span>
      </div>

      {/* ========================================================
          BOTTOM FLOATING 3D PERSPECTIVE DUELIST + "DUEL!" CONSOLE
         ======================================================== */}
      <div className="relative z-10 px-3 pb-3 pt-1 space-y-2.5 max-w-lg w-full mx-auto ygo-3d-menu-stage">
        {/* Animated Active Duelist & Ace Plate */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeChar.id}
            initial={{ opacity: 0, x: -16, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="md-lp-plate border border-amber-400/30 px-3 py-2 flex items-center justify-between gap-2 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                onOpenProfile(activeChar.id);
              }}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <div
                className="rounded-xl p-[1.5px] shrink-0 shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${activeChar.accentColor}, #fbbf24)`,
                }}
              >
                <img
                  src={activeChar.portraitUrl}
                  alt={activeChar.name}
                  className="w-10 h-10 rounded-[10px] object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-black text-white truncate">
                    {activeChar.name}
                  </span>
                  <span className="rounded bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-mono font-black text-amber-300">
                    Lv.{lvInfo.level}
                  </span>
                </div>
                <div className="text-[10px] text-sky-300 font-bold truncate flex items-center gap-1">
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
              className="ygo-btn-metal border border-amber-400/35 px-3 py-1.5 text-[10px] font-black text-amber-200 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-300" />
              Profil
            </motion.button>
          </motion.div>
        </AnimatePresence>

        {/* Horizontal Swipeable 10-Duelist Avatar Strip */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 px-1 no-scrollbar">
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
                className={`relative rounded-full p-0.5 transition shrink-0 cursor-pointer ${
                  selected
                    ? 'scale-110 ring-2 ring-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.85)]'
                    : unlocked
                      ? 'opacity-75 hover:opacity-100'
                      : 'opacity-40'
                }`}
                title={ch.name}
              >
                <img
                  src={ch.portraitUrl}
                  alt={ch.name}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover object-top border-2"
                  style={{ borderColor: ch.accentColor }}
                />
                {!unlocked && (
                  <span className="absolute inset-0 rounded-full bg-slate-950/65 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-slate-300" />
                  </span>
                )}
                {(ch.era === 'GX' || ch.era === '5DS' || ch.era === 'ZEXAL') && (
                  <span
                    className={`absolute -top-0.5 -right-0.5 rounded-full px-1 text-[7px] font-black text-white shadow ${
                      ch.era === 'ZEXAL'
                        ? 'bg-violet-500'
                        : ch.era === '5DS'
                          ? 'bg-emerald-500'
                          : 'bg-rose-500'
                    }`}
                  >
                    {ch.era === 'ZEXAL' ? 'ZX' : ch.era === '5DS' ? '5D' : 'GX'}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* 3D SCULPTED CHAMFERED DUEL LINKS / MASTER DUEL LAUNCH BAR */}
        <div className="flex items-stretch gap-2 ygo-3d-console">
          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={() => {
              playSfx('click');
              triggerHaptic('light');
              onOpenStory();
            }}
            className="ygo-btn-metal border border-amber-400/50 px-2.5 py-2.5 flex flex-col items-center justify-center gap-0.5 text-amber-200 transition cursor-pointer shrink-0 w-[76px]"
          >
            <BookOpen className="w-4 h-4 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]" />
            <span className="text-[10px] font-black tracking-widest">STORY</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              playSfx('ace_summon');
              triggerHaptic('heavy');
              onOpenDuelHub();
            }}
            className="relative flex-1 overflow-hidden ygo-btn-gold py-2.5 px-4 transition cursor-pointer holo-sheen"
          >
            <div className="flex items-center justify-center gap-2">
              <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
              <span className="text-lg sm:text-xl font-black tracking-[0.16em] text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
                DUEL!
              </span>
            </div>
            <div className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-amber-950/90 -mt-0.5">
              Story · Kup · Casual · PvP
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={() => {
              playSfx('click');
              triggerHaptic('light');
              onOpenPvp();
            }}
            className="ygo-btn-metal border border-emerald-400/50 px-2.5 py-2.5 flex flex-col items-center justify-center gap-0.5 text-emerald-200 transition cursor-pointer shrink-0 w-[76px]"
          >
            <Radio className="w-4 h-4 text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
            <span className="text-[10px] font-black tracking-widest">PVP</span>
          </motion.button>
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
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-slate-950/80 px-3 py-1 text-xs font-black text-amber-300">
                <MillenniumPuzzleIcon className="w-4 h-4" />
                3D HOLOGRAM SUMMON PREVIEW
              </div>
              <button
                type="button"
                onClick={() => setPreviewSummon(false)}
                className="rounded-full bg-white/15 p-2 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative z-10 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div
                className="max-w-lg mx-auto rounded-2xl border-2 border-amber-300/80 p-3.5 flex items-center gap-3.5 shadow-2xl"
                style={{
                  background: `linear-gradient(100deg, rgba(2,6,23,0.95) 0%, ${activeChar.accentColor}55 55%, rgba(2,6,23,0.95) 100%)`,
                }}
              >
                <img
                  src={activeChar.portraitUrl}
                  alt={activeChar.name}
                  className="w-14 h-14 rounded-xl object-cover border-2 border-amber-300 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    {activeChar.name}
                  </div>
                  <div className="text-base font-black text-white truncate">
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
