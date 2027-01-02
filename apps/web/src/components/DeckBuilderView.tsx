import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CHARACTER_LIST,
  DECK_LIMITS,
  DM_CARDS_LIST,
  getCardDefinition,
  getCharacter,
  isExtraDeckCard,
  validateDeck,
  validateRetroBanlist,
  type Attribute,
  type CharacterId,
  type CustomDeck,
  type FormatId,
  type RetroFormatId,
} from '@yugioh/shared';
import { getRegisteredCardIds } from '@yugioh/engine';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Dices,
  Download,
  Layers,
  Plus,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { exportDeckCode, useDeckStore } from '../stores/deckStore';
import { useDuelStore } from '../stores/duelStore';
import { useProgressionStore } from '../stores/progressionStore';
import { playSfx } from '../utils/soundFx';
import {
  CraftPointIcon,
  YgoMonsterSealIcon,
  YgoSpellSealIcon,
  YgoTrapSealIcon,
  YgoWarningSealIcon,
} from './YgoIcons';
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

type TypeFilter =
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

const DECK_BOX_COLORS = [
  { id: '#fbbf24', label: 'Zlato' },
  { id: '#38bdf8', label: 'Kaiba Plava' },
  { id: '#a855f7', label: 'Dark Magic' },
  { id: '#ef4444', label: 'Slifer Crvena' },
  { id: '#10b981', label: 'Pendulum Smaragd' },
];

/** Exact Hypergeometric probability of drawing >= 1 of K target cards in n draws from deck size N */
function hypergeoAtLeastOne(N: number, K: number, n = 5): number {
  if (N <= 0 || K <= 0 || n <= 0) return 0;
  if (K >= N || N - K < n) return 100;
  let probZero = 1;
  for (let i = 0; i < n; i++) {
    probZero *= (N - K - i) / (N - i);
  }
  return Math.round((1 - probZero) * 1000) / 10;
}

