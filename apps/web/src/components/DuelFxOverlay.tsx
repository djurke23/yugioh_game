import { AnimatePresence, motion } from 'framer-motion';
import { getCardDefinition } from '@yugioh/shared';
import { Flame, Shield, Sparkles, Zap } from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { hasDedicated3DHologram } from '../three/monsterModels';
import { ThreeAttackBeam } from './ThreeAttackBeam';
import { ThreeSummonHologram } from './ThreeSummonHologram';
import {
  MillenniumEyeIcon,
  YgoDuelBladeIcon,
  YgoHintSparkIcon,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

const ATTRIBUTE_BEAM_COLORS: Record<string, { core: string; glow: string }> = {
  LIGHT: { core: '#fef9c3', glow: '#38bdf8' },
  DARK: { core: '#f5d0fe', glow: '#9333ea' },
  FIRE: { core: '#ffedd5', glow: '#f97316' },
  WATER: { core: '#e0f2fe', glow: '#06b6d4' },
  WIND: { core: '#d1fae5', glow: '#10b981' },
  EARTH: { core: '#fef3c7', glow: '#d97706' },
  DIVINE: { core: '#fef08a', glow: '#f43f5e' },
};

/**
 * Master Duel / Duel Links cinematic battle FX layer:
 * - ACE_SUMMON & SKILL_ACTIVATE: full-width diagonal anime cut-in strip + portrait + 3D card flip
 * - TURN: sleek Master Duel horizontal turn banner flash
 * - SPELL_ACTIVATE: emerald arcane summoning ring + flash
 * - TRAP_ACTIVATE: magenta shockwave + trap reveal
 * - CHAIN_LINK: glowing chain emblem with CL number & Spell Speed
 * - ATTACK_SLASH: dual glowing sword/energy slash across arena
 * - DAMAGE_HIT: crimson impact flash + huge "-XXXX LP" burst
 */
export function DuelFxOverlay() {
  const activeFx = useDuelStore((s) => s.activeFx);
  const gameState = useDuelStore((s) => s.gameState);
  const portraitUrl =
    activeFx?.targetPlayerId && gameState
      ? gameState.players[activeFx.targetPlayerId]?.portraitUrl
      : undefined;
  const accentColor =
    activeFx?.targetPlayerId && gameState
      ? gameState.players[activeFx.targetPlayerId]?.accentColor ?? '#fbbf24'
      : '#fbbf24';

  return (
    <AnimatePresence>
      {activeFx && (
        <motion.div
          key={activeFx.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
        >
          {/* Fullscreen Impact Flash */}
          {activeFx.kind === 'DAMAGE_HIT' && (
            <motion.div
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-0 bg-gradient-to-b from-rose-600/40 via-rose-500/20 to-rose-700/40"
            />
          )}

          {activeFx.kind === 'TRAP_ACTIVATE' && (
            <motion.div
              initial={{ opacity: 0.48 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="absolute inset-0 bg-fuchsia-600/28"
            />
          )}

          {activeFx.kind === 'SPELL_ACTIVATE' && (
            <motion.div
              initial={{ opacity: 0.42 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="absolute inset-0 bg-emerald-500/22"
            />
          )}

          {/* 3D WebGL Energy Attack Beam + Dual Slash for Attacks */}
          {activeFx.kind === 'ATTACK_SLASH' && (
            <>
              <ThreeAttackBeam cardId={activeFx.cardId} />
              <motion.div
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: 1.45, opacity: 0 }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                className="absolute w-[145vw] h-3.5 -rotate-22 bg-gradient-to-r from-transparent via-amber-200 to-rose-500 shadow-[0_0_36px_rgba(244,63,94,0.95)]"
              />
            </>
          )}

          {/* Expanding Arcane Magic Ring */}
          {(activeFx.kind === 'SPELL_ACTIVATE' ||
            activeFx.kind === 'TRAP_ACTIVATE' ||
            activeFx.kind === 'ACE_SUMMON' ||
            activeFx.kind === 'SKILL_ACTIVATE' ||
            activeFx.kind === 'SUMMON' ||
            activeFx.kind === 'CHAIN_LINK') && (
            <motion.div
              initial={{ scale: 0.35, opacity: 0.9, rotate: 0 }}
              animate={{ scale: 2.05, opacity: 0, rotate: 110 }}
              transition={{ duration: 0.78, ease: 'easeOut' }}
              className={`absolute w-56 h-56 rounded-full border-4 border-dashed ${
                activeFx.kind === 'SPELL_ACTIVATE'
                  ? 'border-emerald-400 shadow-[0_0_38px_rgba(52,211,153,0.75)]'
                  : activeFx.kind === 'TRAP_ACTIVATE'
                    ? 'border-fuchsia-400 shadow-[0_0_38px_rgba(232,121,249,0.75)]'
                    : activeFx.kind === 'ACE_SUMMON'
                      ? 'border-amber-300 shadow-[0_0_48px_rgba(251,191,36,0.95)]'
                      : 'border-sky-400 shadow-[0_0_32px_rgba(56,189,248,0.7)]'
              }`}
            />
          )}

          {/* ANIME HORIZONTAL CUT-IN STRIP + 3D WEBGL MONSTER HOLOGRAM + EXTRA DECK SUMMON VORTEX! */}
          {activeFx.kind === 'ACE_SUMMON' || activeFx.kind === 'SKILL_ACTIVATE' ? (
            <div className="relative w-full h-full flex flex-col items-center justify-end pb-14 sm:pb-20">
              {/* Signature Anime Extra Deck Summon Vortex Backdrop (Fusion / Synchro / Xyz / Link / Pendulum) */}
              {activeFx.kind === 'ACE_SUMMON' && activeFx.summonMethod && (
                <ExtraDeckSummonBackdrop method={activeFx.summonMethod} />
              )}

              {/* Real 3D WebGL Monster Hologram erupting out of a Summoning Portal! */}
              {activeFx.kind === 'ACE_SUMMON' &&
                activeFx.cardId &&
                hasDedicated3DHologram(activeFx.cardId) && (
                  <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px]">
                    <ThreeSummonHologram cardId={activeFx.cardId} />
                  </div>
                )}

              <motion.div
                initial={{ scaleX: 0.2, opacity: 0, y: 20, skewY: -2 }}
                animate={{ scaleX: 1, opacity: 1, y: 0, skewY: -1.5 }}
                exit={{ scaleX: 1.15, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                className="relative z-10 w-full max-w-3xl overflow-hidden"
              >
                {/* Duel Links Diagonal Anime Speed-Lines Eye Cut-In Strip */}
                <div
                  className="relative border-y-[3px] border-amber-300 py-3 px-4 sm:px-6 shadow-[0_0_70px_rgba(251,191,36,0.58)] backdrop-blur-md flex items-center justify-center gap-3.5 sm:gap-5 anime-speedlines"
                  style={{
                    background: `linear-gradient(100deg, rgba(2,6,23,0.97) 0%, ${accentColor}75 45%, rgba(2,6,23,0.97) 100%)`,
                  }}
                >
                  {portraitUrl && (
                    <motion.div
                      initial={{ x: -40, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="relative w-24 h-16 sm:w-32 sm:h-20 overflow-hidden border-2 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.75)] shrink-0"
                      style={{
                        clipPath: 'polygon(10% 0, 100% 0, 90% 100%, 0 100%)',
                      }}
                    >
                      <img
                        src={portraitUrl}
                        alt="Duelist Eye Cut-In"
                        className="w-full h-full object-cover object-[50%_22%] scale-125"
                      />
                    </motion.div>
                  )}
                  {activeFx.cardId && (
                    <motion.div
                      initial={{ rotateY: 95, scale: 0.78 }}
                      animate={{ rotateY: 0, scale: 1 }}
                      transition={{ duration: 0.36 }}
                      className="shrink-0"
                    >
                      <YugiohCard cardId={activeFx.cardId} size="sm" disabled />
                    </motion.div>
                  )}
                  <div className="min-w-0 text-left">
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-hud uppercase tracking-[0.22em] text-amber-300 font-black">
                      {activeFx.kind === 'SKILL_ACTIVATE' ? (
                        <MillenniumEyeIcon className="w-4 h-4 shrink-0" />
                      ) : (
                        <Flame className="w-4 h-4 fill-amber-300 shrink-0" />
                      )}
                      <span className="truncate">{activeFx.title}</span>
                    </div>
                    <div className="text-lg sm:text-2xl font-display font-bold uppercase tracking-wider text-white mt-0.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] leading-tight">
                      {activeFx.subtitle}
                    </div>
                    {activeFx.dialogue && (
                      <p className="text-[11px] sm:text-xs italic text-amber-100/95 mt-1 leading-snug line-clamp-2">
                        &ldquo;{activeFx.dialogue}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          ) : activeFx.kind === 'TURN' ? (
            /* MASTER DUEL HORIZONTAL TURN BANNER */
            <motion.div
              initial={{ scaleY: 0.2, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1 }}
              exit={{ scaleY: 0.2, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="w-full py-4 border-y-2 border-amber-400/85 bg-gradient-to-r from-transparent via-slate-950/96 to-transparent text-center shadow-[0_0_50px_rgba(251,191,36,0.35)] anime-speedlines"
            >
              <div className="text-xs font-hud font-bold uppercase tracking-[0.38em] text-amber-300">
                {activeFx.title}
              </div>
              {activeFx.subtitle && (
                <div className="text-xl sm:text-3xl font-display font-bold uppercase text-white tracking-[0.14em] mt-0.5">
                  {activeFx.subtitle}
                </div>
              )}
            </motion.div>
          ) : activeFx.kind === 'DAMAGE_HIT' ? (
            <motion.div
              initial={{ scale: 0.55, opacity: 0 }}
              animate={{ scale: [0.55, 1.24, 1], opacity: 1 }}
              exit={{ scale: 0.9, y: -22, opacity: 0 }}
              className="px-7 py-3.5 md-panel border-2 border-rose-400/95 shadow-[0_0_50px_rgba(244,63,94,0.8)] text-center"
            >
              <div className="text-3xl sm:text-5xl font-hud font-black text-rose-400 drop-shadow-[0_0_18px_rgba(244,63,94,0.9)]">
                {activeFx.title}
              </div>
              {activeFx.subtitle && (
                <div className="text-xs font-display font-bold uppercase tracking-wider text-rose-200/95 mt-0.5">
                  {activeFx.subtitle}
                </div>
              )}
            </motion.div>
          ) : activeFx.kind === 'DESTROY' ? (
            /* MASTER DUEL 14-SHARD LUMINOUS SHATTER EXPLOSION */
            <div className="relative flex items-center justify-center">
              {Array.from({ length: 14 }).map((_, i) => {
                const angle = (i / 14) * Math.PI * 2;
                const dist = 75 + (i % 3) * 34;
                return (
                  <motion.div
                    key={i}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }}
                    animate={{
                      x: Math.cos(angle) * dist,
                      y: Math.sin(angle) * dist,
                      scale: 0.15,
                      opacity: 0,
                      rotate: (i % 2 === 0 ? 1 : -1) * 180,
                    }}
                    transition={{ duration: 0.62, ease: 'easeOut' }}
                    className="absolute w-3.5 h-5 rounded-sm bg-gradient-to-br from-amber-200 via-orange-400 to-rose-600 shadow-[0_0_16px_rgba(251,146,60,0.9)]"
                  />
                );
              })}
              <motion.div
                initial={{ scale: 1.15, opacity: 1 }}
                animate={{ scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.55 }}
                className="relative z-10 px-4 py-2 rounded-2xl border border-rose-400/70 bg-slate-950/90 text-xs font-hud font-black text-rose-200 shadow-2xl flex items-center gap-1.5"
              >
                <YgoDuelBladeIcon className="w-4 h-4" />
                <span>{activeFx.subtitle ?? activeFx.title}</span>
              </motion.div>
            </div>
          ) : activeFx.kind === 'COIN_FLIP' ? (
            /* 3D SPINNING METALLIC GOLD COIN FLIP (Time Wizard / Barrel Dragon!) */
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <motion.div
                initial={{ rotateY: 0, y: 30 }}
                animate={{ rotateY: 1080, y: [30, -45, 0] }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center shadow-[0_0_45px_rgba(251,191,36,0.9)] ${
                  activeFx.amount === 1
                    ? 'border-yellow-100 bg-gradient-to-br from-amber-200 via-yellow-500 to-amber-700 text-slate-950'
                    : 'border-rose-200 bg-gradient-to-br from-slate-600 via-slate-800 to-slate-950 text-rose-300'
                }`}
              >
                <span className="text-3xl font-black">
                  {activeFx.amount === 1 ? '★' : '✕'}
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest">
                  {activeFx.amount === 1 ? 'GLAVA' : 'PISMO'}
                </span>
              </motion.div>
              <div className="rounded-2xl border border-amber-400/70 bg-slate-950/95 px-4 py-1.5 text-center shadow-2xl">
                <div className="text-sm font-black text-amber-300">
                  {activeFx.title}
                </div>
                {activeFx.subtitle && (
                  <div className="text-[10px] text-slate-300">{activeFx.subtitle}</div>
                )}
              </div>
            </motion.div>
          ) : activeFx.kind === 'DICE_ROLL' ? (
            /* 3D TUMBLING GOLDEN DUEL DIE (Last Gamble / Dice Cards!) */
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <motion.div
                initial={{ rotate: 0, y: 24 }}
                animate={{ rotate: 720, y: [24, -40, 0] }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
                className="w-22 h-22 rounded-2xl border-4 border-amber-200 bg-gradient-to-br from-indigo-600 via-violet-800 to-slate-950 flex items-center justify-center shadow-[0_0_42px_rgba(167,139,250,0.9)]"
              >
                <span className="font-mono text-4xl font-black text-amber-300">
                  {activeFx.amount ?? 6}
                </span>
              </motion.div>
              <div className="rounded-2xl border border-violet-400/70 bg-slate-950/95 px-4 py-1.5 text-center shadow-2xl">
                <div className="text-sm font-hud font-black text-amber-300 flex items-center justify-center gap-1.5">
                  <YgoHintSparkIcon className="w-4 h-4" />
                  <span>{activeFx.title}</span>
                </div>
              </div>
            </motion.div>
          ) : activeFx.kind === 'CHAIN_LINK' ? (
            /* MASTER DUEL SIGNATURE SPINNING GOLDEN CHAIN LINK RING */
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.25, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="relative flex items-center justify-center"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                className="w-36 h-36 rounded-full border-4 border-dashed border-amber-300/90 shadow-[0_0_45px_rgba(251,191,36,0.85)]"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 border-2 border-yellow-100 shadow-2xl flex flex-col items-center justify-center">
                  <span className="text-[9px] font-black uppercase tracking-widest text-amber-950">
                    CHAIN LINK
                  </span>
                  <span className="font-mono text-3xl font-black text-slate-950 leading-none">
                    {activeFx.linkNumber ?? 1}
                  </span>
                </div>
                {activeFx.subtitle && (
                  <div className="mt-2 rounded-full bg-slate-950/90 border border-amber-400/60 px-3 py-0.5 text-[11px] font-black text-amber-200 shadow-lg max-w-[240px] truncate">
                    {activeFx.subtitle}
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeFx.kind === 'ATTACK_SLASH' ? (
            /* MASTER DUEL FULL-ARENA ATTRIBUTE ENERGY BEAM + IMPACT SLASH */
            (() => {
              const atkDef = activeFx.cardId
                ? getCardDefinition(activeFx.cardId)
                : null;
              const colors =
                ATTRIBUTE_BEAM_COLORS[atkDef?.attribute ?? 'LIGHT'] ??
                ATTRIBUTE_BEAM_COLORS.LIGHT;
              return (
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* Shooting Diagonal Attribute Laser Beam */}
                  <motion.div
                    initial={{ scaleX: 0, opacity: 1 }}
                    animate={{ scaleX: [0, 1.3, 1.5], opacity: [1, 1, 0] }}
                    transition={{ duration: 0.58, ease: 'easeOut' }}
                    className="absolute w-[125vw] h-5 -rotate-[24deg] origin-center"
                    style={{
                      background: `linear-gradient(90deg, transparent 0%, ${colors.glow} 25%, ${colors.core} 50%, ${colors.glow} 75%, transparent 100%)`,
                      boxShadow: `0 0 38px ${colors.glow}, 0 0 16px ${colors.core}`,
                    }}
                  />
                  <motion.div
                    initial={{ scale: 0.25, opacity: 0.95 }}
                    animate={{ scale: 2.3, opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="absolute w-32 h-32 rounded-full border-4"
                    style={{
                      borderColor: colors.core,
                      boxShadow: `0 0 42px ${colors.glow}`,
                    }}
                  />
                  <motion.div
                    initial={{ y: -22, scale: 0.85, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    className="relative z-10 flex items-center gap-3 px-4 py-2.5 md-panel-gold border-2 border-rose-400/90 bg-slate-950/92 shadow-[0_0_40px_rgba(244,63,94,0.75)]"
                  >
                    {activeFx.cardId && (
                      <YugiohCard cardId={activeFx.cardId} size="xs" disabled />
                    )}
                    <div className="text-left">
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-hud font-black tracking-wide text-white">
                        <YgoDuelBladeIcon className="w-5 h-5" />
                        <span>{activeFx.title}</span>
                      </div>
                      {activeFx.subtitle && (
                        <div className="text-[11px] font-display font-bold text-amber-200 mt-0.5">
                          → {activeFx.subtitle}
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              );
            })()
          ) : (
            <motion.div
              initial={{ y: -24, scale: 0.88, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border-2 shadow-2xl backdrop-blur-md ${
                activeFx.kind === 'SPELL_ACTIVATE'
                  ? 'border-emerald-400/80 bg-emerald-950/92'
                  : activeFx.kind === 'TRAP_ACTIVATE'
                    ? 'border-fuchsia-400/80 bg-fuchsia-950/92'
                    : activeFx.kind === 'LP_HEAL'
                      ? 'border-emerald-300/80 bg-emerald-950/92'
                      : 'border-amber-400/60 bg-slate-950/94'
              }`}
            >
              {activeFx.cardId && (
                <YugiohCard cardId={activeFx.cardId} size="xs" disabled />
              )}
              <div className="text-left">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black tracking-wide text-white">
                  {activeFx.kind === 'SPELL_ACTIVATE' && (
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                  )}
                  {activeFx.kind === 'TRAP_ACTIVATE' && (
                    <Zap className="w-4 h-4 text-fuchsia-300" />
                  )}
                  {activeFx.kind === 'SET_CARD' && (
                    <Shield className="w-4 h-4 text-amber-300" />
                  )}
                  <span>{activeFx.title}</span>
                </div>
                {activeFx.subtitle && (
                  <div className="text-[11px] text-slate-200/90 mt-0.5">
                    {activeFx.subtitle}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ExtraDeckSummonBackdrop({
  method,
}: {
  method: 'FUSION' | 'SYNCHRO' | 'XYZ' | 'LINK' | 'PENDULUM' | 'RITUAL';
}) {
  if (method === 'SYNCHRO') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        {[0, 1, 2].map((idx) => (
          <motion.div
            key={idx}
            initial={{ scale: 0.25, opacity: 0.95 }}
            animate={{ scale: 2.3 + idx * 0.45, opacity: 0 }}
            transition={{ duration: 1.15, delay: idx * 0.14, ease: 'easeOut' }}
            className="absolute w-44 h-44 rounded-full border-[5px] border-emerald-300 shadow-[0_0_45px_rgba(52,211,153,0.95)]"
          />
        ))}
        <motion.div
          initial={{ scaleY: 0, opacity: 1 }}
          animate={{ scaleY: 1, opacity: [1, 0.75, 0] }}
          transition={{ duration: 0.9 }}
          className="w-24 h-full bg-gradient-to-b from-transparent via-emerald-200/65 to-transparent blur-md"
        />
      </div>
    );
  }
  if (method === 'XYZ') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-950/55">
        <motion.div
          animate={{ rotate: 360, scale: [0.85, 1.15, 0.95] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
          className="w-64 h-64 rounded-full border-4 border-dashed border-amber-300/90 shadow-[0_0_75px_rgba(168,85,247,0.9)] flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle, #020617 28%, rgba(88,28,135,0.8) 65%, transparent 100%)',
          }}
        >
          <div className="w-20 h-20 rounded-full bg-black border-2 border-amber-300 shadow-[0_0_32px_#fbbf24]" />
        </motion.div>
      </div>
    );
  }
  if (method === 'LINK') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1.25, opacity: [0, 1, 0.35] }}
          transition={{ duration: 0.95 }}
          className="w-72 h-72 border-4 border-sky-400 shadow-[0_0_60px_rgba(56,189,248,0.95)] flex items-center justify-center"
          style={{
            clipPath:
              'polygon(25% 5%, 75% 5%, 98% 50%, 75% 95%, 25% 95%, 2% 50%)',
            background:
              'radial-gradient(circle, rgba(14,165,233,0.4) 0%, rgba(2,6,23,0.85) 75%)',
          }}
        >
          <div className="text-xs font-hud font-black tracking-[0.26em] text-sky-200 animate-pulse">
            LINK CIRCUIT
          </div>
        </motion.div>
      </div>
    );
  }
  if (method === 'PENDULUM') {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <motion.div
          initial={{ rotate: -38 }}
          animate={{ rotate: [38, -38, 0] }}
          transition={{ duration: 1.0, ease: 'easeInOut' }}
          className="w-2 h-64 bg-gradient-to-b from-amber-300 via-emerald-400 to-rose-500 origin-top shadow-[0_0_35px_rgba(251,191,36,0.95)]"
        />
      </div>
    );
  }
  // FUSION / RITUAL swirling violet-blue vortex
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <motion.div
        animate={{ rotate: -360, scale: [0.7, 1.25, 0.95] }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        className="w-64 h-64 rounded-full border-4 border-fuchsia-400/90 shadow-[0_0_70px_rgba(192,38,211,0.9)]"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(192,38,211,0.65), rgba(56,189,248,0.6), rgba(251,191,36,0.5), rgba(192,38,211,0.65))',
        }}
      />
    </div>
  );
}
