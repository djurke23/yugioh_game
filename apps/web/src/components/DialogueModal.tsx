import { useState } from 'react';
import { createPortal } from 'react-dom';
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

  const modal = (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/88 backdrop-blur-md px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <motion.div
        key={idx}
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-lg rounded-3xl border-2 border-amber-400/60 bg-slate-900/98 shadow-[0_0_50px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        <div className="px-5 py-3 border-b border-white/10 bg-slate-950/85 flex items-center justify-between text-xs gap-2">
          <span className="font-black text-amber-300 uppercase tracking-wider truncate">
            {title}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            Preskoči
          </button>
        </div>

        <div className="p-5 flex items-start gap-4">
          <img
            src={speaker.portraitUrl}
            alt={speaker.name}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover object-top border-2 shrink-0 shadow-xl"
            style={{ borderColor: speaker.accentColor }}
          />
          <div className="min-w-0 flex-1">
            <div
              className="text-base font-black leading-tight"
              style={{ color: speaker.accentColor }}
            >
              {speaker.name}
            </div>
            <p className="text-sm text-slate-100 mt-2 leading-relaxed">
              &ldquo;{current.text}&rdquo;
            </p>
          </div>
        </div>

        <div className="px-5 pb-5 pt-1 flex items-center justify-between gap-3">
          <span className="text-xs font-mono font-bold text-slate-400">
            {idx + 1} / {lines.length}
          </span>
          <button
            type="button"
            onClick={handleNext}
            className="rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 px-5 py-2.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer shadow-lg active:scale-95 transition"
          >
            {isLast ? ctaLabel : 'Dalje'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modal, document.body);
  }
  return modal;
}
