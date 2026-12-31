import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BOOSTER_PACKS,
  CHARACTER_LIST,
  getCardDefinition,
  rollBoosterPack,
  type BoosterPackDefinition,
  type BoosterPackPoolItem,
  type CardRarity,
} from '@yugioh/shared';
import {
  Lock,
  PackageOpen,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { ThreeBoosterPack } from './ThreeBoosterPack';
import { CraftPointIcon, DuelGemIcon, DuelGoldIcon } from './YgoIcons';
import { YugiohCard } from './YugiohCard';

type ShopTab = 'PACKS' | 'CHARACTERS';

const RARITY_STYLES: Record<
  CardRarity,
  { label: string; border: string; glow: string; badge: string }
> = {
  COMMON: {
    label: 'Common',
    border: 'border-slate-500/40',
    glow: '',
    badge: 'bg-slate-700 text-slate-200',
  },
  RARE: {
    label: 'Rare',
    border: 'border-sky-400/70',
    glow: 'shadow-[0_0_20px_rgba(56,189,248,0.4)]',
    badge: 'bg-sky-500 text-slate-950',
  },
  SUPER_RARE: {
    label: 'Super Rare',
    border: 'border-fuchsia-400/80',
    glow: 'shadow-[0_0_26px_rgba(232,121,249,0.55)]',
    badge: 'bg-fuchsia-400 text-slate-950',
  },
  ULTRA_RARE: {
    label: 'ULTRA RARE',
    border: 'border-amber-300',
    glow: 'shadow-[0_0_36px_rgba(251,191,36,0.85)]',
    badge: 'bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950',
  },
};

export function ShopView() {
  const gold = useProgressionStore((s) => s.gold);
  const gems = useProgressionStore((s) => s.gems);
  const craftPoints = useProgressionStore((s) => s.craftPoints);
  const ownedCards = useProgressionStore((s) => s.ownedCards);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const packsOpened = useProgressionStore((s) => s.packsOpened);
  const buyPackAndRecord = useProgressionStore((s) => s.buyPackAndRecord);
  const dismantleExcessCards = useProgressionStore(
    (s) => s.dismantleExcessCards,
  );
  const unlockCharacterWithGold = useProgressionStore(
    (s) => s.unlockCharacterWithGold,
  );

  const [tab, setTab] = useState<ShopTab>('PACKS');
  const [craftToast, setCraftToast] = useState<string | null>(null);
  const excessCount = Object.values(ownedCards).reduce(
    (acc, n) => acc + Math.max(0, n - 3),
    0,
  );
  const [openingPack, setOpeningPack] = useState<{
    pack: BoosterPackDefinition;
    pulled: BoosterPackPoolItem[];
    ripped: boolean;
    revealed: boolean[];
  } | null>(null);

  const handleBuyPack = (
    pack: BoosterPackDefinition,
    currency: 'GOLD' | 'GEMS',
  ) => {
    const cost = currency === 'GOLD' ? pack.priceGold : pack.priceGems;
    const pulled = rollBoosterPack(pack);
    const ok = buyPackAndRecord(currency, cost, pulled);
    if (!ok) {
      playSfx('destroy');
      return;
    }
    playSfx('spell');
    setOpeningPack({
      pack,
      pulled,
      ripped: false,
      revealed: pulled.map(() => false),
    });
  };

  const revealCard = (idx: number) => {
    if (!openingPack) return;
    if (openingPack.revealed[idx]) return;
    const item = openingPack.pulled[idx];
    playSfx(
      item.rarity === 'ULTRA_RARE'
        ? 'victory'
        : item.rarity === 'SUPER_RARE'
          ? 'ace_summon'
          : 'flip',
    );
    setOpeningPack({
      ...openingPack,
      revealed: openingPack.revealed.map((r, i) => (i === idx ? true : r)),
    });
  };

  const revealAll = () => {
    if (!openingPack) return;
    const hasUltra = openingPack.pulled.some((p) => p.rarity === 'ULTRA_RARE');
    playSfx(hasUltra ? 'victory' : 'ace_summon');
    setOpeningPack({
      ...openingPack,
      ripped: true,
      revealed: openingPack.pulled.map(() => true),
    });
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            Card Shop &amp; Duelisti
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Zvanični Booster Pack-ovi sa garantovanim Foil kartama ({packsOpened} otvoreno).
          </p>
        </div>

        <div className="inline-flex md-panel p-1 gap-1">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setTab('PACKS');
            }}
            className={`px-3.5 py-1.5 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition ${
              tab === 'PACKS'
                ? 'ygo-btn-gold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <PackageOpen className="w-3.5 h-3.5" />
            Booster Packs
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setTab('CHARACTERS');
            }}
            className={`px-3.5 py-1.5 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition ${
              tab === 'CHARACTERS'
                ? 'ygo-btn-gold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Likovi ({unlockedCharacters.length}/{CHARACTER_LIST.length})
          </button>
        </div>
      </div>

      {/* Master Duel Card Crafting (CP) Bar */}
      <div className="md-panel border-fuchsia-400/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 md-lp-plate border border-fuchsia-400/55 px-3 py-1 text-xs font-hud font-bold text-fuchsia-200">
            <CraftPointIcon className="w-4 h-4 shrink-0" />
            <span>{craftPoints} CP</span>
          </div>
          <div className="text-[11px] text-slate-300 leading-snug">
            Razbij duplikate (&gt;3 kopije) za <strong className="text-fuchsia-300">+15 CP</strong> i kraftuj željene karte u Deck Builder-u (30 CP).
          </div>
        </div>
        <div className="flex items-center gap-2">
          {craftToast && (
            <span className="text-[11px] font-bold text-emerald-300">
              {craftToast}
            </span>
          )}
          <button
            type="button"
            disabled={excessCount === 0}
            onClick={() => {
              const res = dismantleExcessCards();
              if (res.cardsDismantled > 0) {
                playSfx('ace_summon');
                triggerHaptic('success');
                setCraftToast(
                  `+${res.cpGained} CP (${res.cardsDismantled} duplikata)`,
                );
                setTimeout(() => setCraftToast(null), 3000);
              }
            }}
            className="ygo-btn-metal border border-fuchsia-400/55 disabled:opacity-40 px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-fuchsia-100 cursor-pointer shrink-0"
          >
            Razbij višak ({excessCount})
          </button>
        </div>
      </div>

      {tab === 'PACKS' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BOOSTER_PACKS.map((pack) => {
            const canGold = gold >= pack.priceGold;
            const canGems = gems >= pack.priceGems;
            return (
              <div
                key={pack.id}
                className="md-panel-gold p-4 flex flex-col justify-between gap-4 relative overflow-hidden group"
              >
                {/* Ambient Glow behind Pack */}
                <div className={`pointer-events-none absolute -top-12 -left-12 w-44 h-44 rounded-full blur-3xl opacity-30 bg-gradient-to-br ${pack.gradient}`} />

                <div className="relative z-10 flex items-start gap-3.5">
                  {/* REAL SEALED FOIL BOOSTER PACK ARTWORK */}
                  <motion.div
                    whileHover={{ scale: 1.05, rotate: -1.5 }}
                    className="relative w-24 sm:w-28 aspect-[600/920] shrink-0 overflow-hidden shadow-[0_12px_26px_rgba(0,0,0,0.85)] border border-amber-300/60 holo-sheen"
                  >
                    <img
                      src={`/assets/packs/${pack.id}.jpg`}
                      alt={pack.name}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="bg-amber-400/20 border border-amber-300/50 px-2 py-0.5 text-[9px] font-hud font-bold text-amber-300">
                        {pack.code} · {pack.era}
                      </span>
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    </div>
                    <h3 className="font-display font-bold uppercase tracking-wide text-base sm:text-lg text-white leading-tight">
                      {pack.name}
                    </h3>
                    <p className="text-[11px] text-slate-300/90 leading-snug line-clamp-3">
                      {pack.description}
                    </p>
                    <div className="text-[10px] font-hud font-bold text-sky-300 pt-0.5">
                      {pack.cardsPerPack} KARATA · 1+ FOIL
                    </div>
                  </div>
                </div>

                <div className="relative z-10 grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10">
                  <button
                    type="button"
                    disabled={!canGold}
                    onClick={() => handleBuyPack(pack, 'GOLD')}
                    className="ygo-btn-gold disabled:opacity-40 py-2 px-3 text-xs font-hud font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <DuelGoldIcon className="w-4 h-4 shrink-0" />
                    {pack.priceGold}
                  </button>
                  <button
                    type="button"
                    disabled={!canGems}
                    onClick={() => handleBuyPack(pack, 'GEMS')}
                    className="ygo-btn-cyan disabled:opacity-40 py-2 px-3 text-xs font-hud font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <DuelGemIcon className="w-4 h-4 shrink-0" />
                    {pack.priceGems}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHARACTER_LIST.map((ch) => {
            const unlocked = unlockedCharacters.includes(ch.id);
            const xp = characterXp[ch.id] ?? 0;
            const lvInfo = getCharacterLevel(xp);

            return (
              <div
                key={ch.id}
                className="md-panel p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-16 h-16 p-[2px] shrink-0"
                    style={{
                      clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
                      background: ch.accentColor,
                    }}
                  >
                    <img
                      src={ch.portraitUrl}
                      alt={ch.name}
                      className={`w-full h-full object-cover object-top ${
                        unlocked ? '' : 'grayscale opacity-70'
                      }`}
                      style={{
                        clipPath: 'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
                      }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold uppercase tracking-wide text-lg text-white leading-none">
                        {ch.name}
                      </h3>
                      {unlocked ? (
                        <span className="bg-emerald-500/20 border border-emerald-400/45 px-2 py-0.5 text-[9px] font-hud font-bold text-emerald-300">
                          LV.{lvInfo.level}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                          <Lock className="w-3 h-3" /> Zaključan
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-amber-300/90 mt-0.5">{ch.title}</div>

                    {/* Skills List */}
                    <div className="mt-2 space-y-1.5">
                      {ch.skills.map((sk) => {
                        const skillUnlocked = unlocked && lvInfo.level >= sk.unlockLevel;
                        return (
                          <div
                            key={sk.id}
                            className="bg-slate-950/85 border border-white/10 px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span
                                className={
                                  skillUnlocked ? 'text-amber-300' : 'text-slate-500'
                                }
                              >
                                ★ {sk.name}
                              </span>
                              <span className="text-[9px] font-hud text-slate-400">
                                {skillUnlocked ? 'OTKLJUČANO' : `LV.${sk.unlockLevel}`}
                              </span>
                            </div>
                            <p className="text-slate-400 text-[10px] mt-0.5">
                              {sk.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {!unlocked && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <span className="text-[11px] text-slate-400">
                      {ch.unlockHint}
                    </span>
                    <button
                      type="button"
                      disabled={gold < ch.unlockCostGold}
                      onClick={() => {
                        if (unlockCharacterWithGold(ch.id)) {
                          playSfx('victory');
                        }
                      }}
                      className="ygo-btn-gold disabled:opacity-40 px-3.5 py-2 text-xs font-hud font-black text-slate-950 flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <DuelGoldIcon className="w-4 h-4" />
                      {ch.unlockCostGold}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Booster Pack Opening Animated Modal (portaled to body so bottom dock never clips it) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {openingPack && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/92 backdrop-blur-md p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
              >
            <div className="w-full max-w-2xl rounded-3xl border border-amber-400/50 bg-slate-900/95 p-5 sm:p-6 text-center shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <div className="text-left">
                  <div className="text-xs uppercase tracking-widest text-amber-300 font-bold">
                    {openingPack.pack.code} BOOSTER PACK
                  </div>
                  <div className="text-base font-black text-white">
                    {openingPack.pack.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpeningPack(null)}
                  className="rounded-xl bg-white/10 p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!openingPack.ripped ? (
                <div className="py-2 flex flex-col items-center">
                  <ThreeBoosterPack
                    pack={openingPack.pack}
                    onRipped={() => {
                      triggerHaptic('success');
                      setOpeningPack({ ...openingPack, ripped: true });
                    }}
                  />
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap justify-center gap-3 py-2">
                    {openingPack.pulled.map((item, idx) => {
                      const isRev = openingPack.revealed[idx];
                      const style = RARITY_STYLES[item.rarity];
                      const def = getCardDefinition(item.cardId);

                      return (
                        <motion.div
                          key={`${item.cardId}_${idx}`}
                          initial={{ scale: 0.7, y: 20, opacity: 0 }}
                          animate={{ scale: 1, y: 0, opacity: 1 }}
                          transition={{ delay: idx * 0.08 }}
                          className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 bg-slate-950/80 ${style.border} ${
                            isRev ? style.glow : ''
                          }`}
                        >
                          <YugiohCard
                            cardId={item.cardId}
                            faceDown={!isRev}
                            size="md"
                            onClick={() => revealCard(idx)}
                          />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                              isRev ? style.badge : 'bg-white/10 text-slate-400'
                            }`}
                          >
                            {isRev ? style.label : 'Dodirni'}
                          </span>
                          {isRev && (
                            <span className="text-[10px] font-bold text-slate-200 max-w-[96px] truncate">
                              {def.name}
                            </span>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="flex justify-center gap-3 pt-2">
                    {!openingPack.revealed.every(Boolean) ? (
                      <button
                        type="button"
                        onClick={revealAll}
                        className="rounded-xl bg-amber-400 hover:bg-amber-300 px-6 py-2.5 text-sm font-black text-slate-950 cursor-pointer"
                      >
                        Otkrij sve karte!
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOpeningPack(null)}
                        className="rounded-xl bg-emerald-400 hover:bg-emerald-300 px-6 py-2.5 text-sm font-black text-slate-950 cursor-pointer"
                      >
                        Dodaj u kolekciju ✓
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
