import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getCharacter, type CharacterId } from '@yugioh/shared';
import {
  BookOpen,
  GraduationCap,
  Radio,
  Settings,
} from 'lucide-react';
import { useMissionsStore } from '../stores/missionsStore';
import {
  getCharacterLevel,
  getRankInfo,
  useProgressionStore,
} from '../stores/progressionStore';
import { AVATAR_FRAMES, useSettingsStore } from '../stores/settingsStore';
import { startBgmMode, stopDuelBgm } from '../utils/bgmEngine';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { CharacterProfileModal } from './CharacterProfileModal';
import { HomeArenaStage } from './HomeArenaStage';
import { MissionsModal } from './MissionsModal';
import { PlayModeHubModal } from './PlayModeHubModal';
import {
  DUEL_MAT_THEMES,
  DuelDiskIcon,
  DuelGemIcon,
  DuelGoldIcon,
  MillenniumPuzzleIcon,
  NavAcademyMoreIcon,
  NavBoosterShopIcon,
  NavDeckBoxIcon,
  NavStoryWorldIcon,
  RankBadgeIcon,
} from './YgoIcons';

const CampaignView = lazy(() =>
  import('./CampaignView').then((m) => ({ default: m.CampaignView })),
);
const DeckBuilderView = lazy(() =>
  import('./DeckBuilderView').then((m) => ({ default: m.DeckBuilderView })),
);
const EncyclopediaView = lazy(() =>
  import('./EncyclopediaView').then((m) => ({ default: m.EncyclopediaView })),
);
const PvpLobbyView = lazy(() =>
  import('./PvpLobbyView').then((m) => ({ default: m.PvpLobbyView })),
);
const SettingsView = lazy(() =>
  import('./SettingsView').then((m) => ({ default: m.SettingsView })),
);
const ShopView = lazy(() =>
  import('./ShopView').then((m) => ({ default: m.ShopView })),
);
const TutorialView = lazy(() =>
  import('./TutorialView').then((m) => ({ default: m.TutorialView })),
);

type NavTab = 'ARENA' | 'PVP' | 'CAMPAIGN' | 'SHOP' | 'DECK_BUILDER' | 'MORE';
type MoreSubTab = 'ENCYCLOPEDIA' | 'TUTORIAL' | 'SETTINGS';

interface MainShellProps {
  onReplayOnboarding: () => void;
}

