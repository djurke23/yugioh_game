import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DM_CARDS_LIST,
  getCardDefinition,
  isExtraDeckCard,
  type DuelPuzzleDefinition,
} from '@yugioh/shared';
import { Play, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { useCustomPuzzleStore } from '../stores/customPuzzleStore';
import { useDuelStore } from '../stores/duelStore';
import { playSfx } from '../utils/soundFx';

type TargetZone = 'P1_HAND' | 'P1_FIELD' | 'P1_EXTRA' | 'P2_FIELD';

interface PuzzleCreatorModalProps {
  open: boolean;
  onClose: () => void;
}

export function PuzzleCreatorModal({ open, onClose }: PuzzleCreatorModalProps) {
  const addPuzzle = useCustomPuzzleStore((s) => s.addPuzzle);
  const startCustomPuzzle = useDuelStore((s) => s.startCustomPuzzle);

  const [title, setTitle] = useState('Moja 1-Turn Zagonetka');
  const [hint, setHint] = useState('Prizovi najjače čudovište i završi duel!');
  const [p1Lp, setP1Lp] = useState(2000);
  const [p2Lp, setP2Lp] = useState(3000);
  const [p1Hand, setP1Hand] = useState<number[]>([12580477, 89631139]);
  const [p1Field, setP1Field] = useState<number[]>([91152256, 14898066]);
  const [p1Extra, setP1Extra] = useState<number[]>([44508094, 84013237]);
  const [p2Field, setP2Field] = useState<number[]>([70781052]);
  const [targetZone, setTargetZone] = useState<TargetZone>('P1_HAND');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DM_CARDS_LIST.filter((c) => {
      if (targetZone === 'P1_EXTRA' && !isExtraDeckCard(c.id)) return false;
      if ((targetZone === 'P1_FIELD' || targetZone === 'P2_FIELD') && c.cardType !== 'MONSTER')
        return false;
      if (q && !`${c.name} ${c.race} ${c.era}`.toLowerCase().includes(q)) return false;
      return true;
    }).slice(0, 36);
  }, [query, targetZone]);

  const addCardToZone = (cardId: number) => {
    playSfx('draw');
    if (targetZone === 'P1_HAND' && p1Hand.length < 6) setP1Hand([...p1Hand, cardId]);
    if (targetZone === 'P1_FIELD' && p1Field.length < 5) setP1Field([...p1Field, cardId]);
    if (targetZone === 'P1_EXTRA' && p1Extra.length < 6) setP1Extra([...p1Extra, cardId]);
    if (targetZone === 'P2_FIELD' && p2Field.length < 5) setP2Field([...p2Field, cardId]);
  };

  const buildPuzzle = (): DuelPuzzleDefinition => ({
    id: `custom_pz_${Date.now()}`,
    order: 99,
    title: title.trim() || 'Moja Zagonetka',
    formatBadge: 'Master',
    difficulty: 'SREDNJE',
    playerCharacterId: 'yugi',
    opponentCharacterId: 'kaiba',
    summary: 'Korisnički kreirana Duel Academy 1-Turn zagonetka.',
    objective: `Svedi protivnika sa ${p2Lp} LP na 0 u ovom potezu!`,
    hint: hint.trim() || 'Pronađi pobednički kombo!',
    p1Lp: Math.max(100, p1Lp),
    p2Lp: Math.max(100, p2Lp),
    p1Hand,
    p1FieldMonsters: p1Field.map((cardId) => ({ cardId, position: 'ATK', faceUp: true })),
    p1SpellTraps: [],
    p1ExtraDeck: p1Extra,
    p1Gy: [],
    p2FieldMonsters: p2Field.map((cardId) => ({ cardId, position: 'ATK', faceUp: true })),
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 150, gems: 15 },
  });

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[97] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-4"
        >
          <motion.div
            initial={{ y: 20, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto md-panel-gold p-4 sm:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display font-black uppercase text-base sm:text-lg text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  PUZZLE CREATOR · NAPRAVI 1-TURN ZAGONETKU
                </h3>
                <p className="text-[11px] text-slate-400">
                  Postavi karte, testiraj uživo i podeli YGO-PUZZLE kod sa drugarima!
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white/10 p-1.5 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metadata + LP */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Naziv zagonetke"
                className="sm:col-span-2 rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-white"
              />
              <label className="rounded-xl border border-white/15 bg-slate-950 px-3 py-1.5 text-[10px] text-slate-400 flex items-center justify-between">
                <span>Tvoj LP:</span>
                <input
                  type="number"
                  step={500}
                  min={100}
                  max={16000}
                  value={p1Lp}
                  onChange={(e) => setP1Lp(Number(e.target.value))}
                  className="w-20 bg-transparent text-right font-hud font-bold text-emerald-300 focus:outline-none"
                />
              </label>
              <label className="rounded-xl border border-white/15 bg-slate-950 px-3 py-1.5 text-[10px] text-slate-400 flex items-center justify-between">
                <span>Boss LP:</span>
                <input
                  type="number"
                  step={500}
                  min={100}
                  max={16000}
                  value={p2Lp}
                  onChange={(e) => setP2Lp(Number(e.target.value))}
                  className="w-20 bg-transparent text-right font-hud font-bold text-rose-300 focus:outline-none"
                />
              </label>
            </div>

            <input
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="Savet / Hint za rešavanje"
              className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-1.5 text-xs text-amber-200"
            />

            {/* Zone Tabs & Selected Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['P1_HAND', `Tvoja Ruka (${p1Hand.length}/6)`],
                  ['P1_FIELD', `Tvoja Tabla (${p1Field.length}/5)`],
                  ['P1_EXTRA', `Tvoj Extra (${p1Extra.length}/6)`],
                  ['P2_FIELD', `Protivnik (${p2Field.length}/5)`],
                ] as [TargetZone, string][]
              ).map(([z, lbl]) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setTargetZone(z)}
                  className={`rounded-xl border px-2.5 py-2 text-[11px] font-hud font-bold cursor-pointer ${
                    targetZone === z
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-slate-900 text-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Active Zone Chips */}
            <div className="flex flex-wrap gap-1.5 min-h-[38px] rounded-xl border border-white/10 bg-slate-950/75 p-2">
              {(targetZone === 'P1_HAND'
                ? p1Hand
                : targetZone === 'P1_FIELD'
                  ? p1Field
                  : targetZone === 'P1_EXTRA'
                    ? p1Extra
                    : p2Field
              ).map((cid, i) => (
                <button
                  key={`${cid}_${i}`}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    if (targetZone === 'P1_HAND') setP1Hand(p1Hand.filter((_, idx) => idx !== i));
                    if (targetZone === 'P1_FIELD') setP1Field(p1Field.filter((_, idx) => idx !== i));
                    if (targetZone === 'P1_EXTRA') setP1Extra(p1Extra.filter((_, idx) => idx !== i));
                    if (targetZone === 'P2_FIELD') setP2Field(p2Field.filter((_, idx) => idx !== i));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                >
                  <span>{getCardDefinition(cid).name}</span>
                  <Trash2 className="w-3 h-3 text-rose-400" />
                </button>
              ))}
            </div>

            {/* Card Picker */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Pretraži 255 karata da dodaš u izabranu zonu..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950 pl-9 pr-3 py-1.5 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {filtered.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => addCardToZone(c.id)}
                    className="rounded-lg border border-white/10 hover:border-amber-400 bg-slate-900/80 px-2 py-1.5 text-left text-[10.5px] font-bold text-slate-200 flex items-center justify-between gap-1 cursor-pointer"
                  >
                    <span className="truncate">{c.name}</span>
                    <Plus className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Save & Live Test CTA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  const pz = buildPuzzle();
                  addPuzzle(pz);
                  playSfx('victory');
                  onClose();
                }}
                className="ygo-btn-cyan py-2.5 text-xs font-hud font-black text-slate-950 cursor-pointer"
              >
                SAČUVAJ ZAGONETKU
              </button>
              <button
                type="button"
                onClick={() => {
                  const pz = buildPuzzle();
                  addPuzzle(pz);
                  playSfx('ace_summon');
                  onClose();
                  startCustomPuzzle(pz);
                }}
                className="ygo-btn-gold py-2.5 text-xs font-hud font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                SAČUVAJ &amp; TESTIRAJ UŽIVO!
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
