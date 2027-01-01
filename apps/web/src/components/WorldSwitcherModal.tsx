import { createPortal } from 'react-dom';
import { getDuelPuzzle, type CharacterId } from '@yugioh/shared';
import { Lock, Play, X } from 'lucide-react';
import {
  DUEL_WORLD_LIST,
  getCharactersForWorld,
  type DuelWorldId,
} from '../data/duelWorlds';
import { useDuelStore } from '../stores/duelStore';
import { useProgressionStore } from '../stores/progressionStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import {
  YgoAcademyCrestIcon,
  YgoEraCrest,
  YgoWorldGateIcon,
} from './YgoIcons';

interface WorldSwitcherModalProps {
  open: boolean;
  activeWorld: DuelWorldId;
  activeCharId: CharacterId;
  onClose: () => void;
  onSelectWorld: (worldId: DuelWorldId, charId?: CharacterId) => void;
  onOpenProfile: (charId: CharacterId) => void;
}

export function WorldSwitcherModal({
  open,
  activeWorld,
  activeCharId,
  onClose,
  onSelectWorld,
  onOpenProfile,
}: WorldSwitcherModalProps) {
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const startPuzzle = useDuelStore((s) => s.startPuzzle);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[96] flex items-end sm:items-center justify-center bg-slate-950/88 backdrop-blur-md p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto md-panel-gold shadow-[0_0_64px_rgba(0,0,0,0.9)] pb-[env(safe-area-inset-bottom)]"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3.5 border-b border-amber-400/25 bg-slate-950/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 ygo-3d-medal bg-gradient-to-br from-sky-400 via-indigo-600 to-slate-950 flex items-center justify-center shrink-0">
              <YgoWorldGateIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-display font-bold uppercase tracking-wider text-white leading-none">
                IZABERI DUEL SVET (8 SERIJALA)
              </h3>
              <p className="text-[10.5px] text-amber-300/90 mt-0.5">
                Duel Links Portal · Svaki svet ima svoje likove, špilove i interaktivni tutorijal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onClose();
            }}
            className="ygo-btn-metal border border-white/20 p-1.5 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 8 World Cards Grid */}
        <div className="p-3.5 space-y-2.5">
          {DUEL_WORLD_LIST.map((world) => {
            const worldChars = getCharactersForWorld(world.id);
            const isCurrent = activeWorld === world.id;
            const unlockedInWorld = worldChars.filter((c) =>
              unlockedCharacters.includes(c.id),
            );
            const tutorialPuzzle = getDuelPuzzle(world.tutorialPuzzleId);

            return (
              <div
                key={world.id}
                className={`relative overflow-hidden border transition ${
                  isCurrent
                    ? 'border-amber-300 shadow-[0_0_26px_rgba(251,191,36,0.35)]'
                    : 'border-white/15 hover:border-amber-400/50'
                }`}
                style={{
                  clipPath:
                    'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                }}
              >
                {/* World Banner Art */}
                <img
                  src={world.bannerImage}
                  alt={world.name}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(100deg, rgba(2,6,23,0.96) 0%, ${world.accentColor}26 55%, rgba(2,6,23,0.92) 100%)`,
                  }}
                />

                <div className="relative z-10 p-3 space-y-2.5">
                  {/* Top Row: World Crest + Title + Enter World / Tutorial */}
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('ace_summon');
                        triggerHaptic('medium');
                        onSelectWorld(world.id);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer group"
                    >
                      <div
                        className="w-11 h-11 ygo-3d-medal flex items-center justify-center shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${world.accentColor}, #0f172a)`,
                        }}
                      >
                        <YgoEraCrest era={world.id} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white group-hover:text-amber-200 transition">
                            {world.name}
                          </span>
                          <span
                            className="px-1.5 py-0.5 text-[8.5px] font-hud font-bold uppercase text-white border"
                            style={{
                              borderColor: `${world.accentColor}99`,
                              backgroundColor: `${world.accentColor}30`,
                            }}
                          >
                            {world.mechanicBadge}
                          </span>
                          {isCurrent && (
                            <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[8px] font-hud font-black uppercase">
                              AKTIVAN
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-slate-300 mt-0.5">
                          {world.location} · {unlockedInWorld.length}/{worldChars.length} likova
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {tutorialPuzzle && (
                        <button
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            triggerHaptic('light');
                            startPuzzle(tutorialPuzzle.id);
                            onClose();
                          }}
                          className="ygo-btn-metal border border-violet-400/50 px-2 py-1.5 text-[9.5px] font-display font-bold uppercase tracking-wider text-violet-200 inline-flex items-center gap-1 cursor-pointer"
                          title={`Tutorijal: ${tutorialPuzzle.title}`}
                        >
                          <YgoAcademyCrestIcon className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Tutorijal</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playSfx('ace_summon');
                          triggerHaptic('medium');
                          onSelectWorld(world.id);
                          onClose();
                        }}
                        className="ygo-btn-gold px-2.5 py-1.5 text-[10px] font-hud font-black text-slate-950 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-slate-950" />
                        UĐI
                      </button>
                    </div>
                  </div>

                  {/* World Duelists Roster Strip */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                    {worldChars.map((ch) => {
                      const unlocked = unlockedCharacters.includes(ch.id);
                      const isActiveChar = activeCharId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            triggerHaptic('light');
                            if (unlocked) {
                              onSelectWorld(world.id, ch.id);
                              onClose();
                            } else {
                              onOpenProfile(ch.id);
                            }
                          }}
                          className={`flex items-center gap-1.5 pr-2.5 pl-1 py-1 border shrink-0 cursor-pointer transition ${
                            isActiveChar
                              ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                              : unlocked
                                ? 'border-white/15 bg-slate-950/75 hover:border-amber-400/50'
                                : 'border-white/10 bg-slate-950/55 opacity-55'
                          }`}
                          style={{
                            clipPath:
                              'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
                          }}
                        >
                          <div className="relative w-7 h-7 shrink-0">
                            <img
                              src={ch.portraitUrl}
                              alt={ch.name}
                              className="w-full h-full object-cover object-top border"
                              style={{ borderColor: ch.accentColor }}
                            />
                            {!unlocked && (
                              <span className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                                <Lock className="w-3 h-3 text-slate-300" />
                              </span>
                            )}
                          </div>
                          <div className="text-left leading-tight">
                            <div className="text-[10.5px] font-display font-bold text-white whitespace-nowrap">
                              {ch.name}
                            </div>
                            <div className="text-[8.5px] text-slate-400 whitespace-nowrap">
                              {ch.title}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}
