import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getCardDefinition,
  getCharacter,
  type CharacterId,
} from '@yugioh/shared';
import { Check, Copy, Lock, MessageSquareQuote, Sparkles, Trophy, X } from 'lucide-react';
import { useCupStore } from '../stores/cupStore';
import { useDuelTowerStore } from '../stores/duelTowerStore';
import {
  getCharacterLevel,
  getRankInfo,
  useProgressionStore,
} from '../stores/progressionStore';
import { useRaidBossStore } from '../stores/raidBossStore';
import { useReplayStore } from '../stores/replayStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { MillenniumEyeIcon } from './YgoIcons';
import { YugiohCard } from './YugiohCard';

interface CharacterProfileModalProps {
  characterId: CharacterId | null;
  onClose: () => void;
  onSelectCharacter?: (id: CharacterId) => void;
}

const LEVEL_MILESTONES = [
  { level: 1, reward: 'Početni Skill + Kanonski špil' },
  { level: 3, reward: 'Otključava 2. Duel Links Skill' },
  { level: 5, reward: 'Titula: Elitni Duelista' },
  { level: 8, reward: 'Majstor Ace čudovišta' },
  { level: 10, reward: 'Max Rank: Legenda Arene' },
];

export function CharacterProfileModal({
  characterId,
  onClose,
  onSelectCharacter,
}: CharacterProfileModalProps) {
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const wins = useProgressionStore((s) => s.wins);
  const losses = useProgressionStore((s) => s.losses);
  const cardFinishes = useProgressionStore((s) => s.cardFinishes);
  const duelistName = useSettingsStore((s) => s.duelistName);
  const towerBest = useDuelTowerStore((s) => s.bestFloor);
  const raidKills = useRaidBossStore((s) => s.bossesDefeated);
  const cupChamps = useCupStore((s) => s.championships);
  const replays = useReplayStore((s) => s.replays);
  const [copiedProfile, setCopiedProfile] = useState(false);

  const totalMatches = wins + losses;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;
  const royalCount = Object.values(cardFinishes).filter((f) => f === 'ROYAL').length;
  const maxHitRecord = replays.reduce((m, r) => Math.max(m, r.maxHit), 0);
  const rankInfo = getRankInfo(wins);

  const char = characterId ? getCharacter(characterId) : null;
  const unlocked = characterId ? unlockedCharacters.includes(characterId) : false;
  const xp = characterId ? (characterXp[characterId] ?? 0) : 0;
  const lvInfo = getCharacterLevel(xp);
  const pct = Math.min(
    100,
    Math.round((lvInfo.currentLevelXp / Math.max(1, lvInfo.nextLevelXp)) * 100),
  );
  const aceDef = char ? getCardDefinition(char.aceCardId) : null;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {char && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/88 backdrop-blur-md p-3.5"
        >
          <motion.div
            initial={{ scale: 0.9, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto md-panel-gold shadow-[0_0_55px_rgba(0,0,0,0.8)]"
          >
            {/* Top Banner */}
            <div
              className="relative p-4 sm:p-5 border-b border-white/10"
              style={{
                background: `linear-gradient(135deg, ${char.accentColor}38 0%, #0f172a 75%)`,
              }}
            >
              <button
                type="button"
                onClick={onClose}
                className="absolute top-3.5 right-3.5 rounded-xl bg-black/40 hover:bg-black/60 p-1.5 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-4">
                <img
                  src={char.portraitUrl}
                  alt={char.name}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 shadow-xl shrink-0"
                  style={{ borderColor: char.accentColor }}
                />
                <div className="min-w-0 flex-1 pr-6">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="bg-white/10 border border-amber-400/35 px-2 py-0.5 text-[9.5px] font-hud font-bold tracking-wider text-amber-300">
                      {char.era === 'DM'
                        ? 'DUEL MONSTERS'
                        : char.era === '5DS'
                          ? "YU-GI-OH! 5D's"
                          : char.era === 'ARCV'
                            ? 'YU-GI-OH! ARC-V'
                            : char.era === 'GORUSH'
                              ? 'GO RUSH!!'
                              : `YU-GI-OH! ${char.era}`}
                    </span>
                    <span className="rounded-full bg-slate-950/70 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300">
                      Lv.{lvInfo.level}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white mt-1 truncate">
                    {char.name}
                  </h3>
                  <p className="text-xs text-slate-300">{char.title}</p>

                  {/* XP Bar */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-300 mb-1">
                      <span className="font-bold">XP Progres</span>
                      <span className="font-mono">
                        {lvInfo.currentLevelXp} / {lvInfo.nextLevelXp} XP
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950/80 overflow-hidden border border-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: char.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Duelist Profile 2.0 Showcase Card (Career Badges & Share!) */}
              <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-slate-950 via-indigo-950/45 to-slate-950 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-hud font-black uppercase tracking-wider text-amber-300">
                    🏆 DUELIST SHOWCASE · {duelistName} ({rankInfo.label})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const summary = `🎴 Yu-Gi-Oh! Duel Arena · ${duelistName} (${rankInfo.label}) | ${wins}W-${losses}L (${winRate}%) | 🗼 Tower F${towerBest} | 👁️ Raid ${raidKills} | 🏆 Kup ${cupChamps} | 🌈 Royal ${royalCount}`;
                      void navigator.clipboard?.writeText(summary);
                      playSfx('click');
                      setCopiedProfile(true);
                      setTimeout(() => setCopiedProfile(false), 1800);
                    }}
                    className="rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 text-[9.5px] font-hud font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedProfile ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedProfile ? 'KOPIRANO' : 'PODELI'}
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center font-hud text-[9.5px]">
                  <div className="rounded-lg bg-slate-900/90 border border-white/10 p-1.5">
                    <div className="text-slate-400">WIN %</div>
                    <div className="text-emerald-300 font-black">{winRate}%</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-white/10 p-1.5">
                    <div className="text-slate-400">MAX HIT</div>
                    <div className="text-amber-300 font-black">{maxHitRecord}</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-white/10 p-1.5">
                    <div className="text-slate-400">TOWER</div>
                    <div className="text-orange-300 font-black">F{towerBest}</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-white/10 p-1.5">
                    <div className="text-slate-400">RAID</div>
                    <div className="text-fuchsia-300 font-black">{raidKills}</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-white/10 p-1.5">
                    <div className="text-slate-400">KUP</div>
                    <div className="text-rose-300 font-black">{cupChamps}</div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-white/10 p-1.5">
                    <div className="text-slate-400">ROYAL</div>
                    <div className="text-cyan-300 font-black">{royalCount}</div>
                  </div>
                </div>
              </div>

              {/* Ace Card & Quote */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3.5 flex items-center gap-3.5">
                <YugiohCard cardId={char.aceCardId} size="sm" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Ace Čudovište
                  </div>
                  <div className="font-black text-sm text-white truncate">
                    {aceDef?.name}
                  </div>
                  <p className="text-[11px] text-slate-300 italic flex items-start gap-1.5 leading-snug">
                    <MessageSquareQuote className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>&ldquo;{char.aceDialogue}&rdquo;</span>
                  </p>
                  <div className="text-[10px] text-slate-500">
                    Zadrži kartu za pun pregled efekta
                  </div>
                </div>
              </div>

              {/* Duel Links Skills */}
              <div className="space-y-2">
                <div className="text-xs uppercase tracking-widest text-amber-300 font-black flex items-center gap-1.5">
                  <MillenniumEyeIcon className="w-4 h-4" />
                  Duel Links Veštine (Skills)
                </div>
                {char.skills.map((sk) => {
                  const skUnlocked = unlocked && lvInfo.level >= sk.unlockLevel;
                  return (
                    <div
                      key={sk.id}
                      className={`rounded-xl border p-3 ${
                        skUnlocked
                          ? 'border-amber-400/35 bg-amber-400/10'
                          : 'border-white/10 bg-slate-950/50 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-amber-200">
                          ★ {sk.name}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950/70 text-slate-300">
                          {skUnlocked ? `${sk.maxUsesPerDuel}× po duelu` : `Otključava se na Lv.${sk.unlockLevel}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                        {sk.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Level Rewards Roadmap */}
              <div className="space-y-2">
                <div className="text-xs uppercase tracking-widest text-sky-300 font-black flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  Nagrade po Levelu
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {LEVEL_MILESTONES.map((m) => {
                    const reached = unlocked && lvInfo.level >= m.level;
                    return (
                      <div
                        key={m.level}
                        className={`rounded-xl border px-3 py-2 flex items-center gap-2 text-[11px] ${
                          reached
                            ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                            : 'border-white/10 bg-slate-950/50 text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono font-black text-[10px] shrink-0 ${
                            reached
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {reached ? <Check className="w-3.5 h-3.5" /> : `L${m.level}`}
                        </span>
                        <span className="leading-tight">{m.reward}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="ygo-btn-metal border border-white/20 px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-slate-200 cursor-pointer"
                >
                  Zatvori
                </button>
                {unlocked && onSelectCharacter ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCharacter(char.id);
                      onClose();
                    }}
                    className="ygo-btn-gold px-4 py-2 text-xs font-hud font-black text-slate-950 cursor-pointer"
                  >
                    IZABERI DUELISTU
                  </button>
                ) : !unlocked ? (
                  <span className="inline-flex items-center gap-1 border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-300">
                    <Lock className="w-3.5 h-3.5" />
                    {char.unlockHint} ({char.unlockCostGold}G)
                  </span>
                ) : null}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
