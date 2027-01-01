import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getCardDefinition } from '@yugioh/shared';
import { getEffectiveStats } from '@yugioh/engine';
import { Link2, ShieldAlert } from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { useSettingsStore } from '../stores/settingsStore';
import {
  YgoAcademyCrestIcon,
  YgoPointerArrowIcon,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

export function PromptModal() {
  const gameState = useDuelStore((s) => s.gameState);
  const mode = useDuelStore((s) => s.mode);
  const perspective = useDuelStore((s) => s.perspective);
  const performAction = useDuelStore((s) => s.performAction);
  const inspectCard = useDuelStore((s) => s.inspectCard);
  const activePuzzleId = useDuelStore((s) => s.activePuzzleId);
  const isTutorialMode = Boolean(activePuzzleId);

  const prompt = gameState?.pendingPrompt ?? null;
  const chainPromptMode = useSettingsStore((s) => s.chainPromptMode);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    setSelected([]);
  }, [prompt?.id]);

  // If user disabled Chain prompts ("OFF"), auto-pass optional CHAIN_RESPONSE windows
  useEffect(() => {
    if (!gameState || !prompt) return;
    if (prompt.kind !== 'CHAIN_RESPONSE') return;
    if (chainPromptMode !== 'OFF') return;
    if (mode === 'VS_AI' && prompt.playerId === 'P2') return;
    if (mode === 'ONLINE_PVP' && prompt.playerId !== perspective) return;
    const t = setTimeout(() => {
      performAction({
        type: 'SUBMIT_CHOICE',
        playerId: prompt.playerId,
        promptId: prompt.id,
        chainOptionIndex: null,
      });
    }, 60);
    return () => clearTimeout(t);
  }, [chainPromptMode, gameState, mode, performAction, perspective, prompt]);

  if (!gameState || !prompt) return null;

  // In VS_AI mode, don't show modal for P2 (AI answers automatically)
  if (mode === 'VS_AI' && prompt.playerId === 'P2') return null;
  // In ONLINE_PVP mode, only show modal to the player who owns this prompt
  if (mode === 'ONLINE_PVP' && prompt.playerId !== perspective) return null;

  const targetPlayer = gameState.players[prompt.playerId];
  const min = prompt.min ?? 1;
  const max = prompt.max ?? 1;

  const toggleCard = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (max === 1) return [id];
      if (prev.length >= max) return prev;
      return [...prev, id];
    });
  };

  const confirmSelection = () => {
    performAction({
      type: 'SUBMIT_CHOICE',
      playerId: prompt.playerId,
      promptId: prompt.id,
      selectedCardIds: selected,
    });
  };

  const submitChainOption = (index: number | null) => {
    performAction({
      type: 'SUBMIT_CHOICE',
      playerId: prompt.playerId,
      promptId: prompt.id,
      chainOptionIndex: index,
    });
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/82 backdrop-blur-md p-3">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl md-panel-gold shadow-2xl overflow-hidden"
      >
        <div className="bg-gradient-to-r from-amber-500/20 via-indigo-950/75 to-slate-950 px-5 py-3.5 border-b border-amber-400/30 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-amber-300 font-display font-bold uppercase tracking-wider text-sm">
              {prompt.kind === 'CHAIN_RESPONSE' ? (
                <Link2 className="w-4 h-4" />
              ) : (
                <ShieldAlert className="w-4 h-4" />
              )}
              {prompt.title}
            </div>
            {prompt.description && (
              <p className="text-xs text-slate-300 mt-0.5">{prompt.description}</p>
            )}
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white shrink-0">
            {targetPlayer.name}
          </span>
        </div>

        {/* Active Chain Stack preview */}
        {gameState.chain.length > 0 && (
          <div className="px-5 py-2.5 bg-black/35 border-b border-white/10">
            <div className="text-[10px] uppercase tracking-widest text-amber-400/80 font-semibold mb-1.5">
              Aktivan Chain Stack (Razrešava se LIFO unazad)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gameState.chain.map((link) => {
                const def = getCardDefinition(link.cardId);
                return (
                  <span
                    key={link.linkNumber}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-950/90 border border-indigo-400/40 px-2 py-1 text-xs text-indigo-100"
                  >
                    <span className="font-mono font-bold text-amber-300">
                      CL{link.linkNumber}
                    </span>
                    <span>{def.name}</span>
                    <span className="text-[10px] text-slate-400">
                      SS{link.spellSpeed}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Tutorial Coach Guidance Banner inside PromptModal */}
        {isTutorialMode && (
          <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500/25 via-indigo-950/90 to-amber-500/20 border-b border-amber-400/50 flex items-center gap-2.5">
            <img
              src="/portraits/yugi.jpg"
              alt="Trener"
              className="w-8 h-8 rounded-lg object-cover object-top border border-amber-300 shrink-0"
            />
            <div className="text-[11px] leading-snug">
              <span className="font-hud font-black text-amber-300 mr-1.5 inline-flex items-center gap-1 align-middle">
                <YgoAcademyCrestIcon className="w-3.5 h-3.5" />
                TRENER:
              </span>
              <span className="text-white font-semibold">
                {prompt.kind === 'CHAIN_RESPONSE'
                  ? 'Možeš lančati efekat ili kliknuti Pass.'
                  : selected.length < min
                    ? `Dodirni svetleću kartu ispod (${min === 1 ? '1 kartu' : `${min} karte`}) da je izabereš!`
                    : 'Odlično! Sada klikni zlatno dugme "Potvrdi izbor"!'}
              </span>
            </div>
          </div>
        )}

        <div className="p-5">
          {prompt.kind === 'CHAIN_RESPONSE' ? (
            <div className="space-y-2.5">
              {(prompt.chainOptions ?? []).map((opt, idx) => {
                const def = getCardDefinition(opt.cardId);
                return (
                  <button
                    key={`${opt.cardInstanceId}_${opt.effectId}`}
                    type="button"
                    onMouseEnter={() => inspectCard(opt.cardId)}
                    onClick={() => submitChainOption(idx)}
                    className="w-full flex items-center gap-3 rounded-xl border border-emerald-400/30 bg-emerald-950/30 hover:bg-emerald-900/50 p-2.5 text-left transition cursor-pointer"
                  >
                    <YugiohCard cardId={opt.cardId} size="xs" disabled />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white truncate">
                          {def.name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            opt.spellSpeed === 3
                              ? 'bg-rose-500/30 text-rose-200 border border-rose-400/40'
                              : 'bg-teal-500/30 text-teal-200 border border-teal-400/40'
                          }`}
                        >
                          Spell Speed {opt.spellSpeed}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 line-clamp-2 mt-0.5">
                        {def.description}
                      </p>
                    </div>
                    <span className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 shrink-0">
                      Aktiviraj
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => submitChainOption(null)}
                className="w-full mt-2 rounded-xl border border-white/15 bg-slate-800 hover:bg-slate-700 py-2.5 text-sm font-semibold text-slate-200 transition cursor-pointer"
              >
                Pass (Ne aktiviraj ništa)
              </button>
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap justify-center gap-3 max-h-72 overflow-y-auto py-2">
                {(prompt.validCardIds ?? []).map((id) => {
                  const inst = gameState.cards[id];
                  if (!inst) return null;
                  const def = getCardDefinition(inst.cardId);
                  const isSelected = selected.includes(id);
                  const ownerTag =
                    inst.controllerId === prompt.playerId ? 'Tvoje' : 'Protivnik';

                  return (
                    <div
                      key={id}
                      className="relative flex flex-col items-center gap-1 w-24"
                    >
                      {isTutorialMode && !isSelected && selected.length < min && (
                        <div className="pointer-events-none absolute -top-11 left-1/2 z-20 flex flex-col items-center gap-0.5 coach-arrow-bob whitespace-nowrap">
                          <span className="bg-amber-300 border border-white px-1.5 py-0.5 text-[8px] font-hud font-black text-slate-950 shadow">
                            IZABERI
                          </span>
                          <YgoPointerArrowIcon direction="down" className="w-5 h-5" />
                        </div>
                      )}
                      <YugiohCard
                        cardId={inst.cardId}
                        stats={getEffectiveStats(gameState, id)}
                        size="md"
                        highlighted={isSelected ? 'selected' : 'action'}
                        onHover={() => inspectCard(inst.cardId)}
                        onClick={() => toggleCard(id)}
                      />
                      <span className="text-[10px] text-center text-slate-200 font-medium line-clamp-1">
                        {def.name}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {ownerTag} · {inst.zone}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <span className="text-xs text-slate-400">
                  Izabrano: <strong className="text-amber-300">{selected.length}</strong> / {min === max ? min : `${min}-${max}`}
                </span>
                <div className="relative">
                  {isTutorialMode && selected.length >= min && (
                    <div className="pointer-events-none absolute -top-11 left-1/2 z-20 flex flex-col items-center gap-0.5 coach-arrow-bob whitespace-nowrap">
                      <span className="bg-amber-300 border border-white px-1.5 py-0.5 text-[8px] font-hud font-black text-slate-950 shadow">
                        POTVRDI!
                      </span>
                      <YgoPointerArrowIcon direction="down" className="w-5 h-5" />
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={selected.length < min || selected.length > max}
                    onClick={confirmSelection}
                    className={`ygo-btn-gold disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2 text-sm font-hud font-black text-slate-950 transition cursor-pointer ${
                      isTutorialMode && selected.length >= min
                        ? 'coach-halo-ring ring-2 ring-yellow-100'
                        : ''
                    }`}
                  >
                    Potvrdi izbor
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