export function MainShell({ onReplayOnboarding }: MainShellProps) {
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const duelistName = useSettingsStore((s) => s.duelistName);
  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const avatarFrame = useSettingsStore((s) => s.avatarFrame);
  const bgmEnabled = useSettingsStore((s) => s.bgmEnabled);

  useEffect(() => {
    if (bgmEnabled) {
      startBgmMode('LOBBY');
    } else {
      stopDuelBgm();
    }
    return () => stopDuelBgm();
  }, [bgmEnabled]);

  const gold = useProgressionStore((s) => s.gold);
  const gems = useProgressionStore((s) => s.gems);
  const wins = useProgressionStore((s) => s.wins);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);

  const [tab, setTab] = useState<NavTab>('ARENA');
  const [moreTab, setMoreTab] = useState<MoreSubTab>('ENCYCLOPEDIA');
  const [campaignInitialMode, setCampaignInitialMode] = useState<
    'ANIME_STORY' | 'CONQUEST'
  >('ANIME_STORY');
  const [campaignKey, setCampaignKey] = useState(0);

  const [p1CharId, setP1CharId] = useState<CharacterId>(
    unlockedCharacters.includes(preferredCharacter) ? preferredCharacter : 'yugi',
  );
  const [profileModalChar, setProfileModalChar] = useState<CharacterId | null>(
    null,
  );
  const [duelHubOpen, setDuelHubOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);

  const equippedTitle = useMissionsStore((s) => s.equippedTitle);
  const claimableMissions = useMissionsStore((s) => s.getClaimableCount());

  const activeTheme =
    DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;
  const activeFrame =
    AVATAR_FRAMES[avatarFrame] ?? AVATAR_FRAMES.millennium_gold;
  const activeChar = getCharacter(p1CharId);
  const activeLevel = getCharacterLevel(characterXp[p1CharId] ?? 0).level;
  const rankInfo = getRankInfo(wins);

  const desktopNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'ARENA', icon: DuelDiskIcon },
    { id: 'CAMPAIGN', label: 'STORY', icon: NavStoryWorldIcon },
    { id: 'PVP', label: 'PVP', icon: Radio },
    { id: 'DECK_BUILDER', label: 'ŠPILOVI', icon: NavDeckBoxIcon },
    { id: 'SHOP', label: 'SHOP', icon: NavBoosterShopIcon },
    { id: 'MORE', label: 'AKADEMIJA', icon: NavAcademyMoreIcon },
  ];

  const mobileNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'ARENA', icon: DuelDiskIcon },
    { id: 'CAMPAIGN', label: 'STORY', icon: NavStoryWorldIcon },
    { id: 'DECK_BUILDER', label: 'ŠPILOVI', icon: NavDeckBoxIcon },
    { id: 'SHOP', label: 'SHOP', icon: NavBoosterShopIcon },
    { id: 'MORE', label: 'VIŠE', icon: NavAcademyMoreIcon },
  ];

  const handleSelectCharacter = (id: CharacterId) => {
    if (!unlockedCharacters.includes(id)) return;
    playSfx('click');
    setP1CharId(id);
  };

  const openCampaignMode = (mode: 'ANIME_STORY' | 'CONQUEST') => {
    setCampaignInitialMode(mode);
    setCampaignKey((k) => k + 1);
    setTab('CAMPAIGN');
  };

  const isHome3D = tab === 'ARENA';

  return (
    /* TRUE NATIVE LOCKED APP SHELL: Top HUD & Bottom Dock NEVER drift or rubber-band! */
    <div
      className={`h-dvh w-full overflow-hidden flex flex-col text-slate-100 ${activeTheme.cssClass}`}
    >
      {/* ========================================================
          LOCKED TOP GAME HUD BAR (shrink-0, safe-area aware)
         ======================================================== */}
      <header className="shrink-0 z-30 game-hud-top pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
          {/* Left: Master Duel Angled Duelist Profile Emblem */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setProfileModalChar(p1CharId);
              }}
              className="relative shrink-0 group cursor-pointer"
              title="Profil Dueliste"
            >
              <div
                className="w-10 h-10 p-[2.5px] transition-shadow"
                style={{
                  clipPath: 'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
                  background: activeFrame.gradient,
                  boxShadow: activeFrame.glow,
                }}
              >
                <img
                  src={activeChar.portraitUrl}
                  alt={activeChar.name}
                  className="w-full h-full object-cover object-top"
                  style={{
                    clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                  }}
                />
              </div>
              <span className="absolute -bottom-1 -right-1.5 rounded bg-gradient-to-b from-amber-300 to-amber-500 border border-slate-950 px-1 text-[8px] font-hud font-black text-slate-950 shadow">
                L{activeLevel}
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <MillenniumPuzzleIcon className="w-4 h-4 shrink-0 hidden sm:block" />
                <div className="text-sm sm:text-base font-display font-bold tracking-wider uppercase text-white leading-none truncate">
                  {duelistName}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate flex items-center gap-1">
                <RankBadgeIcon color={rankInfo.color} className="w-3.5 h-3.5 shrink-0" />
                <span
                  className="font-display font-bold uppercase tracking-wider truncate"
                  style={{ color: rankInfo.color }}
                >
                  {rankInfo.label}
                </span>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="text-amber-300/90 font-bold truncate hidden sm:inline">
                  {equippedTitle}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Desktop Navigation with Framer Motion spring pill */}
          <nav className="hidden md:flex items-center gap-1 md-panel p-1">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    playSfx('click');
                    setTab(item.id);
                  }}
                  className={`relative px-3.5 py-1.5 text-xs font-display font-bold tracking-wider flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktopNavPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 ygo-btn-gold"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                  <span className="relative z-10">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>

          {/* Right: Master Duel Chamfered Currency Plates + Settings */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('SHOP');
              }}
              className="inline-flex items-center gap-1.5 md-lp-plate border border-amber-400/55 px-2.5 py-1 text-[10px] font-hud font-bold text-amber-200 cursor-pointer active:scale-95 transition"
            >
              <DuelGoldIcon className="w-4 h-4 shrink-0 drop-shadow" />
              <span>{gold.toLocaleString()}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('SHOP');
              }}
              className="inline-flex items-center gap-1.5 md-lp-plate border border-sky-400/55 px-2.5 py-1 text-[10px] font-hud font-bold text-sky-200 cursor-pointer active:scale-95 transition"
            >
              <DuelGemIcon className="w-4 h-4 shrink-0 drop-shadow" />
              <span>{gems.toLocaleString()}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setMoreTab('SETTINGS');
                setTab('MORE');
              }}
              className="ygo-btn-metal border border-white/20 p-1.5 text-slate-200 hover:text-amber-300 transition cursor-pointer"
              title="Podešavanja"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================
          MAIN VIEWPORT:
          - Home = Full-Bleed Locked 3D Canvas (zero scroll!)
          - Other Tabs = Smooth Internal Scroll Container
         ======================================================== */}
      <main
        className={
          isHome3D
            ? 'flex-1 min-h-0 overflow-hidden relative'
            : 'flex-1 min-h-0 overflow-y-auto app-scroll-area'
        }
      >
        {isHome3D ? (
          <HomeArenaStage
            activeCharId={p1CharId}
            claimableMissions={claimableMissions}
            onSelectCharacter={handleSelectCharacter}
            onOpenProfile={(id) => setProfileModalChar(id)}
            onOpenDuelHub={() => setDuelHubOpen(true)}
            onOpenStory={() => openCampaignMode('ANIME_STORY')}
            onOpenPvp={() => setTab('PVP')}
            onOpenMissions={() => setMissionsOpen(true)}
            onOpenAcademy={() => {
              setMoreTab('TUTORIAL');
              setTab('MORE');
            }}
          />
        ) : (
          <div className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-3.5 pb-6">
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-20 text-xs font-bold text-amber-300 animate-pulse">
                  Učitavanje arene...
                </div>
              }
            >
              <AnimatePresence mode="wait">
              {tab === 'PVP' && (
                <motion.div
                  key="pvp"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <PvpLobbyView />
                </motion.div>
              )}

              {tab === 'CAMPAIGN' && (
                <motion.div
                  key={`campaign_${campaignKey}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <CampaignView initialMode={campaignInitialMode} />
                </motion.div>
              )}

              {tab === 'SHOP' && (
                <motion.div
                  key="shop"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <ShopView />
                </motion.div>
              )}

              {tab === 'DECK_BUILDER' && (
                <motion.div
                  key="deckbuilder"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <DeckBuilderView />
                </motion.div>
              )}

              {tab === 'MORE' && (
                <motion.div
                  key="more"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1">
                    {(
                      [
                        ['ENCYCLOPEDIA', 'Enciklopedija', BookOpen],
                        ['TUTORIAL', 'Akademija', GraduationCap],
                        ['SETTINGS', 'Podešavanja', Settings],
                      ] as [
                        MoreSubTab,
                        string,
                        React.ComponentType<{ className?: string }>,
                      ][]
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          playSfx('click');
                          setMoreTab(id);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          moreTab === id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>

                  {moreTab === 'ENCYCLOPEDIA' && <EncyclopediaView />}
                  {moreTab === 'TUTORIAL' && (
                    <TutorialView onReplayOnboarding={onReplayOnboarding} />
                  )}
                  {moreTab === 'SETTINGS' && (
                    <SettingsView onReplayOnboarding={onReplayOnboarding} />
                  )}
                </motion.div>
              )}
              </AnimatePresence>
            </Suspense>
          </div>
        )}
      </main>

      {/* ========================================================
          LOCKED AAA KONAMI MASTER DUEL METALLIC BOTTOM DOCK
         ======================================================== */}
      <nav className="md:hidden shrink-0 z-30 game-dock-bottom pb-[max(0.3rem,calc(env(safe-area-inset-bottom)*0.65))]">
        <div className="grid grid-cols-5 px-2 pt-1.5 pb-1 gap-1.5">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              tab === item.id || (tab === 'PVP' && item.id === 'ARENA');
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  playSfx('click');
                  triggerHaptic('light');
                  setTab(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 transition cursor-pointer ${
                  active ? 'text-amber-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileDockActiveGlow"
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="absolute inset-0 bg-gradient-to-b from-amber-400/30 via-amber-500/12 to-sky-950/30 border border-amber-300/65 shadow-[0_0_20px_rgba(251,191,36,0.35),inset_0_1px_0_rgba(254,240,138,0.65)]"
                    style={{
                      clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                    }}
                  >
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] bg-gradient-to-r from-transparent via-amber-200 to-transparent shadow-[0_0_12px_#fbbf24]" />
                  </motion.div>
                )}
                <Icon
                  className={`relative z-10 w-5 h-5 transition-transform ${
                    active
                      ? 'scale-110 text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                      : 'opacity-80'
                  }`}
                />
                <span
                  className={`relative z-10 text-[9.5px] font-display font-bold tracking-[0.12em] uppercase ${
                    active ? 'text-amber-100' : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <PlayModeHubModal
        open={duelHubOpen}
        initialCharId={p1CharId}
        onClose={() => setDuelHubOpen(false)}
        onGoStory={(mode) => openCampaignMode(mode)}
        onGoPvp={() => setTab('PVP')}
        onGoAcademy={() => {
          setMoreTab('TUTORIAL');
          setTab('MORE');
        }}
      />
      <MissionsModal
        open={missionsOpen}
        onClose={() => setMissionsOpen(false)}
      />
      <CharacterProfileModal
        characterId={profileModalChar}
        onClose={() => setProfileModalChar(null)}
        onSelectCharacter={handleSelectCharacter}
      />
    </div>
  );
}
