import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CHARACTER_LIST,
  FORMAT_CONFIGS,
  getCharacter,
  validateDeck,
  type CharacterId,
  type FormatId,
  type SkillId,
} from '@yugioh/shared';
import type { AiDifficulty } from '@yugioh/engine';
import {
  BookOpen,
  Bot,
  Coins,
  Gem,
  GraduationCap,
  Info,
  Layers,
  Lock,
  Menu,
  Palette,
  Play,
  Radio,
  Settings,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { useDeckStore } from '../stores/deckStore';
import { useDuelStore, type DuelMode } from '../stores/duelStore';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { CampaignView } from './CampaignView';
import { CharacterProfileModal } from './CharacterProfileModal';
import { DeckBuilderView } from './DeckBuilderView';
import { EncyclopediaView } from './EncyclopediaView';
import { PvpLobbyView } from './PvpLobbyView';
import { SettingsView } from './SettingsView';
import { ShopView } from './ShopView';
import { TutorialView } from './TutorialView';
import {
  CARD_SLEEVES,
  CardBackArtwork,
  DUEL_MAT_THEMES,
  DuelDiskIcon,
  MillenniumEyeIcon,
  MillenniumPuzzleIcon,
  type CardSleeveId,
  type DuelMatThemeId,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

type NavTab = 'ARENA' | 'PVP' | 'CAMPAIGN' | 'SHOP' | 'DECK_BUILDER' | 'MORE';
type MoreSubTab = 'ENCYCLOPEDIA' | 'TUTORIAL' | 'SETTINGS';

interface MainShellProps {
  onReplayOnboarding: () => void;
}

export function MainShell({ onReplayOnboarding }: MainShellProps) {
  const startDuel = useDuelStore((s) => s.startDuel);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const duelistName = useSettingsStore((s) => s.duelistName);
  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const setDuelMatTheme = useSettingsStore((s) => s.setDuelMatTheme);
  const setCardSleeve = useSettingsStore((s) => s.setCardSleeve);
  const customDecks = useDeckStore((s) => s.decks);

  const gold = useProgressionStore((s) => s.gold);
  const gems = useProgressionStore((s) => s.gems);
  const wins = useProgressionStore((s) => s.wins);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);

  const [tab, setTab] = useState<NavTab>('ARENA');
  const [moreTab, setMoreTab] = useState<MoreSubTab>('ENCYCLOPEDIA');
  const [formatId, setFormatId] = useState<FormatId>(defaultFormat);
  const [mode, setMode] = useState<DuelMode>('VS_AI');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('PRO');
  const [p1CharId, setP1CharId] = useState<CharacterId>(
    unlockedCharacters.includes(preferredCharacter) ? preferredCharacter : 'yugi',
  );
  const [p1SkillId, setP1SkillId] = useState<SkillId>(
    getCharacter(
      unlockedCharacters.includes(preferredCharacter) ? preferredCharacter : 'yugi',
    ).skills[0].id,
  );
  const [selectedCustomDeckId, setSelectedCustomDeckId] = useState<string>('');
  const [profileModalChar, setProfileModalChar] = useState<CharacterId | null>(
    null,
  );
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);

  const activeTheme = DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;
  const activeChar = getCharacter(p1CharId);
  const activeLevelInfo = getCharacterLevel(characterXp[p1CharId] ?? 0);
  const activeLevel = activeLevelInfo.level;

  const validCustomDecksForFormat = useMemo(
    () =>
      customDecks.filter(
        (d) =>
          d.formatId === formatId &&
          validateDeck(d.mainDeck, d.extraDeck, d.formatId).valid,
      ),
    [customDecks, formatId],
  );

  const activeCustomDeck =
    validCustomDecksForFormat.find((d) => d.id === selectedCustomDeckId) ?? null;

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'Arena', icon: DuelDiskIcon },
    { id: 'PVP', label: 'PvP', icon: Radio },
    { id: 'CAMPAIGN', label: 'Kampanja', icon: Trophy },
    { id: 'SHOP', label: 'Shop', icon: ShoppingBag },
    { id: 'DECK_BUILDER', label: 'Špilovi', icon: Layers },
    { id: 'MORE', label: 'Više', icon: Menu },
  ];

  const handleSelectCharacter = (id: CharacterId) => {
    if (!unlockedCharacters.includes(id)) return;
    playSfx('click');
    setP1CharId(id);
    setP1SkillId(getCharacter(id).skills[0].id);
    setSelectedCustomDeckId('');
  };

  return (
    <div
      className={`min-h-dvh flex flex-col text-slate-100 transition-colors duration-300 ${activeTheme.cssClass}`}
    >
      {/* Top Header with Duelist Profile + Live Gold & Gems */}
      <header
        className={`sticky top-0 z-30 border-b ${activeTheme.borderClass} bg-slate-950/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-3.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setProfileModalChar(p1CharId);
              }}
              className="relative shrink-0 group cursor-pointer"
              title="Otvori profil Dueliste"
            >
              <img
                src={activeChar.portraitUrl}
                alt={activeChar.name}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border-2 shadow-lg transition group-hover:scale-105"
                style={{ borderColor: activeChar.accentColor }}
              />
              <span className="absolute -bottom-1 -right-1 rounded-md bg-slate-950 border border-amber-400/70 px-1 text-[8px] font-mono font-black text-amber-300">
                L{activeLevel}
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <MillenniumPuzzleIcon className="w-4 h-4 shrink-0 hidden sm:block" />
                <div className="text-xs sm:text-sm font-black tracking-tight text-white leading-none truncate">
                  YU-GI-OH! <span className="text-amber-400">ARENA</span>
                </div>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate flex items-center gap-1.5">
                <span className="font-semibold text-slate-200 truncate">
                  {duelistName}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-emerald-300">{wins}W</span>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-2xl bg-slate-900/90 border border-white/10 p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setTab(item.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Currency Pills */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setTab('SHOP')}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/12 px-2.5 py-1 text-[11px] font-mono font-black text-amber-300 cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5" />
              {gold}
            </button>
            <button
              type="button"
              onClick={() => setTab('SHOP')}
              className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-400/12 px-2.5 py-1 text-[11px] font-mono font-black text-sky-300 cursor-pointer"
            >
              <Gem className="w-3.5 h-3.5" />
              {gems}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-4 py-4 pb-24 md:pb-8">
        <AnimatePresence mode="wait">
          {tab === 'ARENA' && (
            <motion.div
              key="arena"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              {/* Hero Showcase Banner */}
              <div
                className="relative rounded-3xl border border-amber-400/30 p-4 sm:p-6 overflow-hidden shadow-2xl"
                style={{
                  background: `linear-gradient(135deg, ${activeChar.accentColor}2e 0%, rgba(15,23,42,0.95) 55%, rgba(2,6,23,0.96) 100%)`,
                }}
              >
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="text-center md:text-left max-w-lg">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300 mb-2">
                      <MillenniumEyeIcon className="w-3.5 h-3.5" />
                      {CHARACTER_LIST.length} Duelista · DM &amp; GX · 180 Verifikovanih Karata
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                      {activeChar.name}{' '}
                      <span className="text-amber-400">je spreman!</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                      Igraj brzi duel, osvoji <strong>Kampanju</strong> (Duelist
                      Kingdom, Battle City &amp; GX), ili izazovi prijatelje u{' '}
                      <strong>Online PvP</strong> sobi!
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setProfileModalChar(p1CharId);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 hover:bg-white/15 px-3 py-1.5 text-[11px] font-bold text-slate-100 cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5 text-amber-300" />
                        Profil &amp; XP (Lv.{activeLevel})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setThemeDrawerOpen((v) => !v);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/12 hover:bg-amber-400/20 px-3 py-1.5 text-[11px] font-bold text-amber-200 cursor-pointer"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        Tema &amp; Sleeve
                      </button>
                    </div>
                  </div>

                  {/* Active Duelist Spotlight */}
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setProfileModalChar(p1CharId);
                      }}
                      className="relative group cursor-pointer"
                      title="Detalji lika"
                    >
                      <img
                        src={activeChar.portraitUrl}
                        alt={activeChar.name}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 shadow-xl transition group-hover:scale-105"
                        style={{ borderColor: activeChar.accentColor }}
                      />
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/95 border border-amber-400/50 px-2 py-0.5 text-[9px] font-black text-amber-300">
                        {activeChar.era} · Lv.{activeLevel}
                      </span>
                    </button>
                    <YugiohCard cardId={activeChar.aceCardId} size="sm" />
                  </div>
                </div>

                {/* Quick Duel Mat & Card Sleeve Customizer */}
                <AnimatePresence>
                  {themeDrawerOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black">
                            Duel Mat Tema
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(Object.keys(DUEL_MAT_THEMES) as DuelMatThemeId[]).map(
                              (tid) => {
                                const t = DUEL_MAT_THEMES[tid];
                                const active = duelMatTheme === tid;
                                return (
                                  <button
                                    key={tid}
                                    type="button"
                                    onClick={() => {
                                      playSfx('click');
                                      setDuelMatTheme(tid);
                                    }}
                                    className={`rounded-xl border p-2 text-left flex items-center gap-2 cursor-pointer transition ${
                                      active
                                        ? 'border-amber-400 bg-amber-400/15'
                                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                                    }`}
                                  >
                                    <span
                                      className="w-6 h-6 rounded-lg border border-white/20 shrink-0"
                                      style={{ background: t.previewBg }}
                                    />
                                    <span className="text-[11px] font-bold text-white truncate">
                                      {t.name}
                                    </span>
                                  </button>
                                );
                              },
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-[10px] uppercase tracking-widest text-sky-300 font-black">
                            Pozadina Karata (Card Sleeve)
                          </div>
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {(Object.keys(CARD_SLEEVES) as CardSleeveId[]).map(
                              (sid) => {
                                const sl = CARD_SLEEVES[sid];
                                const active = cardSleeve === sid;
                                return (
                                  <button
                                    key={sid}
                                    type="button"
                                    onClick={() => {
                                      playSfx('click');
                                      setCardSleeve(sid);
                                    }}
                                    className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 shrink-0 cursor-pointer transition ${
                                      active
                                        ? 'border-amber-400 bg-amber-400/15'
                                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                                    }`}
                                  >
                                    <div className="w-9 h-13 rounded overflow-hidden">
                                      <CardBackArtwork sleeve={sid} />
                                    </div>
                                    <span className="text-[9px] font-bold text-slate-200 max-w-[58px] truncate">
                                      {sl.name.split(' ')[0]}
                                    </span>
                                  </button>
                                );
                              },
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 7-Character Roster Strip */}
              <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-widest text-amber-300 font-bold">
                    Izaberi Duelistu ({unlockedCharacters.length}/{CHARACTER_LIST.length} otključano)
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('SHOP')}
                    className="text-[11px] font-bold text-sky-300 hover:underline cursor-pointer"
                  >
                    Otključaj još →
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {CHARACTER_LIST.map((ch) => {
                    const unlocked = unlockedCharacters.includes(ch.id);
                    const selected = p1CharId === ch.id;
                    const lv = getCharacterLevel(characterXp[ch.id] ?? 0).level;
                    return (
                      <div key={ch.id} className="relative group">
                        <button
                          type="button"
                          onClick={() => {
                            if (unlocked) handleSelectCharacter(ch.id);
                            else {
                              playSfx('click');
                              setProfileModalChar(ch.id);
                            }
                          }}
                          className={`w-full rounded-xl border p-2 flex flex-col items-center gap-1 transition cursor-pointer ${
                            !unlocked
                              ? 'border-white/5 bg-slate-950/50 opacity-55 hover:opacity-80'
                              : selected
                                ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_16px_rgba(251,191,36,0.25)]'
                                : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                          }`}
                        >
                          <div className="relative">
                            <img
                              src={ch.portraitUrl}
                              alt={ch.name}
                              className="w-11 h-11 rounded-full object-cover border-2"
                              style={{ borderColor: ch.accentColor }}
                            />
                            {!unlocked && (
                              <span className="absolute inset-0 rounded-full bg-slate-950/65 flex items-center justify-center">
                                <Lock className="w-4 h-4 text-slate-300" />
                              </span>
                            )}
                            {ch.era === 'GX' && (
                              <span className="absolute -top-1 -right-1 rounded bg-rose-500 px-1 text-[7px] font-black text-white">
                                GX
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-white truncate w-full text-center">
                            {ch.name.split(' ')[0]}
                          </div>
                          <div className="text-[9px] font-mono text-amber-300">
                            {unlocked ? `Lv.${lv}` : `${ch.unlockCostGold}G`}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Duel Configuration Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Format */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300 font-bold">
                    <Layers className="w-3.5 h-3.5" />
                    1. Format
                  </div>
                  {(['CLASSIC_DM', 'SPEED_DUEL'] as FormatId[]).map((id) => {
                    const cfg = FORMAT_CONFIGS[id];
                    const active = formatId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setFormatId(id);
                          setSelectedCustomDeckId('');
                        }}
                        className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-400/15'
                            : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-sm text-white">
                          <span>{cfg.name}</span>
                          <span className="font-mono text-xs text-amber-300">
                            {cfg.startingLP} LP
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {cfg.description}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Mode & AI */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-sky-300 font-bold">
                    <Swords className="w-3.5 h-3.5" />
                    2. Režim igre
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setMode('VS_AI');
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                      mode === 'VS_AI'
                        ? 'border-sky-400 bg-sky-400/15'
                        : 'border-white/10 bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-bold text-sm text-white">
                        <Bot className="w-4 h-4 text-sky-400" />
                        Protiv AI-ja
                      </span>
                      {mode === 'VS_AI' && (
                        <div
                          className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-white/10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(['NORMAL', 'PRO'] as AiDifficulty[]).map((diff) => (
                            <span
                              key={diff}
                              onClick={() => setAiDifficulty(diff)}
                              className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                                aiDifficulty === diff
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'text-slate-400'
                              }`}
                            >
                              {diff}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      AI koristi i svoje Duel Links veštine!
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setMode('HOTSEAT');
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                      mode === 'HOTSEAT'
                        ? 'border-purple-400 bg-purple-400/15'
                        : 'border-white/10 bg-slate-950/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-white">
                      <Users className="w-4 h-4 text-purple-400" />
                      Lokalni 1v1 (Hotseat)
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Kontroliši oba igrača na istom ekranu.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setTab('PVP');
                    }}
                    className="w-full rounded-xl border border-emerald-400/40 bg-emerald-500/12 hover:bg-emerald-500/20 p-3 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-emerald-200">
                      <Radio className="w-4 h-4 text-emerald-400" />
                      Online PvP (Soba putem koda)
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Kreiraj sobu ili uđi sa kodom i igraj uživo protiv drugara!
                    </div>
                  </button>
                </div>

                {/* Skill + Deck + Start */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
                  <div className="text-xs uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
                    <MillenniumEyeIcon className="w-4 h-4" />
                    3. Veština (Skill) &amp; Špil
                  </div>

                  <div className="space-y-1.5">
                    {activeChar.skills.map((sk) => {
                      const locked = activeLevel < sk.unlockLevel;
                      const picked = p1SkillId === sk.id;
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={locked}
                          onClick={() => {
                            playSfx('click');
                            setP1SkillId(sk.id);
                          }}
                          className={`w-full rounded-xl border p-2.5 text-left transition ${
                            locked
                              ? 'border-white/5 bg-slate-950/40 opacity-50 cursor-not-allowed'
                              : picked
                                ? 'border-amber-400 bg-amber-400/15 cursor-pointer'
                                : 'border-white/10 bg-slate-950/60 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-amber-300">★ {sk.name}</span>
                            <span className="text-[10px] text-slate-400">
                              {locked ? `Lv.${sk.unlockLevel}` : `${sk.maxUsesPerDuel}×`}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">
                            {sk.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {validCustomDecksForFormat.length > 0 && (
                    <select
                      value={selectedCustomDeckId}
                      onChange={(e) => setSelectedCustomDeckId(e.target.value)}
                      className="w-full rounded-xl border border-amber-400/35 bg-slate-950 px-3 py-2 text-xs font-bold text-amber-200"
                    >
                      <option value="">Kanonski špil ({activeChar.name})</option>
                      {validCustomDecksForFormat.map((d) => (
                        <option key={d.id} value={d.id}>
                          ★ {d.name} ({d.mainDeck.length}+{d.extraDeck.length})
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ace_summon');
                      startDuel({
                        formatId,
                        mode,
                        aiDifficulty,
                        p1CharacterId: p1CharId,
                        p1SkillId,
                        customDeck: activeCustomDeck,
                      });
                    }}
                    className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 hover:brightness-110 active:scale-[0.98] py-3.5 px-5 font-black text-slate-950 text-sm shadow-[0_0_24px_rgba(251,191,36,0.4)] flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    IT&apos;S TIME TO DUEL!
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {tab === 'PVP' && (
            <motion.div
              key="pvp"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <PvpLobbyView />
            </motion.div>
          )}

          {tab === 'CAMPAIGN' && (
            <motion.div
              key="campaign"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <CampaignView />
            </motion.div>
          )}

          {tab === 'SHOP' && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ShopView />
            </motion.div>
          )}

          {tab === 'DECK_BUILDER' && (
            <motion.div
              key="deckbuilder"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <DeckBuilderView />
            </motion.div>
          )}

          {tab === 'MORE' && (
            <motion.div
              key="more"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1">
                {(
                  [
                    ['ENCYCLOPEDIA', 'Enciklopedija', BookOpen],
                    ['TUTORIAL', 'Tutorijal', GraduationCap],
                    ['SETTINGS', 'Podešavanja', Settings],
                  ] as [
                    MoreSubTab,
                    string,
                    React.ComponentType<{ className?: string }>,
                  ][]
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setMoreTab(id);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      moreTab === id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {moreTab === 'ENCYCLOPEDIA' && <EncyclopediaView />}
              {moreTab === 'TUTORIAL' && (
                <TutorialView onReplayOnboarding={onReplayOnboarding} />
              )}
              {moreTab === 'SETTINGS' && (
                <SettingsView onReplayOnboarding={onReplayOnboarding} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Character Profile & Level Rewards Modal */}
      <CharacterProfileModal
        characterId={profileModalChar}
        onClose={() => setProfileModalChar(null)}
        onSelectCharacter={handleSelectCharacter}
      />

      {/* Mobile Bottom Tab Bar (6 Tabs) */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t ${activeTheme.borderClass} bg-slate-950/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]`}
      >
        <div className="grid grid-cols-6 px-1.5 py-1.5 gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setTab(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-amber-300 bg-amber-400/14'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
