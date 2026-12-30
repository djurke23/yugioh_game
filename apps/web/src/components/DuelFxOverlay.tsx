import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Link2, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { YugiohCard } from './YugiohCard';

/**
 * Rich visual FX layer for Duel Arena:
 * - ACE_SUMMON: dramatic golden/violet holographic cut-in + expanding rings
 * - SPELL_ACTIVATE: emerald arcane circle + card pop
 * - TRAP_ACTIVATE: magenta/rose shockwave + card flip reveal
 * - CHAIN_LINK: glowing chain emblem with CL number & Spell Speed
 * - ATTACK_SLASH: diagonal glowing sword/energy slash across arena
 * - DAMAGE_HIT: red impact flash + big "-XXXX LP" burst
 * - SET_CARD: crisp card-slam shimmer badge
 */
export function DuelFxOverlay() {
  const activeFx = useDuelStore((s) => s.activeFx);
  const gameState = useDuelStore((s) => s.gameState);
  const portraitUrl =
    activeFx?.targetPlayerId && gameState
      ? gameState.players[activeFx.targetPlayerId]?.portraitUrl
      : undefined;

  return (
    <AnimatePresence>
      {activeFx && (
        <motion.div
          key={activeFx.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
        >
          {/* Fullscreen Impact Flash for Damage / Trap / Spell */}
          {activeFx.kind === 'DAMAGE_HIT' && (
            <motion.div
              initial={{ opacity: 0.55 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-0 bg-rose-600/35"
            />
          )}

          {activeFx.kind === 'TRAP_ACTIVATE' && (
            <motion.div
              initial={{ opacity: 0.45 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="absolute inset-0 bg-fuchsia-600/25"
            />
          )}

          {activeFx.kind === 'SPELL_ACTIVATE' && (
            <motion.div
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="absolute inset-0 bg-emerald-500/20"
            />
          )}

          {/* Diagonal Energy Slash for Attacks */}
          {activeFx.kind === 'ATTACK_SLASH' && (
            <>
              <motion.div
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: 1.4, opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="absolute w-[140vw] h-3 -rotate-25 bg-gradient-to-r from-transparent via-amber-200 to-rose-500 shadow-[0_0_32px_rgba(244,63,94,0.95)]"
              />
              <motion.div
                initial={{ scaleX: 0, opacity: 0.8 }}
                animate={{ scaleX: 1.4, opacity: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
                className="absolute w-[140vw] h-1.5 -rotate-25 translate-y-4 bg-gradient-to-r from-transparent via-white to-amber-400"
              />
            </>
          )}

          {/* Expanding Arcane Ring for Spell / Trap / Summon / Skill */}
          {(activeFx.kind === 'SPELL_ACTIVATE' ||
            activeFx.kind === 'TRAP_ACTIVATE' ||
            activeFx.kind === 'ACE_SUMMON' ||
            activeFx.kind === 'SKILL_ACTIVATE' ||
            activeFx.kind === 'SUMMON' ||
            activeFx.kind === 'CHAIN_LINK') && (
            <motion.div
              initial={{ scale: 0.35, opacity: 0.9, rotate: 0 }}
              animate={{ scale: 1.9, opacity: 0, rotate: 90 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className={`absolute w-56 h-56 rounded-full border-4 border-dashed ${
                activeFx.kind === 'SPELL_ACTIVATE'
                  ? 'border-emerald-400 shadow-[0_0_35px_rgba(52,211,153,0.7)]'
                  : activeFx.kind === 'TRAP_ACTIVATE'
                    ? 'border-fuchsia-400 shadow-[0_0_35px_rgba(232,121,249,0.7)]'
                    : activeFx.kind === 'ACE_SUMMON'
                      ? 'border-amber-300 shadow-[0_0_45px_rgba(251,191,36,0.9)]'
                      : 'border-sky-400 shadow-[0_0_30px_rgba(56,189,248,0.65)]'
              }`}
            />
          )}

          {/* Main FX Card / Cut-In Banner */}
          {activeFx.kind === 'ACE_SUMMON' || activeFx.kind === 'SKILL_ACTIVATE' ? (
            <motion.div
              initial={{ scale: 0.75, y: 24, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 1.08, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="relative max-w-md mx-4 flex items-center gap-3.5 px-5 py-4 rounded-3xl border-2 border-amber-300/80 bg-gradient-to-r from-slate-950/95 via-indigo-950/95 to-amber-950/95 shadow-[0_0_50px_rgba(251,191,36,0.45)] backdrop-blur-md"
            >
              {portraitUrl && (
                <img
                  src={portraitUrl}
                  alt="Duelist"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.5)] shrink-0"
                />
              )}
              {activeFx.cardId && (
                <motion.div
                  initial={{ rotateY: 90, scale: 0.8 }}
                  animate={{ rotateY: 0, scale: 1 }}
                  transition={{ duration: 0.38 }}
                >
                  <YugiohCard cardId={activeFx.cardId} size="sm" disabled />
                </motion.div>
              )}
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-amber-300 font-black">
                  <Flame className="w-4 h-4 fill-amber-300 shrink-0" />
                  <span className="truncate">{activeFx.title}</span>
                </div>
                <div className="text-sm sm:text-lg font-black text-white mt-0.5 drop-shadow">
                  {activeFx.subtitle}
                </div>
                {activeFx.dialogue && (
                  <p className="text-[11px] italic text-amber-100/90 mt-1 leading-snug">
                    &ldquo;{activeFx.dialogue}&rdquo;
                  </p>
                )}
              </div>
            </motion.div>
          ) : activeFx.kind === 'DAMAGE_HIT' ? (
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.6, 1.18, 1], opacity: 1 }}
              exit={{ scale: 0.9, y: -20, opacity: 0 }}
              className="px-6 py-3 rounded-2xl border-2 border-rose-400/80 bg-slate-950/92 shadow-[0_0_36px_rgba(244,63,94,0.6)] text-center"
            >
              <div className="text-3xl sm:text-4xl font-black font-mono text-rose-400 drop-shadow">
                {activeFx.title}
              </div>
              {activeFx.subtitle && (
                <div className="text-xs font-bold text-rose-200/90 mt-0.5">
                  {activeFx.subtitle}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ y: -26, scale: 0.88, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-2xl backdrop-blur-md ${
                activeFx.kind === 'SPELL_ACTIVATE'
                  ? 'border-emerald-400/70 bg-emerald-950/90'
                  : activeFx.kind === 'TRAP_ACTIVATE'
                    ? 'border-fuchsia-400/70 bg-fuchsia-950/90'
                    : activeFx.kind === 'ATTACK_SLASH'
                      ? 'border-rose-400/70 bg-rose-950/90'
                      : activeFx.kind === 'CHAIN_LINK'
                        ? 'border-amber-400/80 bg-indigo-950/95'
                        : activeFx.kind === 'LP_HEAL'
                          ? 'border-emerald-300/70 bg-emerald-950/90'
                          : 'border-amber-400/50 bg-slate-950/92'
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
                  {activeFx.kind === 'CHAIN_LINK' && (
                    <Link2 className="w-4 h-4 text-amber-300" />
                  )}
                  {activeFx.kind === 'ATTACK_SLASH' && (
                    <Swords className="w-4 h-4 text-rose-300" />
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
