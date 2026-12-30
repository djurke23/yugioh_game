import { useState } from 'react';
import { motion } from 'framer-motion';
import { FORMAT_CONFIGS, type FormatId } from '@yugioh/shared';
import { Bot, Flame, Layers, Play, Swords, Users } from 'lucide-react';
import {
  useDuelStore,
  type DuelMode,
  type PlayerCharacter,
} from '../stores/duelStore';

export function StartMenu() {
  const startDuel = useDuelStore((s) => s.startDuel);
  const [formatId, setFormatId] = useState<FormatId>('CLASSIC_DM');
  const [mode, setMode] = useState<DuelMode>('VS_AI');
  const [humanSide, setHumanSide] = useState<PlayerCharacter>('YUGI');

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 sm:p-6 duel-mat-grid">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl rounded-3xl border border-amber-400/30 bg-slate-900/90 backdrop-blur-xl shadow-2xl overflow-hidden"
      >
        {/* Hero Header */}
        <div className="relative px-6 py-7 sm:px-8 border-b border-white/10 bg-gradient-to-br from-indigo-950 via-slate-900 to-amber-950/40">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300 mb-3">
            <Flame className="w-3.5 h-3.5" />
            Faza 1 · Duel Monsters Era Engine
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
            Yu-Gi-Oh!{' '}
            <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
              Duel Arena
            </span>
          </h1>
          <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
            Kompletan Duel Monsters engine sa LIFO Chain sistemom, Spell Speed 1–3,
            Tribute &amp; Fusion Summon-om, Damage Step Flip efektima i podrškom za
            Classic i Speed Duel formate.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Format Picker */}
          <div>
            <label className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300/90 font-bold mb-2.5">
              <Layers className="w-3.5 h-3.5" />
              Format duela
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['CLASSIC_DM', 'SPEED_DUEL'] as FormatId[]).map((id) => {
                const cfg = FORMAT_CONFIGS[id];
                const active = formatId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFormatId(id)}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-400/12 shadow-[0_0_20px_rgba(251,191,36,0.18)]'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <div className="font-bold text-sm text-white flex items-center justify-between">
                      <span>{cfg.name}</span>
                      <span className="font-mono text-xs text-amber-300">
                        {cfg.startingLP} LP
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {cfg.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode Picker */}
          <div>
            <label className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300/90 font-bold mb-2.5">
              <Swords className="w-3.5 h-3.5" />
              Režim igre
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('VS_AI')}
                className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                  mode === 'VS_AI'
                    ? 'border-sky-400 bg-sky-400/12 shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                    : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <Bot className="w-4 h-4 text-sky-400" />
                  Duel protiv AI-ja
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Igraj protiv bazičnog AI protivnika (automatski igra poteze,
                  zamke i napade).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('HOTSEAT')}
                className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                  mode === 'HOTSEAT'
                    ? 'border-purple-400 bg-purple-400/12 shadow-[0_0_20px_rgba(192,132,252,0.18)]'
                    : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <Users className="w-4 h-4 text-purple-400" />
                  Lokalni 1v1 (Hotseat)
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Kontroliši oba igrača na istom ekranu — savršeno za testiranje
                  Chain-ova, zamki i Counter Trap-ova.
                </p>
              </button>
            </div>
          </div>

          {/* Character / Deck Picker */}
          <div>
            <label className="text-xs uppercase tracking-widest text-amber-300/90 font-bold block mb-2.5">
              {mode === 'VS_AI' ? 'Izaberi svog duelistu' : 'Prvi igrač (P1)'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setHumanSide('YUGI')}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  humanSide === 'YUGI'
                    ? 'border-violet-400 bg-violet-500/15'
                    : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                }`}
              >
                <div className="font-bold text-sm text-violet-200">Yugi Muto</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Dark Magician · Summoned Skull · Gaia Fusion · Mirror Force
                </div>
              </button>

              <button
                type="button"
                onClick={() => setHumanSide('KAIBA')}
                className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                  humanSide === 'KAIBA'
                    ? 'border-sky-400 bg-sky-500/15'
                    : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                }`}
              >
                <div className="font-bold text-sm text-sky-200">Seto Kaiba</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  3x Blue-Eyes · Vorse Raider · Ultimate Dragon · Sakuretsu
                </div>
              </button>
            </div>
          </div>

          {/* Start CTA */}
          <button
            type="button"
            onClick={() => startDuel({ formatId, mode, humanSide })}
            className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 hover:brightness-110 active:scale-[0.99] py-3.5 px-6 font-black text-slate-950 text-base shadow-[0_0_28px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            IT&apos;S TIME TO DUEL!
          </button>
        </div>
      </motion.div>
    </div>
  );
}
