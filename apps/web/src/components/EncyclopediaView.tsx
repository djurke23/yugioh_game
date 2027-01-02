import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CHARACTER_LIST,
  DM_CARDS,
  getCardDefinition,
  getCharacter,
  getCharacterDeckForFormat,
  type CardDefinition,
  type CharacterId,
  type FormatId,
} from '@yugioh/shared';
import {
  BookOpen,
  Check,
  CopyPlus,
  Layers,
  Search,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { useDeckStore } from '../stores/deckStore';
import { playSfx } from '../utils/soundFx';
import {
  AttributeBadge,
  LevelStars,
  SpellTrapSubTypeBadge,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

type CodexTab = 'CARDS' | 'DECKS';
type CardFilter =
  | 'ALL'
  | 'MONSTER'
  | 'FUSION'
  | 'SYNCHRO'
  | 'XYZ'
  | 'PENDULUM'
  | 'LINK'
  | 'TUNER'
  | 'RITUAL'
  | 'FLIP'
  | 'SPELL'
  | 'TRAP';
type SortMode = 'ATK' | 'DEF' | 'LEVEL' | 'NAME';

export function EncyclopediaView() {
  const createFromCharacter = useDeckStore((s) => s.createFromCharacter);

  const [tab, setTab] = useState<CodexTab>('CARDS');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CardFilter>('ALL');
  const [eraFilter, setEraFilter] = useState<'ALL' | 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS' | 'SEVENS' | 'GORUSH'>('ALL');
  const [sortBy, setSortBy] = useState<SortMode>('ATK');
  const [deckCharId, setDeckCharId] = useState<CharacterId>('yugi');
  const [deckFormat, setDeckFormat] = useState<FormatId>('CLASSIC_DM');
  const [detailCard, setDetailCard] = useState<CardDefinition | null>(null);
  const [clonedNotice, setClonedNotice] = useState(false);

  const allCards = useMemo(() => Object.values(DM_CARDS), []);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCards
      .filter((c) => {
        if (eraFilter !== 'ALL' && c.era !== eraFilter) return false;
        if (filter === 'MONSTER' && c.cardType !== 'MONSTER') return false;
        if (filter === 'FUSION' && c.frameType !== 'fusion') return false;
        if (filter === 'SYNCHRO' && c.frameType !== 'synchro') return false;
        if (filter === 'XYZ' && c.frameType !== 'xyz') return false;
        if (filter === 'PENDULUM' && c.frameType !== 'pendulum') return false;
        if (filter === 'LINK' && c.frameType !== 'link') return false;
        if (filter === 'RITUAL' && c.frameType !== 'ritual') return false;
        if (filter === 'TUNER' && !c.subtypes?.includes('Tuner')) return false;
        if (filter === 'FLIP' && !c.subtypes?.includes('Flip')) return false;
        if (filter === 'SPELL' && c.cardType !== 'SPELL') return false;
        if (filter === 'TRAP' && c.cardType !== 'TRAP') return false;
        if (q) {
          const hay =
            `${c.name} ${c.race} ${c.attribute ?? ''} ${c.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NAME') return a.name.localeCompare(b.name);
        if (sortBy === 'LEVEL') return (b.level ?? -1) - (a.level ?? -1);
        if (sortBy === 'DEF') return (b.def ?? -1) - (a.def ?? -1);
        return (b.atk ?? -1) - (a.atk ?? -1);
      });
  }, [allCards, eraFilter, filter, query, sortBy]);

  const charProfile = getCharacter(deckCharId);
  const activeDeck = getCharacterDeckForFormat(charProfile, deckFormat);

  const groupedMainDeck = useMemo(() => {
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

  const deckStats = useMemo(() => {
    let monsters = 0;
    let spells = 0;
    let traps = 0;
    for (const id of activeDeck.mainDeck) {
      const def = getCardDefinition(id);
      if (def.cardType === 'MONSTER') monsters++;
      else if (def.cardType === 'SPELL') spells++;
      else traps++;
    }
    return {
      total: activeDeck.mainDeck.length,
      extra: activeDeck.extraDeck.length,
      monsters,
      spells,
      traps,
    };
  }, [activeDeck]);

  const handleCloneToBuilder = () => {
    playSfx('ace_summon');
    createFromCharacter(deckCharId, deckFormat);
    setClonedNotice(true);
    setTimeout(() => setClonedNotice(false), 2200);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            Enciklopedija Karata &amp; Špilova
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Pregled svih {allCards.length} DM, GX, 5D&apos;s &amp; ZEXAL karata i kanonskih špilova za svih {CHARACTER_LIST.length} likova.
          </p>
        </div>

        <div className="inline-flex md-panel p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setTab('CARDS');
            }}
            className={`px-3.5 py-1.5 text-xs font-display font-bold uppercase tracking-wider transition cursor-pointer ${
              tab === 'CARDS'
                ? 'ygo-btn-gold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Sve Karte ({allCards.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setTab('DECKS');
            }}
            className={`px-3.5 py-1.5 text-xs font-display font-bold uppercase tracking-wider transition cursor-pointer ${
              tab === 'DECKS'
                ? 'ygo-btn-gold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Špilovi ({CHARACTER_LIST.length})
          </button>
        </div>
      </div>

      {tab === 'CARDS' ? (
        <div className="space-y-3">
          {/* Search & Sort */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pretraži po imenu, tipu ili efektu..."
                className="w-full rounded-xl border border-white/10 bg-slate-900/90 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-400/60"
            >
              <option value="ATK">Sort: Najveći ATK</option>
              <option value="DEF">Sort: Najveći DEF</option>
              <option value="LEVEL">Sort: Nivo (★)</option>
              <option value="NAME">Sort: A–Z</option>
            </select>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['ALL', 'Sve ere'],
                ['DM', 'DM'],
                ['GX', 'GX'],
                ['5DS', "5D's"],
                ['ZEXAL', 'ZEXAL'],
                ['ARCV', 'ARC-V'],
                ['VRAINS', 'VRAINS'],
                ['SEVENS', 'SEVENS'],
                ['GORUSH', 'GO RUSH'],
              ] as ['ALL' | 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS' | 'SEVENS' | 'GORUSH', string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setEraFilter(k);
                }}
                className={`rounded-full px-3 py-1 text-xs font-bold border transition cursor-pointer ${
                  eraFilter === k
                    ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                    : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
            {(
              [
                ['ALL', 'Sve'],
                ['MONSTER', 'Monster'],
                ['FUSION', 'Fusion'],
                ['SYNCHRO', 'Synchro'],
                ['XYZ', 'Xyz'],
                ['PENDULUM', 'Pendulum'],
                ['LINK', 'Link'],
                ['TUNER', 'Tuner'],
                ['RITUAL', 'Ritual'],
                ['FLIP', 'Flip'],
                ['SPELL', 'Spell'],
                ['TRAP', 'Trap'],
              ] as [CardFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setFilter(key);
                }}
                className={`rounded-full px-3 py-1 text-xs font-bold border transition cursor-pointer ${
                  filter === key
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Card Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 pt-1">
            {filteredCards.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  playSfx('click');
                  setDetailCard(c);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/5 bg-slate-900/60 hover:border-amber-400/40 p-2 transition cursor-pointer"
              >
                <YugiohCard cardId={c.id} size="md" disabled />
                <div className="text-[11px] font-bold text-slate-100 text-center line-clamp-1 w-full">
                  {c.name}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  {c.cardType === 'MONSTER' ? (
                    <>
                      {c.level ? <LevelStars level={c.level} compact /> : null}
                      <span>
                        {c.atk}/{c.def}
                      </span>
                    </>
                  ) : (
                    <SpellTrapSubTypeBadge
                      cardType={c.cardType}
                      spellType={c.spellType}
                      trapType={c.trapType}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 7-Character Deck Selector */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-3 space-y-3">
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {CHARACTER_LIST.map((ch) => {
                const active = deckCharId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setDeckCharId(ch.id);
                      setClonedNotice(false);
                    }}
                    className={`rounded-xl p-1.5 border flex flex-col items-center gap-1 transition cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <img
                      src={ch.portraitUrl}
                      alt={ch.name}
                      className="w-9 h-9 rounded-full object-cover border-2"
                      style={{ borderColor: ch.accentColor }}
                    />
                    <span className="text-[10px] font-bold text-white truncate w-full text-center">
                      {ch.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeckFormat('CLASSIC_DM')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    deckFormat === 'CLASSIC_DM'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  Classic (40)
                </button>
                <button
                  type="button"
                  onClick={() => setDeckFormat('SPEED_DUEL')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    deckFormat === 'SPEED_DUEL'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  Speed Duel (20)
                </button>
              </div>

              <button
                type="button"
                onClick={handleCloneToBuilder}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
              >
                {clonedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Dodato u tvoje špilove!
                  </>
                ) : (
                  <>
                    <CopyPlus className="w-3.5 h-3.5" />
                    Kloniraj u Deck Builder
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Deck Summary Banner */}
          <div
            className="rounded-2xl border border-amber-400/25 p-4 flex items-center gap-4"
            style={{
              background: `linear-gradient(135deg, ${charProfile.accentColor}2e 0%, rgba(15,23,42,0.92) 70%)`,
            }}
          >
            <YugiohCard
              cardId={charProfile.aceCardId}
              size="sm"
              onClick={() =>
                setDetailCard(getCardDefinition(charProfile.aceCardId))
              }
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-widest text-amber-300 font-bold">
                  {charProfile.name}
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black text-slate-200">
                  {charProfile.era}
                </span>
              </div>
              <div className="text-base font-black text-white truncate">
                {charProfile.title}
              </div>
              <div className="flex flex-wrap gap-2 mt-2 text-[11px] font-semibold">
                <span className="rounded bg-amber-400/15 text-amber-200 px-2 py-0.5">
                  Main: {deckStats.total}
                </span>
                <span className="rounded bg-orange-500/15 text-orange-200 px-2 py-0.5">
                  Monsters: {deckStats.monsters}
                </span>
                <span className="rounded bg-teal-500/15 text-teal-200 px-2 py-0.5">
                  Spells: {deckStats.spells}
                </span>
                <span className="rounded bg-pink-500/15 text-pink-200 px-2 py-0.5">
                  Traps: {deckStats.traps}
                </span>
                <span className="rounded bg-purple-500/20 text-purple-200 px-2 py-0.5">
                  Extra: {deckStats.extra}
                </span>
              </div>
            </div>
          </div>

          {/* Extra Deck Section */}
          {activeDeck.extraDeck.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-widest text-purple-300 font-bold mb-2 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Extra Deck (Fusion)
              </div>
              <div className="flex flex-wrap gap-3">
                {activeDeck.extraDeck.map((id, i) => {
                  const def = getCardDefinition(id);
                  return (
                    <div
                      key={`${id}_${i}`}
                      onClick={() => {
                        playSfx('click');
                        setDetailCard(def);
                      }}
                      className="flex items-center gap-3 rounded-xl border border-purple-400/30 bg-purple-950/30 p-2.5 cursor-pointer hover:border-purple-300"
                    >
                      <YugiohCard cardId={id} size="sm" disabled />
                      <div>
                        <div className="font-bold text-sm text-white">
                          {def.name}
                        </div>
                        <div className="text-xs text-purple-200 mt-0.5">
                          ATK {def.atk} / DEF {def.def}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 max-w-xs line-clamp-2">
                          {def.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Deck List */}
          <div>
            <div className="text-xs uppercase tracking-widest text-amber-300 font-bold mb-2">
              Main Deck ({deckStats.total} karata)
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
              {groupedMainDeck.map(({ def, count }) => (
                <div
                  key={def.id}
                  onClick={() => {
                    playSfx('click');
                    setDetailCard(def);
                  }}
                  className="flex flex-col items-center gap-1 rounded-xl border border-white/5 bg-slate-900/70 hover:border-amber-400/40 p-2 cursor-pointer transition"
                >
                  <YugiohCard
                    cardId={def.id}
                    size="sm"
                    badge={`×${count}`}
                    disabled
                  />
                  <div className="text-[10px] font-bold text-slate-200 text-center line-clamp-1 w-full">
                    {def.name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Card Detail Modal (portaled to body so bottom dock never clips it) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {detailCard && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDetailCard(null)}
                className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
              >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-slate-900 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-slate-950/70">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-sm truncate pr-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="truncate">{detailCard.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailCard(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 flex flex-col items-center text-center gap-3.5">
                <YugiohCard cardId={detailCard.id} size="lg" disabled />

                <div className="space-y-1.5 flex flex-col items-center">
                  {detailCard.cardType === 'MONSTER' ? (
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      {detailCard.attribute && (
                        <AttributeBadge
                          attribute={detailCard.attribute}
                          size="xs"
                          showLabel
                        />
                      )}
                      {detailCard.level ? (
                        <LevelStars level={detailCard.level} />
                      ) : null}
                      <span className="text-xs font-bold text-amber-200">
                        · {detailCard.race}
                      </span>
                    </div>
                  ) : (
                    <SpellTrapSubTypeBadge
                      cardType={detailCard.cardType}
                      spellType={detailCard.spellType}
                      trapType={detailCard.trapType}
                    />
                  )}
                  {detailCard.cardType === 'MONSTER' && (
                    <div className="flex items-center justify-center gap-4 text-sm font-mono font-black pt-1">
                      <span className="flex items-center gap-1 text-amber-300">
                        <Swords className="w-4 h-4" /> ATK {detailCard.atk}
                      </span>
                      <span className="flex items-center gap-1 text-sky-300">
                        <Shield className="w-4 h-4" /> DEF {detailCard.def}
                      </span>
                    </div>
                  )}
                </div>

                <div className="w-full rounded-2xl bg-slate-950/80 border border-white/10 p-3.5 text-left text-xs text-slate-200 leading-relaxed max-h-40 overflow-y-auto">
                  {detailCard.description}
                </div>

                <div className="text-[10px] font-mono text-slate-500">
                  YGOPRODeck ID: #{detailCard.id} · Era: {detailCard.era}
                </div>
              </div>
            </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
