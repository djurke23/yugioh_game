import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Crown, Sparkles, X } from 'lucide-react';
import {
  DUEL_PASS_TIERS,
  getDuelPassLevel,
  useDuelPassStore,
} from '../stores/duelPassStore';
import { useProgressionStore } from '../stores/progressionStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';

interface DuelPassModalProps {
  open: boolean;
  onClose: () => void;
}

export function DuelPassModal({ open, onClose }: DuelPassModalProps) {
  const xp = useDuelPassStore((s) => s.xp);
  const claimedLevels = useDuelPassStore((s) => s.claimedLevels);
  const claimTier = useDuelPassStore((s) => s.claimTier);
  const addRewardCurrency = useProgressionStore((s) => s.addRewardCurrency);
  const addRoyalTickets = useProgressionStore((s) => s.addRoyalTickets);
  const royalTickets = useProgressionStore((s) => s.royalTickets);

  const curLevel = getDuelPassLevel(xp);
  const nextTier = DUEL_PASS_TIERS.find((t) => t.level === curLevel + 1);
  const prevXp = curLevel > 0 ? curLevel * 120 : 0;
  const pct = nextTier
    ? Math.min(100, Math.round(((xp - prevXp) / (nextTier.xpRequired - prevXp)) * 100))
    : 100;

  const handleClaim = (level: number) => {
    const tier = claimTier(level);
    if (!tier) return;
    addRewardCurrency(tier.gold ?? 0, tier.gems ?? 0, tier.cp ?? 0);
    if (tier.royalTickets) addRoyalTickets(tier.royalTickets);
    playSfx(tier.highlight ? 'royal_pull' : 'victory');
    triggerHaptic('success');
  };

  const handleClaimAll = () => {
    let any = false;
    for (let lv = 1; lv <= curLevel; lv++) {
      if (!claimedLevels.includes(lv)) {
        const tier = claimTier(lv);
        if (tier) {
          addRewardCurrency(tier.gold ?? 0, tier.gems ?? 0, tier.cp ?? 0);
          if (tier.royalTickets) addRoyalTickets(tier.royalTickets);
          any = true;
        }
      }
    }
    if (any) {
      playSfx('royal_pull');
      triggerHaptic('success');
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-950/88 backdrop-blur-md p-3 sm:p-4"
        >
          <motion.div
            initial={{ y: 24, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88dvh] flex flex-col md-panel-gold shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10 bg-gradient-to-r from-amber-950/60 via-slate-950 to-indigo-950/60 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-300" />
                  <h3 className="font-display font-black uppercase tracking-wider text-lg text-white">
                    DUEL PASS · SEZONA I (30 NIVOA)
                  </h3>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Svaki odigrani duel puni Pass XP (Pobeda +120 XP, Meč +55 XP) · 🌈 Royal Ticketa: <strong className="text-cyan-300">{royalTickets}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white/10 hover:bg-white/20 p-1.5 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Level Progress Bar */}
            <div className="px-4 py-3 bg-slate-950/85 border-b border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs font-hud">
                <span className="text-amber-300 font-black">
                  NIVO {curLevel} / 30
                </span>
                <span className="text-slate-300">
                  {xp} XP {nextTier ? `/ ${nextTier.xpRequired} XP` : '(MAX!)'}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              {Array.from({ length: curLevel }, (_, i) => i + 1).some(
                (lv) => !claimedLevels.includes(lv),
              ) && (
                <button
                  type="button"
                  onClick={handleClaimAll}
                  className="w-full ygo-btn-gold py-2 text-xs font-hud font-black text-slate-950 cursor-pointer"
                >
                  PREUZMI SVE OTKLJUČANE NAGRADE!
                </button>
              )}
            </div>

            {/* Tier List */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
              {DUEL_PASS_TIERS.map((tier) => {
                const unlocked = xp >= tier.xpRequired;
                const claimed = claimedLevels.includes(tier.level);
                return (
                  <div
                    key={tier.level}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-3 ${
                      tier.highlight
                        ? 'border-amber-400/60 bg-gradient-to-r from-amber-950/45 via-slate-900 to-fuchsia-950/35'
                        : unlocked
                          ? 'border-emerald-400/35 bg-slate-900/85'
                          : 'border-white/10 bg-slate-950/65 opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-lg font-hud font-black text-xs flex flex-col items-center justify-center shrink-0 border ${
                          tier.highlight
                            ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                            : unlocked
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-slate-900 border-white/10 text-slate-400'
                        }`}
                      >
                        <span className="text-[7px]">LV</span>
                        <span>{tier.level}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          {tier.highlight && (
                            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                          <span className="truncate">{tier.label}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          Potrebno {tier.xpRequired} XP
                        </div>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[10px] font-hud font-bold text-emerald-300 shrink-0">
                        <Check className="w-3 h-3" /> PREUZETO
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(tier.level)}
                        className="ygo-btn-gold px-3 py-1.5 text-[10px] font-hud font-black text-slate-950 cursor-pointer shrink-0 animate-pulse"
                      >
                        PREUZMI
                      </button>
                    ) : (
                      <span className="text-[10px] font-hud text-slate-500 shrink-0">
                        ZAKLJUČANO
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
