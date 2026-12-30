import { useState } from 'react';
import { motion } from 'framer-motion';
import { DUEL_PUZZLES } from '@yugioh/shared';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Lightbulb,
  Link2,
  Play,
  Puzzle,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { useProgressionStore } from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { DuelGemIcon, DuelGoldIcon } from './YgoIcons';
import { YugiohCard } from './YugiohCard';

interface TutorialViewProps {
  onReplayOnboarding: () => void;
}

type AcademyTab = 'PUZZLES' | 'GUIDES';

const LESSONS = [
  {
    id: 'phases',
    icon: Sparkles,
    title: '1. Faze poteza (Turn Structure)',
    summary: 'DP → SP → MP1 → BP → MP2 → EP',
    body: [
      'Draw Phase (DP): Vučeš 1 kartu na početku svog poteza (prvi igrač ne vuče u 1. potezu).',
      'Main Phase 1 (MP1): Prizivaš čudovišta (1 Normal/Tribute Summon po potezu), aktiviraš i postavljaš Spell/Trap karte.',
      'Battle Phase (BP): Napadaš čudovištima u Attack poziciji (u 1. potezu duela nije dozvoljen napad). U Battle Fazi 1 dodir na spremno čudovište odmah pokreće napad!',
      'Main Phase 2 (MP2): Dostupna samo u Classic formatu (Speed Duel ide direktno u End Phase).',
      'End Phase (EP): Čiste se privremeni efekti (Shrink, Reinforcements) i vraćaju pozajmljena čudovišta (Change of Heart).',
    ],
    cards: [55144522, 4031928],
  },
  {
    id: 'summons',
    icon: Shield,
    title: '2. Sve mehanike prizivanja (DM → GX → 5D\'s → ZEXAL)',
    summary: 'Tribute · Fusion · Ritual · Synchro · Xyz Overlay',
    body: [
      'Tribute Summon (DM): ★5–6 = 1 žrtva, ★7+ = 2 žrtve sa tvoje table.',
      'Fusion Summon (DM/GX): Aktiviraj Polymerization kada imaš materijale u ruci ili na tabli za Extra Deck Fusion čudovište.',
      'Synchro Summon (5D\'s / Edison 2010): Saberi Level Tuner čudovišta + non-Tuner čudovišta na tabli (npr. ★3 + ★2 = ★5 Junk Warrior) i klikni Synchro dugme!',
      'Xyz Summon (ZEXAL): Postavi 2 čudovišta istog Nivoa (npr. dva ★4) i klikni XYZ dugme — materijali postaju Overlay Units (OU:2) koji napajaju moćne efekte!',
    ],
    cards: [70781052, 35809262, 60800381, 84013237],
  },
  {
    id: 'retro_formats',
    icon: Swords,
    title: '3. Retro Formati (GOAT 2005 & Edison 2010) + Card Advantage',
    summary: 'Zašto je Pot of Greed (+1) najjača karta u igri i kako čitati backrow',
    body: [
      'Card Advantage (+1): Kad odigraš 1 kartu (npr. Pot of Greed → vučeš 2), dobijaš +1 kartu prednosti. Raigeki protiv 2 čudovišta je +1, Mirror Force protiv 3 čudovišta je +2!',
      'GOAT Format (2005): Igra se sporije i taktički — čuvaj Mystical Space Typhoon za protivnikovu zamku pre nego što napadneš sa glavnim čudovištem.',
      'Edison Format (2010): Fokus na Synchro komboima (Junk Synchron → Junk Warrior / Stardust Dragon) i čuvanju resursa u Groblju (GY).',
    ],
    cards: [5318639, 44095762, 83764718, 44508094],
  },
  {
    id: 'chains',
    icon: Link2,
    title: '4. Chain (LIFO) & Spell Speed 1–3',
    summary: 'Poslednji aktivirani efekat se izvršava PRVI!',
    body: [
      'Spell Speed 1: Normal / Field / Equip / Continuous Spell i Flip efekti — ne mogu da se lančaju na druge efekte.',
      'Spell Speed 2: Quick-Play Spell (MST, Book of Moon, Shrink) i Normal/Continuous Trap (Trap Hole, Mirror Force, Sakuretsu Armor).',
      'Spell Speed 3: Counter Trap (Seven Tools of the Bandit, Magic Jammer) — na njih može da odgovori SAMO drugi Counter Trap!',
      'Primer LIFO: Ti prizoveš čudovište → Protivnik aktivira Trap Hole (CL1) → Ti lančaš Seven Tools (CL2). Prvo se izvršava CL2 i poništava Trap Hole!',
    ],
    cards: [4206964, 3819470, 5318639, 14087893],
  },
];

