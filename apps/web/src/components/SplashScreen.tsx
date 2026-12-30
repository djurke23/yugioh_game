import { useEffect } from 'react';
import { motion } from 'framer-motion';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, 2100);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.45 }}
      onClick={onDone}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 overflow-hidden cursor-pointer select-none px-6"
    >
      {/* Radial Golden Ambient Glow */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: [0.6, 1.25, 1.05], opacity: [0, 0.75, 0.45] }}
        transition={{ duration: 1.8, ease: 'easeOut' }}
        className="absolute w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full blur-3xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(124,58,237,0.28) 45%, transparent 72%)',
        }}
      />

      {/* Rotating Outer Magic Ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-amber-400/20 border-dashed pointer-events-none"
      />

      {/* Millennium Pyramid Emblem */}
      <motion.div
        initial={{ scale: 0.65, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 18 }}
        className="relative mb-6"
      >
        <svg
          viewBox="0 0 120 120"
          className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_0_28px_rgba(251,191,36,0.75)]"
        >
          <defs>
            <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          {/* Inverted Millennium Puzzle Triangle */}
          <polygon
            points="12,18 108,18 60,106"
            fill="url(#goldGrad)"
            stroke="#fef9c3"
            strokeWidth="2.5"
          />
          <polygon
            points="24,26 96,26 60,92"
            fill="#0f172a"
            fillOpacity="0.4"
            stroke="#fde047"
            strokeWidth="1.2"
          />
          {/* Eye of Horus stylized center */}
          <ellipse
            cx="60"
            cy="48"
            rx="16"
            ry="8"
            fill="#020617"
            stroke="#fef08a"
            strokeWidth="2"
          />
          <circle cx="60" cy="48" r="4.5" fill="#fbbf24" />
          <path
            d="M60 56 L60 72 M52 60 Q60 68 68 60"
            stroke="#fef08a"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="text-center relative z-10"
      >
        <div className="text-[11px] uppercase tracking-[0.35em] text-amber-300/90 font-bold mb-1.5">
          Duel Monsters Era
        </div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
          YU-GI-OH!
        </h1>
        <div className="text-lg sm:text-xl font-extrabold tracking-[0.22em] bg-gradient-to-r from-amber-200 via-yellow-400 to-orange-400 bg-clip-text text-transparent mt-1">
          DUEL ARENA
        </div>
      </motion.div>

      {/* Animated Progress Bar */}
      <div className="w-48 h-1.5 rounded-full bg-white/10 overflow-hidden mt-8 relative z-10">
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.85, ease: 'easeInOut' }}
          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-500"
        />
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ delay: 0.7 }}
        className="text-[11px] text-slate-400 mt-3 tracking-wide"
      >
        Dodirni bilo gde za preskakanje
      </motion.p>
    </motion.div>
  );
}
