import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { getCardDefinition } from '@yugioh/shared';
import { getRegisteredCardIds } from '@yugioh/engine';
import { Link2, Shield, Sparkles, Swords, X } from 'lucide-react';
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
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    setImgFallback(false);
    setTilt({ rx: 0, ry: 0 });
  }, [cardId]);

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
      def.id === 33396948 ||
      def.id === 10000020);

  const isRoyalFoil =
    def !== null &&
    (def.frameType === 'fusion' ||
      def.frameType === 'synchro' ||
      def.frameType === 'xyz' ||
      def.frameType === 'link' ||
      def.frameType === 'pendulum' ||
      def.frameType === 'ritual' ||
      (def.level ?? 0) >= 7);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {def && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeZoom}
          className="fixed inset-0 z-[98] flex items-center justify-center bg-slate-950/88 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ scale: 0.86, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm md-panel-gold shadow-[0_0_65px_rgba(251,191,36,0.32)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-amber-400/25 bg-gradient-to-r from-amber-500/20 via-indigo-950/70 to-slate-950">
              <div className="min-w-0 pr-2">
                <div className="font-display font-bold uppercase tracking-wide text-base text-white truncate">
                  {def.name}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                  {def.cardType === 'MONSTER' ? (
                    <>
                      {def.attribute && (
                        <AttributeBadge attribute={def.attribute} size="xs" showLabel />
                      )}
                      {def.frameType === 'link' && def.linkVal ? (
                        <span className="inline-flex items-center gap-0.5 bg-sky-500/25 border border-sky-400/60 px-1.5 py-0.5 text-[9px] font-hud font-black text-sky-200">
                          <Link2 className="w-2.5 h-2.5" />
                          LINK-{def.linkVal}
                        </span>
                      ) : def.level ? (
                        <LevelStars
                          level={def.level}
                          isXyz={def.frameType === 'xyz'}
                        />
                      ) : null}
                      {def.pendulumScale !== undefined && (
                        <span className="bg-emerald-500/20 border border-emerald-400/60 px-1.5 py-0.5 text-[9px] font-hud font-bold text-emerald-200">
                          ◆ SCALE {def.pendulumScale}
                        </span>
                      )}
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
                className="ygo-btn-metal border border-white/20 p-1.5 text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive 3D Tilt High-Res Card Artwork */}
            <div className="p-4 flex flex-col items-center gap-3.5">
              <div
                style={{ perspective: '900px' }}
                onPointerMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = (e.clientX - rect.left) / rect.width - 0.5;
                  const ny = (e.clientY - rect.top) / rect.height - 0.5;
                  setTilt({ rx: -ny * 22, ry: nx * 24 });
                }}
                onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
                className="touch-none"
              >
                <motion.div
                  animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  className={`relative w-52 sm:w-56 aspect-[59/86] rounded-md overflow-hidden border-2 border-amber-300/75 shadow-[0_18px_40px_rgba(0,0,0,0.85)] bg-slate-950 ${
                    isRoyalFoil ? 'md-foil-royal' : ''
                  }`}
                >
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
                </motion.div>
              </div>

              {/* Stats & Badges */}
              <div className="w-full flex flex-wrap items-center justify-center gap-2">
                {def.cardType === 'MONSTER' && (
                  <>
                    <span className="inline-flex items-center gap-1 md-lp-plate border border-amber-400/50 px-3 py-1 font-hud text-xs font-black text-amber-300">
                      <Swords className="w-3.5 h-3.5" />
                      ATK {stats ? stats.atk : (def.atk ?? 0)}
                    </span>
                    {def.frameType === 'link' ? (
                      <span className="inline-flex items-center gap-1 md-lp-plate border border-sky-400/55 px-3 py-1 font-hud text-xs font-black text-sky-300">
                        <Link2 className="w-3.5 h-3.5" />
                        LINK-{def.linkVal ?? 2}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 md-lp-plate border border-sky-400/45 px-3 py-1 font-hud text-xs font-black text-sky-300">
                        <Shield className="w-3.5 h-3.5" />
                        DEF {stats ? stats.def : (def.def ?? 0)}
                      </span>
                    )}
                  </>
                )}
                {hasScript && (
                  <span className="inline-flex items-center gap-1 border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-hud font-bold text-emerald-300">
                    <Sparkles className="w-3 h-3" />
                    EFEKAT AKTIVAN
                  </span>
                )}
              </div>

              {/* Full Effect Text */}
              <div className="w-full border border-white/15 bg-slate-950/92 p-3 text-xs sm:text-sm text-slate-100 leading-relaxed max-h-36 overflow-y-auto">
                {def.description}
              </div>

              <div className="text-[10px] font-hud tracking-wider text-slate-400">
                PREVLAČI PRSTOM ZA 3D SJAJ · TAPNI VAN ZA ZATVARANJE
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
