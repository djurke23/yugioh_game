import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { getCardDefinition, type CardDefinition, type CardFinish } from '@yugioh/shared';
import type { EffectiveStats } from '@yugioh/engine';
import { useCardZoomStore } from '../stores/cardZoomStore';
import { useProgressionStore } from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import {
  AttributeBadge,
  CardBackArtwork,
  LevelStars,
  SpellTrapSubTypeBadge,
  type CardSleeveId,
} from './YgoIcons';

interface YugiohCardProps {
  cardId: number | null;
  faceDown?: boolean;
  position?: 'ATK' | 'DEF';
  stats?: EffectiveStats;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  highlighted?: 'action' | 'attack-target' | 'selected' | 'none';
  disabled?: boolean;
  badge?: string;
  sleeve?: CardSleeveId;
  /** Optional explicit card finish override (otherwise reads from player's owned finishes) */
  finish?: CardFinish;
  /** Enable press-and-hold (long-press ~320ms) to open detailed zoomed card view */
  enableHoldZoom?: boolean;
  onClick?: () => void;
  onHover?: () => void;
}

const FRAME_STYLES: Record<CardDefinition['frameType'], string> = {
  normal: 'from-amber-200 via-yellow-600/90 to-amber-900 border-amber-300/80',
  effect: 'from-orange-300 via-orange-700/90 to-amber-950 border-orange-300/80',
  fusion: 'from-purple-300 via-purple-700/90 to-indigo-950 border-purple-300/80',
  ritual: 'from-sky-300 via-blue-700/90 to-slate-950 border-sky-300/80',
  synchro: 'from-slate-100 via-slate-300 to-slate-500 border-white',
  xyz: 'from-zinc-700 via-zinc-900 to-black border-zinc-400',
  pendulum: 'from-orange-400 via-teal-600 to-teal-900 border-teal-300',
  link: 'from-blue-400 via-blue-800 to-slate-950 border-blue-300',
  spell: 'from-emerald-300 via-teal-700/90 to-teal-950 border-teal-300/80',
  trap: 'from-pink-300 via-fuchsia-800/90 to-rose-950 border-pink-300/80',
};

const SIZE_CLASSES: Record<NonNullable<YugiohCardProps['size']>, string> = {
  xs: 'w-11 h-16 text-[7px]',
  sm: 'w-14 h-20 sm:w-16 sm:h-24 text-[8px]',
  md: 'w-16 h-24 sm:w-20 sm:h-28 md:w-24 md:h-34 text-[9px]',
  lg: 'w-32 h-46 text-xs',
};

