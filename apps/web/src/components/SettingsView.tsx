import { useState } from 'react';
import {
  CAMPAIGN_CHAPTERS,
  CHARACTER_LIST,
  DUEL_PUZZLES,
  getCharacter,
} from '@yugioh/shared';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  Hand,
  HelpCircle,
  Link2,
  LogOut,
  Music,
  Palette,
  RotateCcw,
  Settings,
  ShieldAlert,
  Smartphone,
  Trophy,
  Upload,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useCloudSyncStore } from '../stores/cloudSyncStore';
import { useDeckStore } from '../stores/deckStore';
import {
  getRankInfo,
  RANK_TIERS,
  useProgressionStore,
} from '../stores/progressionStore';
import { useReplayStore } from '../stores/replayStore';
import {
  AVATAR_FRAMES,
  useSettingsStore,
  type AvatarFrameId,
  type ChainPromptMode,
  type GraphicsQuality,
} from '../stores/settingsStore';
import { cacheAllCatalogCards } from '../utils/cardImageCache';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { speakVoiceCallout } from '../utils/voiceCallouts';
import {
  CARD_SLEEVES,
  CardBackArtwork,
  DUEL_MAT_THEMES,
  DUEL_MATES,
  DuelGemIcon,
  DuelMateArtwork,
  RankBadgeIcon,
  YgoSettingsGearIcon,
  type CardSleeveId,
  type DuelMatThemeId,
  type DuelMateId,
} from './YgoIcons';

interface SettingsViewProps {
  onReplayOnboarding: () => void;
}

