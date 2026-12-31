import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { MillenniumPuzzleIcon } from './YgoIcons';

interface SplashScreenProps {
  onPlay: () => void;
}

export function SplashScreen({ onPlay }: SplashScreenProps) {
  const handleStart = () => {
    playSfx('ace_summon');
    triggerHaptic('heavy');
    onPlay();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 overflow-hidden select-none"
    >
      {/* Full-Bleed All-Heroes Yu-Gi-Oh! Key Art Poster */}
      <motion.img
        src="/assets/title_key_art.jpg"
        alt="Yu-Gi-Oh! Duel Arena Heroes"
        initial={{ scale: 1.06 }}
        animate={{ scale: 1.0 }}
        transition={{ duration: 1.6, ease: 'easeOut' }}
        className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none"
      />

      {/* Subtle Floating Golden Energy Sparks */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 14 }).map((_, i) => (
          <motion.span
            key={i}
            initial={{
              x: `${(i * 7.3) % 100}%`,
              y: '105%',
              opacity: 0,
            }}
            animate={{
              y: '-10%',
              opacity: [0, 0.85, 0],
            }}
            transition={{
              duration: 3.4 + (i % 4) * 0.9,
              repeat: Infinity,
              delay: (i * 0.35) % 3,
              ease: 'linear',
            }}
            className="absolute w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_#fbbf24]"
          />
        ))}
      </div>

      {/* Top Subtle Era Tag (Below iPhone Status Bar) */}
      <div className="relative z-10 pt-[max(1rem,env(safe-area-inset-top))] px-4 flex justify-center">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-slate-950/80 backdrop-blur-md px-3 py-1 text-[8.5px] sm:text-[10px] font-black uppercase tracking-[0.09em] sm:tracking-[0.18em] whitespace-nowrap text-amber-200 shadow-lg"
        >
          <MillenniumPuzzleIcon className="w-3.5 h-3.5 shrink-0" />
          DM · GX · 5D&apos;s · ZEXAL · ARC-V · VRAINS · SEVENS · GO RUSH
        </motion.div>
      </div>

      {/* Bottom Title Emblem + HUGE 3D PLAY BUTTON */}
      <div className="relative z-10 px-6 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1rem))] pt-10 flex flex-col items-center text-center bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.45 }}
          className="mb-5"
        >
          <h1 className="text-4xl sm:text-5xl font-hud font-black tracking-wider text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
            YU-GI-OH!
          </h1>
          <div className="text-lg sm:text-xl font-hud font-bold tracking-[0.3em] bg-gradient-to-r from-amber-200 via-yellow-400 to-orange-400 bg-clip-text text-transparent mt-0.5 drop-shadow">
            DUEL ARENA
          </div>
        </motion.div>

        {/* HUGE 3D CHAMFERED GOLDEN PLAY BUTTON */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 20, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.35, type: 'spring', stiffness: 260, damping: 20 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleStart}
          className="relative w-full max-w-xs overflow-hidden ygo-btn-gold py-4 px-8 flex items-center justify-center gap-3 cursor-pointer holo-sheen"
        >
          <Play className="w-6 h-6 fill-slate-950 text-slate-950" />
          <span className="text-2xl font-hud font-black tracking-[0.22em] text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
            PLAY
          </span>
        </motion.button>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ delay: 0.65 }}
          className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400 mt-4"
        >
          IT&apos;S TIME TO DUEL
        </motion.div>
      </div>
    </motion.div>
  );
}