export function YugiohCard({
  cardId,
  faceDown = false,
  position = 'ATK',
  stats,
  size = 'md',
  highlighted = 'none',
  disabled = false,
  badge,
  sleeve,
  finish,
  enableHoldZoom = true,
  onClick,
  onHover,
}: YugiohCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const openZoom = useCardZoomStore((s) => s.openZoom);
  const ownedFinish = useProgressionStore((s) =>
    cardId !== null ? s.cardFinishes[cardId] : undefined,
  );
  const activeFinish: CardFinish = finish ?? ownedFinish ?? 'NORMAL';
  const defaultSleeve = useSettingsStore((s) => s.cardSleeve);
  const activeSleeve = sleeve ?? defaultSleeve;

  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPos = useRef<{ x: number; y: number } | null>(null);
  const longPressFired = useRef(false);

  const def = cardId !== null ? getCardDefinition(cardId) : null;
  const canZoom = enableHoldZoom && !faceDown && cardId !== null;

  const clearHold = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    startPos.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    longPressFired.current = false;
    if (!canZoom || cardId === null) return;
    startPos.current = { x: e.clientX, y: e.clientY };
    holdTimer.current = setTimeout(() => {
      longPressFired.current = true;
      playSfx('click');
      openZoom(cardId, stats);
    }, 320);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!startPos.current) return;
    const dx = Math.abs(e.clientX - startPos.current.x);
    const dy = Math.abs(e.clientY - startPos.current.y);
    // Cancel long-press if user starts dragging or scrolling
    if (dx > 10 || dy > 10) {
      clearHold();
    }
  };

  const handleClick = () => {
    clearHold();
    if (longPressFired.current) {
      longPressFired.current = false;
      return;
    }
    if (!disabled) onClick?.();
  };

  const ringClass =
    highlighted === 'attack-target'
      ? 'ring-2 ring-rose-500 shadow-[0_0_18px_rgba(244,63,94,0.75)]'
      : highlighted === 'selected'
        ? 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.8)]'
        : highlighted === 'action'
          ? 'ring-2 ring-emerald-400/90 shadow-[0_0_14px_rgba(52,211,153,0.55)]'
          : 'ring-1 ring-white/15';

  const isDef = position === 'DEF';

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      onMouseEnter={onHover}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearHold}
      onPointerCancel={clearHold}
      onPointerLeave={clearHold}
      onContextMenu={(e) => {
        if (canZoom && cardId !== null) {
          e.preventDefault();
          openZoom(cardId, stats);
        }
      }}
      animate={{
        rotate: isDef ? 90 : 0,
        rotateY: faceDown ? 0 : 0,
        scale: highlighted === 'selected' ? 1.07 : 1,
      }}
      whileHover={!disabled ? { scale: isDef ? 1.05 : 1.07, y: isDef ? 0 : -4 } : undefined}
      whileTap={!disabled ? { scale: 0.95 } : undefined}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      style={{ transformStyle: 'preserve-3d' }}
      className={`relative select-none rounded-[5px] overflow-hidden shrink-0 transition-shadow shadow-[0_6px_14px_rgba(0,0,0,0.65)] ${SIZE_CLASSES[size]} ${ringClass} ${
        disabled && !canZoom ? 'cursor-default opacity-90' : 'cursor-pointer'
      }`}
    >
      {faceDown || !def ? (
        <CardBackArtwork sleeve={activeSleeve} badge={badge} />
      ) : (
        <div
          className={`relative w-full h-full bg-gradient-to-b ${FRAME_STYLES[def.frameType]} p-[2.5px] flex flex-col justify-between text-left ${
            def.frameType === 'fusion' ||
            def.frameType === 'synchro' ||
            def.frameType === 'xyz' ||
            def.frameType === 'ritual' ||
            (def.level ?? 0) >= 7
              ? 'md-foil-royal'
              : ''
          }`}
        >
          {def.imageUrl && !imgFailed ? (
            <div className="relative w-full h-full rounded-[3px] overflow-hidden bg-slate-900">
              <img
                src={def.imageUrl}
                alt={def.name}
                loading="lazy"
                draggable={false}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover pointer-events-none"
              />
              {def.cardType === 'MONSTER' && (
                <StatBadge def={def} stats={stats} compact={size === 'xs' || size === 'sm'} />
              )}
              {def.cardType === 'MONSTER' && def.attribute && size !== 'xs' && (
                <div className="absolute top-0.5 left-0.5 pointer-events-none">
                  <AttributeBadge attribute={def.attribute} size="xs" />
                </div>
              )}
              {def.cardType === 'MONSTER' && def.frameType === 'link' && def.linkVal && size !== 'xs' && !badge ? (
                <div className="absolute top-0.5 right-0.5 pointer-events-none bg-sky-950/92 border border-sky-400/75 rounded px-1 py-[1px] text-[7.5px] font-hud font-black text-sky-200 shadow">
                  L-{def.linkVal}
                </div>
              ) : def.cardType === 'MONSTER' && def.level && size !== 'xs' && !badge ? (
                <div className="absolute top-0.5 right-0.5 pointer-events-none bg-slate-950/85 border border-amber-300/45 rounded px-1 py-[1px] shadow">
                  <LevelStars
                    level={def.level}
                    compact
                    isXyz={def.frameType === 'xyz'}
                  />
                </div>
              ) : null}
              {def.cardType === 'MONSTER' && def.pendulumScale !== undefined && size !== 'xs' && (
                <div className="absolute bottom-4 right-0.5 pointer-events-none bg-emerald-950/90 border border-emerald-400/70 rounded px-1 text-[7px] font-hud font-bold text-emerald-200 shadow">
                  ◆{def.pendulumScale}
                </div>
              )}
              {def.cardType !== 'MONSTER' && (def.spellType || def.trapType) && size !== 'xs' && (
                <div className="absolute top-0.5 left-0.5 pointer-events-none scale-75 origin-top-left">
                  <SpellTrapSubTypeBadge
                    cardType={def.cardType}
                    spellType={def.spellType}
                    trapType={def.trapType}
                    showLabel={false}
                  />
                </div>
              )}
              {badge && (
                <span className="absolute top-0.5 right-0.5 rounded bg-slate-950/92 border border-amber-400/65 px-1 text-[8px] font-hud font-bold text-amber-300 shadow">
                  {badge}
                </span>
              )}
            </div>
          ) : (
            <div className="w-full h-full rounded-[3px] bg-slate-950/80 p-1 flex flex-col justify-between border border-white/15">
              <div className="truncate font-bold text-white leading-tight drop-shadow">
                {def.name}
              </div>

              {def.level ? (
                <LevelStars level={def.level} compact />
              ) : (
                <SpellTrapSubTypeBadge
                  cardType={def.cardType}
                  spellType={def.spellType}
                  trapType={def.trapType}
                />
              )}

              <div
                className="my-0.5 flex-1 rounded-sm flex items-center justify-center text-center px-1 text-[8px] font-semibold text-white/90"
                style={{
                  background: `radial-gradient(circle, ${def.accentColor ?? '#4f46e5'}66 0%, #0f172a 100%)`,
                }}
              >
                {def.race}
              </div>

              {def.cardType === 'MONSTER' && (
                <StatBadge def={def} stats={stats} compact={size === 'xs' || size === 'sm'} inline />
              )}
            </div>
          )}

          {/* Master Duel Glossy / Royal Prismatic Finish Foil Overlay */}
          {activeFinish === 'ROYAL' && (
            <>
              <div
                className="pointer-events-none absolute inset-0 z-20 mix-blend-screen opacity-55"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(56,189,248,0.45) 0%, rgba(251,191,36,0.5) 28%, rgba(232,121,249,0.55) 56%, rgba(52,211,153,0.45) 82%, rgba(255,255,255,0.6) 100%)',
                }}
              />
              <span className="pointer-events-none absolute top-0.5 left-0.5 z-30 rounded px-1 py-[1px] bg-gradient-to-r from-cyan-300 via-amber-200 to-fuchsia-300 text-[6.5px] font-hud font-black text-slate-950 shadow">
                ROYAL
              </span>
            </>
          )}
          {activeFinish === 'GLOSSY' && (
            <div
              className="pointer-events-none absolute inset-0 z-20 opacity-40"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.48) 0%, transparent 45%, rgba(251,191,36,0.28) 100%)',
              }}
            />
          )}
        </div>
      )}
    </motion.button>
  );
}