export function SettingsView({ onReplayOnboarding }: SettingsViewProps) {
  const duelistName = useSettingsStore((s) => s.duelistName);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const sfxVolume = useSettingsStore((s) => s.sfxVolume);
  const bgmEnabled = useSettingsStore((s) => s.bgmEnabled);
  const bgmVolume = useSettingsStore((s) => s.bgmVolume);
  const voiceCalloutsEnabled = useSettingsStore((s) => s.voiceCalloutsEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const animationSpeed = useSettingsStore((s) => s.animationSpeed);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const dragToPlayEnabled = useSettingsStore((s) => s.dragToPlayEnabled);
  const showHints = useSettingsStore((s) => s.showHints);
  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const avatarFrame = useSettingsStore((s) => s.avatarFrame);
  const duelMate = useSettingsStore((s) => s.duelMate);
  const chainPromptMode = useSettingsStore((s) => s.chainPromptMode);
  const confirmEndPhase = useSettingsStore((s) => s.confirmEndPhase);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);

  const setDuelistName = useSettingsStore((s) => s.setDuelistName);
  const setSfxEnabled = useSettingsStore((s) => s.setSfxEnabled);
  const setSfxVolume = useSettingsStore((s) => s.setSfxVolume);
  const setBgmEnabled = useSettingsStore((s) => s.setBgmEnabled);
  const setBgmVolume = useSettingsStore((s) => s.setBgmVolume);
  const setVoiceCalloutsEnabled = useSettingsStore((s) => s.setVoiceCalloutsEnabled);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);
  const setAnimationSpeed = useSettingsStore((s) => s.setAnimationSpeed);
  const setDefaultFormat = useSettingsStore((s) => s.setDefaultFormat);
  const setPreferredCharacter = useSettingsStore((s) => s.setPreferredCharacter);
  const setDragToPlayEnabled = useSettingsStore((s) => s.setDragToPlayEnabled);
  const setShowHints = useSettingsStore((s) => s.setShowHints);
  const setDuelMatTheme = useSettingsStore((s) => s.setDuelMatTheme);
  const setCardSleeve = useSettingsStore((s) => s.setCardSleeve);
  const setAvatarFrame = useSettingsStore((s) => s.setAvatarFrame);
  const setDuelMate = useSettingsStore((s) => s.setDuelMate);
  const setChainPromptMode = useSettingsStore((s) => s.setChainPromptMode);
  const setConfirmEndPhase = useSettingsStore((s) => s.setConfirmEndPhase);
  const setGraphicsQuality = useSettingsStore((s) => s.setGraphicsQuality);
  const resetOnboarding = useSettingsStore((s) => s.resetOnboarding);

  const wins = useProgressionStore((s) => s.wins);
  const losses = useProgressionStore((s) => s.losses);
  const packsOpened = useProgressionStore((s) => s.packsOpened);
  const clearedStoryStages = useProgressionStore((s) => s.clearedStoryStages);
  const clearedPuzzles = useProgressionStore((s) => s.clearedPuzzles);
  const ownedCards = useProgressionStore((s) => s.ownedCards);
  const replaysCount = useReplayStore((s) => s.replays.length);
  const totalGames = wins + losses;
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
  const uniqueOwnedCards = Object.values(ownedCards).filter((c) => c > 0).length;
  const totalStoryStages = CAMPAIGN_CHAPTERS.reduce(
    (sum, ch) => sum + ch.stages.length,
    0,
  );
  const rankInfo = getRankInfo(wins);
  const nextRankTier =
    RANK_TIERS.find((t) => t.minWins > rankInfo.minWins) ?? null;
  const matchHistory = useProgressionStore((s) => s.matchHistory);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const hydrateFromCloud = useProgressionStore((s) => s.hydrateFromCloud);
  const replaceAllDecks = useDeckStore((s) => s.replaceAllDecks);

  const supabaseUrl = useCloudSyncStore((s) => s.supabaseUrl);
  const supabaseAnonKey = useCloudSyncStore((s) => s.supabaseAnonKey);
  const cloudUser = useCloudSyncStore((s) => s.user);
  const syncing = useCloudSyncStore((s) => s.syncing);
  const statusMessage = useCloudSyncStore((s) => s.statusMessage);
  const configureSupabase = useCloudSyncStore((s) => s.configure);
  const signIn = useCloudSyncStore((s) => s.signIn);
  const signUp = useCloudSyncStore((s) => s.signUp);
  const signOut = useCloudSyncStore((s) => s.signOut);
  const pushToCloud = useCloudSyncStore((s) => s.pushToCloud);
  const pullFromCloud = useCloudSyncStore((s) => s.pullFromCloud);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sbUrlInput, setSbUrlInput] = useState(supabaseUrl);
  const [sbKeyInput, setSbKeyInput] = useState(supabaseAnonKey);
  const [showSbConfig, setShowSbConfig] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [offlineCaching, setOfflineCaching] = useState(false);
  const [offlineProgress, setOfflineProgress] = useState<{ done: number; total: number } | null>(null);

  const handleExportBackup = () => {
    const prog = useProgressionStore.getState();
    const decks = useDeckStore.getState().decks;
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      duelistName,
      progression: {
        gold: prog.gold,
        gems: prog.gems,
        unlockedCharacters: prog.unlockedCharacters,
        characterXp: prog.characterXp,
        clearedStoryStages: prog.clearedStoryStages,
        clearedConquestStages: prog.clearedConquestStages,
        ownedCards: prog.ownedCards,
        packsOpened: prog.packsOpened,
        wins: prog.wins,
        losses: prog.losses,
        matchHistory: prog.matchHistory,
      },
      decks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yugioh-arena-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    playSfx('click');
    setBackupNotice('Backup JSON je preuzet na uređaj!');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.progression) hydrateFromCloud(parsed.progression);
        if (Array.isArray(parsed.decks)) replaceAllDecks(parsed.decks);
        if (typeof parsed.duelistName === 'string') {
          setDuelistName(parsed.duelistName);
        }
        playSfx('victory');
        setBackupNotice('Backup uspešno vraćen! Svi špilovi i progres su učitani.');
      } catch {
        setBackupNotice('Neispravan backup JSON fajl.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <YgoSettingsGearIcon className="w-6 h-6" />
          Podešavanja &amp; Profil
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Prilagodi profil, temu table, pozadine karata, zvuk, vibracije i pravila prikaza.
        </p>
      </div>

      <div className="space-y-3">
        {/* Ranked Ladder Card */}
        <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-slate-900/95 via-amber-950/20 to-slate-900/95 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <RankBadgeIcon color={rankInfo.color} className="w-11 h-11 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Ranked Ladder
                </div>
                <div
                  className="text-lg font-black leading-tight"
                  style={{ color: rankInfo.color }}
                >
                  {rankInfo.label}
                </div>
                <div className="text-[11px] text-slate-300">
                  {nextRankTier ? (
                    <>
                      Još{' '}
                      <strong className="text-white">
                        {Math.max(0, nextRankTier.minWins - wins)}
                      </strong>{' '}
                      pobeda do <strong>{nextRankTier.label}</strong> (+
                      {nextRankTier.gemsReward} Gems)
                    </>
                  ) : (
                    'Dostigao si vrhunski rang: King of Games!'
                  )}
                </div>
              </div>
            </div>
            {nextRankTier && (
              <div className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-mono font-black text-sky-200 shrink-0">
                <DuelGemIcon className="w-3.5 h-3.5" />+{nextRankTier.gemsReward}
              </div>
            )}
          </div>
          {nextRankTier && (
            <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((wins - rankInfo.minWins) /
                        Math.max(1, nextRankTier.minWins - rankInfo.minWins)) *
                        100,
                    ),
                  )}%`,
                  backgroundColor: rankInfo.color,
                }}
              />
            </div>
          )}
        </div>

        {/* Duelist Profile Name */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-sm text-white">
            <User className="w-4 h-4 text-amber-400" />
            Duelist Nadimak (Arena &amp; PvP)
          </div>
          <input
            type="text"
            value={duelistName}
            maxLength={20}
            onChange={(e) => setDuelistName(e.target.value)}
            placeholder="Unesi svoj nadimak..."
            className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        {/* Duelist Career Stats Card (Master Duel AAA) */}
        <div className="md-panel-gold p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display font-bold uppercase tracking-wider text-sm text-amber-200 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Statistika Karijere
            </div>
            <span className="text-[10px] font-hud font-bold uppercase tracking-widest text-sky-300 bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 rounded">
              WIN RATE {winRate}%
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[
              { label: 'Pobede', value: `${wins}W`, accent: 'text-emerald-300' },
              { label: 'Porazi', value: `${losses}L`, accent: 'text-rose-300' },
              {
                label: 'Story',
                value: `${clearedStoryStages.length}/${totalStoryStages}`,
                accent: 'text-amber-200',
              },
              {
                label: 'Puzzle',
                value: `${clearedPuzzles.length}/${DUEL_PUZZLES.length}`,
                accent: 'text-sky-300',
              },
              {
                label: 'Likovi',
                value: `${unlockedCharacters.length}/${CHARACTER_LIST.length}`,
                accent: 'text-purple-300',
              },
              {
                label: 'Paketići',
                value: `${packsOpened}`,
                accent: 'text-amber-300',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg bg-slate-950/80 border border-white/10 px-2 py-2 text-center"
              >
                <div className={`font-hud text-sm font-black ${stat.accent}`}>
                  {stat.value}
                </div>
                <div className="text-[9px] font-display font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
            <span>
              Kolekcija:{' '}
              <strong className="text-slate-200">{uniqueOwnedCards}</strong> unikatnih karata
            </span>
            <span>
              Sačuvane reprize:{' '}
              <strong className="text-slate-200">{replaysCount}</strong>
            </span>
          </div>
        </div>

        {/* Visual Personalization: Avatar Frame, Duel Mat & Card Sleeve */}
        <div className="md-panel-gold p-4 space-y-3.5">
          <div className="flex items-center gap-2 font-display font-bold uppercase tracking-wider text-sm text-amber-200">
            <Palette className="w-4 h-4 text-amber-400" />
            Izgled Arene (Okvir Avatara, Duel Mat &amp; Sleeve)
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">
              Okvir Avatara (Top HUD)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(AVATAR_FRAMES) as AvatarFrameId[]).map((fid) => {
                const fr = AVATAR_FRAMES[fid];
                const active = avatarFrame === fid;
                const previewChar = getCharacter(preferredCharacter);
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      triggerHaptic('light');
                      setAvatarFrame(fid);
                    }}
                    className={`rounded-xl border p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/15 shadow-[0_0_14px_rgba(251,191,36,0.2)]'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <div
                      className="w-10 h-10 p-[2.5px] shrink-0"
                      style={{
                        clipPath:
                          'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                        background: fr.gradient,
                        boxShadow: fr.glow,
                      }}
                    >
                      <img
                        src={previewChar.portraitUrl}
                        alt={fr.name}
                        className="w-full h-full object-cover object-top"
                        style={{
                          clipPath:
                            'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          {fr.name}
                        </span>
                        <span className="text-[8px] font-hud font-bold px-1 py-0.2 rounded bg-white/10 text-amber-200 shrink-0">
                          {fr.badge}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {fr.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">
              3D Duel Mate Pratioc (pored table)
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {(Object.keys(DUEL_MATES) as DuelMateId[]).map((mid) => {
                const mate = DUEL_MATES[mid];
                const active = duelMate === mid;
                return (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      triggerHaptic('light');
                      setDuelMate(mid);
                    }}
                    className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/18 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                        : 'border-white/10 bg-slate-950/65 hover:border-white/25'
                    }`}
                  >
                    <DuelMateArtwork
                      mateId={mid}
                      excited={active}
                      className="w-9 h-9"
                    />
                    <span className="text-[8.5px] font-display font-bold text-slate-100 text-center leading-tight truncate w-full">
                      {mate.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">Tema table</div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(DUEL_MAT_THEMES) as DuelMatThemeId[]).map((tid) => {
                const t = DUEL_MAT_THEMES[tid];
                const active = duelMatTheme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setDuelMatTheme(tid);
                    }}
                    className={`rounded-xl border p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <img
                      src={t.matImage}
                      alt={t.name}
                      className="w-10 h-10 rounded-lg border border-white/25 object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {t.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {t.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">
              Pozadina karata (Sleeve)
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(Object.keys(CARD_SLEEVES) as CardSleeveId[]).map((sid) => {
                const sl = CARD_SLEEVES[sid];
                const active = cardSleeve === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setCardSleeve(sid);
                    }}
                    className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/15'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                    }`}
                  >
                    <div className="w-10 h-14 rounded overflow-hidden">
                      <CardBackArtwork sleeve={sid} />
                    </div>
                    <span className="text-[9px] font-bold text-slate-200 text-center leading-tight">
                      {sl.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SFX Toggle + Volume Slider */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-amber-300 shrink-0">
                {sfxEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white">
                  Zvučni efekti (SFX)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Sintetisani zvuci za prizivanje, magije, zamke, napade i štetu.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {sfxEnabled && (
                <button
                  type="button"
                  onClick={() => playSfx('ace_summon')}
                  className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-bold text-amber-300 cursor-pointer"
                >
                  Test
                </button>
              )}
              <Toggle
                checked={sfxEnabled}
                onChange={(v) => {
                  setSfxEnabled(v);
                  if (v) playSfx('click');
                }}
              />
            </div>
          </div>
          {sfxEnabled && (
            <div className="flex items-center gap-3 pt-1">
              <span className="text-[11px] font-bold text-slate-400 w-16">
                Jačina: {Math.round(sfxVolume * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={sfxVolume}
                onChange={(e) => setSfxVolume(Number(e.target.value))}
                className="flex-1 accent-amber-400 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Dynamic Duel Arena BGM + Climax Music */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-sky-300 shrink-0">
                <Music className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-white">
                  Duel Arena Muzika (BGM + Climax)
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Dinamična pozadinska muzika koja se ubrzava kad LP padne ispod 25%!
                </div>
              </div>
            </div>
            <Toggle
              checked={bgmEnabled}
              onChange={(v) => {
                setBgmEnabled(v);
                playSfx('click');
              }}
            />
          </div>
          {bgmEnabled && (
            <div className="flex items-center gap-3 pt-1">
              <span className="text-[11px] font-bold text-slate-400 w-16">
                Jačina: {Math.round(bgmVolume * 100)}%
              </span>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={bgmVolume}
                onChange={(e) => setBgmVolume(Number(e.target.value))}
                className="flex-1 accent-sky-400 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Native iPhone Haptics Toggle */}
        <SettingRow
          icon={Smartphone}
          title="Haptics (Vibracije na iPhone-u)"
          description="Taktilni odziv pri prizivanju, napadima, šteti i Chain aktivacijama."
        >
          <div className="flex items-center gap-2">
            {hapticsEnabled && (
              <button
                type="button"
                onClick={() => triggerHaptic('heavy')}
                className="rounded-lg border border-sky-400/40 bg-sky-400/10 px-2.5 py-1 text-[11px] font-bold text-sky-300 cursor-pointer"
              >
                Test
              </button>
            )}
            <Toggle
              checked={hapticsEnabled}
              onChange={(v) => {
                setHapticsEnabled(v);
                if (v) triggerHaptic('medium');
              }}
            />
          </div>
        </SettingRow>

        {/* Animation Speed */}
        <SettingRow
          icon={Zap}
          title="3D Kvalitet grafike (iPhone baterija)"
          description="Eco mod smanjuje rezoluciju 3D arene i čestica radi uštede baterije."
        >
          <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
            {(
              [
                ['high', 'High'],
                ['eco', 'Eco'],
              ] as [GraphicsQuality, string][]
            ).map(([q, label]) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setGraphicsQuality(q);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  graphicsQuality === q
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </SettingRow>

        <SettingRow
          icon={Zap}
          title="Brzina animacija"
          description="Brži mod ubrzava banere, napade i poteze AI protivnika."
        >
          <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
            {(['normal', 'fast'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setAnimationSpeed(sp);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  animationSpeed === sp
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                {sp === 'normal' ? 'Normalna' : 'Brza'}
              </button>
            ))}
          </div>
        </SettingRow>

        {/* Drag & Drop Toggle */}
        <SettingRow
          icon={Hand}
          title="Prevlačenje karata (Drag & Drop)"
          description="Prevuci kartu iz ruke direktno na tablu za Summon ili aktivaciju."
        >
          <Toggle
            checked={dragToPlayEnabled}
            onChange={(v) => {
              playSfx('click');
              setDragToPlayEnabled(v);
            }}
          />
        </SettingRow>

        {/* Show Hints */}
        <SettingRow
          icon={HelpCircle}
          title="Saveti tokom duela"
          description="Prikazuje kratka uputstva u srednjoj traci table."
        >
          <Toggle
            checked={showHints}
            onChange={(v) => {
              playSfx('click');
              setShowHints(v);
            }}
          />
        </SettingRow>

        {/* Confirm End Phase */}
        <SettingRow
          icon={ShieldAlert}
          title="Potvrda kraja poteza"
          description="Traži dupli klik na End Turn ako imaš čudovište u ATK koje još nije napalo."
        >
          <Toggle
            checked={confirmEndPhase}
            onChange={(v) => {
              playSfx('click');
              setConfirmEndPhase(v);
            }}
          />
        </SettingRow>

        {/* Chain Prompt Mode */}
        <SettingRow
          icon={Link2}
          title="Chain Prompt režim"
          description="Auto nudi lančanje kad imaš validnu zamku ili Quick-Play."
        >
          <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-0.5">
            {(['AUTO', 'ALWAYS', 'OFF'] as ChainPromptMode[]).map((cm) => (
              <button
                key={cm}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setChainPromptMode(cm);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  chainPromptMode === cm
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                {cm === 'AUTO' ? 'Auto' : cm === 'ALWAYS' ? 'Uvek' : 'Off'}
              </button>
            ))}
          </div>
        </SettingRow>

        {/* Default Format & Character */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
          <div className="font-bold text-sm text-white">Podrazumevani duel</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setDefaultFormat('CLASSIC_DM')}
              className={`rounded-xl border p-2.5 text-[11px] font-bold cursor-pointer ${
                defaultFormat === 'CLASSIC_DM'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Classic (8000 · 5+5)
            </button>
            <button
              type="button"
              onClick={() => setDefaultFormat('SPEED_DUEL')}
              className={`rounded-xl border p-2.5 text-[11px] font-bold cursor-pointer ${
                defaultFormat === 'SPEED_DUEL'
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Speed (4000 · 3+3)
            </button>
            <button
              type="button"
              onClick={() => setDefaultFormat('RUSH_DUEL')}
              className={`rounded-xl border p-2.5 text-[11px] font-bold cursor-pointer ${
                defaultFormat === 'RUSH_DUEL'
                  ? 'border-fuchsia-400 bg-fuchsia-400/15 text-fuchsia-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-400'
              }`}
            >
              Rush (8000 · ∞)
            </button>
          </div>
          <div className="text-[11px] font-bold text-slate-300 pt-1">
            Podrazumevani Duelista
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {CHARACTER_LIST.map((ch) => {
              const unlocked = unlockedCharacters.includes(ch.id);
              const active = preferredCharacter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    playSfx('click');
                    setPreferredCharacter(ch.id);
                  }}
                  className={`rounded-xl border p-1.5 flex flex-col items-center gap-1 transition ${
                    !unlocked
                      ? 'border-white/5 bg-slate-950/40 opacity-35 cursor-not-allowed'
                      : active
                        ? 'border-amber-400 bg-amber-400/15 cursor-pointer'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/25 cursor-pointer'
                  }`}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={ch.name}
                    className="w-8 h-8 rounded-full object-cover object-top border"
                    style={{ borderColor: ch.accentColor }}
                  />
                  <span className="text-[9px] font-bold text-white truncate w-full text-center">
                    {ch.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Anime Voice Callouts + 100% Offline HD Card Cache */}
        <div className="rounded-2xl border border-emerald-400/35 bg-slate-900/85 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-white">
                🎙️ Anime Glasovni Uzvici (Voice Callouts)
              </div>
              <p className="text-xs text-slate-400">
                Likovi izgovaraju svoje kultne replike pri Ace Summon-u i aktivaciji Skill-a!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !voiceCalloutsEnabled;
                setVoiceCalloutsEnabled(next);
                playSfx('click');
                if (next) speakVoiceCallout('It is time to duel!', preferredCharacter);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-hud font-black cursor-pointer shrink-0 ${
                voiceCalloutsEnabled
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 text-slate-400 border border-white/10'
              }`}
            >
              {voiceCalloutsEnabled ? 'UKLJUČENO' : 'ISKLJUČENO'}
            </button>
          </div>

          <div className="pt-2.5 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm text-white">
                  ✈️ 100% Offline HD Keš Svih Karata
                </div>
                <p className="text-xs text-slate-400">
                  Preuzmi i sačuvaj slike svih karata lokalno za igranje bez interneta i nula kašnjenja na iPhone-u.
                </p>
              </div>
              <button
                type="button"
                disabled={offlineCaching}
                onClick={async () => {
                  setOfflineCaching(true);
                  playSfx('click');
                  await cacheAllCatalogCards((done, total) => {
                    setOfflineProgress({ done, total });
                  });
                  playSfx('victory');
                  triggerHaptic('success');
                  setOfflineCaching(false);
                }}
                className="ygo-btn-cyan disabled:opacity-50 px-3.5 py-2 text-[10px] font-hud font-black text-slate-950 cursor-pointer shrink-0"
              >
                {offlineCaching ? 'KEŠIRAM...' : 'KEŠIRAJ SVE'}
              </button>
            </div>
            {offlineProgress && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-hud text-emerald-300">
                  <span>
                    {offlineCaching ? 'Preuzimanje slika...' : '✓ Spremno za 100% Offline igru!'}
                  </span>
                  <span>
                    {offlineProgress.done} / {offlineProgress.total}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all"
                    style={{
                      width: `${Math.round((offlineProgress.done / Math.max(1, offlineProgress.total)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Local JSON Backup & Restore */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-2.5">
          <div className="font-bold text-sm text-white">
            Lokalni Backup (JSON Export / Import)
          </div>
          <p className="text-xs text-slate-400">
            Sačuvaj sav svoj Gold, Gems, XP, kolekciju i špilove u jedan fajl ili ih prebaci na drugi uređaj.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-2 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Preuzmi Backup (.json)
            </button>
            <label className="rounded-xl border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 px-3 py-2 text-xs font-bold text-amber-200 flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Učitaj Backup
              <input
                type="file"
                accept="application/json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>
          </div>
          {backupNotice && (
            <div className="text-[11px] font-bold text-amber-300">
              {backupNotice}
            </div>
          )}
        </div>

        {/* Cloud Save (Supabase Auth & Sync) */}
        <div className="rounded-2xl border border-sky-400/30 bg-slate-900/85 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-sky-200">
              <Cloud className="w-4 h-4 text-sky-400" />
              Cloud Nalog &amp; Sinhronizacija (Supabase)
            </div>
            <button
              type="button"
              onClick={() => setShowSbConfig((v) => !v)}
              className="text-[11px] font-bold text-amber-300 hover:underline cursor-pointer"
            >
              {showSbConfig ? 'Sakrij ključeve' : 'Podesi Supabase'}
            </button>
          </div>

          {showSbConfig && (
            <div className="space-y-2 rounded-xl bg-slate-950/80 border border-white/10 p-3">
              <input
                type="text"
                value={sbUrlInput}
                onChange={(e) => setSbUrlInput(e.target.value)}
                placeholder="https://xxxx.supabase.co"
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-white"
              />
              <input
                type="password"
                value={sbKeyInput}
                onChange={(e) => setSbKeyInput(e.target.value)}
                placeholder="Supabase Anon Key"
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-white"
              />
              <button
                type="button"
                onClick={() => configureSupabase(sbUrlInput, sbKeyInput)}
                className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950 cursor-pointer"
              >
                Sačuvaj Supabase ključeve
              </button>
            </div>
          )}

          {cloudUser ? (
            <div className="space-y-2.5">
              <div className="text-xs text-emerald-300 font-bold">
                ✓ Prijavljen kao: {cloudUser.email}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void pushToCloud()}
                  className="rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-black text-slate-950 flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  Sačuvaj u Cloud
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void pullFromCloud()}
                  className="rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  Učitaj iz Clouda
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Odjavi se
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-400">
                Poveži Supabase nalog da deliš Gold, Gems, špilove i progres između iPhone-a i računara (inače se čuva lokalno na uređaju).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email adresa"
                  className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Lozinka (min 6)"
                  className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={syncing || !email || password.length < 6}
                  onClick={() => void signIn(email, password)}
                  className="rounded-xl bg-sky-400 disabled:opacity-40 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer"
                >
                  Prijavi se
                </button>
                <button
                  type="button"
                  disabled={syncing || !email || password.length < 6}
                  onClick={() => void signUp(email, password)}
                  className="rounded-xl border border-white/15 bg-slate-800 disabled:opacity-40 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Registruj nalog
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="text-[11px] font-semibold text-amber-300">
              {statusMessage}
            </div>
          )}
        </div>

        {/* Statistika & Match History */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              Statistika &amp; Istorija mečeva
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-black">
              <span className="text-emerald-300">{wins}W</span>
              <span className="text-slate-600">/</span>
              <span className="text-rose-400">{losses}L</span>
            </div>
          </div>

          {matchHistory.length === 0 ? (
            <p className="text-xs text-slate-400">
              Još nema odigranih mečeva. Odigraj duel u Areni, Kampanji ili PvP-u!
            </p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {matchHistory.slice(0, 10).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-slate-950/75 border border-white/5 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span
                      className={`font-black mr-2 ${
                        m.result === 'WIN' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {m.result === 'WIN' ? 'POBEDA' : 'PORAZ'}
                    </span>
                    <span className="text-slate-200 truncate">
                      vs {m.opponentName}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {m.mode} · T{m.turns}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Replay Onboarding */}
        <button
          type="button"
          onClick={() => {
            playSfx('click');
            resetOnboarding();
            onReplayOnboarding();
          }}
          className="w-full rounded-2xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 p-4 flex items-center justify-center gap-2 text-sm font-bold text-amber-300 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Prikaži uvodni Splash &amp; Onboarding ponovo
        </button>
      </div>
    </div>
  );
}

function SettingRow({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 flex items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-amber-300 shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sm text-white">{title}</div>
          <div className="text-xs text-slate-400 mt-0.5">{description}</div>
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
        checked ? 'bg-amber-400' : 'bg-slate-700'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-slate-950 shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
