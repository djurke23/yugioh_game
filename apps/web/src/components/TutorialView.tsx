import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronDown,
  GraduationCap,
  Link2,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { YugiohCard } from './YugiohCard';

interface TutorialViewProps {
  onReplayOnboarding: () => void;
}

const LESSONS = [
  {
    id: 'phases',
    icon: Sparkles,
    title: '1. Faze poteza (Turn Structure)',
    summary: 'DP → SP → MP1 → BP → MP2 → EP',
    body: [
      'Draw Phase (DP): Vučeš 1 kartu na početku svog poteza (prvi igrač ne vuče u 1. potezu).',
      'Main Phase 1 (MP1): Prizivaš čudovišta (1 Normal/Tribute Summon po potezu), aktiviraš i postavljaš Spell/Trap karte.',
      'Battle Phase (BP): Napadaš čudovištima u Attack poziciji (u 1. potezu duela nije dozvoljen napad).',
      'Main Phase 2 (MP2): Dostupna samo u Classic formatu (Speed Duel ide direktno u End Phase).',
      'End Phase (EP): Čiste se privremeni efekti (Shrink, Reinforcements) i vraćaju pozajmljena čudovišta (Change of Heart).',
    ],
    cards: [55144522, 4031928],
  },
  {
    id: 'summons',
    icon: Shield,
    title: '2. Prizivanje (Normal, Tribute, Flip, Fusion)',
    summary: 'Prevuci kartu iz ruke ili dodirni kartu za opcije',
    body: [
      'Level 1–4 čudovišta prizivaš direktno bez žrtvovanja (Normal Summon u ATK ili Set face-down u DEF).',
      'Level 5–6 (npr. Summoned Skull) zahteva 1 žrtvu (Tribute) sa tvoje table. Level 7+ (Dark Magician, Blue-Eyes) zahteva 2 žrtve.',
      'Flip Summon: Face-down čudovište možeš okrenuti u ATK od narednog poteza — to aktivira FLIP efekte (Man-Eater Bug, Hane-Hane).',
      'Fusion Summon: Aktiviraj Polymerization kada imaš tražene materijale u ruci ili na tabli da prizoveš čudovište iz Extra Deck-a!',
    ],
    cards: [70781052, 46986414, 24094653, 66889139],
  },
  {
    id: 'battle',
    icon: Swords,
    title: '3. Borba, Šteta i Damage Step Flip',
    summary: 'ATK vs ATK · ATK vs DEF · Direktan napad',
    body: [
      'ATK vs ATK: Jači ATK uništava slabije čudovište i skida razliku od protivničkih LP. Jednak ATK uništava oba čudovišta.',
      'ATK vs DEF: Ako je tvoj ATK veći od protivničkog DEF, protivničko čudovište se uništava bez gubitka LP. Ako je DEF veći, ti primaš razliku!',
      'Damage Step Flip: Kad napadneš face-down Man-Eater Bug, on se otkriva, računa se borba, a zatim se njegov FLIP efekat svejedno aktivira i može da uništi tvog napadača!',
    ],
    cards: [89631139, 15025844, 54652250],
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
      'Primer LIFO: Ti prizoveš čudovište → Protivnik aktivira Trap Hole (CL1) → Ti lančaš Seven Tools (CL2). Prvo se izvršava CL2 i poništava Trap Hole, pa tvoje čudovište preživljava!',
    ],
    cards: [4206964, 3819470, 5318639, 14087893],
  },
];

export function TutorialView({ onReplayOnboarding }: TutorialViewProps) {
  const resetOnboarding = useSettingsStore((s) => s.resetOnboarding);
  const [openId, setOpenId] = useState<string>('phases');

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-amber-400" />
            Duel Academy — Tutorijal
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Savladaj pravila Duel Monsters ere, Chain sistem i kombinacije karata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playSfx('click');
            resetOnboarding();
            onReplayOnboarding();
          }}
          className="rounded-xl border border-amber-400/35 bg-amber-400/10 hover:bg-amber-400/20 px-3.5 py-2 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Ponovi uvodni Onboarding
        </button>
      </div>

      <div className="space-y-2.5">
        {LESSONS.map((lesson) => {
          const Icon = lesson.icon;
          const isOpen = openId === lesson.id;
          return (
            <div
              key={lesson.id}
              className="rounded-2xl border border-white/10 bg-slate-900/80 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setOpenId(isOpen ? '' : lesson.id);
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
    </div>
  );
}