function StatBadge({
  def,
  stats,
  compact,
  inline = false,
}: {
  def: CardDefinition;
  stats?: EffectiveStats;
  compact: boolean;
  inline?: boolean;
}) {
  const atk = stats ? stats.atk : (def.atk ?? 0);
  const defense = stats ? stats.def : (def.def ?? 0);
  const baseAtk = def.atk ?? 0;
  const baseDef = def.def ?? 0;

  const atkColor =
    atk > baseAtk
      ? 'text-emerald-300'
      : atk < baseAtk
        ? 'text-rose-400'
        : 'text-amber-200';
  const defColor =
    defense > baseDef
      ? 'text-emerald-300'
      : defense < baseDef
        ? 'text-rose-400'
        : 'text-sky-200';

  const isLink = def.frameType === 'link';

  if (inline) {
    return (
      <div className="flex justify-between items-center bg-black/80 rounded px-1 py-0.5 font-hud font-bold text-[7.5px]">
        <span className={atkColor}>{atk}</span>
        <span className="text-slate-500">/</span>
        <span className={isLink ? 'text-sky-300' : defColor}>
          {isLink ? `L-${def.linkVal ?? 2}` : defense}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950 via-slate-950/92 to-slate-950/75 border-t border-amber-300/35 flex items-center justify-center gap-0.5 font-hud font-bold tracking-tight ${
        compact ? 'text-[7.5px] py-[2px]' : 'text-[9px] py-[2.5px]'
      }`}
    >
      <span className={atkColor}>{atk}</span>
      <span className="text-slate-500">/</span>
      <span className={isLink ? 'text-sky-300' : defColor}>
        {isLink ? `L-${def.linkVal ?? 2}` : defense}
      </span>
    </div>
  );
}
