import { useMemo, useState } from 'react';
import {
  DECK_LIMITS,
  DM_CARDS_LIST,
  getCardDefinition,
  isExtraDeckCard,
  validateDeck,
  type Attribute,
  type CustomDeck,
  type FormatId,
} from '@yugioh/shared';
import { getRegisteredCardIds } from '@yugioh/engine';
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useDeckStore } from '../stores/deckStore';
import { useProgressionStore } from '../stores/progressionStore';
import { playSfx } from '../utils/soundFx';
import { YugiohCard } from './YugiohCard';

const SCRIPTED_IDS = new Set([
  ...getRegisteredCardIds(),
  26202165,
  78010363,
  77585513,
  78193831,
  38033121,
  33396948,
]);

type TypeFilter = 'ALL' | 'MONSTER' | 'FUSION' | 'FLIP' | 'SPELL' | 'TRAP';

export function DeckBuilderView() {
  const decks = useDeckStore((s) => s.decks);
  const createDeck = useDeckStore((s) => s.createDeck);
  const updateDeck = useDeckStore((s) => s.updateDeck);
  const deleteDeck = useDeckStore((s) => s.deleteDeck);

  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(
    decks[0]?.id ?? null,
  );
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [eraFilter, setEraFilter] = useState<'ALL' | 'DM' | 'GX'>('ALL');
  const [attrFilter, setAttrFilter] = useState<Attribute | 'ALL'>('ALL');
  const [onlyScripted, setOnlyScripted] = useState(false);
  const [onlyOwned, setOnlyOwned] = useState(false);
  const ownedCards = useProgressionStore((s) => s.ownedCards);

  const activeDeck: CustomDeck | null =
    decks.find((d) => d.id === selectedDeckId) ?? decks[0] ?? null;

  const validation = useMemo(() => {
    if (!activeDeck) return null;
    return validateDeck(
      activeDeck.mainDeck,
      activeDeck.extraDeck,
      activeDeck.formatId,
    );
  }, [activeDeck]);

  const copyMap = useMemo(() => {
    const map = new Map<number, number>();
    if (!activeDeck) return map;
    for (const id of [...activeDeck.mainDeck, ...activeDeck.extraDeck]) {
      map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [activeDeck]);

  const groupedMain = useMemo(() => {
    if (!activeDeck) return [];
    const counts = new Map<number, number>();
    for (const id of activeDeck.mainDeck) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({ def: getCardDefinition(id), count }))
      .sort((a, b) => {
        const order = { MONSTER: 0, SPELL: 1, TRAP: 2 };
        if (order[a.def.cardType] !== order[b.def.cardType]) {
          return order[a.def.cardType] - order[b.def.cardType];
        }
        return (b.def.atk ?? 0) - (a.def.atk ?? 0);
      });
  }, [activeDeck]);

  const groupedExtra = useMemo(() => {
    if (!activeDeck) return [];
    const counts = new Map<number, number>();
    for (const id of activeDeck.extraDeck) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      def: getCardDefinition(id),
      count,
    }));
  }, [activeDeck]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DM_CARDS_LIST.filter((c) => {
      if (typeFilter === 'MONSTER' && c.cardType !== 'MONSTER') return false;
      if (typeFilter === 'FUSION' && !isExtraDeckCard(c.id)) return false;
      if (typeFilter === 'FLIP' && !c.subtypes?.includes('Flip')) return false;
      if (typeFilter === 'SPELL' && c.cardType !== 'SPELL') return false;
      if (typeFilter === 'TRAP' && c.cardType !== 'TRAP') return false;
      if (eraFilter !== 'ALL' && c.era !== eraFilter) return false;
      if (attrFilter !== 'ALL' && c.attribute !== attrFilter) return false;
      if (onlyScripted && !SCRIPTED_IDS.has(c.id)) return false;
      if (onlyOwned && (ownedCards[c.id] ?? 0) <= 0) return false;
      if (q) {
        const hay = `${c.name} ${c.race} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [attrFilter, eraFilter, onlyOwned, onlyScripted, ownedCards, query, typeFilter]);

  const handleCreate = (
    fromStarter: 'YUGI' | 'KAIBA' | 'EMPTY',
    formatId: FormatId = 'CLASSIC_DM',
  ) => {
    playSfx('click');
    const created = createDeck({
      name:
        fromStarter === 'YUGI'
          ? 'Moj Yugi Špil'
          : fromStarter === 'KAIBA'
            ? 'Moj Kaiba Špil'
            : `Novi Špil #${decks.length + 1}`,
      formatId,
      character: fromStarter === 'KAIBA' ? 'KAIBA' : 'YUGI',
      fromStarter,
    });
    setSelectedDeckId(created.id);
  };

  const addCardToDeck = (cardId: number) => {
    if (!activeDeck) return;
    const limits = DECK_LIMITS[activeDeck.formatId];
    const currentCopies = copyMap.get(cardId) ?? 0;
    if (currentCopies >= limits.maxCopies) return;

    const isExtra = isExtraDeckCard(cardId);
    if (isExtra) {
      if (activeDeck.extraDeck.length >= limits.maxExtra) return;
      playSfx('draw');
      updateDeck({
        ...activeDeck,
        extraDeck: [...activeDeck.extraDeck, cardId],
      });
    } else {
      if (activeDeck.mainDeck.length >= limits.maxMain) return;
      playSfx('draw');
      updateDeck({
        ...activeDeck,
        mainDeck: [...activeDeck.mainDeck, cardId],
      });
    }
  };

  const removeCardFromDeck = (cardId: number, section: 'MAIN' | 'EXTRA') => {
    if (!activeDeck) return;
    playSfx('click');
    if (section === 'EXTRA') {
      const idx = activeDeck.extraDeck.indexOf(cardId);
      if (idx === -1) return;
      const next = [...activeDeck.extraDeck];
      next.splice(idx, 1);
      updateDeck({ ...activeDeck, extraDeck: next });
    } else {
      const idx = activeDeck.mainDeck.indexOf(cardId);
      if (idx === -1) return;
      const next = [...activeDeck.mainDeck];
      next.splice(idx, 1);
      updateDeck({ ...activeDeck, mainDeck: next });
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            Deck Builder &amp; Kolekcija
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Sastavi špilove iz {DM_CARDS_LIST.length} YGOPRODeck DM karata (max 3 kopije). Drži bilo koju kartu za uvećani prikaz!
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleCreate('YUGI', 'CLASSIC_DM')}
            className="rounded-xl border border-violet-400/40 bg-violet-500/15 hover:bg-violet-500/25 px-3 py-1.5 text-xs font-bold text-violet-200 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Kloniraj Yugi
          </button>
          <button
            type="button"
            onClick={() => handleCreate('KAIBA', 'CLASSIC_DM')}
            className="rounded-xl border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 px-3 py-1.5 text-xs font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Kloniraj Kaiba
          </button>
          <button
            type="button"
            onClick={() => handleCreate('EMPTY', 'SPEED_DUEL')}
            className="rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Prazan špil
          </button>
        </div>
      </div>

      {/* Saved Decks Selector Strip */}
      {decks.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {decks.map((d) => {
            const active = activeDeck?.id === d.id;
            const v = validateDeck(d.mainDeck, d.extraDeck, d.formatId);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setSelectedDeckId(d.id);
                }}
                className={`rounded-xl border px-3 py-2 text-left shrink-0 flex items-center gap-2 transition cursor-pointer ${
                  active
                    ? 'border-amber-400 bg-amber-400/15'
                    : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                }`}
              >
                <img
                  src={
                    d.character === 'YUGI'
                      ? '/portraits/yugi.jpg'
                      : '/portraits/kaiba.jpg'
                  }
                  alt={d.character}
                  className="w-7 h-7 rounded-full object-cover border border-amber-400/50"
                />
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    {d.name}
                    {v.valid ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {d.formatId === 'CLASSIC_DM' ? 'Classic' : 'Speed'} ·{' '}
                    {d.mainDeck.length} + {d.extraDeck.length}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!activeDeck ? (
        <div className="rounded-3xl border border-dashed border-amber-400/35 bg-slate-900/70 p-8 text-center space-y-3">
          <Layers className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="text-base font-black text-white">
            Još nemaš sačuvan prilagođeni špil
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Kloniraj Yugi ili Kaiba špil kao polaznu osnovu, ili kreiraj potpuno
            novi špil od 220 dostupnih Duel Monsters karata (Exodia, Jinzo,
            Raigeki, Buster Blader, Magic Cylinder, Blue-Eyes Ultimate...).
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleCreate('YUGI', 'CLASSIC_DM')}
              className="rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer"
            >
              Započni od Yugi špila
            </button>
            <button
              type="button"
              onClick={() => handleCreate('KAIBA', 'SPEED_DUEL')}
              className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-xs font-bold text-sky-200 cursor-pointer"
            >
              Započni Speed Duel Kaiba
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: Current Deck Editor */}
          <div className="lg:col-span-5 rounded-2xl border border-amber-400/25 bg-slate-900/85 p-4 space-y-3">
            {/* Deck Name + Format + Character + Delete */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={activeDeck.name}
                onChange={(e) =>
                  updateDeck({ ...activeDeck, name: e.target.value })
                }
                className="flex-1 rounded-xl border border-white/10 bg-slate-950 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  deleteDeck(activeDeck.id);
                  setSelectedDeckId(null);
                }}
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-2 text-rose-300 cursor-pointer"
                title="Obriši špil"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
                {(['CLASSIC_DM', 'SPEED_DUEL'] as FormatId[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => updateDeck({ ...activeDeck, formatId: fmt })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      activeDeck.formatId === fmt
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400'
                    }`}
                  >
                    {fmt === 'CLASSIC_DM' ? 'Classic (40-60)' : 'Speed (20-30)'}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
                {(['YUGI', 'KAIBA'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => updateDeck({ ...activeDeck, character: ch })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      activeDeck.character === ch
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-400'
                    }`}
                  >
                    {ch === 'YUGI' ? 'Yugi' : 'Kaiba'}
                  </button>
                ))}
              </div>
            </div>

            {/* Validation Status */}
            {validation && (
              <div
                className={`rounded-xl border p-2.5 text-xs ${
                  validation.valid
                    ? 'border-emerald-400/35 bg-emerald-950/35 text-emerald-200'
                    : 'border-amber-400/35 bg-amber-950/35 text-amber-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    {validation.valid ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    )}
                    {validation.valid
                      ? 'Špil je validan i spreman za Arenu!'
                      : 'Špil još nije validan'}
                  </span>
                  <span className="font-mono">
                    {validation.counts.main}/{DECK_LIMITS[activeDeck.formatId].minMain}
                  </span>
                </div>
                <div className="flex gap-2 text-[10px] text-slate-300 mt-1">
                  <span>Mon: {validation.counts.monsters}</span>
                  <span>Spell: {validation.counts.spells}</span>
                  <span>Trap: {validation.counts.traps}</span>
                  <span>Extra: {validation.counts.extra}</span>
                </div>
                {!validation.valid && (
                  <ul className="mt-1.5 space-y-0.5 text-[11px] text-amber-200/90">
                    {validation.errors.slice(0, 2).map((err, i) => (
                      <li key={i}>• {err}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Main Deck Cards (Tap to remove 1 copy, Hold to Zoom) */}
            <div>
              <div className="text-[11px] uppercase tracking-widest text-amber-300 font-bold mb-1.5">
                Main Deck ({activeDeck.mainDeck.length}) — tap uklanja 1 kopiju
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-64 overflow-y-auto p-1.5 rounded-xl bg-slate-950/70 border border-white/5">
                {groupedMain.map(({ def, count }) => (
                  <YugiohCard
                    key={def.id}
                    cardId={def.id}
                    size="xs"
                    badge={`×${count}`}
                    onClick={() => removeCardFromDeck(def.id, 'MAIN')}
                  />
                ))}
                {groupedMain.length === 0 && (
                  <span className="text-xs text-slate-500 p-4">
                    Dodaj karte iz kolekcije desno/ispod.
                  </span>
                )}
              </div>
            </div>

            {/* Extra Deck */}
            <div>
              <div className="text-[11px] uppercase tracking-widest text-purple-300 font-bold mb-1.5">
                Extra Deck ({activeDeck.extraDeck.length}/
                {DECK_LIMITS[activeDeck.formatId].maxExtra})
              </div>
              <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-950/70 border border-white/5 min-h-[4.5rem]">
                {groupedExtra.map(({ def, count }) => (
                  <YugiohCard
                    key={def.id}
                    cardId={def.id}
                    size="xs"
                    badge={`×${count}`}
                    onClick={() => removeCardFromDeck(def.id, 'EXTRA')}
                  />
                ))}
                {groupedExtra.length === 0 && (
                  <span className="text-[11px] text-slate-500 p-2">
                    Dodaj Fusion čudovišta (Gaia the Dragon Champion, Blue-Eyes Ultimate...)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: 220-Card YGOPRODeck Collection Browser */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Pretraži 220 DM karata..."
                  className="w-full rounded-xl border border-white/10 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <select
                value={attrFilter}
                onChange={(e) =>
                  setAttrFilter(e.target.value as Attribute | 'ALL')
                }
                className="rounded-xl border border-white/10 bg-slate-950 px-2.5 py-2 text-xs font-semibold text-slate-200"
              >
                <option value="ALL">Svi atributi</option>
                <option value="DARK">DARK</option>
                <option value="LIGHT">LIGHT</option>
                <option value="EARTH">EARTH</option>
                <option value="WATER">WATER</option>
                <option value="FIRE">FIRE</option>
                <option value="WIND">WIND</option>
              </select>

              <button
                type="button"
                onClick={() => setOnlyScripted((v) => !v)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  onlyScripted
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-slate-950 text-slate-400'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Sa efektom
              </button>
            </div>

            {/* Type & Era & Collection Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['ALL', 'Sve ere'],
                  ['DM', 'DM'],
                  ['GX', 'GX'],
                ] as ['ALL' | 'DM' | 'GX', string][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEraFilter(k)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                    eraFilter === k
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setOnlyOwned((v) => !v)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                  onlyOwned
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-white/10 bg-slate-950 text-slate-400'
                }`}
              >
                Samo iz paketića
              </button>
              {(
                [
                  ['ALL', 'Sve'],
                  ['MONSTER', 'Monster'],
                  ['FUSION', 'Fusion'],
                  ['FLIP', 'Flip'],
                  ['SPELL', 'Spell'],
                  ['TRAP', 'Trap'],
                ] as [TypeFilter, string][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTypeFilter(k)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border cursor-pointer ${
                    typeFilter === k
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
              <span className="ml-auto text-[11px] text-slate-400 self-center">
                {filteredCatalog.length} karata
              </span>
            </div>

            {/* Catalog Grid (Tap adds 1 copy, Hold zooms!) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-[56vh] overflow-y-auto pr-1">
              {filteredCatalog.map((card) => {
                const count = copyMap.get(card.id) ?? 0;
                const maxed = count >= DECK_LIMITS[activeDeck.formatId].maxCopies;
                return (
                  <div
                    key={card.id}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 transition ${
                      count > 0
                        ? 'border-amber-400/40 bg-amber-400/8'
                        : 'border-white/5 bg-slate-950/60'
                    }`}
                  >
                    <YugiohCard
                      cardId={card.id}
                      size="sm"
                      badge={count > 0 ? `${count}/3` : undefined}
                      disabled={maxed}
                      onClick={() => addCardToDeck(card.id)}
                    />
                    <div className="text-[10px] font-bold text-slate-200 text-center line-clamp-1 w-full">
                      {card.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
