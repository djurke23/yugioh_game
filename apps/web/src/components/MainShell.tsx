import { lazy, Suspense, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getCharacter, type CharacterId } from '@yugioh/shared';
import {
  BookOpen,
  GraduationCap,
  Layers,
  Menu,
  Radio,
  Settings,
  ShoppingBag,
  Trophy,
} from 'lucide-react';
import { useMissionsStore } from '../stores/missionsStore';
import {
  getCharacterLevel,
  getRankInfo,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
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
  const activeChar = getCharacter(p1CharId);
  const activeLevel = getCharacterLevel(characterXp[p1CharId] ?? 0).level;
  const rankInfo = getRankInfo(wins);

  const desktopNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'Home', icon: DuelDiskIcon },
    { id: 'CAMPAIGN', label: 'Story', icon: Trophy },
    { id: 'PVP', label: 'PvP', icon: Radio },
    { id: 'DECK_BUILDER', label: 'Špilovi', icon: Layers },
    { id: 'SHOP', label: 'Shop', icon: ShoppingBag },
    { id: 'MORE', label: 'Više', icon: Menu },
  ];

  const mobileNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'Home', icon: DuelDiskIcon },
    { id: 'CAMPAIGN', label: 'Story', icon: Trophy },
    { id: 'DECK_BUILDER', label: 'Špilovi', icon: Layers },
    { id: 'SHOP', label: 'Shop', icon: ShoppingBag },
    { id: 'MORE', label: 'Više', icon: Menu },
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
          {/* Left: Duelist Profile Chip */}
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
              <img
                src={activeChar.portraitUrl}
                alt={activeChar.name}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover object-top border-2 shadow-lg"
                style={{ borderColor: activeChar.accentColor }}
              />
              <span className="absolute -bottom-1 -right-1 rounded-md bg-slate-950 border border-amber-400/80 px-1 text-[8px] font-mono font-black text-amber-300">
                L{activeLevel}
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <MillenniumPuzzleIcon className="w-4 h-4 shrink-0 hidden sm:block" />
                <div className="text-xs sm:text-sm font-black tracking-tight text-white leading-none truncate">
                  {duelistName}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate flex items-center gap-1">
                <RankBadgeIcon color={rankInfo.color} className="w-3.5 h-3.5 shrink-0" />
                <span
                  className="font-black truncate"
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
          <nav className="hidden md:flex items-center gap-1 rounded-2xl bg-slate-950/90 border border-amber-400/20 p-1 shadow-inner">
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
                  className={`relative px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktopNavPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 shadow-[0_0_16px_rgba(251,191,36,0.55)]"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>

          {/* Right: Glossy 3D Gold Coin + Crystal Gem Capsules + Settings */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('SHOP');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-gradient-to-b from-amber-500/20 to-amber-950/60 px-2.5 py-1 text-[11px] font-mono font-black text-amber-200 shadow-inner cursor-pointer active:scale-95 transition"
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
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/50 bg-gradient-to-b from-sky-500/20 to-blue-950/65 px-2.5 py-1 text-[11px] font-mono font-black text-sky-200 shadow-inner cursor-pointer active:scale-95 transition"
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
              className="rounded-xl border border-white/15 bg-slate-900/90 hover:bg-slate-800 p-1.5 text-slate-200 hover:text-amber-300 transition cursor-pointer"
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
          LOCKED AAA 3D METALLIC BOTTOM DOCK (edge-to-edge flush!)
         ======================================================== */}
      <nav className="md:hidden shrink-0 z-30 game-dock-bottom pb-[max(0.35rem,calc(env(safe-area-inset-bottom)*0.65))]">
        <div className="grid grid-cols-5 px-2 pt-1.5 pb-1 gap-1.5">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              tab === item.id || (tab === 'PVP' && item.id === 'ARENA');
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => {
                  playSfx('click');
                  triggerHaptic('light');
                  setTab(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer ${
                  active ? 'text-amber-200' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileDockActiveGlow"
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-b from-amber-400/28 via-amber-500/12 to-transparent border border-amber-300/55 shadow-[0_0_18px_rgba(251,191,36,0.32),inset_0_1px_0_rgba(254,240,138,0.55)]"
                  >
                    <span className="absolute -top-[2px] left-1/2 -translate-x-1/2 w-9 h-[3px] rounded-full bg-gradient-to-r from-transparent via-amber-200 to-transparent shadow-[0_0_12px_#fbbf24]" />
                  </motion.div>
                )}
                <Icon
                  className={`relative z-10 w-5 h-5 transition-transform ${
                    active
                      ? 'scale-110 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                      : ''
                  }`}
                />
                <span
                  className={`relative z-10 text-[10px] font-black tracking-wider ${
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
