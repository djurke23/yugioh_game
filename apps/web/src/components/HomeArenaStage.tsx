import { useState } from 'react';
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
  Info,
  Lock,
  Palette,
  Play,
  Radio,
  Sparkles,
} from 'lucide-react';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import {
  CARD_SLEEVES,
  CardBackArtwork,
  DUEL_MAT_THEMES,
  MillenniumEyeIcon,
  MillenniumPuzzleIcon,
  type CardSleeveId,
  type DuelMatThemeId,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

interface HomeArenaStageProps {
  activeCharId: CharacterId;
  claimableMissions: number;
  onSelectCharacter: (id: CharacterId) => void;
  onOpenProfile: (id: CharacterId) => void;
  onOpenDuelHub: () => void;
  onOpenStory: () => void;
  onOpenPvp: () => void;
  onOpenMissions: () => void;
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
}: HomeArenaStageProps) {
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const clearedStory = useProgressionStore((s) => s.clearedStoryStages);

  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const setDuelMatTheme = useSettingsStore((s) => s.setDuelMatTheme);
  const setCardSleeve = useSettingsStore((s) => s.setCardSleeve);
  const setDefaultFormat = useSettingsStore((s) => s.setDefaultFormat);

  const [themeOpen, setThemeOpen] = useState(false);
  const [tilt, setTilt] = useState({ rx: -4, ry: 8 });

  const activeChar = getCharacter(activeCharId);
  const lvInfo = getCharacterLevel(characterXp[activeCharId] ?? 0);
  const aceDef = getCardDefinition(activeChar.aceCardId);

  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-14, Math.min(14, -ny * 22)),
      ry: Math.max(-18, Math.min(18, nx * 26)),
    });
  };

  return (
    <div className="relative min-h-[calc(100dvh-9.2rem)] md:min-h-[calc(100dvh-5.5rem)] flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-400/25 bg-slate-950/70 shadow-2xl">
      {/* =================================================
          3D HOLOGRAPHIC ARENA BACKDROP (Master Duel Style)
         ================================================= */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden arena-3d-viewport">
        {/* Radial character aura glow */}
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 50% 34%, ${activeChar.accentColor}40 0%, rgba(15,23,42,0.75) 52%, rgba(2,6,23,0.98) 100%)`,
          }}
        />

        {/* Animated 3D Perspective Duel Floor Grid */}
        <div className="absolute -inset-x-16 bottom-0 h-[58%] arena-3d-floor opacity-80" />

        {/* 3D Tilted Spinning Holographic Summoning Ring */}
        <div className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px]">
          <div
            className="w-full h-full rounded-full border-2 border-dashed arena-3d-ring"
            style={{
              borderColor: `${activeChar.accentColor}77`,
              boxShadow: `0 0 42px ${activeChar.accentColor}44, inset 0 0 36px ${activeChar.accentColor}33`,
            }}
          />
        </div>

        {/* Floating golden energy orbs */}
        <motion.div
          animate={{ y: [-8, 10, -8], opacity: [0.35, 0.75, 0.35] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-12 left-8 w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_12px_#fbbf24]"
        />
        <motion.div
          animate={{ y: [10, -12, 10], opacity: [0.25, 0.7, 0.25] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-24 right-10 w-2.5 h-2.5 rounded-full bg-sky-300 shadow-[0_0_14px_#38bdf8]"
        />
        <motion.div
          animate={{ y: [-6, 12, -6], opacity: [0.3, 0.65, 0.3] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-36 left-12 w-1.5 h-1.5 rounded-full bg-purple-300 shadow-[0_0_12px_#c084fc]"
        />
      </div>

      {/* =================================================
          TOP STAGE BAR (Era Badge + Quick Customizer)
         ================================================= */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-3.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/75 backdrop-blur-md px-3 py-1 text-[10px] font-black tracking-wider text-amber-300">
          <MillenniumPuzzleIcon className="w-3.5 h-3.5" />
          <span>
            {activeChar.era === '5DS'
              ? "YU-GI-OH! 5D's"
              : activeChar.era === 'GX'
                ? 'YU-GI-OH! GX'
                : 'DUEL MONSTERS'}
          </span>
          <span className="text-slate-500">·</span>
          <span className="text-emerald-300">Story {clearedStory.length}/14</span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Missions & Duel Pass Pill with Claimable Badge */}
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onOpenMissions();
            }}
            className="relative inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-emerald-200 cursor-pointer hover:bg-emerald-500/25 transition"
          >
            <Award className="w-3.5 h-3.5 text-emerald-300" />
            Misije
            {claimableMissions > 0 && (
              <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 text-[9px] font-black text-white animate-pulse">
                {claimableMissions}
              </span>
            )}
          </button>

          {/* Quick Regular 8000 / Speed 4000 Pill right on Home */}
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setDefaultFormat(
                defaultFormat === 'CLASSIC_DM' ? 'SPEED_DUEL' : 'CLASSIC_DM',
              );
            }}
            className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-sky-200 cursor-pointer hover:bg-sky-500/25 transition"
            title="Promeni podrazumevani format (Regular / Speed)"
          >
            {defaultFormat === 'CLASSIC_DM' ? 'Regular 8000' : 'Speed 4000'}
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setThemeOpen((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold backdrop-blur-md transition cursor-pointer ${
              themeOpen
                ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                : 'border-white/15 bg-slate-950/75 text-slate-200 hover:border-amber-400/50'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-amber-300" />
            Tema
          </button>
        </div>
      </div>

      {/* Expandable Theme & Sleeve Quick Bar */}
      <AnimatePresence>
        {themeOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="relative z-20 mx-3.5 mt-2 rounded-2xl border border-amber-400/35 bg-slate-950/92 backdrop-blur-xl p-3 space-y-2.5 shadow-2xl"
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
                    <span
                      className="w-5 h-5 rounded-md border border-white/25 shrink-0"
                      style={{ background: t.previewBg }}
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

      {/* =================================================
          CENTER 3D HERO STAGE (Character + 3D Ace Card)
         ================================================= */}
      <div
        onPointerMove={handleStageMove}
        onPointerLeave={() => setTilt({ rx: -4, ry: 8 })}
        className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-4 gap-4"
      >
        <div className="flex items-center justify-center gap-4 sm:gap-8 arena-3d-viewport">
          {/* Active Duelist 3D Hero Portrait */}
          <motion.button
            key={activeChar.id}
            type="button"
            onClick={() => {
              playSfx('click');
              onOpenProfile(activeChar.id);
            }}
            initial={{ opacity: 0, scale: 0.88, y: 12 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              rotateX: tilt.rx * 0.45,
              rotateY: tilt.ry * 0.45,
            }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="relative group cursor-pointer"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Glowing aura frame */}
            <div
              className="absolute -inset-1.5 rounded-[26px] blur-md opacity-70 transition group-hover:opacity-100"
              style={{
                background: `linear-gradient(135deg, ${activeChar.accentColor}, #fbbf24)`,
              }}
            />
            <div className="relative w-36 h-44 sm:w-44 sm:h-54 rounded-3xl overflow-hidden border-2 border-amber-300/80 bg-slate-900 shadow-2xl holo-sheen">
              <img
                src={activeChar.portraitUrl}
                alt={activeChar.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-transparent p-2.5 text-left">
                <div className="text-[9px] font-black uppercase tracking-widest text-amber-300 flex items-center justify-between">
                  <span>Lv.{lvInfo.level}</span>
                  <Info className="w-3 h-3 text-white/75" />
                </div>
                <div className="text-sm sm:text-base font-black text-white leading-tight truncate">
                  {activeChar.name}
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {activeChar.title}
                </div>
              </div>
            </div>
          </motion.button>

          {/* 3D Floating Holographic Ace Monster Card */}
          <motion.div
            key={`ace_${activeChar.aceCardId}`}
            initial={{ opacity: 0, x: 18, rotateY: -22 }}
            animate={{
              opacity: 1,
              x: 0,
              y: [0, -7, 0],
              rotateX: tilt.rx,
              rotateY: tilt.ry - 10,
            }}
            transition={{
              y: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
              rotateX: { type: 'spring', stiffness: 180, damping: 18 },
              rotateY: { type: 'spring', stiffness: 180, damping: 18 },
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative flex flex-col items-center gap-1.5"
          >
            <div className="relative rounded-xl p-1 bg-gradient-to-br from-amber-300/60 via-white/20 to-indigo-500/50 shadow-[0_20px_40px_rgba(0,0,0,0.65)] holo-sheen overflow-hidden">
              <YugiohCard cardId={activeChar.aceCardId} size="md" />
            </div>
            <div className="rounded-full bg-slate-950/85 border border-amber-400/40 px-2.5 py-0.5 text-[9px] font-black text-amber-200 max-w-[125px] truncate flex items-center gap-1 shadow">
              <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
              <span className="truncate">{aceDef.name}</span>
            </div>
          </motion.div>
        </div>

        {/* Active Skill Pill + Swipeable 7-Duelist Avatar Dock */}
        <div className="w-full max-w-md space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-amber-200/90 font-bold">
            <MillenniumEyeIcon className="w-3.5 h-3.5" />
            <span>Skill: {activeChar.skills[0].name}</span>
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto py-1 px-2">
            {CHARACTER_LIST.map((ch) => {
              const unlocked = unlockedCharacters.includes(ch.id);
              const selected = activeCharId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    if (unlocked) onSelectCharacter(ch.id);
                    else onOpenProfile(ch.id);
                  }}
                  className={`relative rounded-full p-0.5 transition shrink-0 cursor-pointer ${
                    selected
                      ? 'scale-110 ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                      : unlocked
                        ? 'opacity-75 hover:opacity-100'
                        : 'opacity-40'
                  }`}
                  title={ch.name}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={ch.name}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2"
                    style={{ borderColor: ch.accentColor }}
                  />
                  {!unlocked && (
                    <span className="absolute inset-0 rounded-full bg-slate-950/65 flex items-center justify-center">
                      <Lock className="w-3.5 h-3.5 text-slate-300" />
                    </span>
                  )}
                  {(ch.era === 'GX' || ch.era === '5DS') && (
                    <span
                      className={`absolute -top-0.5 -right-0.5 rounded-full px-1 text-[7px] font-black text-white ${
                        ch.era === '5DS' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    >
                      {ch.era === '5DS' ? '5D' : 'GX'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =================================================
          BOTTOM SIGNATURE "DUEL" LAUNCH DOCK (Duel Links!)
         ================================================= */}
      <div className="relative z-10 px-4 pb-5 pt-2 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent">
        <div className="max-w-md mx-auto flex items-center gap-2.5">
          {/* Quick Story Shortcut */}
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              triggerHaptic('light');
              onOpenStory();
            }}
            className="rounded-2xl border border-amber-400/35 bg-slate-900/90 hover:bg-slate-800 active:scale-95 px-3 py-3.5 flex flex-col items-center justify-center gap-0.5 text-amber-200 transition cursor-pointer shrink-0 w-[76px]"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="text-[10px] font-black tracking-wide">STORY</span>
          </button>

          {/* HUGE 3D BEVELED DUEL / PLAY BUTTON */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              playSfx('ace_summon');
              triggerHaptic('heavy');
              onOpenDuelHub();
            }}
            className="relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 border-2 border-yellow-100/90 py-3.5 px-5 shadow-[0_8px_0_#92400e,0_14px_34px_rgba(245,158,11,0.55)] active:translate-y-1 active:shadow-[0_4px_0_#92400e] transition cursor-pointer holo-sheen"
          >
            <div className="flex items-center justify-center gap-2">
              <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
              <span className="text-lg sm:text-xl font-black tracking-[0.14em] text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]">
                DUEL!
              </span>
            </div>
            <div className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-amber-950/85 -mt-0.5">
              Story · Casual · PvP · 1v1
            </div>
          </motion.button>

          {/* Quick PvP Shortcut */}
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              triggerHaptic('light');
              onOpenPvp();
            }}
            className="rounded-2xl border border-emerald-400/35 bg-slate-900/90 hover:bg-slate-800 active:scale-95 px-3 py-3.5 flex flex-col items-center justify-center gap-0.5 text-emerald-200 transition cursor-pointer shrink-0 w-[76px]"
          >
            <Radio className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] font-black tracking-wide">PVP</span>
          </button>
        </div>
      </div>
    </div>
  );
}