function shuffleCopy<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function DeckBuilderView() {
  const decks = useDeckStore((s) => s.decks);
  const createDeck = useDeckStore((s) => s.createDeck);
  const createFromCharacter = useDeckStore((s) => s.createFromCharacter);
  const importDeck = useDeckStore((s) => s.importDeck);
  const updateDeck = useDeckStore((s) => s.updateDeck);
  const deleteDeck = useDeckStore((s) => s.deleteDeck);
  const startPracticeDuel = useDuelStore((s) => s.startPracticeDuel);

  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(
    decks[0]?.id ?? null,
  );
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [eraFilter, setEraFilter] = useState<'ALL' | 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS' | 'SEVENS' | 'GORUSH'>('ALL');
  const [attrFilter, setAttrFilter] = useState<Attribute | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortMode>('ATK');
  const [onlyScripted, setOnlyScripted] = useState(false);
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [addTarget, setAddTarget] = useState<'MAIN' | 'SIDE'>('MAIN');
  const [retroCheck, setRetroCheck] = useState<'NONE' | RetroFormatId>('NONE');

  const [showTemplates, setShowTemplates] = useState(false);
  const [templateFormat, setTemplateFormat] = useState<FormatId>('CLASSIC_DM');
  const [testHand, setTestHand] = useState<number[] | null>(null);
  const [testPool, setTestPool] = useState<number[]>([]);
  const [ioModal, setIoModal] = useState<'EXPORT' | 'IMPORT' | null>(null);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const ownedCards = useProgressionStore((s) => s.ownedCards);
  const craftPoints = useProgressionStore((s) => s.craftPoints);
  const craftCard = useProgressionStore((s) => s.craftCard);
  const dismantleExcessCards = useProgressionStore(
    (s) => s.dismantleExcessCards,
  );
  const [craftMessage, setCraftMessage] = useState<string | null>(null);
  const excessCopies = Object.values(ownedCards).reduce(
    (acc, n) => acc + Math.max(0, n - 3),
    0,
  );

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

  const retroReport = useMemo(() => {
    if (!activeDeck || retroCheck === 'NONE') return null;
    return validateRetroBanlist(
      activeDeck.mainDeck,
      activeDeck.extraDeck,
      retroCheck,
    );
  }, [activeDeck, retroCheck]);

  const copyMap = useMemo(() => {
    const map = new Map<number, number>();
    if (!activeDeck) return map;
    for (const id of [
      ...activeDeck.mainDeck,
      ...activeDeck.extraDeck,
      ...(activeDeck.sideDeck ?? []),
    ]) {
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

  const groupedSide = useMemo(() => {
    if (!activeDeck) return [];
    const counts = new Map<number, number>();
    for (const id of activeDeck.sideDeck ?? []) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      def: getCardDefinition(id),
      count,
    }));
  }, [activeDeck]);

  // Deck Analytics (Type ratio + Monster Level Curve)
  const analytics = useMemo(() => {
    if (!activeDeck) return null;
    let monsters = 0;
    let spells = 0;
    let traps = 0;
    let lv1to4 = 0;
    let lv5to6 = 0;
    let lv7plus = 0;
    for (const id of activeDeck.mainDeck) {
      const def = getCardDefinition(id);
      if (def.cardType === 'MONSTER') {
        monsters++;
        const lv = def.level ?? 4;
        if (lv <= 4) lv1to4++;
        else if (lv <= 6) lv5to6++;
        else lv7plus++;
      } else if (def.cardType === 'SPELL') {
        spells++;
      } else {
        traps++;
      }
    }
    const total = Math.max(1, activeDeck.mainDeck.length);
    const tributeRatio = monsters > 0 ? (lv5to6 + lv7plus) / monsters : 0;
    const drawN = activeDeck.formatId === 'CLASSIC_DM' ? 5 : 4;
    return {
      monsters,
      spells,
      traps,
      lv1to4,
      lv5to6,
      lv7plus,
      monPct: Math.round((monsters / total) * 100),
      spellPct: Math.round((spells / total) * 100),
      trapPct: Math.round((traps / total) * 100),
      probStarter: hypergeoAtLeastOne(activeDeck.mainDeck.length, lv1to4, drawN),
      probSpell: hypergeoAtLeastOne(activeDeck.mainDeck.length, spells, drawN),
      probTrap: hypergeoAtLeastOne(activeDeck.mainDeck.length, traps, drawN),
      highBrickRisk: monsters >= 6 && tributeRatio > 0.42,
    };
  }, [activeDeck]);

  // One-Tap Auto-Synergy Suggestions based on the deck's dominant Race / Era / Archetype
  const synergySuggestions = useMemo(() => {
    if (!activeDeck || activeDeck.mainDeck.length === 0) return [];
    const raceCounts = new Map<string, number>();
    const eraCounts = new Map<string, number>();
    for (const id of [...activeDeck.mainDeck, ...activeDeck.extraDeck]) {
      const def = getCardDefinition(id);
      if (def.cardType === 'MONSTER') {
        raceCounts.set(def.race, (raceCounts.get(def.race) ?? 0) + 1);
      }
      eraCounts.set(def.era, (eraCounts.get(def.era) ?? 0) + 1);
    }
    const topRace = [...raceCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const topEra = [...eraCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const STAPLE_BOOST = new Set([12580477, 83764718, 44095762, 5318639, 14558127, 97268402, 10045474, 24094653]);

    return DM_CARDS_LIST.filter((c) => (copyMap.get(c.id) ?? 0) < 3)
      .map((c) => {
        let score = 0;
        if (topRace && c.race === topRace) score += 4;
        if (topEra && c.era === topEra) score += 3;
        if (STAPLE_BOOST.has(c.id)) score += 3;
        if (SCRIPTED_IDS.has(c.id)) score += 1;
        return { card: c, score };
      })
      .filter((x) => x.score >= 4)
      .sort((a, b) => b.score - a.score || (b.card.atk ?? 0) - (a.card.atk ?? 0))
      .slice(0, 6)
      .map((x) => x.card);
  }, [activeDeck, copyMap]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DM_CARDS_LIST.filter((c) => {
      if (typeFilter === 'MONSTER' && c.cardType !== 'MONSTER') return false;
      if (typeFilter === 'FUSION' && c.frameType !== 'fusion') return false;
      if (typeFilter === 'SYNCHRO' && c.frameType !== 'synchro') return false;
      if (typeFilter === 'XYZ' && c.frameType !== 'xyz') return false;
      if (typeFilter === 'PENDULUM' && c.frameType !== 'pendulum') return false;
      if (typeFilter === 'LINK' && c.frameType !== 'link') return false;
      if (typeFilter === 'RITUAL' && c.frameType !== 'ritual') return false;
      if (typeFilter === 'TUNER' && !c.subtypes?.includes('Tuner')) return false;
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
    }).sort((a, b) => {
      if (sortBy === 'NAME') return a.name.localeCompare(b.name);
      if (sortBy === 'LEVEL') return (b.level ?? -1) - (a.level ?? -1);
      if (sortBy === 'DEF') return (b.def ?? -1) - (a.def ?? -1);
      return (b.atk ?? -1) - (a.atk ?? -1);
    });
  }, [
    attrFilter,
    eraFilter,
    onlyOwned,
    onlyScripted,
    ownedCards,
    query,
    sortBy,
    typeFilter,
  ]);

  const handleCloneCharacter = (charId: CharacterId, formatId: FormatId) => {
    playSfx('ace_summon');
    const created = createFromCharacter(charId, formatId);
    setSelectedDeckId(created.id);
    setShowTemplates(false);
    setTestHand(null);
  };

  const handleCreateEmpty = (formatId: FormatId = 'SPEED_DUEL') => {
    playSfx('click');
    const created = createDeck({
      name: `Novi Špil #${decks.length + 1}`,
      formatId,
      character: 'YUGI',
      characterId: 'yugi',
      fromStarter: 'EMPTY',
    });
    setSelectedDeckId(created.id);
    setTestHand(null);
  };

  const addCardToDeck = (cardId: number) => {
    if (!activeDeck) return;
    const limits = DECK_LIMITS[activeDeck.formatId];
    const currentCopies = copyMap.get(cardId) ?? 0;
    if (currentCopies >= limits.maxCopies) return;

    if (addTarget === 'SIDE') {
      const side = activeDeck.sideDeck ?? [];
      if (side.length >= 15) return;
      playSfx('draw');
      updateDeck({
        ...activeDeck,
        sideDeck: [...side, cardId],
      });
      return;
    }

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
        coverCardId: activeDeck.coverCardId ?? cardId,
        mainDeck: [...activeDeck.mainDeck, cardId],
      });
    }
  };

  const removeCardFromDeck = (cardId: number, section: 'MAIN' | 'EXTRA' | 'SIDE') => {
    if (!activeDeck) return;
    playSfx('click');
    if (section === 'SIDE') {
      const side = activeDeck.sideDeck ?? [];
      const idx = side.indexOf(cardId);
      if (idx === -1) return;
      const next = [...side];
      next.splice(idx, 1);
      updateDeck({ ...activeDeck, sideDeck: next });
    } else if (section === 'EXTRA') {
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

  const handleAutoFill = () => {
    if (!activeDeck) return;
    const limits = DECK_LIMITS[activeDeck.formatId];
    const needed = limits.minMain - activeDeck.mainDeck.length;
    if (needed <= 0) return;

    // Pick solid Lv4 monsters & staple spells/traps respecting 3-copy limit
    const counts = new Map<number, number>();
    for (const id of activeDeck.mainDeck) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    const candidates = DM_CARDS_LIST.filter((c) => {
      if (isExtraDeckCard(c.id)) return false;
      if (eraFilter !== 'ALL' && c.era !== eraFilter) return false;
      if (onlyOwned && (ownedCards[c.id] ?? 0) <= 0) return false;
      if (c.cardType === 'MONSTER' && (c.level ?? 4) > 4) return false;
      return true;
    }).sort((a, b) => (b.atk ?? 1400) - (a.atk ?? 1400));

    const added: number[] = [];
    for (const card of candidates) {
      if (added.length >= needed) break;
      const have = counts.get(card.id) ?? 0;
      const maxToAdd = Math.min(2 - have, limits.maxCopies - have, needed - added.length);
      for (let i = 0; i < maxToAdd; i++) {
        added.push(card.id);
        counts.set(card.id, (counts.get(card.id) ?? 0) + 1);
      }
    }

    if (added.length > 0) {
      playSfx('spell');
      updateDeck({
        ...activeDeck,
        coverCardId: activeDeck.coverCardId ?? added[0],
        mainDeck: [...activeDeck.mainDeck, ...added],
      });
    }
  };

  const rollTestHand = () => {
    if (!activeDeck || activeDeck.mainDeck.length < 5) return;
    playSfx('draw');
    const shuffled = shuffleCopy(activeDeck.mainDeck);
    setTestHand(shuffled.slice(0, 5));
    setTestPool(shuffled.slice(5));
  };

  const drawOneMoreTest = () => {
    if (!testHand || testPool.length === 0) return;
    playSfx('draw');
    setTestHand([...testHand, testPool[0]]);
    setTestPool(testPool.slice(1));
  };

  const handleCopyDeckCode = async (asYdk: boolean) => {
    if (!activeDeck) return;
    const text = asYdk
      ? [
          '#created by Yu-Gi-Oh! Duel Arena',
          '#main',
          ...activeDeck.mainDeck,
          '#extra',
          ...activeDeck.extraDeck,
          '!side',
          ...(activeDeck.sideDeck ?? []),
        ].join('\n')
      : exportDeckCode(activeDeck);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(true);
      playSfx('click');
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // fallback ignored
    }
  };

  const handleImportSubmit = () => {
    const imported = importDeck(importText);
    if (!imported) {
      setImportError('Neispravan kod špila (podržani su YGO1:... kod ili .ydk ID lista).');
      return;
    }
    playSfx('victory');
    setSelectedDeckId(imported.id);
    setImportText('');
    setImportError(null);
    setIoModal(null);
  };

  const deckCharProfile = activeDeck
    ? getCharacter(
        (activeDeck.characterId as CharacterId) ??
          (activeDeck.character === 'KAIBA' ? 'kaiba' : 'yugi'),
      )
    : null;

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            Deck Builder Pro
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {DM_CARDS_LIST.length} DM · GX · 5D&apos;s · ZEXAL karata · GOAT/Edison Banlist · Test Ruka · Deljenje koda.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setShowTemplates((v) => !v);
            }}
            className={`ygo-btn-metal border px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition ${
              showTemplates
                ? 'border-amber-400 text-amber-200'
                : 'border-violet-400/50 text-violet-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Šabloni ({CHARACTER_LIST.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setImportError(null);
              setIoModal('IMPORT');
            }}
            className="ygo-btn-metal border border-sky-400/50 px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-sky-200 flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Uvezi kod
          </button>
          <button
            type="button"
            onClick={() => handleCreateEmpty('SPEED_DUEL')}
            className="ygo-btn-gold px-3.5 py-1.5 text-xs font-hud font-black text-slate-950 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            NOVI
          </button>
        </div>
      </div>

      {/* Character Template Cloner Drawer */}
      <AnimatePresence>
        {showTemplates && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="md-panel border-violet-400/45 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-black uppercase tracking-wider text-violet-200">
                  Kloniraj kanonski špil bilo kog lika
                </div>
                <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
                  {(['CLASSIC_DM', 'SPEED_DUEL', 'RUSH_DUEL'] as FormatId[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTemplateFormat(fmt)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        templateFormat === fmt
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400'
                      }`}
                    >
                      {fmt === 'CLASSIC_DM'
                        ? 'Classic (40)'
                        : fmt === 'SPEED_DUEL'
                          ? 'Speed (20)'
                          : 'Rush ∞ (20)'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {CHARACTER_LIST.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleCloneCharacter(ch.id, templateFormat)}
                    className="rounded-xl border border-white/10 hover:border-amber-400 bg-slate-950/75 p-2 flex flex-col items-center gap-1.5 transition cursor-pointer"
                  >
                    <img
                      src={ch.portraitUrl}
                      alt={ch.name}
                      className="w-11 h-11 rounded-full object-cover border-2"
                      style={{ borderColor: ch.accentColor }}
                    />
                    <div className="text-[11px] font-bold text-white truncate w-full text-center">
                      {ch.name.split(' ')[0]}
                    </div>
                    <span className="text-[9px] text-amber-300 font-semibold">
                      + Kloniraj
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Decks Selector Strip (with Deck Box Cover Card!) */}
      {decks.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {decks.map((d) => {
            const active = activeDeck?.id === d.id;
            const v = validateDeck(d.mainDeck, d.extraDeck, d.formatId);
            const coverDef = d.coverCardId
              ? getCardDefinition(d.coverCardId)
              : d.mainDeck[0]
                ? getCardDefinition(d.mainDeck[0])
                : null;
            const chProfile = getCharacter(
              (d.characterId as CharacterId) ??
                (d.character === 'KAIBA' ? 'kaiba' : 'yugi'),
            );
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setSelectedDeckId(d.id);
                  setTestHand(null);
                }}
                className={`rounded-xl border px-2.5 py-2 text-left shrink-0 flex items-center gap-2.5 transition cursor-pointer ${
                  active
                    ? 'bg-amber-400/15 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                    : 'bg-slate-900/75 hover:border-white/25'
                }`}
                style={{
                  borderColor: active
                    ? (d.deckBoxColor ?? '#fbbf24')
                    : d.deckBoxColor
                      ? `${d.deckBoxColor}55`
                      : 'rgba(255,255,255,0.1)',
                }}
              >
                <div className="relative shrink-0">
                  {coverDef?.imageUrl ? (
                    <img
                      src={coverDef.imageUrl}
                      alt={coverDef.name}
                      className="w-8 h-11 rounded object-cover border border-amber-400/50"
                    />
                  ) : (
                    <img
                      src={chProfile.portraitUrl}
                      alt={chProfile.name}
                      className="w-8 h-8 rounded-full object-cover border border-amber-400/50"
                    />
                  )}
                  <img
                    src={chProfile.portraitUrl}
                    alt={chProfile.name}
                    className="w-4 h-4 rounded-full object-cover border border-slate-950 absolute -bottom-1 -right-1"
                  />
                </div>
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
            Kloniraj špil bilo kog od 7 likova (Yugi, Kaiba, Joey, Mai, Pegasus,
            Marik, Jaden) kao bazu, ili uvezi špil putem koda!
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleCloneCharacter('yugi', 'CLASSIC_DM')}
              className="rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer"
            >
              Kloniraj Yugi (Classic)
            </button>
            <button
              type="button"
              onClick={() => handleCloneCharacter('jaden', 'SPEED_DUEL')}
              className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2 text-xs font-bold text-rose-200 cursor-pointer"
            >
              Kloniraj Jaden GX (Speed)
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: Current Deck Editor */}
          <div className="lg:col-span-5 rounded-2xl border border-amber-400/25 bg-slate-900/85 p-4 space-y-3">
            {/* Deck Name + Share + Delete */}
            <div className="flex items-center gap-2">
              {deckCharProfile && (
                <img
                  src={deckCharProfile.portraitUrl}
                  alt={deckCharProfile.name}
                  className="w-8 h-8 rounded-full object-cover border shrink-0"
                  style={{ borderColor: deckCharProfile.accentColor }}
                />
              )}
              <input
                type="text"
                value={activeDeck.name}
                onChange={(e) =>
                  updateDeck({ ...activeDeck, name: e.target.value })
                }
                className="flex-1 min-w-0 rounded-xl border border-white/10 bg-slate-950 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setCopiedCode(false);
                  setIoModal('EXPORT');
                }}
                className="rounded-xl border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 p-2 text-sky-300 cursor-pointer"
                title="Podeli / Izvezi špil"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  deleteDeck(activeDeck.id);
                  setSelectedDeckId(null);
                  setTestHand(null);
                }}
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-2 text-rose-300 cursor-pointer"
                title="Obriši špil"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Format + Character + Cover Card Picker */}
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

              <select
                value={
                  activeDeck.characterId ??
                  (activeDeck.character === 'KAIBA' ? 'kaiba' : 'yugi')
                }
                onChange={(e) => {
                  const cid = e.target.value as CharacterId;
                  updateDeck({
                    ...activeDeck,
                    characterId: cid,
                    character: cid === 'kaiba' ? 'KAIBA' : 'YUGI',
                  });
                }}
                className="rounded-xl border border-white/10 bg-slate-950 px-2.5 py-1 text-[11px] font-bold text-slate-200"
              >
                {CHARACTER_LIST.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Lik: {ch.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Cover Card selector + Quick Tools (Test Hand + Auto-Fill) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {groupedMain.length > 0 && (
                <div className="flex items-center gap-1 flex-1 min-w-[140px]">
                  <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <select
                    value={activeDeck.coverCardId ?? ''}
                    onChange={(e) =>
                      updateDeck({
                        ...activeDeck,
                        coverCardId: Number(e.target.value) || undefined,
                      })
                    }
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-2 py-1 text-[11px] font-semibold text-amber-200 truncate"
                    title="Naslovna karta špila (Cover)"
                  >
                    <option value="">Cover: Automatski</option>
                    {[...groupedMain, ...groupedExtra].map(({ def }) => (
                      <option key={def.id} value={def.id}>
                        Cover: {def.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                disabled={activeDeck.mainDeck.length < 5}
                onClick={rollTestHand}
                className="rounded-lg border border-indigo-400/40 bg-indigo-500/20 hover:bg-indigo-500/30 disabled:opacity-40 px-2.5 py-1 text-[11px] font-bold text-indigo-200 flex items-center gap-1 cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                Test Ruka (5)
              </button>

              <button
                type="button"
                disabled={!validation?.valid}
                onClick={() => {
                  playSfx('ace_summon');
                  startPracticeDuel(activeDeck);
                }}
                className="rounded-lg border border-emerald-400/55 bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-35 px-2.5 py-1 text-[11px] font-black text-emerald-200 flex items-center gap-1 cursor-pointer"
                title="Pokreni Solo Combo Practice protiv trening lutke!"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Solo Test Duel
              </button>

              {/* Deck Box Color Customizer */}
              <div className="flex items-center gap-1 ml-auto" title="Boja Deck Box-a">
                {DECK_BOX_COLORS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      updateDeck({ ...activeDeck, deckBoxColor: col.id });
                    }}
                    className={`w-4 h-4 rounded-full border cursor-pointer transition ${
                      (activeDeck.deckBoxColor ?? '#fbbf24') === col.id
                        ? 'scale-125 border-white'
                        : 'border-white/25 opacity-75'
                    }`}
                    style={{ background: col.id }}
                    title={`Deck Box: ${col.label}`}
                  />
                ))}
              </div>

              {activeDeck.mainDeck.length <
                DECK_LIMITS[activeDeck.formatId].minMain && (
                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="rounded-lg border border-emerald-400/40 bg-emerald-500/20 hover:bg-emerald-500/30 px-2.5 py-1 text-[11px] font-bold text-emerald-200 flex items-center gap-1 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Auto-Popuni
                </button>
              )}
            </div>

            {/* Test Opening Hand Tray */}
            <AnimatePresence>
              {testHand && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl border border-indigo-400/40 bg-indigo-950/40 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-black text-indigo-200 flex items-center gap-1">
                      <Dices className="w-3.5 h-3.5" />
                      Simulacija početne ruke ({testHand.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      {testPool.length > 0 && (
                        <button
                          type="button"
                          onClick={drawOneMoreTest}
                          className="rounded bg-indigo-500/30 hover:bg-indigo-500/50 px-2 py-0.5 text-[10px] font-bold text-indigo-100 cursor-pointer"
                        >
                          +1 Izvuci
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={rollTestHand}
                        className="rounded bg-amber-400/20 hover:bg-amber-400/30 px-2 py-0.5 text-[10px] font-bold text-amber-200 cursor-pointer"
                      >
                        Mešaj
                      </button>
                      <button
                        type="button"
                        onClick={() => setTestHand(null)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {testHand.map((id, idx) => (
                      <YugiohCard key={`${id}_${idx}`} cardId={id} size="xs" />
                    ))}
                  </div>
                  <div className="text-[10px] text-slate-300 flex items-center gap-1.5">
                    {testHand.some((id) => {
                      const d = getCardDefinition(id);
                      return d.cardType === 'MONSTER' && (d.level ?? 4) <= 4;
                    }) ? (
                      'Imaš bar 1 čudovište za Normal Summon (Lv 1–4) u 1. potezu!'
                    ) : (
                      <>
                        <YgoWarningSealIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Nemaš Lv 1–4 čudovište u početnoj ruci (moguć brick).</span>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Validation + Deck Analytics Bar */}
            {validation && analytics && (
              <div
                className={`rounded-xl border p-2.5 text-xs space-y-2 ${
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
                    {validation.counts.main}/
                    {DECK_LIMITS[activeDeck.formatId].minMain}
                  </span>
                </div>

                {/* Monster / Spell / Trap ratio bar */}
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-slate-950 overflow-hidden flex">
                    <div
                      className="bg-orange-400 transition-all"
                      style={{ width: `${analytics.monPct}%` }}
                    />
                    <div
                      className="bg-teal-400 transition-all"
                      style={{ width: `${analytics.spellPct}%` }}
                    />
                    <div
                      className="bg-pink-400 transition-all"
                      style={{ width: `${analytics.trapPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-300">
                    <span>
                      <strong className="text-orange-300">Mon:</strong>{' '}
                      {analytics.monsters} ·{' '}
                      <strong className="text-teal-300">Spell:</strong>{' '}
                      {analytics.spells} ·{' '}
                      <strong className="text-pink-300">Trap:</strong>{' '}
                      {analytics.traps}
                    </span>
                    <span className="font-mono text-slate-300 flex items-center gap-1">
                      <BarChart3 className="w-3 h-3 text-amber-300" />
                      ★1-4:{analytics.lv1to4} · ★5-6:{analytics.lv5to6} · ★7+:
                      {analytics.lv7plus}
                    </span>
                  </div>
                  {analytics.highBrickRisk && (
                    <div className="text-[10px] text-amber-300 font-semibold flex items-center gap-1.5">
                      <YgoWarningSealIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Visok udeo Tribute čudovišta (★5+) — dodaj više ★1–4 čudovišta.</span>
                    </div>
                  )}

                  {/* Hypergeometric Opening Hand Probability Strip */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-center font-hud text-[9.5px]">
                    <div className="rounded-lg bg-slate-950/75 border border-orange-400/30 px-1.5 py-1">
                      <div className="text-slate-400">★1–4 Starter</div>
                      <div className="text-orange-300 font-black">{analytics.probStarter}%</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/75 border border-teal-400/30 px-1.5 py-1">
                      <div className="text-slate-400">Spell u 1. ruci</div>
                      <div className="text-teal-300 font-black">{analytics.probSpell}%</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/75 border border-pink-400/30 px-1.5 py-1">
                      <div className="text-slate-400">Trap u 1. ruci</div>
                      <div className="text-pink-300 font-black">{analytics.probTrap}%</div>
                    </div>
                  </div>
                </div>

                {/* One-Tap Auto-Synergy Suggestions */}
                {synergySuggestions.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="text-[10px] font-hud font-bold uppercase text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Preporučene Sinergije (1-Klik Dodaj)
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {synergySuggestions.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => addCardToDeck(sc.id)}
                          className="shrink-0 rounded-lg border border-amber-400/35 bg-slate-950/85 hover:border-amber-300 px-2 py-1 text-[10px] font-bold text-slate-100 cursor-pointer flex items-center gap-1"
                          title={`Dodaj ${sc.name}`}
                        >
                          <Plus className="w-3 h-3 text-emerald-400" />
                          <span className="max-w-[115px] truncate">{sc.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!validation.valid && (
                  <ul className="space-y-0.5 text-[11px] text-amber-200/90">
                    {validation.errors.slice(0, 2).map((err, i) => (
                      <li key={i}>• {err}</li>
                    ))}
                  </ul>
                )}

                {/* Retro Banlist Validator (GOAT 2005 / Edison 2010) */}
                <div className="pt-1.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[10px] font-bold text-slate-300">
                    Retro Banlist provera:
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-950/90 border border-white/10 p-0.5">
                    {(
                      [
                        ['NONE', 'Slobodno'],
                        ['GOAT_2005', 'GOAT 2005'],
                        ['EDISON_2010', 'Edison 2010'],
                      ] as ['NONE' | RetroFormatId, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setRetroCheck(id);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                          retroCheck === id
                            ? 'bg-sky-400 text-slate-950'
                            : 'text-slate-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {retroReport && (
                  <div
                    className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                      retroReport.valid
                        ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30'
                        : 'bg-rose-500/15 text-rose-200 border border-rose-400/30'
                    }`}
                  >
                    {retroReport.valid ? (
                      <>✓ Špil je 100% legalan za {retroCheck === 'GOAT_2005' ? 'GOAT (2005)' : 'Edison (2010)'} banlistu!</>
                    ) : (
                      <ul className="space-y-0.5">
                        {retroReport.violations.slice(0, 3).map((v, idx) => (
                          <li key={idx} className="flex items-center gap-1">
                            <YgoWarningSealIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{v}</span>
                          </li>
                        ))}
                        {retroReport.violations.length > 3 && (
                          <li>… i još {retroReport.violations.length - 3} kršenja banliste.</li>
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Main Deck Cards (Tap to remove 1 copy, Hold to Zoom) */}
            <div>
              <div className="text-[11px] uppercase tracking-widest text-amber-300 font-bold mb-1.5">
                Main Deck ({activeDeck.mainDeck.length}) — tap uklanja 1 kopiju
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-60 overflow-y-auto p-1.5 rounded-xl bg-slate-950/70 border border-white/5">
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
                    Dodaj karte iz kolekcije desno/ispod ili klikni Auto-Popuni.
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
                    Dodaj Fusion / Synchro / Xyz / Link čudovišta...
                  </span>
                )}
              </div>
            </div>

            {/* Side Deck (0–15 cards for Online Best-of-3 Tournament Swaps!) */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="text-[11px] uppercase tracking-widest text-sky-300 font-bold">
                  Side Deck ({(activeDeck.sideDeck ?? []).length}/15 · BO3)
                </div>
                <div className="inline-flex rounded-lg bg-slate-950 border border-white/10 p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setAddTarget('MAIN')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      addTarget === 'MAIN'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400'
                    }`}
                  >
                    + Main/Extra
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddTarget('SIDE')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      addTarget === 'SIDE'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-400'
                    }`}
                  >
                    + Side
                  </button>
                </div>
              </div>
              <div
                className={`flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-950/70 border min-h-[3.75rem] ${
                  addTarget === 'SIDE' ? 'border-sky-400/60' : 'border-white/5'
                }`}
              >
                {groupedSide.map(({ def, count }) => (
                  <YugiohCard
                    key={def.id}
                    cardId={def.id}
                    size="xs"
                    badge={`×${count}`}
                    onClick={() => removeCardFromDeck(def.id, 'SIDE')}
                  />
                ))}
                {groupedSide.length === 0 && (
                  <span className="text-[11px] text-slate-500 p-1.5">
                    Prebaci na &quot;+ Side&quot; i dodaj do 15 karata (Hand Trapove, MST, zamke) za BO3 zamenu!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: 180-Card Verified YGOPRODeck Collection Browser */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Pretraži ${DM_CARDS_LIST.length} karata...`}
                  className="w-full rounded-xl border border-white/10 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex gap-1.5">
                <select
                  value={attrFilter}
                  onChange={(e) =>
                    setAttrFilter(e.target.value as Attribute | 'ALL')
                  }
                  className="rounded-xl border border-white/10 bg-slate-950 px-2 py-2 text-xs font-semibold text-slate-200"
                >
                  <option value="ALL">Atributi</option>
                  <option value="DARK">DARK</option>
                  <option value="LIGHT">LIGHT</option>
                  <option value="EARTH">EARTH</option>
                  <option value="WATER">WATER</option>
                  <option value="FIRE">FIRE</option>
                  <option value="WIND">WIND</option>
                  <option value="DIVINE">DIVINE</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  className="rounded-xl border border-white/10 bg-slate-950 px-2 py-2 text-xs font-semibold text-amber-200"
                >
                  <option value="ATK">Sort: ATK</option>
                  <option value="DEF">Sort: DEF</option>
                  <option value="LEVEL">Sort: Nivo ★</option>
                  <option value="NAME">Sort: A–Z</option>
                </select>

                <button
                  type="button"
                  onClick={() => setOnlyScripted((v) => !v)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    onlyScripted
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                  title="Samo karte sa aktivnim efektom"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Type & Era & Collection Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/50 bg-fuchsia-500/15 px-2.5 py-1 text-[11px] font-mono font-black text-fuchsia-200">
                <CraftPointIcon className="w-3.5 h-3.5" />
                {craftPoints} CP
              </div>
              {excessCopies > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const res = dismantleExcessCards();
                    if (res.cardsDismantled > 0) {
                      playSfx('ace_summon');
                      setCraftMessage(`+${res.cpGained} CP!`);
                      setTimeout(() => setCraftMessage(null), 2400);
                    }
                  }}
                  className="rounded-full border border-fuchsia-400/50 bg-fuchsia-500/20 px-2.5 py-1 text-[10px] font-black text-fuchsia-100 cursor-pointer"
                >
                  Razbij višak ({excessCopies})
                </button>
              )}
              {craftMessage && (
                <span className="text-[10px] font-black text-emerald-300">
                  {craftMessage}
                </span>
              )}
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
                  ['SYNCHRO', 'Synchro'],
                  ['XYZ', 'Xyz'],
                  ['PENDULUM', 'Pendulum'],
                  ['LINK', 'Link'],
                  ['TUNER', 'Tuner'],
                  ['RITUAL', 'Ritual'],
                  ['FLIP', 'Flip'],
                  ['SPELL', 'Spell'],
                  ['TRAP', 'Trap'],
                ] as [TypeFilter, string][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTypeFilter(k)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
                    typeFilter === k
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-slate-950 text-slate-400'
                  }`}
                >
                  {k === 'MONSTER' && <YgoMonsterSealIcon className="w-3.5 h-3.5" />}
                  {k === 'SPELL' && <YgoSpellSealIcon className="w-3.5 h-3.5" />}
                  {k === 'TRAP' && <YgoTrapSealIcon className="w-3.5 h-3.5" />}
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
                const owned = ownedCards[card.id] ?? 0;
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
                    {owned < 3 && (
                      <button
                        type="button"
                        disabled={craftPoints < 30}
                        onClick={() => {
                          const res = craftCard(card.id, 30);
                          if (res.ok) {
                            playSfx(res.finish === 'ROYAL' ? 'royal_pull' : 'ace_summon');
                            const extra =
                              res.unlockedSecretIds.length > 0
                                ? ' · 🔑 Secret Pack!'
                                : res.finish && res.finish !== 'NORMAL'
                                  ? ` (${res.finish}!)`
                                  : '';
                            setCraftMessage(`Kraftovano: ${card.name}${extra}`);
                            setTimeout(() => setCraftMessage(null), 2800);
                          }
                        }}
                        className="w-full rounded-lg border border-fuchsia-400/35 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 disabled:opacity-35 py-0.5 text-[9px] font-black text-fuchsia-200 cursor-pointer"
                        title={`U kolekciji: ${owned}/3 · Kraftuj 1 kopiju za 30 CP`}
                      >
                        Craft 30CP ({owned}/3)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Export / Import Deck Code Modal (portaled to body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {ioModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIoModal(null)}
                className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/88 backdrop-blur-md p-4"
              >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-slate-900 p-5 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  {ioModal === 'EXPORT' ? (
                    <>
                      <Share2 className="w-4 h-4 text-sky-400" />
                      Podeli špil ({activeDeck?.name})
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-amber-400" />
                      Uvezi špil (Kod ili .ydk)
                    </>
                  )}
                </h3>
                <button
                  type="button"
                  onClick={() => setIoModal(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {ioModal === 'EXPORT' && activeDeck ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300">
                    Pošalji ovaj kod drugaru da odmah učita tvoj špil na svom telefonu ili računaru.
                  </p>
                  <textarea
                    readOnly
                    rows={4}
                    value={exportDeckCode(activeDeck)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950 p-2.5 text-[11px] font-mono text-amber-200"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyDeckCode(false)}
                      className="flex-1 rounded-xl bg-amber-400 hover:bg-amber-300 py-2 px-3 text-xs font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedCode ? 'Kopirano!' : 'Kopiraj YGO1 kod'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyDeckCode(true)}
                      className="rounded-xl border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 py-2 px-3 text-xs font-bold text-sky-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .ydk tekst
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300">
                    Nalepi <code>YGO1:...</code> kod od drugara ili standardni <code>.ydk</code> sadržaj sa ID-jevima karata.
                  </p>
                  <textarea
                    rows={5}
                    value={importText}
                    onChange={(e) => {
                      setImportText(e.target.value);
                      setImportError(null);
                    }}
                    placeholder="YGO1:eyJuIjoi... ili #main ..."
                    className="w-full rounded-xl border border-white/15 bg-slate-950 p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  />
                  {importError && (
                    <div className="text-xs font-bold text-rose-400">
                      {importError}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleImportSubmit}
                    className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 py-2.5 text-xs font-black text-slate-950 cursor-pointer"
                  >
                    Uvezi špil
                  </button>
                </div>
              )}
            </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
