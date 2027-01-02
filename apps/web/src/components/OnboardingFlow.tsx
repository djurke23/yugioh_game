import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Link2,
  Sparkles,
  Swords,
} from 'lucide-react';
import { BEGINNER_LESSONS } from '../data/beginnerLessons';
import { useDuelStore } from '../stores/duelStore';
import {
  useSettingsStore,
  type PreferredCharacter,
} from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { MillenniumPuzzleIcon } from './YgoIcons';
import { YugiohCard } from './YugiohCard';

interface OnboardingFlowProps {
  onComplete: () => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const [step, setStep] = useState(0);
  const [pickedChar, setPickedChar] =
    useState<PreferredCharacter>(preferredCharacter);

  const totalSteps = 4;

  const handleFinish = () => {
    playSfx('ace_summon');
    completeOnboarding(pickedChar);
    onComplete();
  };

  const handleStartBeginnerCourse = () => {
    playSfx('ace_summon');
    completeOnboarding(pickedChar);
    onComplete();
    const firstLesson = BEGINNER_LESSONS[0];
    if (firstLesson?.puzzle) {
      useDuelStore.getState().startCustomPuzzle(firstLesson.puzzle);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between bg-slate-950 duel-mat-grid px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* Top Bar */}
      <div className="max-w-lg w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === step
                  ? 'w-8 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                  : idx < step
                    ? 'w-3 bg-amber-400/50'
                    : 'w-3 bg-white/15'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={handleFinish}
          className="text-xs font-semibold text-slate-400 hover:text-amber-300 transition cursor-pointer"
        >
          Preskoči
        </button>
      </div>

      {/* Slide Content */}
      <div className="max-w-lg w-full mx-auto my-auto py-6">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="s0"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="rounded-3xl border border-amber-400/30 bg-slate-900/90 p-6 sm:p-7 text-center shadow-2xl"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mb-4">
                <MillenniumPuzzleIcon className="w-11 h-11 drop-shadow-[0_0_12px_rgba(251,191,36,0.65)]" />
              </div>
              <h2 className="text-2xl font-black text-white">
                Dobrodošli u Duel Arena
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Prava Yu-Gi-Oh! Duel Monsters pravila u džepu. Igraj{' '}
                <strong className="text-amber-300">Classic (8000 LP · 5+5)</strong>{' '}
                ili brzi{' '}
                <strong className="text-sky-300">Speed Duel (4000 LP · 3+3)</strong>{' '}
                protiv AI-ja ili u 1v1 Hotseat modu.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <YugiohCard cardId={46986414} size="md" disabled />
                <YugiohCard cardId={89631139} size="md" disabled />
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="s1"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="rounded-3xl border border-emerald-400/30 bg-slate-900/90 p-6 sm:p-7 text-center shadow-2xl"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 mb-4">
                <Hand className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-black text-white">
                Prevuci kartu na tablu!
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                <strong className="text-emerald-300">Prevlačenjem (Drag &amp; Drop)</strong>{' '}
                karte iz ruke na Monster ili Spell/Trap zonu odmah je prizivaš ili
                aktiviraš — ili je jednostavno dodirni za sve opcije (Summon, Set,
                Tribute 1★/2★, Flip, Fusion).
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5 text-left text-xs">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="font-bold text-amber-300">Tribute Summon</div>
                  <p className="text-slate-400 mt-0.5">
                    Nivo 5–6 zahteva 1 žrtvu, Nivo 7+ zahteva 2 žrtve.
                  </p>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="font-bold text-purple-300">Fusion Summon</div>
                  <p className="text-slate-400 mt-0.5">
                    Aktiviraj Polymerization da spojiš materijale iz ruke/table.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="rounded-3xl border border-rose-400/30 bg-slate-900/90 p-6 sm:p-7 text-center shadow-2xl"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-400/15 border border-rose-400/40 flex items-center justify-center text-rose-300 mb-4">
                <Link2 className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-black text-white">
                Zamke, Chain (LIFO) &amp; Efekti
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Postavi Trap karte face-down i iznenadi protivnika u njegovom potezu!
                Efekti se slažu u <strong className="text-amber-300">Chain</strong> i
                razrešavaju unazad (LIFO). Counter Trap-ovi (Spell Speed 3) mogu da
                negiraju Trap i Spell karte!
              </p>
              <div className="mt-5 flex justify-center items-center gap-2">
                <YugiohCard cardId={4206964} size="sm" badge="SS2" disabled />
                <span className="text-amber-400 font-black text-lg">→</span>
                <YugiohCard cardId={3819470} size="sm" badge="SS3" disabled />
                <span className="text-emerald-400 font-black text-lg">→</span>
                <YugiohCard cardId={44095762} size="sm" badge="TRAP" disabled />
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="s3"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="rounded-3xl border border-amber-400/35 bg-slate-900/90 p-6 sm:p-7 text-center shadow-2xl"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 mb-4">
                <Swords className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-black text-white">
                Izaberi svog Duelistu
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Uvek možeš promeniti špil i format u glavnom meniju.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setPickedChar('yugi');
                  }}
                  className={`rounded-2xl border p-3 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                    pickedChar === 'yugi'
                      ? 'border-violet-400 bg-violet-500/20 shadow-[0_0_24px_rgba(139,92,246,0.3)]'
                      : 'border-white/10 bg-slate-950/60'
                  }`}
                >
                  <img
                    src="/portraits/yugi.jpg"
                    alt="Yugi Muto"
                    className="w-14 h-14 rounded-full object-cover border-2 border-violet-400 shadow-[0_0_16px_rgba(139,92,246,0.45)]"
                  />
                  <div className="font-bold text-xs text-violet-200">
                    Yugi Muto
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Dark Magician
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setPickedChar('kaiba');
                  }}
                  className={`rounded-2xl border p-3 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                    pickedChar === 'kaiba'
                      ? 'border-sky-400 bg-sky-500/20 shadow-[0_0_24px_rgba(14,165,233,0.3)]'
                      : 'border-white/10 bg-slate-950/60'
                  }`}
                >
                  <img
                    src="/portraits/kaiba.jpg"
                    alt="Seto Kaiba"
                    className="w-14 h-14 rounded-full object-cover border-2 border-sky-400 shadow-[0_0_16px_rgba(14,165,233,0.45)]"
                  />
                  <div className="font-bold text-xs text-sky-200">Seto Kaiba</div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Blue-Eyes
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setPickedChar('jaden');
                  }}
                  className={`rounded-2xl border p-3 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                    pickedChar === 'jaden'
                      ? 'border-rose-400 bg-rose-500/20 shadow-[0_0_24px_rgba(244,63,94,0.3)]'
                      : 'border-white/10 bg-slate-950/60'
                  }`}
                >
                  <img
                    src="/portraits/jaden.jpg"
                    alt="Jaden Yuki"
                    className="w-14 h-14 rounded-full object-cover border-2 border-rose-400 shadow-[0_0_16px_rgba(244,63,94,0.45)]"
                  />
                  <div className="font-bold text-xs text-rose-200">Jaden Yuki</div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    Elemental HERO
                  </div>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="max-w-lg w-full mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => {
            playSfx('click');
            setStep((s) => Math.max(0, s - 1));
          }}
          className="rounded-2xl border border-white/15 bg-slate-900 px-4 py-3 text-sm font-bold text-slate-300 disabled:opacity-30 flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Nazad
        </button>

        {step < totalSteps - 1 ? (
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setStep((s) => s + 1);
            }}
            className="flex-1 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 py-3 px-5 text-sm font-black text-slate-950 flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
          >
            Dalje
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex-1 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleStartBeginnerCourse}
              className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 py-3 px-4 text-xs sm:text-sm font-black text-slate-950 flex items-center justify-center gap-1.5 shadow-[0_0_24px_rgba(52,211,153,0.45)] cursor-pointer"
            >
              🎓 Nauči za 3 min (Prvi Duel)
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="flex-1 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 py-3 px-4 text-xs sm:text-sm font-black text-slate-950 flex items-center justify-center gap-1.5 shadow-[0_0_24px_rgba(251,191,36,0.4)] cursor-pointer"
            >
              Odmah u Arenu
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