export function TutorialView({ onReplayOnboarding }: TutorialViewProps) {
  const resetOnboarding = useSettingsStore((s) => s.resetOnboarding);
  const startPuzzle = useDuelStore((s) => s.startPuzzle);
  const clearedPuzzles = useProgressionStore((s) => s.clearedPuzzles);

  const [tab, setTab] = useState<AcademyTab>('PUZZLES');
  const [openLessonId, setOpenLessonId] = useState<string>('phases');
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-amber-400" />
            Duel Academy — Learn Retro+
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Vežbaj prave 1-Turn Duel Puzzle-ove (DM, GOAT, GX, Edison, ZEXAL) na 3D tabli i osvajaj Gold &amp; Gems!
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('PUZZLES');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                tab === 'PUZZLES'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300'
              }`}
            >
              <Puzzle className="w-3.5 h-3.5" />
              Puzzle-ovi ({clearedPuzzles.length}/{DUEL_PUZZLES.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('GUIDES');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                tab === 'GUIDES'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Lekcije
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              resetOnboarding();
              onReplayOnboarding();
            }}
            className="rounded-xl border border-amber-400/35 bg-amber-400/10 hover:bg-amber-400/20 px-3 py-2 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Uvod
          </button>
        </div>
      </div>

      {tab === 'PUZZLES' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {DUEL_PUZZLES.map((pz) => {
            const cleared = clearedPuzzles.includes(pz.id);
            const hintShown = Boolean(revealedHints[pz.id]);
            const previewIds = Array.from(
              new Set([
                ...pz.p1Hand,
                ...pz.p1ExtraDeck,
                ...pz.p1FieldMonsters.map((m) => m.cardId),
              ]),
            ).slice(0, 4);

            return (
              <div
                key={pz.id}
                className={`rounded-3xl border p-4 flex flex-col justify-between gap-3 shadow-xl transition ${
                  cleared
                    ? 'border-emerald-400/45 bg-gradient-to-b from-emerald-950/35 to-slate-900/90'
                    : 'border-amber-400/30 bg-gradient-to-b from-slate-900/95 to-slate-950/95'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-black text-sky-200">
                        {pz.formatBadge}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                          pz.difficulty === 'LAKO'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : pz.difficulty === 'SREDNJE'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {pz.difficulty}
                      </span>
                    </div>
                    {cleared && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" /> Rešeno
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-black text-white leading-snug">
                      {pz.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {pz.summary}
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-100">
                    🎯 {pz.objective}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                    {previewIds.map((cid) => (
                      <YugiohCard key={cid} cardId={cid} size="xs" disabled />
                    ))}
                  </div>

                  {hintShown && (
                    <div className="rounded-xl border border-white/10 bg-slate-950/85 px-3 py-2 text-[11px] text-slate-200 leading-relaxed">
                      💡 <strong className="text-amber-300">Savet:</strong>{' '}
                      {pz.hint}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2 text-[11px] font-mono font-black">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <DuelGoldIcon className="w-3.5 h-3.5" />+{pz.rewards.gold}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sky-300">
                      <DuelGemIcon className="w-3.5 h-3.5" />+{pz.rewards.gems}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setRevealedHints((h) => ({ ...h, [pz.id]: !h[pz.id] }));
                      }}
                      className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-2 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
                      Savet
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        triggerHaptic('medium');
                        startPuzzle(pz.id);
                      }}
                      className="rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 px-3.5 py-2 text-xs font-black text-slate-950 flex items-center gap-1 shadow-lg active:scale-95 transition cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      Igraj Puzzle!
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {LESSONS.map((lesson) => {
            const Icon = lesson.icon;
            const isOpen = openLessonId === lesson.id;
            return (
              <div
                key={lesson.id}
                className="rounded-2xl border border-white/10 bg-slate-900/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setOpenLessonId(isOpen ? '' : lesson.id);
                  }}
                  className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-white/[0.03] transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white">
                        {lesson.title}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {lesson.summary}
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                      isOpen ? 'rotate-180 text-amber-300' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="px-4 pb-4 border-t border-white/10 pt-3 space-y-3"
                  >
                    <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                      {lesson.body.map((line, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-amber-400 font-bold">•</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {lesson.cards.map((id) => (
                        <YugiohCard key={id} cardId={id} size="sm" disabled />
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
