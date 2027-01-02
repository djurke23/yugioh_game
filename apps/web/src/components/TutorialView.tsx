import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  DUEL_PUZZLES,
  getCardDefinition,
  getCharacter,
  isExtraDeckCard,
  RETRO_FORMATS,
  type RetroFormatId,
} from '@yugioh/shared';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Crown,
  GraduationCap,
  Lightbulb,
  Link2,
  PackageOpen,
  Play,
  Puzzle,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  BEGINNER_LESSONS,
  claimBeginnerGraduation,
  loadBeginnerProgress,
  type BeginnerLesson,
} from '../data/beginnerLessons';
import {
  ACADEMY_QUIZ_QUESTIONS,
  RETRO_META_DECKS,
} from '../data/learnRetroData';
import {
  exportPuzzleCode,
  useCustomPuzzleStore,
} from '../stores/customPuzzleStore';
import { useDeckStore } from '../stores/deckStore';
import { useDuelStore } from '../stores/duelStore';
import { useProgressionStore } from '../stores/progressionStore';
import { useReplayStore } from '../stores/replayStore';
import { useSealedStore } from '../stores/sealedStore';
import { useSettingsStore } from '../stores/settingsStore';
import { triggerGameHaptic, triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { PuzzleCreatorModal } from './PuzzleCreatorModal';
import { ReplayTheaterModal } from './ReplayTheaterModal';
import {
  CraftPointIcon,
  DuelGemIcon,
  DuelGoldIcon,
  YgoAcademyCrestIcon,
  YgoCupTrophyIcon,
  YgoDuelBladeIcon,
  YgoHintSparkIcon,
  YgoQuizEyeIcon,
  YgoRestartOrbIcon,
  YgoStoryScrollIcon,
} from './YgoIcons';
import { YugiohCard } from './YugiohCard';

const QUIZ_STORAGE_KEY = 'yugioh_academy_quiz_solved_v1';

function loadSolvedQuizIds(): string[] {
  try {
    const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface TutorialViewProps {
  onReplayOnboarding: () => void;
}

type AcademyTab =
  | 'BEGINNER'
  | 'PUZZLES'
  | 'META_DECKS'
  | 'QUIZ'
  | 'SEALED'
  | 'REPLAYS'
  | 'GUIDES';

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
    title: "2. Sve mehanike prizivanja (DM → GX → 5D's → ZEXAL)",
    summary: 'Tribute · Fusion · Ritual · Synchro · Xyz Overlay',
    body: [
      'Tribute Summon (DM): ★5–6 = 1 žrtva, ★7+ = 2 žrtve sa tvoje table.',
      'Fusion Summon (DM/GX): Aktiviraj Polymerization kada imaš materijale u ruci ili na tabli za Extra Deck Fusion čudovište.',
      "Synchro Summon (5D's / Edison 2010): Saberi Level Tuner čudovišta + non-Tuner čudovišta na tabli (npr. ★3 + ★2 = ★5 Junk Warrior) i klikni Synchro dugme!",
      'Xyz Summon (ZEXAL): Postavi 2 čudovišta istog Nivoa (npr. dva ★4) i klikni XYZ dugme — materijali postaju Overlay Units (OU:2) koji napajaju moćne efekte!',
    ],
    cards: [70781052, 35809262, 60800381, 84013237],
  },
  {
    id: 'retro_formats',
    icon: Swords,
    title: '3. Retro Formati (GOAT 2005 & Edison 2010) + Card Advantage',
    summary: 'Banliste, Sealed Draft i taktička prednost u kartama',
    body: [
      'Card Advantage (+1): Kad odigraš 1 kartu (npr. Pot of Greed → vučeš 2), dobijaš +1 kartu prednosti. Raigeki protiv 2 čudovišta je +1, Mirror Force protiv 3 čudovišta je +2!',
      'GOAT Format (2005): Samo DM karte; Raigeki, Dark Hole, Monster Reborn i Change of Heart su zabranjene, a Pot of Greed, MST i Mirror Force su Limited (max 1). Proveri svoj špil u Deck Builder-u!',
      'Edison Format (2010): DM + GX + 5D\'s Synchro era; Pot of Greed i Graceful Charity su zabranjene, fokus je na Synchro komboima i pametnom korišćenju Groblja (GY).',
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
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const startPuzzle = useDuelStore((s) => s.startPuzzle);
  const startCustomPuzzle = useDuelStore((s) => s.startCustomPuzzle);
  const startDuel = useDuelStore((s) => s.startDuel);
  const customPuzzles = useCustomPuzzleStore((s) => s.puzzles);
  const importPuzzleCode = useCustomPuzzleStore((s) => s.importPuzzleCode);
  const deleteCustomPuzzle = useCustomPuzzleStore((s) => s.deletePuzzle);
  const [puzzleCreatorOpen, setPuzzleCreatorOpen] = useState(false);
  const [puzzleImportCode, setPuzzleImportCode] = useState('');
  const [puzzleToast, setPuzzleToast] = useState<string | null>(null);
  const clearedPuzzles = useProgressionStore((s) => s.clearedPuzzles);
  const addRewardCurrency = useProgressionStore((s) => s.addRewardCurrency);
  const savePresetDeck = useDeckStore((s) => s.savePresetDeck);
  const replays = useReplayStore((s) => s.replays);
  const deleteReplay = useReplayStore((s) => s.deleteReplay);
  const importReplayCode = useReplayStore((s) => s.importReplayCode);
  const [activeReplayId, setActiveReplayId] = useState<string | null>(null);
  const [theaterReplayId, setTheaterReplayId] = useState<string | null>(null);
  const [replayImportCode, setReplayImportCode] = useState('');
  const [replayImportMsg, setReplayImportMsg] = useState<string | null>(null);
  const [replayStep, setReplayStep] = useState<number>(1);

  const sealedRun = useSealedStore((s) => s.run);
  const sealedTrophies = useSealedStore((s) => s.trophies);
  const startNewSealedRun = useSealedStore((s) => s.startNewSealedRun);
  const togglePoolCardInDeck = useSealedStore((s) => s.togglePoolCardInDeck);
  const abandonRun = useSealedStore((s) => s.abandonRun);

  const [tab, setTab] = useState<AcademyTab>('BEGINNER');
  const [beginnerProgress, setBeginnerProgress] = useState(loadBeginnerProgress);
  const [openLessonId, setOpenLessonId] = useState<string>('phases');
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>(
    {},
  );
  const [copiedMetaId, setCopiedMetaId] = useState<string | null>(null);
  const [solvedQuizIds, setSolvedQuizIds] = useState<string[]>(loadSolvedQuizIds);
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const activeQuiz = ACADEMY_QUIZ_QUESTIONS[quizIndex] ?? ACADEMY_QUIZ_QUESTIONS[0];

  const handleAnswerQuiz = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    const correct = optIdx === activeQuiz.correctIndex;
    if (correct) {
      playSfx('victory');
      triggerGameHaptic('victory_fanfare');
      if (!solvedQuizIds.includes(activeQuiz.id)) {
        const next = [...solvedQuizIds, activeQuiz.id];
        setSolvedQuizIds(next);
        try {
          localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        addRewardCurrency(50, activeQuiz.rewardGems, 0);
      }
    } else {
      playSfx('damage');
      triggerHaptic('error');
    }
  };

  const groupedSealedPool = useMemo(() => {
    if (!sealedRun) return [];
    const poolCounts = new Map<number, number>();
    const deckCounts = new Map<number, number>();
    for (const id of sealedRun.pool) {
      if (!isExtraDeckCard(id)) poolCounts.set(id, (poolCounts.get(id) ?? 0) + 1);
    }
    for (const id of sealedRun.mainDeck) {
      deckCounts.set(id, (deckCounts.get(id) ?? 0) + 1);
    }
    return Array.from(poolCounts.entries())
      .map(([id, owned]) => ({
        def: getCardDefinition(id),
        owned,
        inDeck: deckCounts.get(id) ?? 0,
      }))
      .sort((a, b) => (b.def.atk ?? 1200) - (a.def.atk ?? 1200));
  }, [sealedRun]);

  const handleLaunchSealedRound = () => {
    if (!sealedRun || sealedRun.completed) return;
    if (sealedRun.mainDeck.length < 20) return;
    const rules = RETRO_FORMATS[sealedRun.formatId];
    const oppInfo = rules.sealedOpponents[sealedRun.roundIndex];
    if (!oppInfo) return;
    playSfx('ace_summon');
    triggerHaptic('heavy');
    startDuel({
      formatId: 'SPEED_DUEL',
      mode: 'VS_AI',
      aiDifficulty: sealedRun.roundIndex >= 2 ? 'PRO' : 'NORMAL',
      p1CharacterId: preferredCharacter,
      p2CharacterId: oppInfo.characterId,
      sealedMatch: true,
      customDeck: {
        id: `sealed_${sealedRun.formatId}`,
        name: `${rules.name} Sealed`,
        formatId: 'SPEED_DUEL',
        character: 'YUGI',
        characterId: preferredCharacter,
        mainDeck: sealedRun.mainDeck,
        extraDeck: sealedRun.extraDeck,
        updatedAt: Date.now(),
      },
    });
  };

  const handleLaunchBeginnerLesson = (lesson: BeginnerLesson) => {
    playSfx('ace_summon');
    triggerHaptic('heavy');
    if (lesson.kind === 'PUZZLE' && lesson.puzzle) {
      useDuelStore.getState().startCustomPuzzle(lesson.puzzle);
    } else {
      startDuel({
        formatId: 'SPEED_DUEL',
        mode: 'VS_AI',
        aiDifficulty: 'NORMAL',
        p1CharacterId: 'yugi',
        p2CharacterId: 'joey',
        arenaLocation: 'SHIP_DECK',
        beginnerLessonId: lesson.id,
      });
    }
  };

  const handleClaimGraduation = () => {
    const next = claimBeginnerGraduation();
    setBeginnerProgress(next);
    addRewardCurrency(1000, 150, 50);
    playSfx('victory');
    triggerGameHaptic('victory_fanfare');
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <YgoAcademyCrestIcon className="w-6 h-6" />
            Duel Academy — Learn Retro+
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Interaktivni 1-Turn Puzzle-ovi sa strelicama, istorijski GOAT/Edison Meta špilovi, Kviz pravila i Sealed Draft!
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex flex-wrap gap-1 md-panel p-1">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setBeginnerProgress(loadBeginnerProgress());
                setTab('BEGINNER');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'BEGINNER'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Početnici ({beginnerProgress.completedIds.length}/{BEGINNER_LESSONS.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('PUZZLES');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'PUZZLES'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <YgoAcademyCrestIcon className="w-3.5 h-3.5" />
              Puzzle ({clearedPuzzles.length}/{DUEL_PUZZLES.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('META_DECKS');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'META_DECKS'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <YgoDuelBladeIcon className="w-3.5 h-3.5" />
              Meta ({RETRO_META_DECKS.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('QUIZ');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'QUIZ'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <YgoQuizEyeIcon className="w-3.5 h-3.5" />
              Kviz ({solvedQuizIds.length}/{ACADEMY_QUIZ_QUESTIONS.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('SEALED');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'SEALED'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <PackageOpen className="w-3.5 h-3.5" />
              Sealed
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('REPLAYS');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'REPLAYS'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              Reprize ({replays.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('GUIDES');
              }}
              className={`px-2.5 py-1.5 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer ${
                tab === 'GUIDES'
                  ? 'ygo-btn-gold text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <YgoStoryScrollIcon className="w-3.5 h-3.5" />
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
            className="ygo-btn-metal border border-amber-400/40 px-3 py-1.5 text-xs font-display font-bold uppercase text-amber-300 flex items-center gap-1.5 cursor-pointer"
          >
            <YgoRestartOrbIcon className="w-4 h-4" />
            Uvod
          </button>
        </div>
      </div>

      {/* ========================================================
          TAB 0: ZERO-TO-HERO BEGINNER COURSE (NIKAD NISAM IGRAO!)
         ======================================================== */}
      {tab === 'BEGINNER' && (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-emerald-400/50 bg-gradient-to-br from-emerald-950/60 via-slate-950 to-amber-950/40 p-4 space-y-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-[10px] font-hud font-black uppercase text-emerald-300">
                  🌱 NIKAD NISI IGRAO YU-GI-OH? KRENI OVDE!
                </span>
                <h3 className="text-lg font-black text-white mt-1">
                  Od Nule do Dueliste za 3 Minuta
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  5 kratkih interaktivnih lekcija na pravoj tabli gde te <strong className="text-amber-300">Yugi Trener</strong> vodi korak po korak šta da dodirneš i zašto!
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs font-mono font-black text-emerald-300">
                  {beginnerProgress.completedIds.length} / {BEGINNER_LESSONS.length} ZAVRŠENO
                </div>
                <div className="w-36 h-2 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
                    style={{
                      width: `${Math.round((beginnerProgress.completedIds.length / BEGINNER_LESSONS.length) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/80 p-3">
              <div className="text-[10px] font-hud font-bold uppercase tracking-wider text-amber-300 mb-2">
                📖 Kako prepoznati svaku kartu za 30 sekundi (Boje &amp; Brojevi)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-2">
                  <div className="font-black text-amber-300">🟨 Žuta / 🟧 Narandžasta</div>
                  <div className="text-slate-300 text-[10px] mt-0.5">
                    <strong>Čudovišta!</strong> Bore se sa <b>ATK</b> (napad) i <b>DEF</b> (odbrana). ★1–4 besplatno, ★5–6 = 1 žrtva, ★7+ = 2 žrtve.
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 p-2">
                  <div className="font-black text-emerald-300">🟩 Zelena (Spell)</div>
                  <div className="text-slate-300 text-[10px] mt-0.5">
                    <strong>Magije!</strong> Igraš ih ODMAH u svom potezu (uništi neprijatelja, oživi kartu, pojačaj ATK).
                  </div>
                </div>
                <div className="rounded-lg border border-pink-400/35 bg-pink-500/10 p-2 col-span-2 sm:col-span-1">
                  <div className="font-black text-pink-300">🩷 Roze (Trap)</div>
                  <div className="text-slate-300 text-[10px] mt-0.5">
                    <strong>Zamke!</strong> Prvo ih postaviš licem nadole (Set), pa iznenadiš protivnika kad te napadne!
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BEGINNER_LESSONS.map((lesson) => {
              const done = beginnerProgress.completedIds.includes(lesson.id);
              return (
                <div
                  key={lesson.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                    done
                      ? 'border-emerald-400/50 bg-emerald-950/20'
                      : 'border-amber-400/35 bg-slate-900/90'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[9.5px] font-hud font-black text-amber-300">
                        {lesson.badge} · KORAK {lesson.stepNumber}
                      </span>
                      {done ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Završeno
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-amber-300">
                          +{lesson.rewardGold}G · +{lesson.rewardGems}💎
                        </span>
                      )}
                    </div>
                    <h4 className="font-black text-sm text-white">
                      {lesson.title}
                    </h4>
                    <p className="text-[11px] text-amber-200/90 font-semibold">
                      {lesson.subtitle}
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {lesson.plainExplanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLaunchBeginnerLesson(lesson)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      done
                        ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                        : 'ygo-btn-gold text-slate-950 shadow-lg'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {done ? 'IGRAJ LEKCIJU PONOVO' : `POKRENI LEKCIJU ${lesson.stepNumber}`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-slate-900 to-emerald-500/15 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-black text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" /> Diploma Početnika (Bonus za svih 5 lekcija)
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Završi svih 5 koraka i preuzmi veliki početnički paket: <strong className="text-amber-300">+1000 Gold</strong>, <strong className="text-sky-300">+150 Gems</strong> i <strong className="text-emerald-300">+50 CP</strong>!
              </p>
            </div>
            <button
              type="button"
              disabled={
                beginnerProgress.graduatedClaimed ||
                beginnerProgress.completedIds.length < BEGINNER_LESSONS.length
              }
              onClick={handleClaimGraduation}
              className="ygo-btn-gold px-4 py-2.5 text-xs font-black text-slate-950 disabled:opacity-40 cursor-pointer"
            >
              {beginnerProgress.graduatedClaimed
                ? '✓ DIPLOMA PREUZETA'
                : beginnerProgress.completedIds.length >= BEGINNER_LESSONS.length
                  ? '🎁 PREUZMI +1000G / +150💎'
                  : `JOŠ ${BEGINNER_LESSONS.length - beginnerProgress.completedIds.length} LEKCIJE`}
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB: LEARN RETRO+ HISTORIC META ARCHETYPES (1-TAP PLAY & COPY)
         ======================================================== */}
      {tab === 'META_DECKS' && (
        <div className="space-y-3">
          <div className="md-panel-gold p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-hud font-bold uppercase tracking-widest text-amber-300">
                LEARN RETRO+ ARCHETYPE LIBRARY
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Isprobaj legendarne istorijske špilove (GOAT 2005, Edison 2010, GX HERO, ZEXAL Rank 4, Cyber OTK) jednim klikom ili ih kopiraj u Deck Builder!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {RETRO_META_DECKS.map((deck) => {
              const previewIds = Array.from(
                new Set([...deck.extraDeck, deck.coverCardId, ...deck.mainDeck]),
              ).slice(0, 6);
              const isCopied = copiedMetaId === deck.id;
              return (
                <div
                  key={deck.id}
                  className="md-panel-gold p-4 flex flex-col justify-between gap-3"
                  style={{ borderColor: `${deck.accentColor}77` }}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="px-1.5 py-0.5 text-[9px] font-hud font-black uppercase text-white border"
                            style={{
                              borderColor: deck.accentColor,
                              backgroundColor: `${deck.accentColor}30`,
                            }}
                          >
                            {deck.eraBadge} · {deck.year}
                          </span>
                          <span className="bg-amber-400/20 border border-amber-300/40 px-1.5 py-0.5 text-[9px] font-hud font-black text-amber-200">
                            {deck.tier}
                          </span>
                        </div>
                        <h3 className="text-base font-display font-bold uppercase text-white mt-1">
                          {deck.name}
                        </h3>
                      </div>
                      <span className="text-[10px] font-hud text-slate-400 shrink-0">
                        {deck.mainDeck.length}+{deck.extraDeck.length}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {deck.summary}
                    </p>

                    <div className="bg-slate-950/80 border border-white/10 p-2.5 space-y-1">
                      <div className="text-[10px] font-hud font-bold uppercase tracking-wider text-sky-300">
                        KLJUČNI KOMBOI &amp; TAKTIKA
                      </div>
                      <ul className="space-y-1 text-[11px] text-slate-200 leading-snug">
                        {deck.keyCombos.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <YgoHintSparkIcon className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
                      {previewIds.map((cid) => (
                        <YugiohCard key={cid} cardId={cid} size="xs" disabled />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        triggerGameHaptic('summon_slam');
                        startDuel({
                          formatId: deck.formatId,
                          mode: 'VS_AI',
                          aiDifficulty: 'PRO',
                          p1CharacterId: deck.characterId,
                          p2CharacterId: deck.opponentCharacterId,
                          customDeck: {
                            id: deck.id,
                            name: deck.name,
                            formatId: deck.formatId,
                            character: deck.characterId === 'kaiba' ? 'KAIBA' : 'YUGI',
                            characterId: deck.characterId,
                            coverCardId: deck.coverCardId,
                            mainDeck: deck.mainDeck,
                            extraDeck: deck.extraDeck,
                            updatedAt: Date.now(),
                          },
                        });
                      }}
                      className="ygo-btn-gold ygo-mode-plaque-3d py-2 px-3 text-[11px] font-hud font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      IGRAJ ODMAH
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        triggerGameHaptic('card_snap');
                        savePresetDeck({
                          name: deck.name,
                          formatId: deck.formatId,
                          characterId: deck.characterId,
                          coverCardId: deck.coverCardId,
                          mainDeck: deck.mainDeck,
                          extraDeck: deck.extraDeck,
                        });
                        setCopiedMetaId(deck.id);
                        setTimeout(() => setCopiedMetaId(null), 2400);
                      }}
                      className="ygo-btn-metal border border-sky-400/50 py-2 px-3 text-[11px] font-hud font-bold text-sky-200 cursor-pointer"
                    >
                      {isCopied ? 'KOPIRANO U ŠPILOVE!' : 'KOPIRAJ ŠPIL'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB: DUEL ACADEMY RULES QUIZ ARENA (12 QUESTIONS + GEMS)
         ======================================================== */}
      {tab === 'QUIZ' && activeQuiz && (
        <div className="space-y-4 max-w-2xl">
          <div className="md-panel-gold p-4 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <YgoQuizEyeIcon className="w-6 h-6" />
                <div>
                  <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-amber-300">
                    DUEL ACADEMY KVIZ · PITANJE {quizIndex + 1}/{ACADEMY_QUIZ_QUESTIONS.length}
                  </div>
                  <div className="text-xs text-slate-300">
                    Rešeno: <strong className="text-emerald-300">{solvedQuizIds.length}</strong> / {ACADEMY_QUIZ_QUESTIONS.length} · Kategorija: <strong>{activeQuiz.category}</strong>
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-1 bg-sky-500/20 border border-sky-400/45 px-2.5 py-1 text-[11px] font-hud font-black text-sky-200">
                <DuelGemIcon className="w-3.5 h-3.5" />
                {solvedQuizIds.includes(activeQuiz.id)
                  ? 'REŠENO'
                  : `+${activeQuiz.rewardGems} GEMS`}
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {ACADEMY_QUIZ_QUESTIONS.map((q, idx) => {
                const done = solvedQuizIds.includes(q.id);
                const curr = idx === quizIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setQuizIndex(idx);
                      setSelectedOption(null);
                    }}
                    className={`w-7 h-7 text-[10px] font-hud font-black border cursor-pointer ${
                      curr
                        ? 'border-amber-300 bg-amber-400 text-slate-950'
                        : done
                          ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-200'
                          : 'border-white/15 bg-slate-950/75 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-950/85 border border-amber-400/35 p-3.5">
              <h3 className="text-sm sm:text-base font-display font-bold text-white leading-snug">
                {activeQuiz.question}
              </h3>
            </div>

            <div className="space-y-2">
              {activeQuiz.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isCorrect = idx === activeQuiz.correctIndex;
                let cls =
                  'border-white/15 bg-slate-950/70 text-slate-200 hover:border-amber-400/60';
                if (selectedOption !== null) {
                  if (isCorrect) {
                    cls =
                      'border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.35)]';
                  } else if (isPicked) {
                    cls = 'border-rose-400 bg-rose-500/25 text-rose-100';
                  } else {
                    cls = 'border-white/10 bg-slate-950/40 text-slate-500';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOption !== null}
                    onClick={() => handleAnswerQuiz(idx)}
                    className={`w-full text-left border px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2.5 transition cursor-pointer ${cls}`}
                  >
                    <span className="w-6 h-6 bg-white/10 border border-white/15 flex items-center justify-center font-hud text-[11px] font-black shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="space-y-2.5">
                <div
                  className={`border p-3 text-xs leading-relaxed ${
                    selectedOption === activeQuiz.correctIndex
                      ? 'border-emerald-400/50 bg-emerald-950/50 text-emerald-100'
                      : 'border-rose-400/50 bg-rose-950/50 text-rose-100'
                  }`}
                >
                  <div className="font-hud font-black uppercase tracking-wider mb-1">
                    {selectedOption === activeQuiz.correctIndex
                      ? 'TAČNO! (+50 GOLD & GEMS NAGRADA)'
                      : 'POGREŠNO — ZVANIČNO PRAVILO:'}
                  </div>
                  <p>{activeQuiz.explanation}</p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setSelectedOption(null);
                    }}
                    className="ygo-btn-metal border border-white/20 px-3 py-2 text-xs font-hud text-slate-200 cursor-pointer"
                  >
                    PONOVI
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setSelectedOption(null);
                      setQuizIndex(
                        (quizIndex + 1) % ACADEMY_QUIZ_QUESTIONS.length,
                      );
                    }}
                    className="ygo-btn-gold px-5 py-2 text-xs font-hud font-black text-slate-950 cursor-pointer"
                  >
                    SLEDEĆE PITANJE →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'PUZZLES' && (
        <div className="space-y-4">
          {/* Custom Puzzle Creator & YGO-PUZZLE Import Bar */}
          <div className="md-panel-gold p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setPuzzleCreatorOpen(true);
              }}
              className="ygo-btn-gold px-4 py-2 text-xs font-hud font-black text-slate-950 cursor-pointer shrink-0"
            >
              + NAPRAVI ZAGONETKU
            </button>
            <input
              type="text"
              value={puzzleImportCode}
              onChange={(e) => setPuzzleImportCode(e.target.value)}
              placeholder="Nalepi YGO-PUZZLE:... kod za uvoz tuđe zagonetke"
              className="flex-1 rounded-lg border border-white/15 bg-slate-950 px-3 py-1.5 text-xs font-mono text-amber-200 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={!puzzleImportCode.trim()}
              onClick={() => {
                const imported = importPuzzleCode(puzzleImportCode);
                if (imported) {
                  playSfx('victory');
                  setPuzzleImportCode('');
                  setPuzzleToast(`✓ Uvezena zagonetka: ${imported.title}`);
                } else {
                  playSfx('destroy');
                  setPuzzleToast('✕ Neispravan YGO-PUZZLE kod.');
                }
                setTimeout(() => setPuzzleToast(null), 2800);
              }}
              className="ygo-btn-cyan disabled:opacity-40 px-3.5 py-2 text-[10px] font-hud font-black text-slate-950 cursor-pointer shrink-0"
            >
              UVEZI KOD
            </button>
          </div>
          {puzzleToast && (
            <div className="text-xs font-bold text-emerald-300 px-1">{puzzleToast}</div>
          )}

          {/* User / Community Custom Puzzles */}
          {customPuzzles.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-hud font-black uppercase text-amber-300">
                🛠️ MOJE &amp; UVEZENE ZAGONETKE ({customPuzzles.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {customPuzzles.map((cp) => (
                  <div
                    key={cp.id}
                    className="md-panel border-fuchsia-400/45 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display font-bold uppercase text-sm text-white">
                          {cp.title}
                        </h4>
                        <span className="text-[10px] font-hud text-rose-300">
                          Boss {cp.p2Lp} LP
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">{cp.objective}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('ace_summon');
                          startCustomPuzzle(cp);
                        }}
                        className="flex-1 ygo-btn-gold py-1.5 text-[10px] font-hud font-black text-slate-950 cursor-pointer"
                      >
                        IGRAJ UŽIVO ▶
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(exportPuzzleCode(cp));
                          playSfx('click');
                          setPuzzleToast(`✓ Kopiran YGO-PUZZLE kod za "${cp.title}"!`);
                          setTimeout(() => setPuzzleToast(null), 2600);
                        }}
                        className="ygo-btn-metal border border-sky-400/45 px-2.5 py-1.5 text-[10px] font-hud text-sky-200 cursor-pointer"
                      >
                        PODELI
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCustomPuzzle(cp.id)}
                        className="ygo-btn-metal border border-white/15 p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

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

                  <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-100 flex items-start gap-1.5">
                    <YgoHintSparkIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{pz.objective}</span>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                    {previewIds.map((cid) => (
                      <YugiohCard key={cid} cardId={cid} size="xs" disabled />
                    ))}
                  </div>

                  {hintShown && (
                    <div className="rounded-xl border border-white/10 bg-slate-950/85 px-3 py-2 text-[11px] text-slate-200 leading-relaxed flex items-start gap-1.5">
                      <YgoHintSparkIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-amber-300">Savet:</strong>{' '}
                        {pz.hint}
                      </span>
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
        </div>
      )}

      {/* ========================================================
          SEALED / DRAFT RETRO TOURNAMENT (GOAT 2005 & EDISON 2010)
         ======================================================== */}
      {tab === 'SEALED' && (
        <div className="space-y-4">
          {!sealedRun ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['GOAT_2005', 'EDISON_2010'] as RetroFormatId[]).map((fid) => {
                const rules = RETRO_FORMATS[fid];
                const winsCount = sealedTrophies[fid] ?? 0;
                return (
                  <div
                    key={fid}
                    className={`rounded-3xl border p-5 flex flex-col justify-between gap-4 shadow-xl ${
                      fid === 'GOAT_2005'
                        ? 'border-amber-400/40 bg-gradient-to-b from-amber-950/35 to-slate-950'
                        : 'border-emerald-400/40 bg-gradient-to-b from-emerald-950/35 to-slate-950'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-white/20 bg-black/40 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                          SEALED DRAFT · 6 PAKETIĆA (30 KARATA)
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-black text-amber-300">
                          <Trophy className="w-3.5 h-3.5" /> {winsCount}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg font-black text-white">
                          {rules.name} ({rules.year})
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          {rules.subtitle}. Otvori 6 retro paketića, izaberi 20+ karata i osvoji 3 runde zaredom!
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-3 space-y-1.5 text-[11px]">
                        <div className="font-bold text-slate-300">
                          Nagrada za Šampiona (3 pobede):
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 font-mono font-black">
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <DuelGoldIcon className="w-4 h-4" />+
                            {rules.championRewards.gold}
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <DuelGemIcon className="w-4 h-4" />+
                            {rules.championRewards.gems}
                          </span>
                          <span className="inline-flex items-center gap-1 text-fuchsia-300">
                            <CraftPointIcon className="w-4 h-4" />+
                            {rules.championRewards.cp} CP
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        triggerHaptic('heavy');
                        startNewSealedRun(fid);
                      }}
                      className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 py-3 px-4 text-sm font-black text-slate-950 flex items-center justify-center gap-2 shadow-lg active:scale-95 transition cursor-pointer"
                    >
                      <PackageOpen className="w-4 h-4" />
                      Otvori 6 {rules.name} Paketića!
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            (() => {
              const rules = RETRO_FORMATS[sealedRun.formatId];
              const nextOpp = rules.sealedOpponents[sealedRun.roundIndex];
              const oppChar = nextOpp ? getCharacter(nextOpp.characterId) : null;
              return (
                <div className="space-y-4">
                  {/* Tournament Progress Header */}
                  <div className="rounded-3xl border border-amber-400/40 bg-slate-900/90 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                          AKTIVNI SEALED TURNIR · {rules.name} ({rules.year})
                        </div>
                        <h3 className="text-base font-black text-white mt-0.5 flex items-center gap-1.5">
                          {sealedRun.completed ? (
                            <>
                              <YgoCupTrophyIcon className="w-5 h-5" />
                              ŠAMPION SEALED TURNIRA!
                            </>
                          ) : (
                            nextOpp?.title
                          )}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          abandonRun();
                        }}
                        className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Novi Draft
                      </button>
                    </div>

                    {/* 3-Round Bracket Strip */}
                    <div className="grid grid-cols-3 gap-2">
                      {rules.sealedOpponents.map((op, i) => {
                        const done = i < sealedRun.roundIndex;
                        const current =
                          i === sealedRun.roundIndex && !sealedRun.completed;
                        const ch = getCharacter(op.characterId);
                        return (
                          <div
                            key={op.round}
                            className={`rounded-2xl border p-2.5 flex items-center gap-2 ${
                              done
                                ? 'border-emerald-400/50 bg-emerald-950/40'
                                : current
                                  ? 'border-amber-400 bg-amber-400/15'
                                  : 'border-white/10 bg-slate-950/60 opacity-60'
                            }`}
                          >
                            <img
                              src={ch.portraitUrl}
                              alt={ch.name}
                              className="w-9 h-9 rounded-full object-cover border shrink-0"
                              style={{ borderColor: ch.accentColor }}
                            />
                            <div className="min-w-0">
                              <div className="text-[10px] font-black text-white truncate">
                                R{op.round}: {ch.name.split(' ')[0]}
                              </div>
                              <div className="text-[9px] font-bold text-slate-300">
                                {done
                                  ? '✓ Pobeđen'
                                  : current
                                    ? 'Sledeći meč'
                                    : 'Zaključano'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {sealedRun.completed ? (
                      <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-center space-y-2">
                        <Crown className="w-9 h-9 text-amber-300 mx-auto" />
                        <div className="text-sm font-black text-white">
                          Osvojio si {rules.name} Sealed Draft trofej!
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            abandonRun();
                          }}
                          className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer"
                        >
                          Započni novi Sealed Draft
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="text-xs text-slate-300">
                          Tvoj Sealed špil:{' '}
                          <strong
                            className={
                              sealedRun.mainDeck.length >= 20
                                ? 'text-emerald-300'
                                : 'text-rose-400'
                            }
                          >
                            {sealedRun.mainDeck.length}/20+ karata
                          </strong>
                          {sealedRun.extraDeck.length > 0 && (
                            <span className="text-purple-300 ml-1">
                              (+{sealedRun.extraDeck.length} Extra)
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={sealedRun.mainDeck.length < 20}
                          onClick={handleLaunchSealedRound}
                          className="rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 disabled:opacity-40 px-4 py-2.5 text-xs font-black text-slate-950 flex items-center gap-1.5 shadow-lg cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-slate-950" />
                          Igraj R{sealedRun.roundIndex + 1} vs{' '}
                          {oppChar?.name.split(' ')[0]}!
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive 30-Card Opened Pool (Tap to toggle card in/out of Sealed Deck!) */}
                  <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-black text-amber-300 uppercase tracking-wider">
                        Otvorenih 6 paketića (dodirni kartu da ubaciš/izbaciš iz špila)
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {sealedRun.mainDeck.length} u špilu
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                      {groupedSealedPool.map(({ def, owned, inDeck }) => (
                        <div
                          key={def.id}
                          className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 transition ${
                            inDeck > 0
                              ? 'border-amber-400/60 bg-amber-400/12'
                              : 'border-white/5 bg-slate-950/60 opacity-65'
                          }`}
                        >
                          <YugiohCard
                            cardId={def.id}
                            size="sm"
                            badge={`${inDeck}/${owned}`}
                            onClick={() => {
                              playSfx('click');
                              togglePoolCardInDeck(def.id);
                            }}
                          />
                          <div className="text-[9px] font-bold text-slate-200 text-center line-clamp-1 w-full">
                            {def.name}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {tab === 'GUIDES' && (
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

      {tab === 'REPLAYS' && (
        <div className="space-y-3">
          {/* Import Replay Code Bar */}
          <div className="md-panel border-sky-400/40 p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={replayImportCode}
              onChange={(e) => setReplayImportCode(e.target.value)}
              placeholder="Nalepi YGO-REPLAY:... kod za uvoz tuđe reprize"
              className="flex-1 rounded-lg border border-white/15 bg-slate-950 px-3 py-1.5 text-xs font-mono text-sky-200 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={!replayImportCode.trim()}
              onClick={() => {
                const imported = importReplayCode(replayImportCode);
                if (imported) {
                  playSfx('victory');
                  setReplayImportCode('');
                  setReplayImportMsg(`✓ Uvezena repriza: ${imported.p1Name} vs ${imported.p2Name}`);
                  if (imported.initOptions) setTheaterReplayId(imported.id);
                } else {
                  playSfx('destroy');
                  setReplayImportMsg('✕ Nevažeći replay kod.');
                }
                setTimeout(() => setReplayImportMsg(null), 3200);
              }}
              className="ygo-btn-cyan disabled:opacity-40 px-3.5 py-1.5 text-[10px] font-hud font-black text-slate-950 cursor-pointer shrink-0"
            >
              UVEZI REPRIZU
            </button>
          </div>
          {replayImportMsg && (
            <div className="text-xs font-bold text-amber-300 px-1">
              {replayImportMsg}
            </div>
          )}

          {replays.length === 0 ? (
            <div className="md-panel p-6 text-center space-y-2">
              <Play className="w-8 h-8 text-amber-400 mx-auto opacity-80" />
              <div className="text-sm font-display font-bold uppercase text-white">
                Još nema snimljenih repriza
              </div>
              <p className="text-xs text-slate-400">
                Odigraj bilo koji duel — poslednjih 12 mečeva se automatski snimaju za Vizuelni Replay Theater (Play/Pause/2x/3x/Share)!
              </p>
            </div>
          ) : (
            replays.map((rep) => {
              const isOpen = activeReplayId === rep.id;
              const visibleMoves = isOpen ? rep.moves.slice(0, replayStep) : [];
              const hasTheater = Boolean(rep.initOptions);
              return (
                <div key={rep.id} className="md-panel p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-display font-bold uppercase text-white">
                          {rep.p1Name} vs {rep.p2Name}
                        </span>
                        <span className="bg-amber-400/20 border border-amber-400/45 px-1.5 py-0.5 text-[9px] font-hud font-bold text-amber-300">
                          {rep.formatId === 'CLASSIC_DM' ? '8000 LP' : '4000 LP'} · T{rep.turns}
                        </span>
                        {hasTheater && (
                          <span className="bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-[8.5px] font-hud font-black text-emerald-200">
                            🎬 3D THEATER
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-emerald-300 font-bold mt-0.5 flex items-center gap-1.5">
                        <YgoCupTrophyIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Pobednik: {rep.winnerName} · Max Hit: {rep.maxHit} · Summons: {rep.summons}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {hasTheater && (
                        <button
                          type="button"
                          onClick={() => {
                            playSfx('ace_summon');
                            setTheaterReplayId(rep.id);
                          }}
                          className="ygo-btn-gold px-3 py-1.5 text-[10px] font-hud font-black text-slate-950 cursor-pointer flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-slate-950" />
                          THEATER
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          if (isOpen) {
                            setActiveReplayId(null);
                          } else {
                            setActiveReplayId(rep.id);
                            setReplayStep(Math.min(3, rep.moves.length || 1));
                          }
                        }}
                        className="ygo-btn-cyan px-3 py-1.5 text-[10px] font-hud font-black text-slate-950 cursor-pointer"
                      >
                        {isOpen ? 'ZATVORI' : 'LOG'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          deleteReplay(rep.id);
                        }}
                        className="ygo-btn-metal border border-white/15 p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                        title="Obriši reprizu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-white/10 pt-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-hud text-amber-300">
                          POTEZ {Math.min(replayStep, rep.moves.length)} / {rep.moves.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={replayStep <= 1}
                            onClick={() => setReplayStep((s) => Math.max(1, s - 1))}
                            className="ygo-btn-metal border border-white/20 disabled:opacity-35 px-2.5 py-1 text-[10px] font-hud text-white cursor-pointer"
                          >
                            ◀ NAZAD
                          </button>
                          <button
                            type="button"
                            disabled={replayStep >= rep.moves.length}
                            onClick={() => {
                              playSfx('draw');
                              setReplayStep((s) => Math.min(rep.moves.length, s + 1));
                            }}
                            className="ygo-btn-gold disabled:opacity-35 px-3 py-1 text-[10px] font-hud font-black text-slate-950 cursor-pointer"
                          >
                            SLEDEĆI ▶
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplayStep(rep.moves.length)}
                            className="ygo-btn-metal border border-amber-400/40 px-2 py-1 text-[10px] font-hud text-amber-200 cursor-pointer"
                          >
                            SVE
                          </button>
                        </div>
                      </div>
                      <div className="max-h-56 overflow-y-auto space-y-1 bg-slate-950/85 border border-white/10 p-2.5">
                        {visibleMoves.map((mv, idx) => (
                          <div
                            key={idx}
                            className={`text-xs px-2 py-1 border-l-2 ${
                              idx === visibleMoves.length - 1
                                ? 'border-amber-400 bg-amber-400/10 text-white font-bold'
                                : 'border-slate-700 text-slate-300'
                            }`}
                          >
                            <span className="font-hud text-[10px] text-amber-300 mr-2">
                              T{mv.turn}
                            </span>
                            {mv.text}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
      <ReplayTheaterModal
        replay={replays.find((r) => r.id === theaterReplayId) ?? null}
        onClose={() => setTheaterReplayId(null)}
      />
      <PuzzleCreatorModal
        open={puzzleCreatorOpen}
        onClose={() => setPuzzleCreatorOpen(false)}
      />
    </div>
  );
}
