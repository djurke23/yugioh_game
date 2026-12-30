import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FORMAT_CONFIGS, type FormatId } from '@yugioh/shared';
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
import {
  useDuelStore,
  type DuelMode,
  type PlayerCharacter,
} from '../stores/duelStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { EncyclopediaView } from './EncyclopediaView';
import { SettingsView } from './SettingsView';
import { TutorialView } from './TutorialView';
import { YugiohCard } from './YugiohCard';

type NavTab = 'ARENA' | 'ENCYCLOPEDIA' | 'TUTORIAL' | 'SETTINGS';

interface MainShellProps {
  onReplayOnboarding: () => void;
}

export function MainShell({ onReplayOnboarding }: MainShellProps) {
  const startDuel = useDuelStore((s) => s.startDuel);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);

  const [tab, setTab] = useState<NavTab>('ARENA');
  const [formatId, setFormatId] = useState<FormatId>(defaultFormat);
  const [mode, setMode] = useState<DuelMode>('VS_AI');
  const [humanSide, setHumanSide] = useState<PlayerCharacter>(preferredCharacter);

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'ARENA', label: 'Arena', icon: Swords },
    { id: 'ENCYCLOPEDIA', label: 'Enciklopedija', icon: BookOpen },
    { id: 'TUTORIAL', label: 'Tutorijal', icon: GraduationCap },
    { id: 'SETTINGS', label: 'Podešavanja', icon: Settings },
  ];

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
                Duel Monsters Era · Phase 1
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
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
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

          {/* Quick Badge */}
          <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-1.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 font-semibold">
              {humanSide === 'YUGI' ? 'Yugi Muto' : 'Seto Kaiba'}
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
              {/* Hero Showcase Banner */}
              <div className="relative rounded-3xl border border-amber-400/30 bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-amber-950/40 p-5 sm:p-7 overflow-hidden shadow-2xl">
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="text-center md:text-left max-w-lg">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300 mb-3">
                      <Swords className="w-3.5 h-3.5" />
                      Brzi Duel · Drag &amp; Drop + Chain FX
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
                      Izazovi rivala u{' '}
                      <span className="bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 bg-clip-text text-transparent">
                        Duel Monsters
                      </span>{' '}
                      areni!
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      Izaberi format, režim igre i svog legendarnog duelistu. Prevlači
                      karte direktno na tablu, aktiviraj zamke u Chain-u i prizovi Ace
                      čudovišta!
                    </p>
                  </div>

                  {/* Ace Cards Fan */}
                  <div className="flex items-center -space-x-4 shrink-0">
                    <div className="-rotate-12 transform hover:rotate-0 transition">
                      <YugiohCard cardId={46986414} size="md" disabled />
                    </div>
                    <div className="z-10 -translate-y-2">
                      <YugiohCard cardId={89631139} size="md" disabled />
                    </div>
                    <div className="rotate-12 transform hover:rotate-0 transition">
                      <YugiohCard cardId={66889139} size="md" disabled />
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

                {/* Mode */}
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
                        ? 'border-sky-400 bg-sky-400/15 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-white">
                      <Bot className="w-4 h-4 text-sky-400" />
                      Protiv AI-ja
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Automatski AI protivnik sa taktikom za Summon, zamke i napade.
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
                        ? 'border-purple-400 bg-purple-400/15 shadow-[0_0_16px_rgba(192,132,252,0.2)]'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-white">
                      <Users className="w-4 h-4 text-purple-400" />
                      Lokalni 1v1 (Hotseat)
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Kontroliši oba igrača — idealno za testiranje Chain-ova i prijateljske mečeve.
                    </div>
                  </button>
                </div>

                {/* Duelist */}
                <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
                  <div className="text-xs uppercase tracking-widest text-violet-300 font-bold">
                    3. {mode === 'VS_AI' ? 'Tvoj Duelista' : 'Prvi igrač (P1)'}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setHumanSide('YUGI');
                      }}
                      className={`rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        humanSide === 'YUGI'
                          ? 'border-violet-400 bg-violet-500/20'
                          : 'border-white/10 bg-slate-950/60'
                      }`}
                    >
                      <YugiohCard cardId={46986414} size="xs" disabled />
                      <div className="font-bold text-xs text-violet-200">
                        Yugi Muto
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setHumanSide('KAIBA');
                      }}
                      className={`rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                        humanSide === 'KAIBA'
                          ? 'border-sky-400 bg-sky-500/20'
                          : 'border-white/10 bg-slate-950/60'
                      }`}
                    >
                      <YugiohCard cardId={89631139} size="xs" disabled />
                      <div className="font-bold text-xs text-sky-200">
                        Seto Kaiba
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx('ace_summon');
                      startDuel({ formatId, mode, humanSide });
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

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-amber-500/25 bg-slate-950/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 px-2 py-1.5">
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
