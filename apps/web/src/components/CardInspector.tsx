import { getCardDefinition } from '@yugioh/shared';
import { ScrollText, Shield, Sparkles, Swords } from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { YugiohCard } from './YugiohCard';

export function CardInspector() {
  const inspectedCardId = useDuelStore((s) => s.inspectedCardId);
  const logs = useDuelStore((s) => s.logs);
  const def = inspectedCardId ? getCardDefinition(inspectedCardId) : null;

  return (
    <aside className="hidden lg:flex flex-col w-72 xl:w-80 shrink-0 border-l border-amber-500/20 bg-slate-950/85 backdrop-blur-md">
      {/* Card Detail Section */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400/90 font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          Card Inspector
        </div>

        {def ? (
          <div className="space-y-3">
            <div className="flex gap-3 items-start">
              <YugiohCard cardId={def.id} size="md" disabled />
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-sm text-white leading-snug">
                  {def.name}
                </h3>
                <p className="text-xs text-amber-300/90 mt-1">
                  {def.cardType === 'MONSTER'
                    ? `${def.attribute} · Lv ${def.level} · ${def.race}`
                    : `${def.cardType} · ${def.spellType ?? def.trapType ?? def.race}`}
                </p>
                {def.subtypes && def.subtypes.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {def.subtypes.map((st) => (
                      <span
                        key={st}
                        className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-200"
                      >
                        {st}
                      </span>
                    ))}
                  </div>
                )}
                {def.cardType === 'MONSTER' && (
                  <div className="flex items-center gap-3 mt-2 text-xs font-mono font-bold">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Swords className="w-3.5 h-3.5" /> {def.atk}
                    </span>
                    <span className="flex items-center gap-1 text-sky-300">
                      <Shield className="w-3.5 h-3.5" /> {def.def}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg bg-slate-900/90 border border-white/10 p-2.5 text-xs text-slate-200 leading-relaxed max-h-32 overflow-y-auto">
              {def.description}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Pređi mišem ili klikni na kartu da vidiš detalje i tekst efekta.
          </p>
        )}
      </div>

      {/* Live Duel Log */}
      <div className="flex-1 min-h-0 flex flex-col p-4">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400 font-semibold mb-2">
          <ScrollText className="w-3.5 h-3.5" />
          Duel Log
        </div>
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
          {logs.map((entry) => (
            <div
              key={entry.id}
              className="rounded bg-white/[0.04] px-2 py-1.5 text-slate-300 border border-white/5 leading-snug"
            >
              <span className="text-amber-400/80 font-mono mr-1.5">
                T{entry.turn}
              </span>
              {entry.text}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
