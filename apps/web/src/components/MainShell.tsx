import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FORMAT_CONFIGS,
  validateDeck,
  type FormatId,
} from '@yugioh/shared';
import type { AiDifficulty } from '@yugioh/engine';
import {
  BookOpen,
  Bot,
  Flame,
  GraduationCap,
  Layers,
  Play,
  Settings,
  Swords,
  Users,
} from 'lucide-react';
import { useDeckStore } from '../stores/deckStore';
import {
  useDuelStore,
  type DuelMode,
  type PlayerCharacter,
} from '../stores/duelStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { DeckBuilderView } from './DeckBuilderView';
import { EncyclopediaView } from './EncyclopediaView';
import { SettingsView } from './SettingsView';
import { TutorialView } from './TutorialView';
import { YugiohCard } from './YugiohCard';

type NavTab = 'ARENA' | 'DECK_BUILDER' | 'ENCYCLOPEDIA' | 'TUTORIAL' | 'SETTINGS';

interface MainShellProps {
  onReplayOnboarding: () => void;
}

export function MainShell({ onReplayOnboarding }: MainShellProps) {
  const startDuel = useDuelStore((s) => s.startDuel);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const customDecks = useDeckStore((s) => s.decks);

  const [tab, setTab] = useState<NavTab>('ARENA');
  const [formatId, setFormatId] = useState<FormatId>(defaultFormat);
  const [mode, setMode] = useState<DuelMode>('VS_AI');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('PRO');
  const [humanSide, setHumanSide] = useState<PlayerCharacter>(preferredCharacter);
  const [selectedCustomDeckId, setSelectedCustomDeckId] = useState<string>('');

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
    { id: 'ARENA', label: 'Arena', icon: Swords },
    { id: 'DECK_BUILDER', label: 'Špilovi', icon: Layers },
    { id: 'ENCYCLOPEDIA', label: 'Karte', icon: BookOpen },
    { id: 'TUTORIAL', label: 'Tutorijal', icon: GraduationCap },
    { id: 'SETTINGS', label: 'Opcije', icon: Settings },
  ];

  const activeChar = activeCustomDeck ? activeCustomDeck.character : humanSide;

  return (
    <div className="min-h-dvh flex flex-col bg-slate-950 duel-mat-grid text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-amber-500/20 bg-slate-950/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-700 flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.45)]">
              <Flame className="w-5 h-5 text-slate-950 fill-slate-950" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-black tracking-tight text-white leading-none">
                YU-GI-OH!{' '}
                <span className="text-amber-400">DUEL ARENA</span>
              </div>
              <div className="text-[10px] uppercase tracking-widest text-slate-400 mt-0.5">
                Duel Monsters Era · Phase 2 · 220 Karata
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
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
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

          {/* Active Duelist Avatar Pill */}
          <div className="flex items-center gap-2 rounded-full border border-amber-400/35 bg-slate-900/80 pl-1 pr-3 py-1 text-xs">
            <img
              src={
                activeChar === 'YUGI'
                  ? '/portraits/yugi.jpg'
                  : '/portraits/kaiba.jpg'
              }
              alt={activeChar}
              className="w-7 h-7 rounded-full object-cover border border-amber-400/60"
            />
            <span className="text-slate-200 font-bold hidden sm:inline">
              {activeChar === 'YUGI' ? 'Yugi Muto' : 'Seto Kaiba'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 pb-24 md:pb-8">
        <AnimatePresence mode="wait">
          {tab === 'ARENA' && (
            <motion.div
              key="arena"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-5"
            >
              {/* Hero Showcase Banner with Yugi vs Kaiba Portraits */}
              <div className="relative rounded-3xl border border-amber-400/30 bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-amber-950/40 p-5 sm:p-7 overflow-hidden shadow-2xl">
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="text-center md:text-left max-w-lg">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300 mb-3">
                      <Swords className="w-3.5 h-3.5" />
                      Faza 2 · 220 YGOPRODeck Karata · Deck Builder · Pro AI
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
                      Yugi Muto{' '}
                      <span className="text-amber-400">VS</span> Seto Kaiba
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      Igraj sa kanonskim špilovima ili sastavi sopstveni u Deck
                      Builder-u! <strong>Zadrži prst</strong> na bilo kojoj karti za
                      detaljan uvećani prikaz.
                    </p>
                  </div>

                  {/* Duelist Portraits + Ace Cards */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-center gap-1.5">
                      <img
                        src="/portraits/yugi.jpg"
                        alt="Yugi Muto"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.5)]"
                      />
                      <span className="text-[11px] font-black text-violet-200">
                        Yugi
                      </span>
                    </div>
                    <div className="flex items-center -space-x-3">
                      <div className="-rotate-6">
                        <YugiohCard cardId={46986414} size="sm" disabled />
                      </div>
                      <div className="rotate-6">
                        <YugiohCard cardId={89631139} size="sm" disabled />
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <img
                        src="/portraits/kaiba.jpg"
                        alt="Seto Kaiba"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-sky-400 shadow-[0_0_20px_rgba(14,165,233,0.5)]"
                      />
                      <span className="text-[11px] font-black text-sky-200">
                        Kaiba
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Duel Configuration Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Format */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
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
                            ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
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

                {/* Mode & AI Difficulty */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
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
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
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
                      Pro AI koristi Raigeki, zamke, MP2 odbranu i pametnu borbu.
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
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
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
                </div>

                {/* Duelist & Custom Deck Picker */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
                  <div className="text-xs uppercase tracking-widest text-violet-300 font-bold">
                    3. Duelista &amp; Špil
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setHumanSide('YUGI');
                        setSelectedCustomDeckId('');
                      }}
                      className={`rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        !activeCustomDeck && humanSide === 'YUGI'
                          ? 'border-violet-400 bg-violet-500/20 shadow-[0_0_18px_rgba(139,92,246,0.3)]'
                          : 'border-white/10 bg-slate-950/60'
                      }`}
                    >
                      <img
                        src="/portraits/yugi.jpg"
                        alt="Yugi Muto"
                        className="w-12 h-12 rounded-full object-cover border-2 border-violet-400"
                      />
                      <div className="font-bold text-xs text-violet-200">
                        Yugi Muto
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setHumanSide('KAIBA');
                        setSelectedCustomDeckId('');
                      }}
                      className={`rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        !activeCustomDeck && humanSide === 'KAIBA'
                          ? 'border-sky-400 bg-sky-500/20 shadow-[0_0_18px_rgba(14,165,233,0.3)]'
                          : 'border-white/10 bg-slate-950/60'
                      }`}
                    >
                      <img
                        src="/portraits/kaiba.jpg"
                        alt="Seto Kaiba"
                        className="w-12 h-12 rounded-full object-cover border-2 border-sky-400"
                      />
                      <div className="font-bold text-xs text-sky-200">
                        Seto Kaiba
                      </div>
                    </button>
                  </div>

                  {/* Custom Deck Dropdown (if any valid saved decks exist for this format) */}
                  {validCustomDecksForFormat.length > 0 && (
                    <select
                      value={selectedCustomDeckId}
                      onChange={(e) => setSelectedCustomDeckId(e.target.value)}
                      className="w-full rounded-xl border border-amber-400/35 bg-slate-950 px-3 py-2 text-xs font-bold text-amber-200"
                    >
                      <option value="">
                        Starter špil ({humanSide === 'YUGI' ? 'Yugi' : 'Kaiba'})
                      </option>
                      {validCustomDecksForFormat.map((d) => (
                        <option key={d.id} value={d.id}>
                          ★ Moj špil: {d.name} ({d.mainDeck.length}+{d.extraDeck.length})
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
                        humanSide,
                        aiDifficulty,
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

          {tab === 'ENCYCLOPEDIA' && (
            <motion.div
              key="enc"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <EncyclopediaView />
            </motion.div>
          )}

          {tab === 'TUTORIAL' && (
            <motion.div
              key="tut"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <TutorialView onReplayOnboarding={onReplayOnboarding} />
            </motion.div>
          )}

          {tab === 'SETTINGS' && (
            <motion.div
              key="set"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <SettingsView onReplayOnboarding={onReplayOnboarding} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Tab Bar (5 Tabs) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-amber-500/25 bg-slate-950/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 px-1.5 py-1.5">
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
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-amber-300 bg-amber-400/12'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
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
