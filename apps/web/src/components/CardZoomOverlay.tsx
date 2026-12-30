import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getCardDefinition } from '@yugioh/shared';
import { getRegisteredCardIds } from '@yugioh/engine';
import { Shield, Sparkles, Swords, X } from 'lucide-react';
import { useCardZoomStore } from '../stores/cardZoomStore';
import {
  AttributeBadge,
  LevelStars,
  SpellTrapSubTypeBadge,
} from './YgoIcons';

const SCRIPTED_SET = new Set(getRegisteredCardIds());

export function CardZoomOverlay() {
  const cardId = useCardZoomStore((s) => s.cardId);
  const stats = useCardZoomStore((s) => s.stats);
  const closeZoom = useCardZoomStore((s) => s.closeZoom);
  const [imgFallback, setImgFallback] = useState(false);

  useEffect(() => {
    setImgFallback(false);
  }, [cardId]);

  // Release pointer anywhere closes the hold-preview smoothly
  useEffect(() => {
    if (cardId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeZoom();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [cardId, closeZoom]);

  const def = cardId !== null ? getCardDefinition(cardId) : null;
  const hasScript =
    def !== null &&
    (SCRIPTED_SET.has(def.id) ||
      def.id === 26202165 ||
      def.id === 78010363 ||
      def.id === 77585513 ||
      def.id === 78193831 ||
      def.id === 38033121 ||
      def.id === 33396948);

  return (
    <AnimatePresence>
      {def && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeZoom}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ scale: 0.86, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border-2 border-amber-400/55 bg-slate-900/98 shadow-[0_0_60px_rgba(251,191,36,0.28)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-gradient-to-r from-amber-500/20 via-indigo-950/60 to-slate-900">
              <div className="min-w-0 pr-2">
                <div className="font-black text-base text-white truncate">
                  {def.name}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                  {def.cardType === 'MONSTER' ? (
                    <>
                      {def.attribute && (
                        <AttributeBadge attribute={def.attribute} size="xs" showLabel />
                      )}
                      {def.level ? <LevelStars level={def.level} /> : null}
                      <span className="text-[11px] font-bold text-amber-200/90">
                        · {def.race}
                      </span>
                    </>
                  ) : (
                    <SpellTrapSubTypeBadge
                      cardType={def.cardType}
                      spellType={def.spellType}
                      trapType={def.trapType}
                    />
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={closeZoom}
                className="rounded-xl bg-white/10 hover:bg-white/20 p-1.5 text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Large High-Res Card Artwork */}
            <div className="p-4 flex flex-col items-center gap-3.5">
              <div className="w-52 sm:w-56 aspect-[59/86] rounded-xl overflow-hidden border-2 border-amber-300/60 shadow-2xl bg-slate-950">
                <img
                  src={
                    !imgFallback && def.imageUrlFull
                      ? def.imageUrlFull
                      : def.imageUrl
                  }
                  alt={def.name}
                  onError={() => setImgFallback(true)}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Stats & Badges */}
              <div className="w-full flex flex-wrap items-center justify-center gap-2">
                {def.cardType === 'MONSTER' && (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-xl bg-amber-400/15 border border-amber-400/35 px-3 py-1 font-mono text-sm font-black text-amber-200">
                      <Swords className="w-4 h-4 text-amber-400" />
                      ATK {stats ? stats.atk : def.atk}
                      {stats && stats.atk !== stats.baseAtk && (
                        <span
                          className={`text-[11px] ml-1 ${
                            stats.atk > stats.baseAtk
                              ? 'text-emerald-300'
                              : 'text-rose-400'
                          }`}
                        >
                          ({stats.atk > stats.baseAtk ? '+' : ''}
                          {stats.atk - stats.baseAtk})
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-xl bg-sky-400/15 border border-sky-400/35 px-3 py-1 font-mono text-sm font-black text-sky-200">
                      <Shield className="w-4 h-4 text-sky-400" />
                      DEF {stats ? stats.def : def.def}
                    </span>
                  </>
                )}
                {hasScript && (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    <Sparkles className="w-3 h-3" />
                    Efekat aktivan u igri
                  </span>
                )}
              </div>

              {/* Complete Card Text */}
              <div className="w-full rounded-2xl border border-white/10 bg-slate-950/90 p-3.5 text-xs sm:text-sm text-slate-100 leading-relaxed max-h-36 overflow-y-auto">
                {def.description}
              </div>

              <div className="text-[10px] text-slate-400">
                Dodirni van kartice za zatvaranje · ID #{def.id}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
