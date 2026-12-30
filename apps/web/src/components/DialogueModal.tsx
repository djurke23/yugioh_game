import { useState } from 'react';
import { motion } from 'framer-motion';
import { getCharacter, type DialogueLine } from '@yugioh/shared';
import { ChevronRight } from 'lucide-react';
import { playSfx } from '../utils/soundFx';

interface DialogueModalProps {
  title: string;
  lines: DialogueLine[];
  ctaLabel: string;
  onFinish: () => void;
}

export function DialogueModal({
  title,
  lines,
  ctaLabel,
  onFinish,
}: DialogueModalProps) {
  const [idx, setIdx] = useState(0);
  const current = lines[idx];
  if (!current) return null;

  const speaker = getCharacter(current.speakerId);
  const isLast = idx >= lines.length - 1;

  const handleNext = () => {
    playSfx('click');
    if (isLast) onFinish();
    else setIdx((i) => i + 1);
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <motion.div
        key={idx}
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-lg rounded-3xl border-2 border-amber-400/50 bg-slate-900/98 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-2.5 border-b border-white/10 bg-slate-950/80 flex items-center justify-between text-xs">
          <span className="font-bold text-amber-300 uppercase tracking-wider">
            {title}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            Preskoči
          </button>
        </div>

        <div className="p-5 flex items-start gap-4">
          <img
            src={speaker.portraitUrl}
            alt={speaker.name}
            className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 shrink-0 shadow-lg"
            style={{ borderColor: speaker.accentColor }}
          />
          <div className="min-w-0 flex-1">
            <div
              className="text-sm font-black"
              style={{ color: speaker.accentColor }}
            >
              {speaker.name}
            </div>
            <p className="text-sm text-slate-100 mt-1.5 leading-relaxed">
              &ldquo;{current.text}&rdquo;
            </p>
          </div>
        </div>

        <div className="px-5 pb-4 flex items-center justify-between">
          <span className="text-[11px] font-mono text-slate-500">
            {idx + 1} / {lines.length}
          </span>
          <button
            type="button"
            onClick={handleNext}
            className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-2 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer shadow"
          >
            {isLast ? ctaLabel : 'Dalje'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
