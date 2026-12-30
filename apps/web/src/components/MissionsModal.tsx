import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Check, Sparkles, Trophy, X } from 'lucide-react';
import { ALL_MISSIONS, useMissionsStore } from '../stores/missionsStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { DuelGemIcon, DuelGoldIcon } from './YgoIcons';

interface MissionsModalProps {
  open: boolean;
  onClose: () => void;
}

export function MissionsModal({ open, onClose }: MissionsModalProps) {
  const stats = useMissionsStore((s) => s.stats);
  const claimedDaily = useMissionsStore((s) => s.claimedDaily);
  const claimedAchievements = useMissionsStore((s) => s.claimedAchievements);
  const unlockedTitles = useMissionsStore((s) => s.unlockedTitles);
  const equippedTitle = useMissionsStore((s) => s.equippedTitle);
  const claimMission = useMissionsStore((s) => s.claimMission);
  const equipTitle = useMissionsStore((s) => s.equipTitle);

  const [tab, setTab] = useState<'DAILY' | 'ACHIEVEMENT' | 'TITLES'>('DAILY');

  const filtered = ALL_MISSIONS.filter((m) => m.kind === tab);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-slate-950/85 backdrop-blur-md p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-amber-400/40 bg-slate-900/98 shadow-2xl pb-[env(safe-area-inset-bottom)]"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-slate-950/92 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-black text-white leading-none">
                    Dnevne Misije &amp; Duel Pass
                  </h3>
                  <p className="text-[10px] text-amber-300/85 mt-0.5">
                    Osvajaj besplatan Gold, Gems i ekskluzivne titule!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white/10 hover:bg-white/20 p-1.5 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="px-4 pt-3">
              <div className="grid grid-cols-3 rounded-xl bg-slate-950 border border-white/10 p-1 gap-1">
                {(
                  [
                    ['DAILY', 'Dnevne'],
                    ['ACHIEVEMENT', 'Dostignuća'],
                    ['TITLES', `Titule (${unlockedTitles.length})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setTab(id);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      tab === id
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-2.5">
              {tab === 'TITLES' ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">
                    Izaberi titulu koja se prikazuje ispod tvog nadimka u Areni:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {unlockedTitles.map((t) => {
                      const active = equippedTitle === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            equipTitle(t);
                          }}
                          className={`rounded-xl border p-3 text-left flex items-center justify-between cursor-pointer transition ${
                            active
                              ? 'border-amber-400 bg-amber-400/15'
                              : 'border-white/10 bg-slate-950/70 hover:border-white/25'
                          }`}
                        >
                          <span className="text-xs font-black text-white flex items-center gap-1.5">
                            <Award className="w-4 h-4 text-amber-400" />
                            {t}
                          </span>
                          {active && (
                            <span className="text-[10px] font-black text-amber-300">
                              AKTIVNA
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                filtered.map((m) => {
                  const val = Math.min(m.target, stats[m.statKey] ?? 0);
                  const pct = Math.round((val / m.target) * 100);
                  const claimed =
                    m.kind === 'DAILY'
                      ? claimedDaily.includes(m.id)
                      : claimedAchievements.includes(m.id);
                  const ready = !claimed && val >= m.target;

                  return (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-3.5 space-y-2 ${
                        ready
                          ? 'border-emerald-400/60 bg-emerald-950/25 shadow-[0_0_20px_rgba(52,211,153,0.18)]'
                          : claimed
                            ? 'border-white/5 bg-slate-950/40 opacity-60'
                            : 'border-white/10 bg-slate-950/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-black text-sm text-white flex items-center gap-1.5">
                            <span>{m.title}</span>
                            {m.unlockTitle && (
                              <span className="rounded bg-violet-500/20 border border-violet-400/35 px-1.5 py-0.5 text-[9px] font-bold text-violet-200">
                                Titula: {m.unlockTitle}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {m.description}
                          </p>
                        </div>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300 shrink-0">
                            <Check className="w-3 h-3" />
                            Preuzeto
                          </span>
                        ) : ready ? (
                          <button
                            type="button"
                            onClick={() => {
                              playSfx('victory');
                              triggerHaptic('success');
                              claimMission(m.id);
                            }}
                            className="rounded-xl bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer shrink-0 animate-pulse"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Preuzmi!
                          </button>
                        ) : (
                          <span className="font-mono text-xs font-black text-amber-300 shrink-0">
                            {val}/{m.target}
                          </span>
                        )}
                      </div>

                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            ready || claimed ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center gap-2 text-[10px] font-bold">
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <DuelGoldIcon className="w-3.5 h-3.5" />+{m.rewardGold} Gold
                        </span>
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <DuelGemIcon className="w-3.5 h-3.5" />+{m.rewardGems} Gems
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
