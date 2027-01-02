import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  createGame,
  dispatchAction,
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
  type GameState,
  type PlayerId,
} from '@yugioh/engine';
import { getCardDefinition } from '@yugioh/shared';
import {
  Check,
  Copy,
  Eye,
  FastForward,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {
  exportReplayCode,
  type DuelReplayRecord,
} from '../stores/replayStore';
import { playSfx } from '../utils/soundFx';
import { YugiohCard } from './YugiohCard';

interface ReplayTheaterModalProps {
  replay: DuelReplayRecord | null;
  onClose: () => void;
}

interface ReplayFrame {
  state: GameState;
  label: string;
}

export function ReplayTheaterModal({ replay, onClose }: ReplayTheaterModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 3>(1);
  const [perspective, setPerspective] = useState<PlayerId>('P1');
  const [copied, setCopied] = useState(false);

  const frames = useMemo<ReplayFrame[]>(() => {
    if (!replay?.initOptions) return [];
    const list: ReplayFrame[] = [];
    try {
      const init = createGame(replay.initOptions);
      let current = init.state;
      list.push({
        state: current,
        label: `Početak duela · ${current.players.P1.name} vs ${current.players.P2.name}`,
      });
      for (const act of replay.actions ?? []) {
        const res = dispatchAction(current, act);
        if (!res.error) {
          current = res.state;
          const logEv = [...res.events]
            .reverse()
            .find((e) => e.type === 'LOG') as { type: 'LOG'; message: string } | undefined;
          const summonEv = res.events.find((e) => e.type === 'MONSTER_SUMMONED');
          const atkEv = res.events.find((e) => e.type === 'ATTACK_DECLARED');
          const label =
            logEv?.message ??
            (summonEv && summonEv.type === 'MONSTER_SUMMONED'
              ? `${current.players[summonEv.playerId].name} priziva ${getCardDefinition(summonEv.cardId).name}`
              : atkEv && atkEv.type === 'ATTACK_DECLARED'
                ? `${getCardDefinition(atkEv.attackerCardId).name} napada!`
                : `Potez ${current.turnNumber} · ${current.phase} · ${act.type}`);
          list.push({ state: current, label });
        }
      }
    } catch {
      return [];
    }
    return list;
  }, [replay]);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [replay?.id]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const ms = speed === 3 ? 350 : speed === 2 ? 650 : 1150;
    const id = window.setInterval(() => {
      setStepIdx((cur) => {
        if (cur >= frames.length - 1) {
          setPlaying(false);
          return cur;
        }
        playSfx('draw');
        return cur + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, speed, frames.length]);

  if (!replay || typeof document === 'undefined') return null;

  const frame = frames[Math.min(stepIdx, Math.max(0, frames.length - 1))];
  const gs = frame?.state;
  const viewerId = perspective;
  const oppId = getOpponent(viewerId);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(exportReplayCode(replay));
      playSfx('click');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[98] flex items-center justify-center bg-slate-950/94 backdrop-blur-md p-2 sm:p-4"
      >
        <div className="w-full max-w-4xl max-h-[94dvh] overflow-y-auto md-panel-gold shadow-2xl flex flex-col">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-slate-950/90">
            <div>
              <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-amber-300">
                🎬 VISUAL REPLAY THEATER · MASTER DUEL PLAYER
              </div>
              <div className="text-sm sm:text-base font-black text-white">
                {replay.p1Name} vs {replay.p2Name}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setPerspective((p) => (p === 'P1' ? 'P2' : 'P1'));
                }}
                className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-[10px] font-hud font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {perspective === 'P1' ? 'Pogled: P1' : 'Pogled: P2'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[10px] font-hud font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'KOPIRANO' : 'PODELI KOD'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!gs ? (
            <div className="p-8 text-center text-sm text-slate-300">
              Ova starija repriza sadrži samo tekstualni log. Sve nove borbe automatski snimaju punu vizuelnu 3D/Tabla reprizu!
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-3">
              {/* Live Action Subtitle Banner */}
              <div className="rounded-xl border border-amber-400/40 bg-slate-900/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-amber-100 truncate">
                  {frame.label}
                </div>
                <div className="flex items-center gap-2 text-[10px] font-hud shrink-0">
                  <span className="rounded bg-amber-400/20 px-2 py-0.5 text-amber-300 font-black">
                    TURN {gs.turnNumber} · {gs.phase}
                  </span>
                  <span className="text-slate-400">
                    KORAK {stepIdx + 1} / {frames.length}
                  </span>
                </div>
              </div>

              {/* Opponent Board Half */}
              <ReplayHalfBoard state={gs} playerId={oppId} isTop />

              {/* Divider */}
              <div className="h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

              {/* Viewer Board Half */}
              <ReplayHalfBoard state={gs} playerId={viewerId} isTop={false} />

              {/* Playback Transport Bar */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/90 p-3 space-y-2.5">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, frames.length - 1)}
                  value={stepIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    setStepIdx(Number(e.target.value));
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={stepIdx <= 0}
                      onClick={() => {
                        setPlaying(false);
                        setStepIdx((s) => Math.max(0, s - 1));
                      }}
                      className="ygo-btn-metal border border-white/20 disabled:opacity-35 px-2.5 py-1.5 text-xs text-white cursor-pointer"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        if (stepIdx >= frames.length - 1) setStepIdx(0);
                        setPlaying((p) => !p);
                      }}
                      className="ygo-btn-gold px-4 py-1.5 text-xs font-hud font-black text-slate-950 flex items-center gap-1.5 cursor-pointer"
                    >
                      {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-slate-950" />}
                      {playing ? 'PAUZA' : 'PUSTI'}
                    </button>
                    <button
                      type="button"
                      disabled={stepIdx >= frames.length - 1}
                      onClick={() => {
                        setPlaying(false);
                        playSfx('draw');
                        setStepIdx((s) => Math.min(frames.length - 1, s + 1));
                      }}
                      className="ygo-btn-metal border border-white/20 disabled:opacity-35 px-2.5 py-1.5 text-xs text-white cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setSpeed((s) => (s === 1 ? 2 : s === 2 ? 3 : 1));
                    }}
                    className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-hud font-black text-amber-200 flex items-center gap-1 cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    {speed}x BRZINA
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}

function ReplayHalfBoard({
  state,
  playerId,
  isTop,
}: {
  state: GameState;
  playerId: PlayerId;
  isTop: boolean;
}) {
  const player = state.players[playerId];
  const monsters = getCardsInZone(state, playerId, 'MONSTER');
  const spellTraps = getCardsInZone(state, playerId, 'SPELL_TRAP');
  const hand = getCardsInZone(state, playerId, 'HAND');
  const gy = getCardsInZone(state, playerId, 'GY');
  const slots = Array.from({ length: state.format.monsterZoneCount }, (_, i) => i);

  return (
    <div
      className={`rounded-2xl border p-2.5 space-y-2 ${
        state.activePlayerId === playerId
          ? 'border-amber-400/55 bg-amber-950/15'
          : 'border-white/10 bg-slate-900/55'
      }`}
    >
      {/* Player Strip */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-black text-white">{player.name}</span>
          {state.activePlayerId === playerId && (
            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-hud font-black text-slate-950">
              AKTIVAN
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-hud text-[11px]">
          <span className="text-slate-400">
            Deck:{state.deckOrder[playerId].length} · GY:{gy.length} · Hand:{hand.length}
          </span>
          <span className="font-black text-amber-300 text-sm">{player.lp} LP</span>
        </div>
      </div>

      {/* Zones (reversed order for top vs bottom) */}
      <div className={`flex flex-col ${isTop ? 'flex-col-reverse' : ''} gap-1.5`}>
        {/* Monster Row */}
        <div className="flex items-center justify-center gap-1.5">
          {slots.map((slot) => {
            const c = monsters.find((m) => m.slotIndex === slot);
            return (
              <div
                key={slot}
                className="w-16 h-22 sm:w-18 sm:h-24 rounded-lg border border-white/10 bg-slate-950/60 flex items-center justify-center"
              >
                {c ? (
                  <YugiohCard
                    cardId={c.cardId}
                    faceDown={!c.faceUp}
                    position={c.position}
                    stats={c.faceUp ? getEffectiveStats(state, c.instanceId) : undefined}
                    size="xs"
                  />
                ) : (
                  <span className="text-[8px] font-hud text-slate-700">MON</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Spell/Trap Row */}
        <div className="flex items-center justify-center gap-1.5">
          {slots.map((slot) => {
            const c = spellTraps.find((m) => m.slotIndex === slot);
            return (
              <div
                key={slot}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-lg border border-white/10 bg-slate-950/45 flex items-center justify-center"
              >
                {c ? (
                  <YugiohCard cardId={c.cardId} faceDown={!c.faceUp} size="xs" />
                ) : (
                  <span className="text-[8px] font-hud text-slate-700">S/T</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Hand Strip (Spectator sees both hands in Replay Theater!) */}
      <div className="flex items-center justify-center gap-1 overflow-x-auto no-scrollbar pt-1">
        {hand.map((c) => (
          <YugiohCard key={c.instanceId} cardId={c.cardId} size="xs" />
        ))}
      </div>
    </div>
  );
}
